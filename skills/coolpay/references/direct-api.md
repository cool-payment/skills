# Bills from the server

For a payment screen the user builds themselves: a mobile app, a cashier system, a kiosk, a fully custom checkout.
The server creates one bill for one method and the app shows the VA number, the QR, or the outlet code. Official
pages: `docs/api-create-transaction.md`, `docs/api-transaction-detail.md`, `docs/api-transaction-list.md`,
`docs/api-payment-methods.md`, `docs/api-fee-calculator.md`, `docs/open-payment.md`, `docs/payment-link.md`.

## The flow

1. The customer picks a method in your screen. Fill that list from `GET /v1/payment-methods`, not from a hardcoded
   array, and hide methods that are not available right now.
2. The server sends `POST /v1/transactions` with the method, your order number, and the amount.
3. The response is a bill with `status` `PENDING` and `instructions`. Store `reference` on the order.
4. Show the payment to the customer from `instructions`.
5. CoolPay sends the callback when the bill is paid, failed, or expired. Follow `callbacks.md`.

## Create the bill

`POST https://api.coolpay.id/v1/transactions` with `Authorization: Bearer <API key>`, `Content-Type:
application/json`, and an `Idempotency-Key`.

Required: `method` (a lowercase code from the methods list, for example `qris` or `va_bca`), `merchant_ref`, and
`amount` for a normal bill. Optional: `customer`, `description`, `expires_in`, `callback_url`. Retail outlet methods
require `customer.name` and `customer.email`. Limits per method (amount range, how long a bill may live) are in the
methods list itself and in `docs/api-create-transaction.md`. Read them, do not guess them.

- `merchant_ref` is echoed back but does not have to be unique. It does not prevent a double bill. The
  `Idempotency-Key` does.
- The customer pays exactly `amount`. The fee is taken from what the merchant receives. To show or pass on a fee,
  ask `GET /v1/payment-methods/fees` for that amount.

## Show the payment

Read from `instructions` in the response (it is present while the bill is `PENDING`):

| Method group | Show |
| --- | --- |
| Virtual account | the number in `pay_code`, with the bank's name and the amount |
| QRIS | a QR code drawn from `qr_string` exactly as received. CoolPay sends the text, not an image |
| Retail outlet | the code in `pay_code`, which the customer gives to the cashier |

`sections` already holds the payment steps as text, with the number and the amount filled in. Render them instead of
writing your own steps. Also show the deadline from `expires_at`.

Draw the QR on the device or on your server with a QR library. Do not send `qr_string` to a third-party QR image
service: it is a payment instruction.

## Idempotency and retries

- Key shape: `<prefix>-<order id>-<amount>-<attempt>`. Same key and same body returns the first result again for a
  day. Same key with a different body is refused with `422`.
- **A `500` or a dropped connection while creating a bill is not a "no".** The bill may exist. Before sending again,
  look for it: `GET /v1/transactions` filtered by your `merchant_ref`, or wait for the callback. Then retry with the
  same key only if nothing was created.
- `409 conflict` means the same key is still being processed: wait for `Retry-After`, then repeat the same request
  with the same key.
- `502` and `503` with `pjp_unavailable` say nothing was stored: retry later with the same key.
- `429 rate_limited`: wait for `Retry-After` seconds. Limits: `docs/error-codes.md`, section "Batas request".

Every error code and what to do: `docs/error-codes.md`.

## When the customer changes their mind

A `PENDING` bill for one method stays payable until it expires. If the customer picks another method, you create a
second bill, and either one can be paid.

- Keep every bill's `reference` on the order, not only the newest.
- A `payment.succeeded` for any of them pays the order.
- A second `PAID` for an already paid order is a double payment: record it and flag it for a manual refund.

If this bookkeeping is more than the project needs, the popup checkout handles method switching for you.

## Read the status

`GET /v1/transactions/{reference}` returns the same object as the create response with the current `status`:
`PENDING`, `PAID`, `FAILED`, `EXPIRED`, or `CANCELED`. Use it as the fallback when a callback is late and for a
"check payment" button, through the same function the callback uses.

`GET /v1/transactions` lists bills with filters and a cursor, for reconciliation jobs and for finding a bill by
`merchant_ref` after a failed create. Filters and limits: `docs/api-transaction-list.md`.

`EXPIRED` is not always final: a payment that arrives late turns the bill `PAID` and a `payment.succeeded` follows.

## Open VA

One VA number that can be paid many times, with an amount the customer chooses. Full page: `docs/open-payment.md`.

- Create it with `POST /v1/transactions`, `payment_type: "open"`, a VA method, and `merchant_ref`. Do not send
  `amount`, `description`, or `callback_url`: they are refused for an open VA.
- Not every VA method supports it. The methods list says which (`payment_types` contains `open`). Check it in the
  code before creating the number, and tell the user when you could not run that check with their key.
- A live number is not permanent: it always has a time limit (`docs/open-payment.md`). Store `expires_at`, give the
  customer a new number when the old one has ended, and say this to a user who asks for a number that never changes.
- Each payment arrives as its own `payment.succeeded` with its own `reference` and with `parent_reference` pointing
  at the VA number. Process once per payment `reference`. Credit the customer with that payment's `amount`.
- Close a number you no longer need: `POST /v1/transactions/{reference}/close` (`docs/api-close-transaction.md`). A
  payment can still arrive for a while after closing. Keep processing it. When the feature you build has no place
  that closes a number (a member who leaves, a number that was replaced), say so in your report.

## Payment links by API

`POST /v1/payment-links` creates a link with a fixed amount to share with a customer. A link can be single use or
reusable. Each payment is its own transaction and its callback carries `payment_link_id` and `payment_link_code`.
Fields and rules: `docs/payment-link.md`. A link made in the Dashboard cannot be read through the API.

## What to store

| On the order | Why |
| --- | --- |
| The order number sent as `merchant_ref`, and the amount billed | Matching the callback |
| Every bill's `reference`, method, `expires_at`, and the attempt number used in the key | Fallback read, retries, double payment detection |
| The paid bill's `reference` and `paid_at` | Support and reconciliation |
