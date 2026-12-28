# Testing in sandbox

Sandbox is the same API at the same address, used with a sandbox key (`cp_test_sk_`). No real money moves. Nothing
in this file needs a live key, and you must never ask for one to test.

Work through the levels in order. Each level proves something the previous one cannot. Report which levels passed.

## Level 1: the callback handler alone (no account needed)

Proves the signature check and the once-only rule. You can do this by yourself.

1. Start the app locally with the callback secret from `assets/callback-signature-vector.json` in
   `COOLPAY_CALLBACK_SECRET`. It is a made-up example secret that only exists for this test.
2. Send the vector's body with the vector's signature. Expect `2xx`.
3. Send the same body with one character of the signature changed. Expect `401` and no change in the database.
4. Send the same body with the right signature and one byte of the body changed. Expect `401`.
5. Send the valid request twice. Expect `2xx` both times and exactly one change to the order.

To sign a body of your own (for an order that exists in the local database), compute the header in the shell:

```sh
BODY='{"event":"payment.succeeded","reference":"TEST-LOCAL-1","merchant_ref":"ORDER-1","amount":50000,"status":"PAID","method":"QRIS","sandbox":true}'
SIG=$(printf '%s' "$BODY" | openssl dgst -sha256 -hmac "$COOLPAY_CALLBACK_SECRET" -hex | sed 's/^.*= *//')
curl -i -X POST http://localhost:3000/coolpay/callback \
  -H 'Content-Type: application/json' \
  -H "X-CoolPay-Signature: sha256=$SIG" \
  -H 'X-CoolPay-Event: payment.succeeded' \
  --data-binary "$BODY"
```

Use `--data-binary` and `printf '%s'`: a trailing newline changes the signature. Adjust the URL to the project's
route. Put these cases in the project's own test suite when it has one, so they keep running.

## Level 2: a real sandbox bill

Proves the key, the request shape, and what the project stores. Needs the sandbox key in the server environment.

1. Confirm the variable is set without printing it, for example `test -n "$COOLPAY_SECRET_KEY" && echo set`.
2. Ask for the methods: `GET /v1/payment-methods`. A `200` with a list proves the key and the connection. `401`
   means the key is wrong or revoked. `403` means the caller's IP address is not on the account's allow list, or a
   live key was used.
3. Run the project's own code path that creates a session or a bill (the real route or function, not a separate
   script). Expect `201`, and check the order now holds the `reference` or session `id`.
4. Run it again for the same order. Expect the same session or bill, not a second one.
5. Read the status back (`GET /v1/transactions/{reference}` or `GET /v1/checkout/sessions/{id}`): `PENDING` or
   `open`.

If an AI assistant is connected through the MCP server (`mcp.md`), `list_transactions` and `get_transaction` are a
second way to look at what was created. They do not replace running the project's code.

## Level 3: a paid bill, end to end

Proves the whole chain. Needs the user and a public address.

1. **A public HTTPS callback address.** A deployed staging server, or the local app behind a tunnel the user already
   uses. Do not install or start a tunnel without asking: it exposes the user's machine.
2. **The user** enters that address in Dashboard › Integrasi › Callback and puts the callback secret shown there in
   `COOLPAY_CALLBACK_SECRET`. The "Kirim tes" button on that page, in Sandbox mode, sends a test callback: a quick
   check that the address is reachable and the secret matches.
3. Create a bill or session through the app, as in level 2.
4. **The user** opens Dashboard › Integrasi › Transaksi uji, pastes the VA number or the QR content into Kode
   pembayaran, presses Cari, then Bayar. A sandbox bill cannot be paid from a real banking or wallet app.
5. Check the server log for the callback, the `2xx` answer, and the order's new status. The delivery attempts are
   also listed in Dashboard › Transaksi › Callback.
6. Resend the same callback from that page. The order must not change a second time.

Also worth a run, on the same Dashboard page: set a pending bill to failed or expired and check the order is not
marked paid and is not broken by it. For an open VA: "Simulasikan pembayaran" on the active number, with an amount.

## What to say when a level cannot run

Say it in one plain sentence and leave the steps. For example: "The code is in place and the signature check passes
the local test. I could not prove a real callback, because there is no public address yet. To finish: deploy, enter
the callback URL in Dashboard › Integrasi › Callback, then simulate a payment in Dashboard › Integrasi › Transaksi
uji."

Never describe level 1 or 2 as "payment tested end to end".

## Keep test artefacts out of the repository

- No key or callback secret in a test file, a fixture, a script, `.env.example` (names only there), or a commit
  message. The example secret in the vector file is the one exception, and it is not a real credential.
- Do not commit recorded requests that contain an `Authorization` header.
- Sandbox has request limits like live (`docs/error-codes.md`, section "Batas request"). Do not loop over the API in
  tests. Mock the HTTP layer for unit tests and keep real calls to a handful.
