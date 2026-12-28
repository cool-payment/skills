# Quickstart

Pilih cara Anda menerima pembayaran, lalu coba di sandbox dalam lima langkah.

- **Lewat API**: Tampilkan cara bayar di halaman, aplikasi, atau sistem kasir Anda sendiri.
- **Lewat popup**: Pelanggan memilih metode dan membayar di popup CoolPay.

Tidak mau menulis kode? Pakai [Link pembayaran](https://coolpay.id/docs/payment-link.md) dari Dashboard atau [plugin toko online](https://coolpay.id/docs/plugins.md).

## Cara kerja

**Lewat API**

1. **Server Anda**: Buat tagihan
2. **Halaman Anda**: Tampilkan cara bayar
3. **Pelanggan**: Bayar
4. **CoolPay**: Kirim callback
5. **Server Anda**: Tandai lunas

**Lewat popup**

1. **Server Anda**: Buat sesi
2. **Website Anda**: Buka popup
3. **Pelanggan**: Bayar
4. **CoolPay**: Kirim callback
5. **Server Anda**: Tandai lunas

## 1. Ambil API key sandbox

Buka Dashboard › Integrasi › Sandbox, lalu salin kunci berawalan `cp_test_sk_`. Simpan di env var server `COOLPAY_SECRET_KEY`.

![Kartu Kredensial sandbox berisi Base URL, Kode merchant, dan Kunci API sandbox yang masih disamarkan.](https://coolpay.id/img/docs/quickstart-1.webp)

Tekan ikon mata untuk menampilkan kunci.

Kirim kunci ini di header setiap request dari server Anda. Jangan taruh di browser, aplikasi mobile, atau repositori.

```
Authorization: Bearer <API_KEY_SANDBOX>
```

- Kunci `cp_test_` untuk sandbox dan `cp_live_` untuk transaksi sungguhan.
- Batasi IP server di Dashboard › Pengaturan › Keamanan › Akses API. Daftar kosong mengizinkan semua IP.
- Kalau key bocor, buat ulang di halaman yang sama. API key dan callback secret lama langsung berhenti berlaku, jadi perbarui keduanya di server.

## 2. Atur URL callback

Buka Dashboard › Integrasi › Callback dan isi URL HTTPS server Anda. Simpan callback secret (`cp_test_whsec_`) di `COOLPAY_CALLBACK_SECRET`.

## 3. Buat tagihan

**Lewat API**

Kirim [Buat tagihan](https://coolpay.id/docs/api-create-transaction.md) dari server, lalu simpan `reference` dari response.

**cURL**

```shell
curl -X POST 'https://api.coolpay.id/v1/transactions' \
  -H "Authorization: Bearer $COOLPAY_SECRET_KEY" \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: KS-0412-1' \
  -d '{
  "method": "va_bca",
  "merchant_ref": "KS-0412",
  "amount": 254500,
  "expires_in": 3600
}'
```

**PHP**

```php
<?php
// API key dibaca dari variabel lingkungan server, jangan ditulis di kode.
$payload = [
    'method' => 'va_bca',
    'merchant_ref' => 'KS-0412',
    'amount' => 254500,
    'expires_in' => 3600,
];

$ch = curl_init('https://api.coolpay.id/v1/transactions');
curl_setopt_array($ch, [
    CURLOPT_CUSTOMREQUEST => 'POST',
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => [
        'Authorization: Bearer ' . getenv('COOLPAY_SECRET_KEY'),
        'Content-Type: application/json',
        'Idempotency-Key: KS-0412-1',
    ],
    CURLOPT_POSTFIELDS => json_encode($payload),
]);
$response = curl_exec($ch);
$status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$data = json_decode($response, true);
```

**Python**

```python
import os

import requests

# API key dibaca dari variabel lingkungan server, jangan ditulis di kode.
payload = {
    "method": "va_bca",
    "merchant_ref": "KS-0412",
    "amount": 254500,
    "expires_in": 3600,
}

response = requests.post(
    "https://api.coolpay.id/v1/transactions",
    headers={
        "Authorization": "Bearer " + os.environ["COOLPAY_SECRET_KEY"],
        "Content-Type": "application/json",
        "Idempotency-Key": "KS-0412-1",
    },
    json=payload,
    timeout=30,
)
data = response.json()
print(response.status_code, data)
```

**Node.js**

```javascript
// Node.js 18 atau lebih baru. API key dibaca dari variabel lingkungan server, jangan ditulis di kode.
const response = await fetch('https://api.coolpay.id/v1/transactions', {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${process.env.COOLPAY_SECRET_KEY}`,
    'Content-Type': 'application/json',
    'Idempotency-Key': 'KS-0412-1',
  },
  body: JSON.stringify({
    method: 'va_bca',
    merchant_ref: 'KS-0412',
    amount: 254500,
    expires_in: 3600,
  }),
})
const data = await response.json()
console.log(response.status, data)
```

**Lewat popup**

Kirim [Buat sesi bayar](https://coolpay.id/docs/api-checkout-session.md) dari server, simpan `id`, lalu kirim `token` ke browser.

**cURL**

```shell
curl -X POST 'https://api.coolpay.id/v1/checkout/sessions' \
  -H "Authorization: Bearer $COOLPAY_SECRET_KEY" \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: KS-0412-1' \
  -d '{
  "merchant_ref": "KS-0412",
  "amount": 254500,
  "items": [
    {
      "name": "Kue lapis legit",
      "qty": 1,
      "price": 180000
    },
    {
      "name": "Bolu pandan",
      "qty": 2,
      "price": 35000
    }
  ],
  "shipping_fee": 4500,
  "customer": {
    "name": "Dewi Lestari",
    "email": "dewi@example.com"
  },
  "expires_in": 3600
}'
```

**PHP**

```php
<?php
// API key dibaca dari variabel lingkungan server, jangan ditulis di kode.
$payload = [
    'merchant_ref' => 'KS-0412',
    'amount' => 254500,
    'items' => [
        [
            'name' => 'Kue lapis legit',
            'qty' => 1,
            'price' => 180000,
        ],
        [
            'name' => 'Bolu pandan',
            'qty' => 2,
            'price' => 35000,
        ],
    ],
    'shipping_fee' => 4500,
    'customer' => [
        'name' => 'Dewi Lestari',
        'email' => 'dewi@example.com',
    ],
    'expires_in' => 3600,
];

$ch = curl_init('https://api.coolpay.id/v1/checkout/sessions');
curl_setopt_array($ch, [
    CURLOPT_CUSTOMREQUEST => 'POST',
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => [
        'Authorization: Bearer ' . getenv('COOLPAY_SECRET_KEY'),
        'Content-Type: application/json',
        'Idempotency-Key: KS-0412-1',
    ],
    CURLOPT_POSTFIELDS => json_encode($payload),
]);
$response = curl_exec($ch);
$status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$data = json_decode($response, true);
```

**Python**

```python
import os

import requests

# API key dibaca dari variabel lingkungan server, jangan ditulis di kode.
payload = {
    "merchant_ref": "KS-0412",
    "amount": 254500,
    "items": [
        {
            "name": "Kue lapis legit",
            "qty": 1,
            "price": 180000,
        },
        {
            "name": "Bolu pandan",
            "qty": 2,
            "price": 35000,
        },
    ],
    "shipping_fee": 4500,
    "customer": {
        "name": "Dewi Lestari",
        "email": "dewi@example.com",
    },
    "expires_in": 3600,
}

response = requests.post(
    "https://api.coolpay.id/v1/checkout/sessions",
    headers={
        "Authorization": "Bearer " + os.environ["COOLPAY_SECRET_KEY"],
        "Content-Type": "application/json",
        "Idempotency-Key": "KS-0412-1",
    },
    json=payload,
    timeout=30,
)
data = response.json()
print(response.status_code, data)
```

**Node.js**

```javascript
// Node.js 18 atau lebih baru. API key dibaca dari variabel lingkungan server, jangan ditulis di kode.
const response = await fetch('https://api.coolpay.id/v1/checkout/sessions', {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${process.env.COOLPAY_SECRET_KEY}`,
    'Content-Type': 'application/json',
    'Idempotency-Key': 'KS-0412-1',
  },
  body: JSON.stringify({
    merchant_ref: 'KS-0412',
    amount: 254500,
    items: [
      {
        name: 'Kue lapis legit',
        qty: 1,
        price: 180000,
      },
      {
        name: 'Bolu pandan',
        qty: 2,
        price: 35000,
      },
    ],
    shipping_fee: 4500,
    customer: {
      name: 'Dewi Lestari',
      email: 'dewi@example.com',
    },
    expires_in: 3600,
  }),
})
const data = await response.json()
console.log(response.status, data)
```

Supaya tagihan tidak ganda, kirim `Idempotency-Key` yang unik per pesanan. Kalau request diulang, pakai kunci dan isi yang sama. Berlaku 24 jam. Khusus [Buat tagihan](https://coolpay.id/docs/api-create-transaction.md): kalau jawabannya `500` atau koneksi putus, cari dulu tagihannya sebelum mengulang, karena kunci yang sama bisa membuat tagihan baru. Kalau request gagal, cek [Kode error](https://coolpay.id/docs/error-codes.md).

## 4. Tampilkan ke pelanggan

**Lewat API**

Ambil cara bayarnya dari `instructions` di response:

- VA: tampilkan nomor di `pay_code`.
- QRIS: ubah isi `qr_string` menjadi gambar QR.
- Langkah bayarnya sudah tersedia di `sections`.

**Lewat popup**

Muat script CoolPay di halaman toko, lalu panggil `CoolPay.pay(token)`. Contohnya ada di [Pasang popup](https://coolpay.id/docs/popup.md).

## 5. Simulasikan pembayaran

Buka Dashboard › Integrasi › Transaksi uji, tempel nomor VA atau isi QR tagihan tadi di kolom Kode pembayaran, tekan Cari, lalu tekan Bayar.

![Kartu Simulator pembayaran berisi nomor VA dari popup, rincian tagihan uji, dan tombol Bayar.](https://coolpay.id/img/docs/quickstart-5.webp)

Tagihan uji langsung berstatus lunas.

Pastikan server Anda menerima `payment.succeeded`, memeriksa signature, dan membalas `2xx`. Contoh kodenya ada di [Notifikasi pembayaran](https://coolpay.id/docs/callback.md).

Mau mencoba pembayaran gagal atau kedaluwarsa? Di halaman yang sama, pilih Ubah status pada transaksi yang masih Menunggu, lalu pilih Gagal atau Kedaluwarsa.

> **Tandai lunas dari server.** Pesanan dianggap lunas setelah callback-nya terverifikasi, bukan dari tampilan di browser.

Tagihan `EXPIRED` masih bisa menjadi `PAID` kalau pembayarannya terlambat masuk.

Di mode live, dana ditransfer ke rekening usaha sesuai jadwal penarikan di Dashboard. Pembayaran sandbox hanya simulasi. Untuk refund, kembalikan dana langsung ke pelanggan.
