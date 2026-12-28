# Pasang popup

Buat sesi dari server, muat script, lalu panggil `CoolPay.pay()`.

### Buat sesi checkout dari server

Simpan API key di server dan kirim hanya `token` ke browser.

```javascript
// Di server Anda. API key sandbox dibaca dari variabel lingkungan, jangan ditulis di kode.
const res = await fetch('https://api.coolpay.id/v1/checkout/sessions', {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${process.env.COOLPAY_SECRET_KEY}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    merchant_ref: 'KS-0412',
    amount: 254500,
    items: [
      { name: 'Kue lapis legit', qty: 1, price: 180000 },
      { name: 'Bolu pandan', qty: 2, price: 35000 },
    ],
    shipping_fee: 4500,
  }),
})
if (!res.ok) throw new Error(`CoolPay ${res.status}: ${await res.text()}`)
const { token } = await res.json() // kirim token ini saja ke browser
```

### Muat script CoolPay

Tambahkan sekali di halaman toko.

```html
<script src="https://coolpay.id/v1/coolpay.js"></script>
```

### Buka popup saat tombol bayar ditekan

Minta token ke server Anda, lalu buka popup.

```javascript
document.getElementById('bayar').addEventListener('click', async () => {
  // Endpoint server Anda yang menjalankan langkah 1 dan mengembalikan { token }.
  const res = await fetch('/api/checkout', { method: 'POST' })
  const { token, message } = await res.json()
  if (!res.ok) return tampilkanPesan(message)
  CoolPay.pay(token, {
    onSuccess: (r) => tampilkanTerimaKasih(r.merchant_ref), // belum bukti lunas, tunggu callback
    onError: (e) => tampilkanPesan(e.message), // bukan vonis gagal, onSuccess masih bisa menyusul
    onClose: () => aktifkanTombolBayar(),
  })
})
```

> **Tandai lunas dari server.** Event di browser bisa dipalsukan atau terlewat. Tandai pesanan lunas setelah [callback](https://coolpay.id/docs/callback.md) terverifikasi dan `checkout_session_id` cocok.

## Event di browser

**Event popup**

| Event | Dipanggil saat |
| --- | --- |
| `onSuccess` | Pembayaran lunas. |
| `onError` | Token salah, sesi sudah berakhir, atau popup gagal dimuat. Arti `code` ada di [Kode error](https://coolpay.id/docs/error-codes.md). |
| `onClose` | Pelanggan menutup popup sebelum membayar, atau popup gagal dimuat. |

Belum tersedia: `data-client-key`, opsi `method` dan `language`, `CoolPay.close()`, dan `onPending`.

## Hitung `amount`

`amount` = total barang + `shipping_fee` + `tax` − `discount`. Kalau berbeda, request ditolak.

## Tanpa popup

Arahkan pelanggan ke `checkout_url` dari response sesi. Pakai cara ini untuk browser di dalam WhatsApp, Instagram, atau TikTok, yang sering bermasalah dengan popup.

- Isi `return_url` saat membuat sesi supaya pelanggan bisa kembali ke situs Anda.
- `status` di alamat kembali hanya petunjuk tampilan, bukan bukti pembayaran.
- Jangan catat atau bagikan `checkout_url` ke pihak lain.

## Contoh lengkap

Satu file untuk Node.js 18 atau lebih baru. Isi `COOLPAY_SECRET_KEY` dengan API key sandbox, jalankan, lalu buka `http://localhost:3000`.

```javascript
// Jalankan: COOLPAY_SECRET_KEY=<API key sandbox> node server.mjs, lalu buka http://localhost:3000
import { createServer } from 'node:http'

const API = 'https://api.coolpay.id'
const SCRIPT = 'https://coolpay.id/v1/coolpay.js'
const PORT = Number(process.env.PORT) || 3000

const page = `<!doctype html>
<meta charset="utf-8">
<title>Toko saya</title>
<script src="${SCRIPT}"></script>
<button id="bayar">Bayar Rp 254.500</button>
<script>
  document.getElementById('bayar').addEventListener('click', async () => {
    const res = await fetch('/api/checkout', { method: 'POST' })
    const { token, message } = await res.json()
    if (!res.ok) return console.log('Sesi belum bisa dibuat:', message)
    CoolPay.pay(token, {
      onSuccess: (r) => console.log('onSuccess', r),
      onError: (e) => console.log('onError', e),
      onClose: () => console.log('onClose'),
    })
  })
</script>`

function json(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(body))
}

createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/api/checkout') {
    try {
      const r = await fetch(`${API}/v1/checkout/sessions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.COOLPAY_SECRET_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          merchant_ref: `KS-${Date.now()}`,
          amount: 254500,
          items: [
            { name: 'Kue lapis legit', qty: 1, price: 180000 },
            { name: 'Bolu pandan', qty: 2, price: 35000 },
          ],
          shipping_fee: 4500,
        }),
      })
      const text = await r.text()
      if (!r.ok) throw new Error(`CoolPay ${r.status}: ${text.slice(0, 500)}`)
      const { token } = JSON.parse(text)
      // Hanya token yang dikirim ke browser.
      return json(res, 200, { token })
    } catch (err) {
      // Rincian galat (jawaban CoolPay, jaringan putus) hanya dicatat di server; browser menerima pesan umum.
      console.error('Sesi checkout gagal dibuat:', err)
      return json(res, 502, { code: 'checkout_unavailable', message: 'Pembayaran belum bisa dibuat. Coba lagi sebentar lagi.' })
    }
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
  res.end(page)
}).listen(PORT, () => console.log(`Buka http://localhost:${PORT}`))
```
