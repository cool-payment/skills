# Riwayat transaksi

`GET https://api.coolpay.id/v1/transactions`

Cari transaksi dari yang terbaru. Cocok untuk rekonsiliasi harian.

## Request

### Parameter query

- `limit` (integer, opsional): Jumlah per halaman, 1 sampai 100. Bawaan 20.
  Contoh: `20`
- `cursor` (string, opsional): Isi dengan `next_cursor` untuk halaman berikutnya.
  Contoh: `MS4xNzk1Nzc...`
- `status` (string · enum, opsional): Saring menurut status.
  Contoh: `PAID`
  Nilai yang diizinkan:
  - `PENDING`: Menunggu pembayaran. Untuk kode pembayaran terbuka: masih menerima pembayaran.
  - `PAID`: Lunas. Sama dengan `status` di callback.
  - `FAILED`: Pembayaran tidak berhasil. Sama dengan `status` di callback.
  - `EXPIRED`: Batas bayar lewat tanpa pembayaran, atau kode pembayaran terbuka lewat `expires_at`. Sama dengan `status` di callback.
  - `CANCELED`: Dibatalkan: pelanggan mengganti metode, atau kode pembayaran terbuka sudah ditutup.
- `method` (string, opsional): Saring menurut kode metode, misalnya `va_bca`.
  Contoh: `va_bca`
- `merchant_ref` (string, opsional): Saring menurut nomor pesanan, harus persis sama.
  Contoh: `INV-0412`
- `created_from` (string, opsional): Awal rentang waktu, ISO 8601 dengan zona waktu.
  Contoh: `2026-11-01T00:00:00+07:00`
- `created_to` (string, opsional): Akhir rentang waktu, tidak termasuk. Rentang maksimal 31 hari.
  Contoh: `2026-12-01T00:00:00+07:00`

### Header

- `Authorization` (string, wajib): API key Anda dengan skema `Bearer`.
  Contoh: `Bearer cp_test_sk_...`

## Response

### 200 OK

Satu halaman transaksi.

- `data` (array · object, wajib): Daftar transaksi. Isinya sama dengan [Cek status tagihan](https://coolpay.id/docs/api-transaction-detail.md), tanpa `instructions`.
- `has_more` (boolean, wajib): `true` bila masih ada halaman berikutnya.
  Contoh: `false`
- `next_cursor` (string atau null, wajib): Kirim sebagai `cursor` untuk halaman berikutnya.

## Contoh request

```shell
curl -G https://api.coolpay.id/v1/transactions \
  -H "Authorization: Bearer cp_test_sk_..." \
  --data-urlencode "created_from=2026-11-24T00:00:00.000Z" \
  --data-urlencode "created_to=2026-11-25T00:00:00.000Z"
```

## Contoh response

**200 Berhasil**

```json
{
  "data": [
    {
      "reference": "TEST-0044",
      "merchant_ref": "INV-0414",
      "payment_type": "closed",
      "method": "QRIS",
      "method_code": "qris",
      "status": "PENDING",
      "amount": 254500,
      "fee": 2282,
      "total_paid": 254500,
      "net_amount": 252218,
      "paid_at": null,
      "expires_at": "2026-11-25T09:00:00.000Z",
      "created_at": "2026-11-24T09:05:00.000Z",
      "sandbox": true,
      "payment_link_id": null,
      "payment_link_code": null,
      "checkout_session_id": null,
      "parent_reference": null,
      "paid_count": null,
      "paid_amount": null
    },
    {
      "reference": "TEST-0043",
      "merchant_ref": "INV-0413",
      "payment_type": "closed",
      "method": "VA_BCA",
      "method_code": "va_bca",
      "status": "PENDING",
      "amount": 150000,
      "fee": 4000,
      "total_paid": 150000,
      "net_amount": 146000,
      "paid_at": null,
      "expires_at": "2026-11-25T09:00:00.000Z",
      "created_at": "2026-11-24T09:05:00.000Z",
      "sandbox": true,
      "payment_link_id": null,
      "payment_link_code": null,
      "checkout_session_id": "0193a1b2-7c3d-7e4f-8a5b-6c7d8e9f0a2c",
      "parent_reference": null,
      "paid_count": null,
      "paid_amount": null
    },
    {
      "reference": "TEST-0042",
      "merchant_ref": "INV-0412",
      "payment_type": "closed",
      "method": "VA_BCA",
      "method_code": "va_bca",
      "status": "PAID",
      "amount": 150000,
      "fee": 4000,
      "total_paid": 150000,
      "net_amount": 146000,
      "paid_at": "2026-11-24T09:12:30.000Z",
      "expires_at": "2026-11-25T09:00:00.000Z",
      "created_at": "2026-11-24T09:05:00.000Z",
      "sandbox": true,
      "payment_link_id": null,
      "payment_link_code": null,
      "checkout_session_id": "0193a1b2-7c3d-7e4f-8a5b-6c7d8e9f0a1b",
      "parent_reference": null,
      "paid_count": null,
      "paid_amount": null
    },
    {
      "reference": "TEST-0041",
      "merchant_ref": "rk-7k2m9p",
      "payment_type": "closed",
      "method": "VA_BCA",
      "method_code": "va_bca",
      "status": "PAID",
      "amount": 350000,
      "fee": 4000,
      "total_paid": 350000,
      "net_amount": 346000,
      "paid_at": "2026-11-24T08:41:10.000Z",
      "expires_at": "2026-11-24T09:00:00.000Z",
      "created_at": "2026-11-24T08:30:00.000Z",
      "sandbox": true,
      "payment_link_id": "0193a1b2-7c3d-7e4f-8a5b-6c7d8e9f0b01",
      "payment_link_code": "rk-7k2m9p",
      "checkout_session_id": null,
      "parent_reference": null,
      "paid_count": null,
      "paid_amount": null
    }
  ],
  "has_more": false,
  "next_cursor": null
}
```

**200 Halaman pertama**

```json
{
  "data": [
    {
      "reference": "TEST-0044",
      "merchant_ref": "INV-0414",
      "payment_type": "closed",
      "method": "QRIS",
      "method_code": "qris",
      "status": "PENDING",
      "amount": 254500,
      "fee": 2282,
      "total_paid": 254500,
      "net_amount": 252218,
      "paid_at": null,
      "expires_at": "2026-11-25T09:00:00.000Z",
      "created_at": "2026-11-24T09:05:00.000Z",
      "sandbox": true,
      "payment_link_id": null,
      "payment_link_code": null,
      "checkout_session_id": null,
      "parent_reference": null,
      "paid_count": null,
      "paid_amount": null
    },
    {
      "reference": "TEST-0043",
      "merchant_ref": "INV-0413",
      "payment_type": "closed",
      "method": "VA_BCA",
      "method_code": "va_bca",
      "status": "PENDING",
      "amount": 150000,
      "fee": 4000,
      "total_paid": 150000,
      "net_amount": 146000,
      "paid_at": null,
      "expires_at": "2026-11-25T09:00:00.000Z",
      "created_at": "2026-11-24T09:05:00.000Z",
      "sandbox": true,
      "payment_link_id": null,
      "payment_link_code": null,
      "checkout_session_id": "0193a1b2-7c3d-7e4f-8a5b-6c7d8e9f0a2c",
      "parent_reference": null,
      "paid_count": null,
      "paid_amount": null
    }
  ],
  "has_more": true,
  "next_cursor": "MS4xNzk1NTExMTAwMDAwMDAwXzAxOTNhMWIyLTdjM2QtN2U0Zi04YTViLTZjN2Q4ZTlmMGM0My4xNzk1NDc4NDAwMDAwLjE3OTU1NjQ4MDAwMDAuMWVkN2VjZDlmOTBiZjZlMw"
}
```

**200 Halaman berikutnya**

```json
{
  "data": [
    {
      "reference": "TEST-0042",
      "merchant_ref": "INV-0412",
      "payment_type": "closed",
      "method": "VA_BCA",
      "method_code": "va_bca",
      "status": "PAID",
      "amount": 150000,
      "fee": 4000,
      "total_paid": 150000,
      "net_amount": 146000,
      "paid_at": "2026-11-24T09:12:30.000Z",
      "expires_at": "2026-11-25T09:00:00.000Z",
      "created_at": "2026-11-24T09:05:00.000Z",
      "sandbox": true,
      "payment_link_id": null,
      "payment_link_code": null,
      "checkout_session_id": "0193a1b2-7c3d-7e4f-8a5b-6c7d8e9f0a1b",
      "parent_reference": null,
      "paid_count": null,
      "paid_amount": null
    },
    {
      "reference": "TEST-0041",
      "merchant_ref": "rk-7k2m9p",
      "payment_type": "closed",
      "method": "VA_BCA",
      "method_code": "va_bca",
      "status": "PAID",
      "amount": 350000,
      "fee": 4000,
      "total_paid": 350000,
      "net_amount": 346000,
      "paid_at": "2026-11-24T08:41:10.000Z",
      "expires_at": "2026-11-24T09:00:00.000Z",
      "created_at": "2026-11-24T08:30:00.000Z",
      "sandbox": true,
      "payment_link_id": "0193a1b2-7c3d-7e4f-8a5b-6c7d8e9f0b01",
      "payment_link_code": "rk-7k2m9p",
      "checkout_session_id": null,
      "parent_reference": null,
      "paid_count": null,
      "paid_amount": null
    }
  ],
  "has_more": false,
  "next_cursor": null
}
```

## Yang perlu diingat

- Tanpa tanggal, yang dibaca adalah 31 hari terakhir.
- Selama `has_more` bernilai `true`, kirim `next_cursor` dengan filter yang sama.
- VA nominal bebas tidak ada di daftar ini. Yang tampil adalah tiap pembayarannya.

Kalau request gagal, cek penyebabnya di [Kode error](https://coolpay.id/docs/error-codes.md).

Diperbarui 28 Desember 2026
