# Cek status tagihan

`GET https://api.coolpay.id/v1/transactions/{reference}`

Cek status, nominal, dan biaya tagihan dengan `reference`.

## Request

### Parameter path

- `reference` (string, wajib): Referensi transaksi dari CoolPay, bukan nomor pesanan Anda.
  Contoh: `TEST-0042`

### Header

- `Authorization` (string, wajib): API key Anda dengan skema `Bearer`.
  Contoh: `Bearer cp_test_sk_...`

## Response

### 200 OK

Satu tagihan.

- `reference` (string, wajib): Referensi transaksi dari CoolPay. Proses pesanan sekali per `reference`.
  Contoh: `TEST-0042`
- `merchant_ref` (string atau null, wajib): Nomor pesanan Anda.
  Contoh: `INV-0412`
- `payment_type` (string · enum, wajib): Nominal tetap sekali bayar (`closed`), atau nominal bebas berkali-kali (`open`).
  Contoh: `closed`
  Nilai yang diizinkan:
  - `closed`: Nominal ditentukan merchant dan kode bayar hanya bisa dipakai sekali.
  - `open`: Kode pembayaran terbuka: pelanggan menentukan nominal dan kode bayar dipakai berkali-kali sampai ditutup, atau satu pembayaran ke kode itu.
- `method` (string, wajib): Kode metode huruf besar, sama dengan di callback.
  Contoh: `VA_BCA`
- `method_code` (string, wajib): Kode metode huruf kecil, sama dengan di daftar metode.
  Contoh: `va_bca`
- `status` (string · enum, wajib): Status tagihan. Hanya `PAID` yang berarti lunas.
  Contoh: `PAID`
- `amount` (integer atau null, wajib): Nilai pesanan. Cocokkan pesanan Anda dengan angka ini.
  Contoh: `150000`
- `fee` (integer atau null, wajib): Biaya, dipotong dari dana yang Anda terima.
  Contoh: `4000`
- `total_paid` (integer atau null, wajib): Jumlah yang dibayar pelanggan.
  Contoh: `150000`
- `net_amount` (integer atau null, wajib): Jumlah yang Anda terima.
  Contoh: `146000`
- `paid_at` (string atau null, wajib): Waktu lunas. `null` selama belum lunas.
  Contoh: `2026-11-24T09:12:30.000Z`
- `expires_at` (string atau null, wajib): Batas bayar tagihan.
  Contoh: `2026-11-25T09:00:00.000Z`
- `created_at` (string, wajib): Waktu tagihan dibuat.
  Contoh: `2026-11-24T09:05:00.000Z`
- `sandbox` (boolean, wajib): `true` untuk tagihan mode uji.
  Contoh: `true`
- `payment_link_id` (string atau null, wajib): ID link pembayaran, bila dibayar lewat link.
  Contoh: `0193a1b2-7c3d-7e4f-8a5b-6c7d8e9f0b01`
- `payment_link_code` (string atau null, wajib): Kode link pembayaran, bila dibayar lewat link.
  Contoh: `rk-7k2m9p`
- `checkout_session_id` (string atau null, wajib): ID sesi checkout, bila dibayar lewat popup atau halaman bayar.
  Contoh: `0193a1b2-7c3d-7e4f-8a5b-6c7d8e9f0a1b`
- `parent_reference` (string atau null, wajib): Referensi VA nominal bebas tempat pembayaran ini masuk.
  Contoh: `TEST-OP-0001`
- `paid_count` (integer atau null, wajib): Jumlah pembayaran lunas. Khusus VA nominal bebas.
  Contoh: `1`
- `paid_amount` (integer atau null, wajib): Total pembayaran lunas. Khusus VA nominal bebas.
  Contoh: `150000`
- `instructions` (object atau null, wajib): Cara bayar untuk pelanggan. Terisi hanya saat `PENDING`.
  - `title` (string, wajib): Judul cara bayar.
    Contoh: `Cara bayar VA BCA`
  - `pay_code` (string atau null, wajib): Nomor VA atau kode bayar gerai ritel.
    Contoh: `8077452918307461`
  - `qr_string` (string atau null, wajib): Isi kode QRIS. Ubah menjadi gambar QR di halaman Anda.
    Contoh: `COOLPAY-SANDBOX-QR:0193a1b27c3d7e4f8a5b6c7d8e9f0a3d:254500`
  - `sections` (array · object, wajib): Langkah bayar per cara, misalnya aplikasi bank atau ATM.
    - `title` (string, wajib): Nama cara bayar.
      Contoh: `BCA mobile`
    - `steps` (array · string, wajib): Langkah berurutan untuk pelanggan.
      Contoh: `["Buka aplikasi BCA mobile lalu masuk.","Pilih menu Transfer, lalu Virtual Account."]`

**Arti status**

| Status | Artinya |
| --- | --- |
| `PENDING` | Menunggu pembayaran. |
| `PAID` | Lunas. Cocokkan `merchant_ref` dan `amount`, lalu proses pesanan. |
| `FAILED` | Pembayaran gagal. |
| `EXPIRED` | Batas bayar lewat, tetapi belum final. Pembayaran terlambat bisa mengubahnya menjadi `PAID`. |
| `CANCELED` | Pelanggan mengganti metode, atau VA nominal bebas sudah ditutup. |

## Contoh request

```shell
curl https://api.coolpay.id/v1/transactions/TEST-0042 \
  -H "Authorization: Bearer cp_test_sk_..."
```

## Contoh response

**200 Transaksi lunas**

```json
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
  "paid_amount": null,
  "instructions": null
}
```

**200 Tagihan VA menunggu pembayaran**

```json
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
```

**200 Tagihan QRIS menunggu pembayaran**

```json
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
  "paid_amount": null,
  "instructions": {
    "title": "Cara bayar QRIS",
    "pay_code": null,
    "qr_string": "COOLPAY-SANDBOX-QR:0193a1b27c3d7e4f8a5b6c7d8e9f0a3d:254500",
    "sections": [
      {
        "title": "Aplikasi bank atau e-wallet",
        "steps": [
          "Buka aplikasi bank atau e-wallet apa pun yang mendukung QRIS.",
          "Pilih menu Bayar atau Pindai QR, lalu pindai kode QRIS.",
          "Periksa nama penerima dan jumlah Rp 254.500, lalu lanjutkan.",
          "Masukkan PIN untuk menyelesaikan."
        ]
      }
    ]
  }
}
```

**200 VA nominal bebas**

```json
{
  "reference": "TEST-OP-0001",
  "merchant_ref": "CUST-77",
  "payment_type": "open",
  "method": "VA_BCA",
  "method_code": "va_bca",
  "status": "PENDING",
  "amount": null,
  "fee": null,
  "total_paid": null,
  "net_amount": null,
  "paid_at": null,
  "expires_at": null,
  "created_at": "2026-11-26T02:00:00.000Z",
  "sandbox": true,
  "payment_link_id": null,
  "payment_link_code": null,
  "checkout_session_id": null,
  "parent_reference": null,
  "paid_count": 1,
  "paid_amount": 150000,
  "instructions": {
    "title": "Cara bayar VA BCA",
    "pay_code": "8077938471625093",
    "qr_string": null,
    "sections": [
      {
        "title": "BCA mobile",
        "steps": [
          "Buka aplikasi BCA mobile lalu masuk.",
          "Pilih menu Transfer, lalu Virtual Account.",
          "Masukkan nomor 8077938471625093.",
          "Ketik jumlah yang ingin Anda bayar, periksa nama penerima, lalu lanjutkan.",
          "Masukkan PIN untuk menyelesaikan."
        ]
      },
      {
        "title": "ATM BCA",
        "steps": [
          "Masukkan kartu dan PIN.",
          "Pilih Transaksi Lainnya, lalu Transfer, lalu Virtual Account.",
          "Masukkan nomor 8077938471625093.",
          "Ketik jumlah yang ingin Anda bayar, periksa detail, lalu pilih Benar."
        ]
      },
      {
        "title": "Bank lain",
        "steps": [
          "Pilih Transfer antarbank di aplikasi atau ATM bank Anda.",
          "Pilih bank tujuan BCA.",
          "Masukkan nomor 8077938471625093 sebagai nomor rekening.",
          "Transfer sebesar jumlah yang ingin Anda bayar."
        ]
      }
    ]
  }
}
```

**200 Satu pembayaran ke VA nominal bebas**

```json
{
  "reference": "TEST-0047",
  "merchant_ref": "CUST-77",
  "payment_type": "open",
  "method": "VA_BCA",
  "method_code": "va_bca",
  "status": "PAID",
  "amount": 150000,
  "fee": 4000,
  "total_paid": 150000,
  "net_amount": 146000,
  "paid_at": "2026-11-26T02:10:00.000Z",
  "expires_at": "2026-11-27T02:10:00.000Z",
  "created_at": "2026-11-26T02:10:00.000Z",
  "sandbox": true,
  "payment_link_id": null,
  "payment_link_code": null,
  "checkout_session_id": null,
  "parent_reference": "TEST-OP-0001",
  "paid_count": null,
  "paid_amount": null,
  "instructions": null
}
```

## Yang perlu diingat

- Andalkan [callback](https://coolpay.id/docs/callback.md). Kalau perlu cek manual, beri jeda minimal 10 detik untuk transaksi yang sama.
- Pakai API key dengan mode yang sama saat transaksi dibuat.
- Cari lewat nomor pesanan di [Riwayat transaksi](https://coolpay.id/docs/api-transaction-list.md).
- Untuk VA nominal bebas, nominal dan biaya bernilai `null`. Lihat `paid_count` dan `paid_amount`.

Kalau request gagal, cek penyebabnya di [Kode error](https://coolpay.id/docs/error-codes.md).

Diperbarui 28 Desember 2026
