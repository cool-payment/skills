# Metode pembayaran

`GET https://api.coolpay.id/v1/payment-methods`

Lihat metode yang bisa dipakai akun Anda, lengkap dengan biaya dan batas nominal.

## Request

### Parameter query

- `include_unavailable` (string · enum, opsional): `true` untuk ikut menampilkan metode yang sedang tidak bisa dipakai.
  Contoh: `true`
  Nilai yang diizinkan:
  - `true`: Tambahkan metode yang sedang tidak bisa dipakai, dengan alasannya.
  - `false`: Hanya metode yang bisa dipakai sekarang (sama dengan tidak dikirim).
- `group` (string · enum, opsional): Saring menurut kelompok metode. Kosong berarti semua.
  Contoh: `va`
  Nilai yang diizinkan:
  - `qris`: QRIS.
  - `va`: Virtual account.
  - `ewallet`: E-wallet.
  - `retail`: Gerai ritel.

### Header

- `Authorization` (string, wajib): API key Anda dengan skema `Bearer`.
  Contoh: `Bearer cp_test_sk_...`

## Response

### 200 OK

Daftar metode menurut urutan di Metode bayar.

- `sandbox` (boolean, wajib): `true` bila memakai API key sandbox.
  Contoh: `true`
- `items` (array · object, wajib): Daftar metode.
  - `code` (string, wajib): Kode metode, dipakai saat membuat sesi atau transaksi.
    Contoh: `va_bca`
  - `name` (string, wajib): Nama untuk ditampilkan.
    Contoh: `BCA Virtual Account`
  - `group` (string · enum, wajib): Kelompok metode.
    Contoh: `va`
    Nilai yang diizinkan:
    - `qris`: QRIS.
    - `va`: Virtual account.
    - `ewallet`: E-wallet.
    - `retail`: Gerai ritel.
  - `group_name` (string, wajib): Nama kelompok untuk ditampilkan.
    Contoh: `Virtual account`
  - `icon_url` (string atau null, wajib): Selalu `null` untuk saat ini.
  - `available` (boolean, wajib): `true` bila bisa dipakai sekarang.
    Contoh: `true`
  - `unavailable_reason` (string · enum atau null, wajib): Alasan tidak tersedia: Anda matikan, pemeliharaan, atau gangguan.
    Nilai yang diizinkan:
    - `disabled_by_merchant`: Anda matikan di Channel pembayaran.
    - `maintenance`: Sedang pemeliharaan.
    - `disrupted`: Sedang terganggu.
  - `fee` (object, wajib): Tarif untuk akun Anda.
    - `flat` (integer, wajib): Biaya tetap per transaksi.
      Contoh: `4000`
    - `percent_bps` (integer, wajib): Biaya persen dalam basis poin. 70 berarti 0,7%.
      Contoh: `0`
  - `min_amount` (integer, wajib): Nominal terkecil.
    Contoh: `10000`
  - `max_amount` (integer, wajib): Nominal terbesar.
    Contoh: `100000000`
  - `payment_types` (array · string · enum, wajib): Jenis pembayaran yang didukung lewat [Buat tagihan](https://coolpay.id/docs/api-create-transaction.md). Kosong untuk e-wallet.
    Contoh: `["closed"]`
    Nilai yang diizinkan:
    - `closed`: Nominal ditentukan merchant dan kode bayar hanya bisa dipakai sekali.
    - `open`: Kode pembayaran terbuka: pelanggan menentukan nominal dan kode bayar dipakai berkali-kali sampai ditutup, atau satu pembayaran ke kode itu.
  - `expires_in` (object atau null, wajib): Rentang batas bayar dalam detik.
    - `min` (integer, wajib): Paling pendek.
      Contoh: `660`
    - `max` (integer, wajib): Paling panjang.
      Contoh: `86400`
    - `default` (integer, wajib): Bawaan.
      Contoh: `86400`

## Contoh request

```shell
curl -G https://api.coolpay.id/v1/payment-methods \
  -H "Authorization: Bearer cp_test_sk_..." \
  --data-urlencode "include_unavailable=true" \
  --data-urlencode "group=va"
```

## Contoh response

**200 Berhasil**

```json
{
  "sandbox": true,
  "items": [
    {
      "code": "va_bca",
      "name": "BCA Virtual Account",
      "group": "va",
      "group_name": "Virtual account",
      "icon_url": null,
      "available": true,
      "unavailable_reason": null,
      "fee": {
        "flat": 4000,
        "percent_bps": 0
      },
      "min_amount": 10000,
      "max_amount": 100000000,
      "payment_types": [
        "closed",
        "open"
      ],
      "expires_in": {
        "min": 660,
        "max": 86400,
        "default": 86400
      }
    },
    {
      "code": "va_mandiri",
      "name": "Mandiri Virtual Account",
      "group": "va",
      "group_name": "Virtual account",
      "icon_url": null,
      "available": true,
      "unavailable_reason": null,
      "fee": {
        "flat": 4000,
        "percent_bps": 0
      },
      "min_amount": 10000,
      "max_amount": 100000000,
      "payment_types": [
        "closed",
        "open"
      ],
      "expires_in": {
        "min": 660,
        "max": 86400,
        "default": 86400
      }
    },
    {
      "code": "va_bni",
      "name": "BNI Virtual Account",
      "group": "va",
      "group_name": "Virtual account",
      "icon_url": null,
      "available": false,
      "unavailable_reason": "disabled_by_merchant",
      "fee": {
        "flat": 4000,
        "percent_bps": 0
      },
      "min_amount": 10000,
      "max_amount": 100000000,
      "payment_types": [
        "closed",
        "open"
      ],
      "expires_in": {
        "min": 660,
        "max": 86400,
        "default": 86400
      }
    },
    {
      "code": "va_bri",
      "name": "BRI Virtual Account",
      "group": "va",
      "group_name": "Virtual account",
      "icon_url": null,
      "available": true,
      "unavailable_reason": null,
      "fee": {
        "flat": 4000,
        "percent_bps": 0
      },
      "min_amount": 10000,
      "max_amount": 100000000,
      "payment_types": [
        "closed",
        "open"
      ],
      "expires_in": {
        "min": 660,
        "max": 86400,
        "default": 86400
      }
    },
    {
      "code": "va_permata",
      "name": "Permata Virtual Account",
      "group": "va",
      "group_name": "Virtual account",
      "icon_url": null,
      "available": true,
      "unavailable_reason": null,
      "fee": {
        "flat": 4000,
        "percent_bps": 0
      },
      "min_amount": 10000,
      "max_amount": 100000000,
      "payment_types": [
        "closed",
        "open"
      ],
      "expires_in": {
        "min": 660,
        "max": 86400,
        "default": 86400
      }
    },
    {
      "code": "va_cimb",
      "name": "CIMB Niaga Virtual Account",
      "group": "va",
      "group_name": "Virtual account",
      "icon_url": null,
      "available": true,
      "unavailable_reason": null,
      "fee": {
        "flat": 4000,
        "percent_bps": 0
      },
      "min_amount": 10000,
      "max_amount": 100000000,
      "payment_types": [
        "closed",
        "open"
      ],
      "expires_in": {
        "min": 660,
        "max": 86400,
        "default": 86400
      }
    },
    {
      "code": "va_bss",
      "name": "Bank Sahabat Sampoerna Virtual Account",
      "group": "va",
      "group_name": "Virtual account",
      "icon_url": null,
      "available": true,
      "unavailable_reason": null,
      "fee": {
        "flat": 4000,
        "percent_bps": 0
      },
      "min_amount": 10000,
      "max_amount": 100000000,
      "payment_types": [
        "closed",
        "open"
      ],
      "expires_in": {
        "min": 660,
        "max": 86400,
        "default": 86400
      }
    },
    {
      "code": "va_sinarmas",
      "name": "Sinarmas Virtual Account",
      "group": "va",
      "group_name": "Virtual account",
      "icon_url": null,
      "available": true,
      "unavailable_reason": null,
      "fee": {
        "flat": 4000,
        "percent_bps": 0
      },
      "min_amount": 10000,
      "max_amount": 100000000,
      "payment_types": [
        "closed",
        "open"
      ],
      "expires_in": {
        "min": 660,
        "max": 86400,
        "default": 86400
      }
    }
  ]
}
```

## Yang perlu diingat

- Pakai `available` untuk menentukan metode yang ditampilkan ke pelanggan.
- Simpan hasilnya di cache beberapa menit. Batas 500 request per menit per API key.
- Hitung biaya per nominal di [Hitung biaya](https://coolpay.id/docs/api-fee-calculator.md).
- Pakai Postman? Impor file OpenAPI dari `GET /v1/openapi.json`. Tidak perlu API key.

Kalau request gagal, cek penyebabnya di [Kode error](https://coolpay.id/docs/error-codes.md).

Diperbarui 28 Desember 2026
