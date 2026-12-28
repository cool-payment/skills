# Hitung biaya

`GET https://api.coolpay.id/v1/payment-methods/fees`

Lihat estimasi biaya dan dana yang Anda terima untuk satu nominal.

## Request

### Parameter query

- `amount` (integer, wajib): Total pesanan, bawaan minimal Rp 10.000 dan maksimal Rp 100.000.000.
  Contoh: `150000`
- `method` (string, opsional): Kode metode, misalnya `va_bca`. Kosong berarti semua metode.
  Contoh: `va_bca`

### Header

- `Authorization` (string, wajib): API key Anda dengan skema `Bearer`.
  Contoh: `Bearer cp_test_sk_...`

## Response

### 200 OK

Estimasi per metode.

- `amount` (integer, wajib): Nominal yang dihitung.
  Contoh: `150000`
- `items` (array · object, wajib): Satu hasil per metode.
  - `method_code` (string, wajib): Kode metode.
    Contoh: `va_bca`
  - `fee` (integer, wajib): Biaya yang dipotong dari dana Anda.
    Contoh: `4000`
  - `total_paid` (integer, wajib): Jumlah yang dibayar pelanggan.
    Contoh: `150000`
  - `net_amount` (integer, wajib): Jumlah yang Anda terima.
    Contoh: `146000`

## Contoh request

```shell
curl -G https://api.coolpay.id/v1/payment-methods/fees \
  -H "Authorization: Bearer cp_test_sk_..." \
  --data-urlencode "amount=150000" \
  --data-urlencode "method=va_bca"
```

## Contoh response

**200 Berhasil**

```json
{
  "amount": 150000,
  "items": [
    {
      "method_code": "va_bca",
      "fee": 4000,
      "total_paid": 150000,
      "net_amount": 146000
    }
  ]
}
```

## Yang perlu diingat

- `net_amount` = `amount` − `fee`. Pelanggan tetap membayar persis `amount`.
- Biaya persen dibulatkan ke rupiah bulat, lalu ditambah biaya tetap. Contoh: Rp 254.500 dengan tarif 0,7% + Rp 500 menjadi Rp 1.782 + Rp 500 = Rp 2.282.
- Hasil ini estimasi. Biaya final tercatat saat transaksi dibuat.

Kalau request gagal, cek penyebabnya di [Kode error](https://coolpay.id/docs/error-codes.md).

Diperbarui 28 Desember 2026
