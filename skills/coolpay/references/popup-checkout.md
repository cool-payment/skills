# Popup checkout

The server creates a checkout session, the browser opens the CoolPay popup with the session's `token`, the customer
picks a method and pays, and CoolPay sends the callback. Official pages: `docs/popup.md`,
`docs/api-checkout-session.md`, `docs/api-checkout-session-status.md`.

## The flow

```
Browser                    Your server                         CoolPay
  | click "Bayar"              |                                  |
  |--------------------------->| POST /v1/checkout/sessions       |
  |                            |--------------------------------->|
  |                            |<------ id, token, checkout_url --|
  |<--------- token -----------| store id, token, amount, mode,   |
  | CoolPay.pay(token)         | expires_at on the order          |
  |------------------------------------------------------------->|
  |                  customer pays in the popup                   |
  |                            |<---- callback payment.succeeded -|
  |                            | verify, match, mark paid once    |
  |<-- order page shows paid --|                                  |
```

Only the `token` goes to the browser. The API key and the session `id` stay on the server.

## 1. Create the session on the server

`POST https://api.coolpay.id/v1/checkout/sessions` with `Authorization: Bearer <API key>`, `Content-Type:
application/json`, and an `Idempotency-Key`.

Required: `merchant_ref` (your order number), `amount`, `items` (each `name`, `qty`, `price`). Optional:
`shipping_fee`, `tax`, `discount`, `customer`, `methods`, `expires_in`, `return_url`, `callback_url`. Every field,
its limits, and a full example in four languages: `docs/api-checkout-session.md`.

Things that trip people up:

- **The amount rule**: `amount` must equal the sum of `qty x price` of all items, plus `shipping_fee`, plus `tax`,
  minus `discount`. Otherwise the request is refused with `422 amount_mismatch`. Compute `amount` on the server from
  the order in the database, never from a number the browser sent.
- **When the order's lines cannot satisfy the rule** (fractional prices, fees the order model has no line for), send
  one item that carries the whole order: `{ name: "Pesanan #<number>", qty: 1, price: amount - shipping_fee }`. The
  official libraries have a helper for this (`buildCheckoutItems` in Node.js, `CheckoutItems::build` in PHP).
- **Give the session enough time.** Use a generous `expires_in` (an hour is a good default). A session about to
  expire cannot start a new payment method.
- **Store on the order**: the session `id`, `token`, `amount`, `mode`, `expires_at`, and an attempt number.

## 2. One session per order, reused

A customer who clicks "Bayar" twice, reloads, or comes back later must get the same session, not a new bill.

- Reuse the stored session while the amount and mode are unchanged and it still has comfortable time left.
- Otherwise create a new session with a new key. Build the `Idempotency-Key` as
  `<prefix>-<order id>-<amount>-<attempt>` (for example `order-123-254500-2`) and store the attempt number.
- Do not build the key from the order and amount alone. CoolPay returns the stored result of a key for a day, so
  after the first session expired that key keeps returning the expired session.
- A replaced session is still payable until its own `expires_at`. Keep the ids of every session you created for the
  order, and treat a `payment.succeeded` for any of them as a payment for that order.

In Node.js, `coolpay.checkoutSessions.forOrder(orderId, params, stored)` does all of this. In PHP and Laravel the
library README shows the same pattern. Use them instead of re-implementing it.

## 3. Open the popup

```html
<script src="https://coolpay.id/v1/coolpay.js"></script>
<button id="bayar">Bayar</button>
<script>
  document.getElementById('bayar').addEventListener('click', async () => {
    const res = await fetch('/api/orders/123/checkout', { method: 'POST' }) // your route from step 1
    const { token } = await res.json()
    CoolPay.pay(token, {
      onSuccess: () => refreshOrderStatus(), // not proof of payment: ask your server
      onError: (e) => showMessage(e.code),   // not a verdict either: the order may still be paid
      onClose: () => refreshOrderStatus(),
    })
  })
</script>
```

- `onSuccess`, `onError`, and `onClose` are for the screen only. None of them may change an order. After any of
  them, ask your own server for the order's status.
- `onError` codes and their meaning: `docs/error-codes.md`, section "Popup".
- Load the script from `https://coolpay.id/v1/coolpay.js`. Do not copy it into the project and do not pin a copy.
- What the popup does not support yet is listed in `docs/popup.md`, section "Event di browser". Do not use options
  that are not documented there.
- A strict Content Security Policy must allow the script and the frame from `https://coolpay.id`.

## 4. Mark paid from the callback

Follow `callbacks.md`. For a session payment, match `merchant_ref`, `amount`, and `checkout_session_id` against a
session you stored for that order.

Show the customer an order page that reads the status from your server and refreshes itself for a short while. Do
not show "Lunas" because the popup said so.

## 5. Fallback status read

When the customer is back and the callback has not arrived: `GET /v1/checkout/sessions/{id}` from the server.

| Session `status` | Meaning |
| --- | --- |
| `open` | Not paid yet |
| `completed` | A bill was paid. Check `payment.status` is `PAID`, then apply it through the same function as the callback |
| `expired` | Time ran out. Not final yet: a late payment still turns it into `completed` |

Do not cancel an order because one read said `expired`. Cancel only after every session of the order is past its
`expires_at` with a margin, and none of them was paid.

## Without the popup

Redirect the customer to `checkout_url` from the session response. Use it for browsers inside chat and social media
apps, for a link in an invoice e-mail, and for flows without JavaScript.

- Send `return_url` when creating the session so the customer can come back to the shop.
- The `status` added to the return address is a display hint. It proves nothing. Read the status on the server.
- `checkout_url` carries the session's access. Do not log it or share it with a third party.

## What to store

| On the order | Why |
| --- | --- |
| The order number sent as `merchant_ref` | Matching the callback |
| The amount billed | Matching the callback |
| Session `id`, `token`, `mode`, `expires_at`, attempt number, and the ids of earlier sessions | Reuse, fallback read, knowing when the order is really over |
| The paid bill's `reference` and `paid_at` | Support and reconciliation |
