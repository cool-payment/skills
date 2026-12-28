# Kode error

Tangani error dari `errorCode`, lalu cek `details` untuk penyebabnya.

## Bentuk error

```json
{
  "errorCode": "validation",
  "message": "Request validation failed",
  "details": {
    "issues": [
      {
        "path": "amount",
        "message": "Must be at least 10000, the minimum payment amount"
      }
    ]
  }
}
```

Teks `message` ditujukan untuk developer dan bisa berubah, jadi jangan dipakai di logika aplikasi atau ditampilkan ke pelanggan.

## API key dan akun

**Error API key dan akun**

| HTTP | errorCode | Artinya | Yang dilakukan |
| --- | --- | --- | --- |
| 401 | `unauthorized` | API key hilang, salah, atau sudah dicabut. | Kirim API key yang aktif dengan `Bearer`. |
| 403 | `live_mode_unavailable` | Mode live belum dibuka, atau akun tidak aktif. | Pakai API key sandbox atau hubungi CoolPay. |
| 403 | `forbidden` | IP tidak diizinkan, atau akun ditangguhkan atau ditolak. | Tambahkan IP server, atau hubungi CoolPay. |
| 409 | `invalid_state` | Akun belum aktif untuk membuat link. | Selesaikan verifikasi usaha. |

## Isi request

**Error isi request**

| HTTP | errorCode | Artinya | Yang dilakukan |
| --- | --- | --- | --- |
| 400 | `bad_request` | JSON atau `Idempotency-Key` tidak valid. | Perbaiki body atau header. |
| 404 | `not_found` | URL salah, atau data tidak ditemukan di mode ini. Link yang dibuat di Dashboard juga tidak bisa dicek lewat API. | Cek URL, ID, dan mode API key. |
| 413 | `payload_too_large` | Body lebih dari 100 KB. | Kurangi isi request. |
| 422 | `validation` | Ada field yang salah atau tidak dikenal. | Perbaiki field di `details.issues`. |
| 422 | `validation` | `Idempotency-Key` sudah dipakai untuk isi request lain. | Pakai kunci baru. |
| 422 | `amount_mismatch` | `amount` tidak sama dengan total pesanan. | Hitung ulang total. |
| 422 | `callback_url_invalid`, `return_url_invalid` | Alamat tidak bisa dipakai. | Pakai alamat HTTPS publik. |

## Field yang sering salah

Semua baris ini membalas `422 validation`. Nama field-nya ada di `details.issues`.

**Daftar field yang sering salah**

| Halaman | Field | Penyebab |
| --- | --- | --- |
| [Buat tagihan](https://coolpay.id/docs/api-create-transaction.md) | `amount` | Di luar batas nominal metode, atau tidak lebih besar dari biayanya. |
| [Buat tagihan](https://coolpay.id/docs/api-create-transaction.md) | `expires_in` | Di luar rentang waktu metode. |
| [Buat tagihan](https://coolpay.id/docs/api-create-transaction.md) | `customer` | Gerai ritel wajib mengisi `name` dan `email`. |
| [Buat tagihan](https://coolpay.id/docs/api-create-transaction.md) | `amount`, `description`, `callback_url` | Ikut dikirim untuk VA nominal bebas. |
| [Buat sesi bayar](https://coolpay.id/docs/api-checkout-session.md) | `amount` | Di bawah minimal pembayaran. |
| [Buat sesi bayar](https://coolpay.id/docs/api-checkout-session.md) | `methods` | Kode metode tidak dikenal, atau tidak ada metode yang bisa dipakai. |
| [Link pembayaran](https://coolpay.id/docs/payment-link.md) | `amount` | Di luar batas nominal. |
| [Link pembayaran](https://coolpay.id/docs/payment-link.md) | `max_uses` | Diisi untuk link sekali bayar. |
| [Riwayat transaksi](https://coolpay.id/docs/api-transaction-list.md) | `created_from` | Lebih lambat dari `created_to`, atau rentangnya lebih dari 31 hari. |
| [Riwayat transaksi](https://coolpay.id/docs/api-transaction-list.md) | `cursor` | Diubah, atau dipakai dengan filter yang berbeda. |
| [Riwayat transaksi](https://coolpay.id/docs/api-transaction-list.md) | `limit` | Di luar 1 sampai 100. |
| [Hitung biaya](https://coolpay.id/docs/api-fee-calculator.md) | `amount` | Di bawah minimal pembayaran. |
| [Metode pembayaran](https://coolpay.id/docs/api-payment-methods.md) | `group` | Kelompok metode tidak dikenal. |

## Metode dan tagihan

**Error metode dan tagihan**

| HTTP | errorCode | Artinya | Yang dilakukan |
| --- | --- | --- | --- |
| 409 | `invalid_state` | VA nominal bebas tidak bisa ditutup. | Cek `details.reason`: sudah ditutup, kedaluwarsa, atau bukan VA nominal bebas. |
| 422 | `payment_method_unavailable` | Metode tidak bisa dipakai, atau tidak mendukung VA nominal bebas. | Pilih metode lain di [Metode pembayaran](https://coolpay.id/docs/api-payment-methods.md). |
| 422 | `pjp_rejected` | Tagihan ditolak dan tidak tersimpan. | Cek nominal dan data pelanggan. |
| 502, 503 | `pjp_unavailable` | Tagihan belum bisa dibuat dan tidak tersimpan. | Coba lagi dengan `Idempotency-Key` yang sama. |

## Gangguan layanan

**Error gangguan layanan**

| HTTP | errorCode | Artinya | Yang dilakukan |
| --- | --- | --- | --- |
| 409 | `conflict` | Request yang sama masih diproses. | Tunggu sesuai `Retry-After`. |
| 500 | `internal` | Error di CoolPay. | Untuk pembuatan tagihan, cek `merchant_ref` dulu sebelum mengulang. |
| 503 | `unavailable` | Layanan sibuk, atau rentang transaksi terlalu panjang. | Tunggu sebentar, atau persempit rentang. |

> **Dapat `500` atau koneksi putus saat membuat tagihan?** Tagihan mungkin sudah dibuat. Cari `merchant_ref` di Dashboard › Transaksi atau tunggu callback sebelum mengulang, supaya tidak ada tagihan ganda.

## Popup

Kode ini diterima `onError` di browser, bukan dari API.

**Kode onError**

| `code` | Artinya |
| --- | --- |
| `not_found` | Token tidak dikenal atau formatnya salah. |
| `checkout_session_closed` | Sesi sudah berakhir. `status` berisi `expired` atau `completed`. Setelah `expired`, pembayaran terlambat masih bisa masuk. |
| `load_failed` | Popup tidak siap tepat waktu, lalu ditutup. |

## Asisten AI (MCP)

Kalau koneksi ditolak:

**Error koneksi MCP server**

| HTTP | Yang perlu dilakukan |
| --- | --- |
| 400 | Kirim satu pesan per request. |
| 401 | Periksa API key sandbox di header `Authorization`. |
| 403 | Pakai API key sandbox, atau tambahkan alamat IP ke daftar. |
| 404 | Cocokkan alamat dengan `https://api.coolpay.id/mcp`. |
| 405 | Pilih transport Streamable HTTP. |

Kalau koneksi berhasil tetapi tool gagal:

- Hasil gagal berisi `isError: true` dengan `errorCode` di dalamnya. Status HTTP-nya tetap 200, jadi cek `isError`.
- Untuk `429`, tunggu selama `retry_after` detik.
- Untuk `503`, cek dulu dengan `list_transactions` sebelum membuat ulang.

```json
{
  "content": [
    {
      "type": "text",
      "text": "{\"status\":404,\"errorCode\":\"not_found\",\"message\":\"Transaction not found\"}"
    }
  ],
  "structuredContent": {
    "status": 404,
    "errorCode": "not_found",
    "message": "Transaction not found"
  },
  "isError": true
}
```

## Batas request

Kalau melewati batas, API membalas `429 rate_limited`. Tunggu sesuai header `Retry-After` (detik).

**Batas per jenis request**

| Request | Batas per menit |
| --- | --- |
| Membuat sesi, transaksi, atau link, dan menutup VA | 500 per API key |
| Membaca sesi, transaksi, atau link | 500 per API key |
| Melihat metode dan menghitung biaya | 500 per API key |
| Semua aksi uji di sandbox | 500 per usaha |
| Semua request dari satu alamat IP ke satu endpoint | 500 per alamat IP |
