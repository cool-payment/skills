# Buat sesi bayar

`POST https://api.coolpay.id/v1/checkout/sessions`

Sesi adalah satu proses bayar untuk satu pesanan. Buat dari server, lalu pakai `token` untuk membuka popup atau `checkout_url` untuk halaman bayar penuh.

## Request

### Header

- `Authorization` (string, wajib): API key Anda dengan skema `Bearer`.
  Contoh: `Bearer cp_test_sk_...`
- `Idempotency-Key` (string, opsional): Kunci unik per pesanan, maksimal 255 karakter. Kunci dan isi yang sama dalam 24 jam memberi hasil yang sama.
  Contoh: `KS-0412-1`

### Body request

- `merchant_ref` (string, wajib): Nomor pesanan Anda, maksimal 64 karakter.
  Contoh: `KS-0412`
- `amount` (integer, wajib): Total pesanan, bawaan minimal Rp 10.000 dan maksimal Rp 100.000.000.
  Contoh: `254500`
- `shipping_fee` (integer, opsional): Ongkos kirim.
  Contoh: `4500`
- `tax` (integer, opsional): Pajak.
  Contoh: `24500`
- `discount` (integer, opsional): Potongan harga.
  Contoh: `10000`
- `items` (array · object, wajib): Daftar barang, 1 sampai 100.
  - `name` (string, wajib): Nama barang, maksimal 120 karakter.
  - `qty` (integer, wajib): Jumlah, 1 sampai 10.000.
    Contoh: `1`
  - `price` (integer, wajib): Harga satuan.
    Contoh: `180000`
  - `image_url` (string, opsional): URL gambar, wajib HTTPS.
- `customer` (object, opsional): Data pelanggan.
  - `name` (string, opsional): Nama, maksimal 100 karakter.
  - `email` (string, opsional): Email, maksimal 254 karakter.
  - `phone` (string, opsional): Nomor HP Indonesia, diawali `08`, `628`, atau `+628`.
- `methods` (array · string, opsional): Batasi pilihan metode, misalnya `qris` dan `va_bca`. Kosong berarti semua metode yang tersedia.
- `expires_in` (integer, opsional): Masa berlaku dalam detik, 600 sampai 86.400. Bawaan 24 jam.
- `callback_url` (string, opsional): Alamat callback khusus untuk pembayaran ini, wajib HTTPS. Kosong berarti memakai URL callback akun.
- `return_url` (string, opsional): Alamat kembali ke situs Anda dari halaman bayar penuh, wajib HTTPS.

## Response

### 201 Created

Sesi baru dengan status `open`.

- `id` (string, wajib): ID sesi. Simpan bersama pesanan untuk cek status.
  Contoh: `0193a1b2-7c3d-7e4f-8a5b-6c7d8e9f0a4e`
- `token` (string, wajib): Kirim ke browser untuk membuka popup.
  Contoh: `q3Jk8sV1xZ0bN4mT7wY2cR5uE9aL6dF8gH1jK3pQ0sW`
- `status` (string · enum, wajib): Sesi baru selalu `open`.
  Contoh: `open`
- `mode` (string · enum, wajib): `sandbox` atau `live`, mengikuti API key.
  Contoh: `sandbox`
  Nilai yang diizinkan:
  - `sandbox`: Mode uji: dibuat dengan API key `cp_test_sk_`, tanpa uang sungguhan.
  - `live`: Mode live: dibuat dengan API key `cp_live_sk_`, setelah mode live dibuka untuk akun Anda.
- `merchant_ref` (string, wajib): Nomor pesanan Anda.
  Contoh: `KS-0412`
- `amount` (integer, wajib): Nilai pesanan.
  Contoh: `254500`
- `shipping_fee` (integer, wajib): Ongkos kirim.
  Contoh: `4500`
- `tax` (integer, wajib): Pajak.
  Contoh: `0`
- `discount` (integer, wajib): Potongan harga.
  Contoh: `0`
- `methods` (array · string, wajib): Metode yang Anda kirim. `[]` berarti semua yang tersedia.
  Contoh: `[]`
- `items` (array · object, wajib): Barang pesanan yang tersimpan.
  - `name` (string, wajib): Nama barang.
    Contoh: `Kue lapis legit`
  - `qty` (integer, wajib): Jumlah.
    Contoh: `1`
  - `price` (integer, wajib): Harga satuan.
    Contoh: `180000`
  - `image_url` (string atau null, wajib): URL gambar, atau `null`.
- `checkout_url` (string, wajib): Halaman bayar penuh, tanpa popup. Jangan dicatat di log atau dibagikan ke pihak lain.
  Contoh: `https://coolpay.id/checkout#token=q3Jk8sV1xZ0bN4mT7wY2cR5uE9aL6dF8gH1jK3pQ0sW`
- `expires_at` (string, wajib): Waktu sesi berakhir.
  Contoh: `2026-11-24T04:00:00.000Z`
- `created_at` (string, wajib): Waktu sesi dibuat.
  Contoh: `2026-11-24T03:00:00.000Z`

## Contoh request

```shell
curl -X POST https://api.coolpay.id/v1/checkout/sessions \
  -H "Authorization: Bearer cp_test_sk_..." \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: KS-0412-1" \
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

## Contoh response

**201 Sesi dibuat**

```json
{
  "id": "0193a1b2-7c3d-7e4f-8a5b-6c7d8e9f0a4e",
  "token": "q3Jk8sV1xZ0bN4mT7wY2cR5uE9aL6dF8gH1jK3pQ0sW",
  "status": "open",
  "mode": "sandbox",
  "merchant_ref": "KS-0412",
  "amount": 254500,
  "shipping_fee": 4500,
  "tax": 0,
  "discount": 0,
  "methods": [],
  "items": [
    {
      "name": "Kue lapis legit",
      "qty": 1,
      "price": 180000,
      "image_url": null
    },
    {
      "name": "Bolu pandan",
      "qty": 2,
      "price": 35000,
      "image_url": null
    }
  ],
  "checkout_url": "https://coolpay.id/checkout#token=q3Jk8sV1xZ0bN4mT7wY2cR5uE9aL6dF8gH1jK3pQ0sW",
  "expires_at": "2026-11-24T04:00:00.000Z",
  "created_at": "2026-11-24T03:00:00.000Z"
}
```

## Yang perlu diingat

- `amount` = total barang + `shipping_fee` + `tax` − `discount`. Kalau berbeda, request ditolak.
- Kirim hanya `token` ke browser. API key tetap di server.
- Tandai pesanan lunas dari [callback](https://coolpay.id/docs/callback.md) yang signature-nya valid, bukan dari browser.
- Cocokkan `checkout_session_id` di callback dengan `id` sesi yang Anda simpan.

Kalau request gagal, cek penyebabnya di [Kode error](https://coolpay.id/docs/error-codes.md).

Diperbarui 28 Desember 2026
