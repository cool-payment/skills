# Troubleshooting

Find the symptom, check the causes in order, and fix the first one that is true. Collect evidence before changing
code: the HTTP status, the `errorCode`, the server log line, and the delivery record in Dashboard › Transaksi ›
Callback. Every error code with its meaning: `docs/error-codes.md`.

## The order does not become paid

| Check | How | Fix |
| --- | --- | --- |
| Did CoolPay send a callback at all? | Dashboard › Transaksi › Callback lists every attempt with the status your server returned | No attempt: the bill is not paid yet, or no callback URL is set in Dashboard › Integrasi › Callback |
| Did your server answer `2xx`? | Same page, and your server log | See the rows below for the status it returned |
| It answered `401` | Signature mismatch | Section "Signature does not match" |
| It answered `301`, `302`, `307`, `308` | The registered URL redirects (http to https, a trailing slash, www) | Register the final URL. CoolPay does not follow redirects |
| It answered `403` or `419` | CSRF protection, a login wall, a firewall, or bot protection in front of the route | Exclude the callback route from them |
| It answered `404` or `405` | Wrong path, or the route does not accept `POST` | Fix the route or the registered URL |
| It answered `5xx` or timed out | The handler crashed or did slow work before responding | Read the stack trace. Respond first, do slow work after |
| It answered `200` but the order did not change | The handler ignored it | Check the match: `merchant_ref` exact (case matters), `amount` equal, the right mode, the event name |
| The app waits for the browser | The code marks paid in `onSuccess` or on the return URL | Move it to the callback (`callbacks.md`) |

The address is on `localhost` or a private network: CoolPay cannot reach it. Use a deployed address or a tunnel.

## Signature does not match

In order of how often it is the cause:

1. **The body was parsed before hashing.** Hash the raw bytes. Table of how to read them per framework:
   `callbacks.md`.
2. **The wrong secret.** The callback secret (`cp_test_whsec_` or `cp_live_whsec_`) is not the API key
   (`cp_test_sk_`). Sandbox and live have different secrets. After the key was created again in the Dashboard, the
   old secret stopped working too.
3. **Whitespace in the secret.** A trailing newline or space from a `.env` file or a copy and paste.
4. **The comparison is wrong.** The header value is `sha256=` followed by lowercase hex. Compare the whole string,
   or strip the prefix on both sides.
5. **A proxy changed the body.** Rare, but a layer that re-encodes JSON or changes the charset breaks the
   signature. Hash what arrives at the first layer you control.

Prove the handler with the fixed test vector in `assets/callback-signature-vector.json` before blaming anything
else. If the vector passes and real callbacks fail, the cause is 2 or 3.

## `401 unauthorized` from the API

The header must be exactly `Authorization: Bearer <API key>`. Causes: the variable is not loaded in this process,
the key was created again, a callback secret or a wrong value was used as the key, or quotes or whitespace are
around the value. Check the variable is set without printing it.

## `403` from the API

- `live_mode_unavailable`: a live key on an account whose live mode is not open, or the account is not active. Use
  the sandbox key, or the user contacts CoolPay.
- `forbidden`: the server's IP address is not on the allow list in Dashboard › Pengaturan › Keamanan › Akses API,
  or the account is suspended. A server whose outgoing IP changes (serverless platforms) needs an empty allow list
  or a fixed outgoing IP.

## `422` when creating

Read `details.issues`: each entry names the field and the reason.

- `amount_mismatch`: the items, shipping, tax, and discount do not add up to `amount` (`popup-checkout.md`).
- `validation` with no field list, on a request that used to work: the `Idempotency-Key` was already used with a
  different body. Use a new key (the next attempt number).
- `payment_method_unavailable`: the method is off, in maintenance, or does not support this kind of bill. Read the
  methods list again and let the customer pick another.
- A field you did not expect to fail: check its limits on the endpoint's docs page. Limits differ per method.

## Two bills for one order

- No `Idempotency-Key`, or a key that changes on every click (a timestamp, a random value). Build it from the order
  and an attempt number that you store.
- A retry after a `500` or a timeout created a second bill. Look for the bill by `merchant_ref` before retrying
  (`direct-api.md`).
- If both were paid: record both, mark the order paid once, and flag the second for a manual refund.

## The same session comes back expired

The `Idempotency-Key` was built from the order and amount only. That key keeps returning its first result for a day.
Add an attempt number to the key and increase it for a new session (`popup-checkout.md`).

## The popup does not open

- The page did not load `https://coolpay.id/v1/coolpay.js`, or a Content Security Policy blocks the script or the
  frame.
- `CoolPay.pay` was called with something that is not the session `token` (the session `id`, an empty value).
- `onError` with `not_found`: wrong or malformed token. With `checkout_session_closed`: the session expired or was
  already completed, so create or reuse a valid session. With `load_failed`: the popup did not load in time.
- Inside the browser of a chat or social media app, popups often misbehave. Redirect to `checkout_url` instead.

## `429 rate_limited`

Wait for the number of seconds in `Retry-After`. Then find the loop: polling too often, a test that hits the real
API in a loop, or creating a session on every page view instead of reusing the stored one.

## The MCP server refuses the connection

`docs/error-codes.md`, section "Asisten AI (MCP)". The usual causes: a live key (only sandbox keys are accepted),
a missing `Bearer`, a transport other than Streamable HTTP, or the address is not exactly the one in
`docs/mcp-server.md`.

## Still stuck

Collect, without any secret: the endpoint, the HTTP status, the `errorCode`, `details`, the time of the request, and
the request id if the library exposes one. The user can send that to CoolPay support. Do not guess at an
undocumented field to make an error go away.
