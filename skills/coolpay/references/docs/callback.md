# Notifikasi (callback)

Setiap status pembayaran berubah, CoolPay mengirim notifikasi ke server Anda. Notifikasi ini disebut callback.

## Yang dilakukan server Anda

1. **Periksa signature** Hitung HMAC SHA-256 dari raw body dengan callback secret, lalu bandingkan `sha256=<hasil>` dengan header `X-CoolPay-Signature`. Kalau tidak cocok, balas `401`.
2. **Cocokkan pesanan** Cek `merchant_ref` dan `amount`. Untuk popup, cek juga `checkout_session_id`.
3. **Tandai lunas sekali** Callback bisa datang lebih dari sekali. Proses sekali per `reference` dan `status`.
4. **Balas 2xx** Balas dalam 10 detik. Proses yang lama dikerjakan setelahnya.

## Contoh kode

**PHP**

```php
<?php
// callback.php: URL callback Anda, misalnya https://tokoanda.id/coolpay/callback.php
$secret = getenv('COOLPAY_CALLBACK_SECRET'); // rahasia callback, berawalan cp_test_whsec_ untuk mode uji
$rawBody = file_get_contents('php://input'); // body mentah, sebelum json_decode

$expected = 'sha256=' . hash_hmac('sha256', $rawBody, $secret);
$given = trim($_SERVER['HTTP_X_COOLPAY_SIGNATURE'] ?? '');

if (!hash_equals($expected, $given)) {
    http_response_code(401); // tanda tangan tidak cocok: jangan diproses
    exit;
}

$event = json_decode($rawBody, true);

// Proses sekali per pasangan reference dan status. Setelah payment.succeeded,
// abaikan payment.expired dan payment.failed untuk reference yang sama.
if ($event['event'] === 'payment.succeeded') {
    // Tandai pesanan $event['merchant_ref'] lunas bila $event['amount'] cocok.
}

http_response_code(200);
header('Content-Type: application/json');
echo json_encode(['received' => true]);
```

**Python**

```python
# pip install flask
import hashlib
import hmac
import json
import os

from flask import Flask, request

app = Flask(__name__)
SECRET = os.environ["COOLPAY_CALLBACK_SECRET"].encode()  # berawalan cp_test_whsec_ untuk mode uji


@app.post("/coolpay/callback")
def coolpay_callback():
    raw_body = request.get_data()  # body mentah, sebelum diubah menjadi JSON
    expected = "sha256=" + hmac.new(SECRET, raw_body, hashlib.sha256).hexdigest()
    given = request.headers.get("X-CoolPay-Signature", "").strip()

    if not hmac.compare_digest(expected, given):
        return "", 401  # tanda tangan tidak cocok: jangan diproses

    event = json.loads(raw_body)

    # Proses sekali per pasangan reference dan status. Setelah payment.succeeded,
    # abaikan payment.expired dan payment.failed untuk reference yang sama.
    if event["event"] == "payment.succeeded":
        pass  # tandai pesanan event["merchant_ref"] lunas bila event["amount"] cocok

    return {"received": True}, 200
```

**Node.js**

```javascript
// Node.js 18 atau lebih baru, tanpa paket tambahan.
import { createHmac, timingSafeEqual } from 'node:crypto'
import { createServer } from 'node:http'

const SECRET = process.env.COOLPAY_CALLBACK_SECRET // berawalan cp_test_whsec_ untuk mode uji

function validSignature(rawBody, header) {
  const expected = Buffer.from(`sha256=${createHmac('sha256', SECRET).update(rawBody).digest('hex')}`)
  const given = Buffer.from(String(header ?? '').trim())
  return expected.length === given.length && timingSafeEqual(expected, given)
}

createServer((req, res) => {
  if (req.method !== 'POST' || req.url !== '/coolpay/callback') {
    res.writeHead(404).end()
    return
  }
  const chunks = []
  req.on('data', (chunk) => chunks.push(chunk))
  req.on('end', () => {
    const rawBody = Buffer.concat(chunks) // body mentah, sebelum JSON.parse
    if (!validSignature(rawBody, req.headers['x-coolpay-signature'])) {
      res.writeHead(401).end() // tanda tangan tidak cocok: jangan diproses
      return
    }
    const event = JSON.parse(rawBody.toString('utf8'))

    // Proses sekali per pasangan reference dan status. Setelah payment.succeeded,
    // abaikan payment.expired dan payment.failed untuk reference yang sama.
    if (event.event === 'payment.succeeded') {
      // Tandai pesanan event.merchant_ref lunas bila event.amount cocok.
    }

    res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ received: true }))
  })
}).listen(Number(process.env.PORT) || 3000)
```

## Event

**Event callback**

| Event | Dikirim saat |
| --- | --- |
| `payment.succeeded` | Tagihan lunas, termasuk yang dibayar terlambat. |
| `payment.failed` | Pembayaran gagal. |
| `payment.expired` | Batas bayar lewat. |
| `withdrawal.completed` | Dana penarikan sudah ditransfer. Khusus mode live. |

## Isi callback

```json
{
  "event": "payment.succeeded",
  "reference": "TEST-0042",
  "merchant_code": "MRC-1041277",
  "merchant_ref": "KS-0412",
  "amount": 254500,
  "fee": 4000,
  "total_paid": 254500,
  "method": "VA_BCA",
  "status": "PAID",
  "paid_at": "2026-11-24T03:12:45.000Z",
  "sandbox": true,
  "checkout_session_id": "0193a1b2-7c3d-7e4f-8a5b-6c7d8e9f0a1b"
}
```

Field yang juga ada di [Cek status tagihan](https://coolpay.id/docs/api-transaction-detail.md) memakai nama dan nilai yang sama. Tagihan dari link membawa `payment_link_id`, dan pembayaran ke VA nominal bebas membawa `parent_reference`.

Isi `withdrawal.completed` berbeda: `reference`, `amount`, `fee`, `transfer_amount`, `bank_code`, `account_last4`, `transfer_date`, `paid_at`, dan `payment_number`.

## Kalau callback gagal

- CoolPay mencoba ulang hingga 20 kali, selama sekitar 30 sampai 60 menit.
- Setelah itu, kirim ulang dari Dashboard › Transaksi › Callback.
- Kalau tagihan sudah lunas, abaikan `payment.expired` atau `payment.failed` yang menyusul dan tetap balas `2xx`.
- Satu pesanan bisa dibayar dua kali dengan `reference` berbeda. Siapkan penanganannya di sistem Anda.

## Atur dan uji

- Isi URL di Dashboard › Integrasi › Callback. Pakai URL yang langsung merespons, karena CoolPay tidak mengikuti redirect.
- Sandbox dan live memakai URL yang sama, tetapi secret-nya berbeda.
- Uji lewat Kirim tes di halaman yang sama, dalam mode Sandbox.

Punya lebih dari satu sistem? Kirim `callback_url` HTTPS saat membuat sesi atau tagihan. Link pembayaran dan VA nominal bebas selalu memakai URL callback akun.
