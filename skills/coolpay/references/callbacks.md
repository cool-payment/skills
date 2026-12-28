# Callbacks

A callback is the request CoolPay sends to the merchant's server when a payment changes status. It is the only
trustworthy signal that money arrived. Most broken integrations are broken here. The official page is
`docs/callback.md`. This file is how to build the handler so that it survives real traffic.

## What arrives

`POST` to the account's callback URL, JSON body, with these headers:

- `X-CoolPay-Signature: sha256=<hex>`
- `X-CoolPay-Event: <event name>`

Events: `payment.succeeded` (bill `PAID`), `payment.failed` (`FAILED`), `payment.expired` (`EXPIRED`), and
`withdrawal.completed` (live only, a payout to the merchant's bank account, with different fields).

The body of a payment event carries at least `event`, `reference`, `merchant_ref`, `amount`, `status`, `method`,
`sandbox`, and, by origin, `checkout_session_id`, `payment_link_id`, or `parent_reference`. Field list and an
example: `docs/callback.md`, section "Isi callback".

## The handler, step by step

1. **Read the raw body as bytes**, before any JSON parser touches it.
2. **Compute** `sha256=` + lowercase hex of HMAC SHA-256 over those bytes, keyed with the callback secret (the whole
   secret string, prefix included).
3. **Compare** with the header in constant time. Missing header or no match: respond `401`, do nothing else.
4. **Parse** the JSON only now.
5. **Check it is yours to process**: the mode matches the mode your app runs in, and the event belongs to an order
   your system created (see "One URL receives everything").
6. **Match the order**: exact `merchant_ref`, equal `amount` (compare with `amount`, not `total_paid`), and for a
   checkout session the `checkout_session_id` you stored.
7. **Apply once**: inside one database transaction, record the pair (`reference`, `status`) under a unique
   constraint, then change the order. If the pair already exists, skip the change.
8. **Respond `2xx` quickly.** Do slow work (e-mail, stock sync, third-party calls) after responding or in a queue.

## Reading the raw body

The signature covers the exact bytes CoolPay sent. A body that was parsed and serialised again will not match.

| Stack | Read the raw body with |
| --- | --- |
| Express | `express.raw({ type: 'application/json' })` on the callback route, registered before `express.json()` |
| Next.js App Router | `await req.arrayBuffer()` or `await req.text()` in the route handler, not `req.json()` |
| NestJS | `rawBody: true` in `NestFactory.create`, then `req.rawBody` |
| Fastify | a content type parser with `parseAs: 'buffer'` for the callback route |
| PHP | `file_get_contents('php://input')` |
| Laravel | `$request->getContent()`, and exclude the route from CSRF protection |
| Django | `request.body`, with `@csrf_exempt` on the view |
| Flask | `request.get_data()` |
| FastAPI | `await request.body()` |
| Go | `io.ReadAll(r.Body)` |
| Rails | `request.raw_post`, and skip CSRF verification for the action |
| ASP.NET Core | read `Request.Body` into a byte array before model binding |

The callback route must be reachable without a login, a CSRF token, or a redirect. CoolPay does not follow
redirects, so the registered URL must answer directly (mind `http` to `https` and trailing slash redirects).

## Constant-time comparison

Use the platform's function, never `==`: `crypto.timingSafeEqual` (Node.js, after checking equal length),
`hash_equals` (PHP), `hmac.compare_digest` (Python), `hmac.Equal` (Go), `MessageDigest.isEqual` (Java),
`CryptographicOperations.FixedTimeEquals` (.NET), `ActiveSupport::SecurityUtils.secure_compare` (Ruby).

With an official library, use its verifier instead of writing your own (`CoolPay.webhooks.constructEvent` in
Node.js, the `Webhook` class in PHP, the package's callback route in Laravel).

## Sandbox and live share one URL

Both modes send to the same callback URL, signed with different secrets (`cp_test_whsec_`, `cp_live_whsec_`).
Within one mode, an account's callbacks are delivered in order, so one callback that keeps failing holds back the
ones behind it until its retries run out.

- Keep both secrets on the server once the account has them. Verify against each.
- A callback that verifies with the other mode's secret is authentic but not for this deployment: log it and
  respond `200` without touching any order.
- The body's `sandbox` field must agree with the secret that matched. If it does not, log and respond `200`.

## One URL receives everything

The account's callback URL receives every payment on the account: checkout sessions, bills from the server, payment
links, and open VA payments. A handler built for one path must not mishandle the others.

| The callback has | It is |
| --- | --- |
| `checkout_session_id` | a payment from a popup or pay page session |
| `payment_link_id` and `payment_link_code` | a payment from a payment link |
| `parent_reference` (and `payment_type` `open`) | a payment into an open VA number |
| none of those | a bill created with `POST /v1/transactions` |

For an event your system does not handle, an unknown `merchant_ref`, an order that is not waiting for payment, or an
event name you do not know: log it and respond `200`. A `4xx` or `5xx` makes CoolPay send it again and delays the
callbacks behind it.

## Which status code to send

| Situation | Respond |
| --- | --- |
| Signature missing or wrong | `401`, change nothing |
| Valid, processed | `200` |
| Valid, already processed (duplicate) | `200` |
| Valid, but nothing to do (other mode, unknown order, unknown event) | `200`, and log it |
| Valid, but your database or a dependency is down right now | `5xx`, so CoolPay sends it again |
| Callback secret not configured on the server | `5xx`, never `401`: it is your configuration, not a forgery |

## Rules that protect money

- **Late payment**: a bill that is `EXPIRED` can still become `PAID` when a payment arrives late. Keep processing
  `payment.succeeded` for an order you thought was over.
- **Paid stays paid**: after `payment.succeeded`, ignore a later `payment.failed` or `payment.expired` for the same
  order and still respond `2xx`. Callbacks can arrive out of order.
- **One bill is not the order**: in a checkout session the customer may switch method, and each attempt is a bill
  with its own `reference`. `payment.failed` or `payment.expired` ends one bill only. Do not cancel the order or
  release stock on it. The order can still be paid until its session ends.
- **Double payment**: one order can be paid twice under two different `reference` values. The second `PAID` for an
  order that is already paid must be recorded and flagged for a manual refund, not dropped and not applied twice.
- **Amount mismatch**: a `PAID` whose `amount` differs from the order is recorded for staff to check. Do not mark
  the order paid and do not cancel it.
- **Do not filter on `merchant_code`**: a valid signature already proves the callback belongs to the account.

## Retries and resending

CoolPay retries a failed delivery several times over roughly an hour, then stops. After that the merchant can resend
from Dashboard › Transaksi › Callback. The exact count and window: `docs/callback.md`, section "Kalau callback
gagal". Because of this, add the status read below as a safety net.

## Fallback: read the status from your server

When a customer returns and the callback has not arrived yet, the server may ask CoolPay directly:

- checkout session: `GET /v1/checkout/sessions/{id}`, paid when `status` is `completed` and `payment.status` is
  `PAID` (`docs/api-checkout-session-status.md`)
- bill: `GET /v1/transactions/{reference}`, paid when `status` is `PAID` (`docs/api-transaction-detail.md`)

Apply the result through the same function the callback uses, so matching and the once-only rule are identical. Do
not poll in a tight loop: the rate limits are in `docs/error-codes.md`, section "Batas request".

## A storage shape that works

```sql
-- One row per (reference, status) ever applied. The unique key is what makes processing idempotent.
CREATE TABLE coolpay_events (
  reference   VARCHAR(64)  NOT NULL,
  status      VARCHAR(16)  NOT NULL,
  merchant_ref VARCHAR(64) NULL,
  amount      BIGINT       NULL,
  payload     JSON         NOT NULL,
  received_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (reference, status)
);
```

Insert the row and update the order in one transaction. A duplicate key error means "already processed": respond
`200`. Adapt names and types to the project's own conventions and migration tool.

## Review checklist

Use this when reviewing a handler someone else wrote.

- [ ] Signature computed over the raw bytes, compared in constant time, `401` on mismatch
- [ ] The secret comes from the environment, and a missing secret is a `5xx`, not a pass
- [ ] `merchant_ref` and `amount` are matched before the order changes
- [ ] Once-only processing is enforced by the database, not by an in-memory flag
- [ ] A paid order is never moved back by a later event
- [ ] Unknown orders, other modes, and unknown events get `200` plus a log line
- [ ] The response goes out before slow work starts
- [ ] No secret, signature, or full customer record is written to logs
- [ ] The route is public, without CSRF, login, or redirect
