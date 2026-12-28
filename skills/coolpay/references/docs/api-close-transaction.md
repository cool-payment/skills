# Tutup VA nominal bebas

`POST https://api.coolpay.id/v1/transactions/{reference}/close`

Tutup nomor VA yang sudah tidak dipakai. Untuk nomor VA live, bank masih bisa menerima transfer sampai batas waktunya.

## Request

### Parameter path

- `reference` (string, wajib): Referensi VA nominal bebas, bukan nomor pesanan Anda.
  Contoh: `TEST-0042`

### Header

- `Authorization` (string, wajib): API key Anda dengan skema `Bearer`.
  Contoh: `Bearer cp_test_sk_...`
- `Idempotency-Key` (string, opsional): Kunci unik, maksimal 255 karakter. Kiriman ulang dalam 24 jam mendapat jawaban yang sama.
  Contoh: `close-cust-79-1`

## Response

### 200 OK

Nomor VA yang sudah ditutup.

- `reference` (string, wajib): Referensi VA nominal bebas.
  Contoh: `TEST-0042`
- `merchant_ref` (string atau null, wajib): Pengenal pelanggan atau tagihan Anda.
  Contoh: `INV-0412`
- `status` (string · enum, wajib): Menjadi `CANCELED`.
  Contoh: `PAID`
  Nilai yang diizinkan:
  - `PENDING`: Menunggu pembayaran. Untuk kode pembayaran terbuka: masih menerima pembayaran.
  - `PAID`: Lunas. Sama dengan `status` di callback.
  - `FAILED`: Pembayaran tidak berhasil. Sama dengan `status` di callback.
  - `EXPIRED`: Batas bayar lewat tanpa pembayaran, atau kode pembayaran terbuka lewat `expires_at`. Sama dengan `status` di callback.
  - `CANCELED`: Dibatalkan: pelanggan mengganti metode, atau kode pembayaran terbuka sudah ditutup.
- `paid_count` (integer atau null, wajib): Jumlah pembayaran yang sudah masuk.
  Contoh: `1`
- `paid_amount` (integer atau null, wajib): Total pembayaran yang sudah masuk.
  Contoh: `150000`

Field lainnya ada di [Cek status tagihan](https://coolpay.id/docs/api-transaction-detail.md).

## Contoh request

```shell
curl -X POST https://api.coolpay.id/v1/transactions/TEST-OP-0002/close \
  -H "Authorization: Bearer cp_test_sk_..." \
  -H "Idempotency-Key: close-cust-79-1"
```

## Contoh response

**200 Kode ditutup**

```json
{
  "reference": "TEST-OP-0002",
  "merchant_ref": "CUST-79",
  "payment_type": "open",
  "method": "VA_BCA",
  "method_code": "va_bca",
  "status": "CANCELED",
  "amount": null,
  "fee": null,
  "total_paid": null,
  "net_amount": null,
  "paid_at": null,
  "expires_at": null,
  "created_at": "2026-11-26T03:00:00.000Z",
  "sandbox": true,
  "payment_link_id": null,
  "payment_link_code": null,
  "checkout_session_id": null,
  "parent_reference": null,
  "paid_count": 0,
  "paid_amount": 0,
  "instructions": null
}
```

## Yang perlu diingat

- Pembayaran yang sudah masuk tetap tercatat.
- Menutup nomor VA tidak mengirim callback.
- Khusus VA `open`. Tagihan `closed` berakhir sendiri saat `expires_at`.

Kalau request gagal, cek penyebabnya di [Kode error](https://coolpay.id/docs/error-codes.md).

Diperbarui 28 Desember 2026
