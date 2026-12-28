# Cek status sesi bayar

`GET https://api.coolpay.id/v1/checkout/sessions/{id}`

Cek apakah pelanggan sudah membayar, dengan `id` sesi yang Anda simpan.

## Request

### Parameter path

- `id` (string, wajib): ID sesi, bukan `token`.
  Contoh: `0193a1b2-7c3d-7e4f-8a5b-6c7d8e9f0a1b`

### Header

- `Authorization` (string, wajib): API key Anda dengan skema `Bearer`.
  Contoh: `Bearer cp_test_sk_...`

## Response

### 200 OK

Status sesi dan tagihannya.

- `id` (string, wajib): ID sesi.
  Contoh: `0193a1b2-7c3d-7e4f-8a5b-6c7d8e9f0a1b`
- `status` (string · enum, wajib): Status sesi.
  Contoh: `completed`
- `mode` (string · enum, wajib): `sandbox` atau `live`.
  Contoh: `sandbox`
  Nilai yang diizinkan:
  - `sandbox`: Mode uji: dibuat dengan API key `cp_test_sk_`, tanpa uang sungguhan.
  - `live`: Mode live: dibuat dengan API key `cp_live_sk_`, setelah mode live dibuka untuk akun Anda.
- `merchant_ref` (string, wajib): Nomor pesanan Anda.
  Contoh: `INV-0412`
- `amount` (integer, wajib): Nilai pesanan.
  Contoh: `150000`
- `expires_at` (string, wajib): Batas waktu sesi.
  Contoh: `2026-11-25T09:00:00.000Z`
- `created_at` (string, wajib): Waktu sesi dibuat.
  Contoh: `2026-11-24T09:00:00.000Z`
- `payment` (object atau null, wajib): Tagihan sesi ini. Isinya sama dengan [Cek status tagihan](https://coolpay.id/docs/api-transaction-detail.md). `null` bila pelanggan belum memilih metode.

**Arti status**

| Status sesi | Artinya |
| --- | --- |
| `open` | Belum dibayar. Pelanggan masih bisa memilih metode. |
| `completed` | Sudah dibayar. Cocokkan `merchant_ref` dan `amount`, lalu proses pesanan. |
| `expired` | Waktu habis, tetapi belum final. Pembayaran terlambat bisa mengubahnya menjadi `completed`. |

## Contoh request

```shell
curl https://api.coolpay.id/v1/checkout/sessions/0193a1b2-7c3d-7e4f-8a5b-6c7d8e9f0a1b \
  -H "Authorization: Bearer cp_test_sk_..."
```

## Contoh response

**200 Sesi sudah dibayar**

```json
{
  "id": "0193a1b2-7c3d-7e4f-8a5b-6c7d8e9f0a1b",
  "status": "completed",
  "mode": "sandbox",
  "merchant_ref": "INV-0412",
  "amount": 150000,
  "expires_at": "2026-11-25T09:00:00.000Z",
  "created_at": "2026-11-24T09:00:00.000Z",
  "payment": {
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
    "paid_amount": null,
    "instructions": null
  }
}
```

**200 Tagihan VA menunggu pembayaran**

```json
{
  "id": "0193a1b2-7c3d-7e4f-8a5b-6c7d8e9f0a2c",
  "status": "open",
  "mode": "sandbox",
  "merchant_ref": "INV-0413",
  "amount": 150000,
  "expires_at": "2026-11-25T09:00:00.000Z",
  "created_at": "2026-11-24T09:00:00.000Z",
  "payment": {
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
    "paid_amount": null,
    "instructions": {
      "title": "Cara bayar VA BCA",
      "pay_code": "8077452918307461",
      "qr_string": null,
      "sections": [
        {
          "title": "BCA mobile",
          "steps": [
            "Buka aplikasi BCA mobile lalu masuk.",
            "Pilih menu Transfer, lalu Virtual Account.",
            "Masukkan nomor 8077452918307461.",
            "Periksa nama penerima dan jumlah Rp 150.000, lalu lanjutkan.",
            "Masukkan PIN untuk menyelesaikan."
          ]
        },
        {
          "title": "ATM BCA",
          "steps": [
            "Masukkan kartu dan PIN.",
            "Pilih Transaksi Lainnya, lalu Transfer, lalu Virtual Account.",
            "Masukkan nomor 8077452918307461.",
            "Periksa detail, lalu pilih Benar."
          ]
        },
        {
          "title": "Bank lain",
          "steps": [
            "Pilih Transfer antarbank di aplikasi atau ATM bank Anda.",
            "Pilih bank tujuan BCA.",
            "Masukkan nomor 8077452918307461 sebagai nomor rekening.",
            "Transfer persis Rp 150.000."
          ]
        }
      ]
    }
  }
}
```

## Yang perlu diingat

- Andalkan [callback](https://coolpay.id/docs/callback.md). Kalau perlu cek manual, beri jeda minimal 10 detik untuk sesi yang sama.
- Pakai API key dengan mode yang sama saat sesi dibuat.
- Batas 500 request per menit per API key.

Kalau request gagal, cek penyebabnya di [Kode error](https://coolpay.id/docs/error-codes.md).

Diperbarui 28 Desember 2026
