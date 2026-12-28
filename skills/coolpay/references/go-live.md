# Going live

Live mode uses the same code and the same address as sandbox. Only the key and the callback secret change. So the
go-live check is mostly a review of the integration, plus a few things only the user can do.

Run this as a review: read the code, tick what you verified, and name what you could not check. Do not ask for a
live key and do not run test payments with one. A live payment moves real money.

## Before the switch

**Account** (the user checks, in the Dashboard)

- [ ] The business verification is approved and the account is active. Until then a live key is refused with
      `403 live_mode_unavailable`.
- [ ] The methods the shop offers are switched on for the account. `GET /v1/payment-methods` with the live key lists
      them. Not every method that works in sandbox is necessarily on in live.
- [ ] The bank account for payouts is correct.

**Secrets**

- [ ] The live key (`cp_live_sk_`) and the live callback secret (`cp_live_whsec_`) are set on the production server
      through its secret store or environment, not in the repository and not in a client bundle.
- [ ] Search the repository and its history for `cp_live_` and `cp_test_sk_`. Any hit is a leak: the user creates
      the key again in Dashboard › Pengaturan › Keamanan › Akses API and updates the server. Creating it again
      replaces the callback secret too.
- [ ] The sandbox callback secret stays configured next to the live one, so a sandbox callback is recognised and
      answered `200` instead of `401` (`callbacks.md`).
- [ ] If the account restricts API access by IP address, the production server's outgoing address is on the list.

**Callback**

- [ ] The callback URL in Dashboard › Integrasi › Callback is the production address, HTTPS, answers directly
      without a redirect, and is not behind a login, CSRF check, or bot protection.
- [ ] The handler passes the review checklist at the end of `callbacks.md`.
- [ ] A fallback status read exists for a customer who returns before the callback arrives.

**Orders and money**

- [ ] The amount is computed on the server from the stored order.
- [ ] Every create request carries an `Idempotency-Key` built from the order and a stored attempt number.
- [ ] A late payment on an expired bill still marks the order paid.
- [ ] A second payment for a paid order is recorded and flagged, not applied twice and not dropped.
- [ ] Stock, vouchers, and fulfilment are triggered by the paid status on the server, once.
- [ ] Refunds: the merchant returns money to the customer directly. The code does not promise an automatic refund.

**Operations**

- [ ] Errors from the CoolPay calls and from the callback handler are logged with the `errorCode` and the order
      reference, without the key, the signature, or full customer data.
- [ ] Someone is told when callbacks fail (CoolPay sends an e-mail after repeated failures. The project's own
      alerting should also notice a handler that keeps returning `5xx`).
- [ ] Timeouts are set on calls to CoolPay, and a slow CoolPay response does not hang the checkout page.

## The switch

1. The user sets the live key and live callback secret on the production server and restarts or redeploys.
2. A read-only check with the live key: `GET /v1/payment-methods` answers `200` and `sandbox` is `false`.
3. The first real order is the user's own, with a small amount, paid with a real banking app. Watch the callback
   arrive and the order turn paid. This is the user's decision and the user's money: propose it, do not do it.

## After the switch

- Reconcile for the first days: compare paid orders in the shop with `GET /v1/transactions?status=PAID` for the
  same period (`docs/api-transaction-list.md`).
- Payouts to the bank account follow the withdrawal schedule in the Dashboard. A `withdrawal.completed` callback
  arrives for each payout, in live only, with its own fields (`docs/callback.md`). A handler that only knows
  payment events must still answer it `200`.

## What to report

A table with three columns: the check, verified or not, and the evidence (file and line, command output, or "the
user must check this in the Dashboard"). End with the blockers, most serious first, each with one line that says
what to change. Do not call an integration "ready for live" while a row under Secrets, Callback, or Orders and money
is unverified.
