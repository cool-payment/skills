# Buat tagihan

`POST https://api.coolpay.id/v1/transactions`

Buat tagihan QRIS, virtual account (VA), atau gerai ritel dari server, lalu tampilkan cara bayarnya di halaman Anda.

## Request

### Header

- `Authorization` (string, wajib): API key Anda dengan skema `Bearer`.
  Contoh: `Bearer cp_test_sk_...`
- `Idempotency-Key` (string, opsional): Kunci unik per pesanan, maksimal 255 karakter. Kunci dan isi yang sama dalam 24 jam memberi hasil yang sama, kecuali setelah `500` atau koneksi putus.
  Contoh: `order-0415-1`

### Body request

- `payment_type` (string · enum, opsional): `closed` (bawaan) untuk nominal tetap, `open` untuk VA yang dibayar berkali-kali dengan nominal pilihan pelanggan. Dengan API key live, `open` hanya untuk VA yang `payment_types`-nya memuat `open`.
  Contoh: `closed`
  Nilai yang diizinkan:
  - `closed`: Nominal ditentukan merchant dan kode bayar hanya bisa dipakai sekali.
  - `open`: Kode pembayaran terbuka: pelanggan menentukan nominal dan kode bayar dipakai berkali-kali sampai ditutup, atau satu pembayaran ke kode itu.
- `method` (string, wajib): Kode metode, misalnya `qris` atau `va_bca`. E-wallet belum didukung.
  Contoh: `va_bca`
- `merchant_ref` (string, wajib): Nomor pesanan Anda, maksimal 64 karakter.
  Contoh: `INV-0415`
- `amount` (integer, opsional): Wajib untuk `closed`, jangan dikirim untuk `open`. Bawaan minimal Rp 10.000, maksimal Rp 100.000.000. Gerai ritel maksimal Rp 2.500.000.
  Contoh: `150000`
- `customer` (object, opsional): Data pelanggan. Gerai ritel wajib mengisi `name` dan `email`.
  - `name` (string, opsional): Nama, maksimal 100 karakter.
  - `email` (string, opsional): Email, maksimal 254 karakter.
  - `phone` (string, opsional): Nomor HP Indonesia, diawali `08`, `628`, atau `+628`.
- `description` (string, opsional): Keterangan pesanan, maksimal 120 karakter. Jangan dikirim untuk `open`.
- `expires_in` (integer, opsional): Batas bayar dalam detik, maksimal 86.400. Minimal 660 untuk VA, 960 untuk QRIS, 3.660 untuk gerai ritel. Bawaan 24 jam. Untuk `open` tanpa `expires_in`: di sandbox aktif sampai ditutup, dengan API key live 1 hari.
- `callback_url` (string, opsional): Alamat callback khusus untuk pembayaran ini, wajib HTTPS. Kosong berarti memakai URL callback akun. Jangan dikirim untuk `open`.

## Response

### 201 Created

Tagihan baru, menunggu pembayaran.

- `reference` (string, wajib): Referensi transaksi dari CoolPay. Proses pesanan sekali per `reference`.
  Contoh: `TEST-0042`
- `merchant_ref` (string atau null, wajib): Nomor pesanan Anda.
  Contoh: `INV-0412`
- `status` (string · enum, wajib): Status tagihan. Hanya `PAID` yang berarti lunas.
  Contoh: `PAID`
  Nilai yang diizinkan:
  - `PENDING`: Menunggu pembayaran. Untuk kode pembayaran terbuka: masih menerima pembayaran.
  - `PAID`: Lunas. Sama dengan `status` di callback.
  - `FAILED`: Pembayaran tidak berhasil. Sama dengan `status` di callback.
  - `EXPIRED`: Batas bayar lewat tanpa pembayaran, atau kode pembayaran terbuka lewat `expires_at`. Sama dengan `status` di callback.
  - `CANCELED`: Dibatalkan: pelanggan mengganti metode, atau kode pembayaran terbuka sudah ditutup.
- `amount` (integer atau null, wajib): Nilai pesanan. Cocokkan pesanan Anda dengan angka ini.
  Contoh: `150000`
- `fee` (integer atau null, wajib): Biaya, dipotong dari dana yang Anda terima.
  Contoh: `4000`
- `net_amount` (integer atau null, wajib): Jumlah yang Anda terima.
  Contoh: `146000`
- `expires_at` (string atau null, wajib): Batas bayar tagihan.
  Contoh: `2026-11-25T09:00:00.000Z`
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

Field lainnya ada di [Cek status tagihan](https://coolpay.id/docs/api-transaction-detail.md).

## Contoh request

```shell
curl -X POST https://api.coolpay.id/v1/transactions \
  -H "Authorization: Bearer cp_test_sk_..." \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: order-0415-1" \
  -d '{
    "method": "va_bca",
    "merchant_ref": "INV-0415",
    "amount": 150000,
    "customer": {
      "name": "Dewi Lestari",
      "email": "dewi@example.com",
      "phone": "081234567890"
    },
    "description": "Kue lapis legit",
    "expires_in": 3600
  }'
```

## Contoh response

**201 Tagihan VA dibuat**

```json
{
  "reference": "TEST-0045",
  "merchant_ref": "INV-0415",
  "payment_type": "closed",
  "method": "VA_BCA",
  "method_code": "va_bca",
  "status": "PENDING",
  "amount": 150000,
  "fee": 4000,
  "total_paid": 150000,
  "net_amount": 146000,
  "paid_at": null,
  "expires_at": "2026-11-27T04:00:00.000Z",
  "created_at": "2026-11-27T03:00:00.000Z",
  "sandbox": true,
  "payment_link_id": null,
  "payment_link_code": null,
  "checkout_session_id": null,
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

**201 Tagihan QRIS**

```json
{
  "reference": "TEST-0046",
  "merchant_ref": "INV-0416",
  "payment_type": "closed",
  "method": "QRIS",
  "method_code": "qris",
  "status": "PENDING",
  "amount": 254500,
  "fee": 2282,
  "total_paid": 254500,
  "net_amount": 252218,
  "paid_at": null,
  "expires_at": "2026-11-28T03:00:00.000Z",
  "created_at": "2026-11-27T03:00:00.000Z",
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
    "qr_string": "COOLPAY-SANDBOX-QR:0193a1b27c3d7e4f8a5b6c7d8e9f0a4e:254500",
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

**201 Kode pembayaran gerai ritel**

```json
{
  "reference": "TEST-0047",
  "merchant_ref": "INV-0417",
  "payment_type": "closed",
  "method": "RETAIL_ALFAMART",
  "method_code": "retail_alfamart",
  "status": "PENDING",
  "amount": 150000,
  "fee": 3000,
  "total_paid": 150000,
  "net_amount": 147000,
  "paid_at": null,
  "expires_at": "2026-11-28T03:00:00.000Z",
  "created_at": "2026-11-27T03:00:00.000Z",
  "sandbox": true,
  "payment_link_id": null,
  "payment_link_code": null,
  "checkout_session_id": null,
  "parent_reference": null,
  "paid_count": null,
  "paid_amount": null,
  "instructions": {
    "title": "Cara bayar Alfamart",
    "pay_code": "7101120398475619",
    "qr_string": null,
    "sections": [
      {
        "title": "Bayar di kasir Alfamart",
        "steps": [
          "Datang ke kasir Alfamart terdekat.",
          "Sampaikan bahwa Anda ingin membayar tagihan dengan kode pembayaran.",
          "Sebutkan atau tunjukkan kode pembayaran 7101120398475619.",
          "Bayar tunai sebesar Rp 150.000.",
          "Simpan struk dari kasir. Status di halaman ini berubah sendiri setelah pembayaran diterima."
        ]
      }
    ]
  }
}
```

**201 VA nominal bebas**

```json
{
  "reference": "TEST-OP-0005",
  "merchant_ref": "CUST-78",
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
  "created_at": "2026-11-27T03:00:00.000Z",
  "sandbox": true,
  "payment_link_id": null,
  "payment_link_code": null,
  "checkout_session_id": null,
  "parent_reference": null,
  "paid_count": 0,
  "paid_amount": 0,
  "instructions": {
    "title": "Cara bayar VA BCA",
    "pay_code": "8077951204873316",
    "qr_string": null,
    "sections": [
      {
        "title": "BCA mobile",
        "steps": [
          "Buka aplikasi BCA mobile lalu masuk.",
          "Pilih menu Transfer, lalu Virtual Account.",
          "Masukkan nomor 8077951204873316.",
          "Ketik jumlah yang ingin Anda bayar, periksa nama penerima, lalu lanjutkan.",
          "Masukkan PIN untuk menyelesaikan."
        ]
      },
      {
        "title": "ATM BCA",
        "steps": [
          "Masukkan kartu dan PIN.",
          "Pilih Transaksi Lainnya, lalu Transfer, lalu Virtual Account.",
          "Masukkan nomor 8077951204873316.",
          "Ketik jumlah yang ingin Anda bayar, periksa detail, lalu pilih Benar."
        ]
      },
      {
        "title": "Bank lain",
        "steps": [
          "Pilih Transfer antarbank di aplikasi atau ATM bank Anda.",
          "Pilih bank tujuan BCA.",
          "Masukkan nomor 8077951204873316 sebagai nomor rekening.",
          "Transfer sebesar jumlah yang ingin Anda bayar."
        ]
      }
    ]
  }
}
```

## Yang perlu diingat

- Tampilkan `pay_code` untuk VA dan gerai ritel, atau buat gambar QR dari `qr_string` untuk QRIS.
- Status akhir dikirim lewat [callback](https://coolpay.id/docs/callback.md). Tidak ada callback saat tagihan dibuat.
- Pelanggan membayar persis `amount`. Biaya dipotong dari dana yang Anda terima.
- Kalau mendapat `500` atau koneksi putus, cari `merchant_ref` di [Riwayat transaksi](https://coolpay.id/docs/api-transaction-list.md) sebelum mengulang: kunci yang sama bisa membuat tagihan baru.
- Tagihan tidak bisa diubah atau dibatalkan lewat API ini.

Kalau request gagal, cek penyebabnya di [Kode error](https://coolpay.id/docs/error-codes.md).

Diperbarui 28 Desember 2026
