# Link pembayaran

`POST https://api.coolpay.id/v1/payment-links`

Buat link dengan nominal tetap, lalu bagikan ke pelanggan.

## Request

### Header

- `Authorization` (string, wajib): API key Anda dengan skema `Bearer`.
  Contoh: `Bearer cp_test_sk_...`
- `Idempotency-Key` (string, opsional): Kunci unik per link, maksimal 255 karakter. Mencegah link ganda saat request diulang.
  Contoh: `link-0415-1`

### Body request

- `title` (string, wajib): Judul yang dilihat pelanggan, maksimal 60 karakter.
  Contoh: `Kue lapis legit 2 loyang`
- `note` (string atau null, opsional): Catatan untuk pelanggan, maksimal 200 karakter.
- `amount` (integer, wajib): Nominal, bawaan minimal Rp 10.000 dan maksimal Rp 100.000.000.
  Contoh: `350000`
- `reusable` (boolean, opsional): `false` (bawaan): sekali bayar, berlaku 24 jam. `true`: berkali-kali, tanpa masa berlaku.
  Contoh: `false`
- `max_uses` (integer atau null, opsional): Batas jumlah pembayaran, 1 sampai 9.999. Hanya untuk `reusable: true`.
  Contoh: `20`

## Response

### 201 Created

Link yang baru dibuat.

- `id` (string, wajib): ID link. Simpan untuk cek status.
  Contoh: `0193a1b2-7c3d-7e4f-8a5b-6c7d8e9f0b01`
- `code` (string, wajib): Kode di bagian akhir `url`.
  Contoh: `rk-7k2m9p`
- `url` (string, wajib): Alamat halaman bayar. Bagikan ke pelanggan.
  Contoh: `https://coolpay.id/pay/rk-7k2m9p`
- `title` (string, wajib): Judul link.
  Contoh: `Kue lapis legit 2 loyang`
- `note` (string atau null, wajib): Catatan untuk pelanggan.
  Contoh: `Diambil di toko, Jl. Melati 12.`
- `amount` (integer, wajib): Nominal yang dibayar pelanggan.
  Contoh: `350000`
- `reusable` (boolean, wajib): `true` bila bisa dibayar berkali-kali.
  Contoh: `false`
- `max_uses` (integer atau null, wajib): Batas jumlah pembayaran. `null` berarti tanpa batas atau link sekali bayar.
- `paid_count` (integer, wajib): Jumlah pembayaran lunas.
  Contoh: `0`
- `status` (string · enum, wajib): Status link: bisa dibayar, selesai, kedaluwarsa, atau dinonaktifkan.
  Contoh: `active`
  Nilai yang diizinkan:
  - `active`: Bisa dibayar.
  - `completed`: Sudah dibayar sampai batasnya.
  - `expired`: Masa berlaku habis.
  - `disabled`: Dinonaktifkan di Dashboard.
- `expires_at` (string atau null, wajib): Batas berlaku. `null` untuk link berkali-kali bayar.
  Contoh: `2026-11-28T03:00:00.000Z`
- `created_at` (string, wajib): Waktu link dibuat.
  Contoh: `2026-11-27T03:00:00.000Z`
- `sandbox` (boolean, wajib): `true` untuk link mode uji.
  Contoh: `true`

## Contoh request

```shell
curl -X POST https://api.coolpay.id/v1/payment-links \
  -H "Authorization: Bearer cp_test_sk_..." \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: link-0415-1" \
  -d '{
    "title": "Kue lapis legit 2 loyang",
    "note": "Diambil di toko, Jl. Melati 12.",
    "amount": 350000
  }'
```

## Contoh response

**201 Link sekali bayar dibuat**

```json
{
  "id": "0193a1b2-7c3d-7e4f-8a5b-6c7d8e9f0b02",
  "code": "rk-4h8q2w",
  "url": "https://coolpay.id/pay/rk-4h8q2w",
  "title": "Kue lapis legit 2 loyang",
  "note": "Diambil di toko, Jl. Melati 12.",
  "amount": 350000,
  "reusable": false,
  "max_uses": null,
  "paid_count": 0,
  "status": "active",
  "expires_at": "2026-11-28T03:00:00.000Z",
  "created_at": "2026-11-27T03:00:00.000Z",
  "sandbox": true
}
```

**201 Link berkali-kali bayar**

```json
{
  "id": "0193a1b2-7c3d-7e4f-8a5b-6c7d8e9f0b03",
  "code": "rk-9m3x5t",
  "url": "https://coolpay.id/pay/rk-9m3x5t",
  "title": "Kue lapis legit 1 loyang",
  "note": null,
  "amount": 150000,
  "reusable": true,
  "max_uses": 20,
  "paid_count": 0,
  "status": "active",
  "expires_at": null,
  "created_at": "2026-11-27T03:00:00.000Z",
  "sandbox": true
}
```

## Yang perlu diingat

- Tiap pembayaran link mengirim callback sendiri yang memuat `payment_link_id`.
- Pelanggan membayar persis `amount`. Biaya dipotong dari dana yang Anda terima.
- Edit atau nonaktifkan link di Dashboard › Link pembayaran.

## Detail link pembayaran

`GET https://api.coolpay.id/v1/payment-links/{id}`

Cek status link dan jumlah pembayarannya dengan `id` link.

### Request

#### Parameter path

- `id` (string, wajib): ID link dari response pembuatan link.
  Contoh: `0193a1b2-7c3d-7e4f-8a5b-6c7d8e9f0b01`

#### Header

- `Authorization` (string, wajib): API key Anda dengan skema `Bearer`.
  Contoh: `Bearer cp_test_sk_...`

### Response

#### 200 OK

Isinya sama dengan response Buat link di atas.


### Contoh request

```shell
curl https://api.coolpay.id/v1/payment-links/0193a1b2-7c3d-7e4f-8a5b-6c7d8e9f0b01 \
  -H "Authorization: Bearer cp_test_sk_..."
```

### Contoh response

**200 Berhasil**

```json
{
  "id": "0193a1b2-7c3d-7e4f-8a5b-6c7d8e9f0b01",
  "code": "rk-7k2m9p",
  "url": "https://coolpay.id/pay/rk-7k2m9p",
  "title": "Kue lapis legit 2 loyang",
  "note": "Diambil di toko, Jl. Melati 12.",
  "amount": 350000,
  "reusable": true,
  "max_uses": 20,
  "paid_count": 1,
  "status": "active",
  "expires_at": null,
  "created_at": "2026-11-24T08:00:00.000Z",
  "sandbox": true
}
```

Kalau request gagal, cek penyebabnya di [Kode error](https://coolpay.id/docs/error-codes.md).

Diperbarui 28 Desember 2026
