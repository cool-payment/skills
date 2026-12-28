# VA nominal bebas

Satu nomor VA yang bisa dibayar berkali-kali dengan nominal pilihan pelanggan. Cocok untuk iuran, isi saldo, atau cicilan.

> **Dengan API key live, cek dulu metodenya.** Hanya VA yang `payment_types`-nya memuat `open` di [Metode pembayaran](https://coolpay.id/docs/api-payment-methods.md) yang bisa dipakai.

## Cara pakai

1. **Buat nomor VA** Kirim [Buat tagihan](https://coolpay.id/docs/api-create-transaction.md) dengan `payment_type: "open"`, metode VA, dan `merchant_ref`. Jangan kirim `amount`, `description`, dan `callback_url`.
2. **Tampilkan nomornya** Ambil dari `instructions.pay_code`. Pelanggan mengetik sendiri jumlahnya.
3. **Terima pembayaran** Tiap pembayaran mengirim `payment.succeeded` dengan `reference` sendiri. `parent_reference` menunjuk ke nomor VA.
4. **Tutup nomor VA** Pakai [Tutup VA nominal bebas](https://coolpay.id/docs/api-close-transaction.md) saat sudah tidak dipakai.

## Nomor VA dan pembayarannya

**Nomor VA dan pembayaran**

| Field | Nomor VA | Pembayaran |
| --- | --- | --- |
| `status` | `PENDING`, `EXPIRED`, atau `CANCELED` | `PAID` |
| `amount`, `fee` | `null` | Terisi |
| `parent_reference` | `null` | Referensi nomor VA |
| `paid_count`, `paid_amount` | Jumlah dan total pembayaran | `null` |

Contoh response nomor VA ada di [Buat tagihan](https://coolpay.id/docs/api-create-transaction.md), di pilihan panel Response.

## Biaya dan batas

- Biaya dihitung per pembayaran dan dipotong dari dana yang Anda terima.
- Bawaan minimal Rp 10.000, maksimal Rp 100.000.000 per pembayaran.
- Hanya untuk virtual account.
- Nomor VA live selalu punya batas waktu: `expires_in`, atau 1 hari kalau tidak diisi.
- Setelah nomor VA live ditutup, bank masih bisa menerima transfer sampai batas waktunya. Pembayaran itu tetap dicatat dan dikirim ke callback Anda.

## Coba di sandbox

Buka Dashboard › Integrasi › Transaksi uji, pilih Simulasikan pembayaran pada nomor VA yang aktif, lalu isi nominalnya.
