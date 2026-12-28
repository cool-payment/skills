# Coding dengan AI

Pakai asisten AI coding untuk memasang CoolPay. Beri AI panduan resminya supaya kodenya benar sejak awal.

## 1. Pasang skill CoolPay

Skill adalah panduan kerja untuk asisten AI coding seperti Claude Code, Codex, Cursor, Gemini CLI, dan GitHub Copilot. Jalankan perintah ini di folder proyek Anda.

```shell
npx skills add cool-payment/skills
```

Perintah ini butuh Node.js 22.20 atau lebih baru. Tanpa Node.js, salin folder `skills/coolpay` dari [github.com/cool-payment/skills](https://github.com/cool-payment/skills) ke folder skill aplikasi Anda, misalnya `.claude/skills/` atau `.agents/skills/`.

Setelah itu, minta lewat percakapan.

```
Pakai skill coolpay untuk menambahkan pembayaran QRIS dan virtual account ke proyek ini.
Pakai skill coolpay untuk memeriksa kenapa callback saya tidak mengubah status pesanan.
Pakai skill coolpay untuk menyiapkan daftar periksa sebelum live.
```

- AI membaca proyek Anda dulu, lalu memilih cara integrasi yang cocok.
- Kode diuji di sandbox sampai callback diterima.
- AI menyebut apa yang sudah terbukti dan apa yang belum.

> **Jangan tempel API key live ke percakapan AI.** Simpan API key di env var server. Untuk membangun dan menguji, pakai API key sandbox.

## 2. Dokumentasi untuk AI

Setiap halaman dokumentasi punya versi Markdown yang ringan dibaca AI. Tambahkan `.md` di akhir alamatnya.

**Alamat untuk AI**

| Alamat | Isi |
| --- | --- |
| `https://coolpay.id/llms.txt` | Daftar isi dokumentasi |
| `https://coolpay.id/llms-full.txt` | Semua halaman dalam satu berkas |
| `https://coolpay.id/docs/quickstart.md` | Satu halaman, contohnya Quickstart |
| `https://api.coolpay.id/v1/openapi.json` | Kontrak API (OpenAPI 3.1) |

Pakai ChatGPT, Claude, Lovable, Bolt, atau v0? Tempel perintah ini di awal percakapan.

```
Baca https://coolpay.id/llms.txt, lalu buka halaman yang relevan sebelum menulis kode.
Bantu saya memasang pembayaran CoolPay di proyek ini.
Aturan: API key hanya di server dan dibaca dari env var. Periksa signature callback sebelum mengubah pesanan. Pesanan lunas hanya dari callback yang terverifikasi. Uji di sandbox dulu.
```

## 3. Aplikasi yang belum membaca skill

Salin folder skill ke `.agents/skills/coolpay` di proyek Anda, lalu tambahkan baris ini ke `AGENTS.md` atau aturan proyek di aplikasi AI Anda.

```
When asked to add, debug, or review CoolPay payments, read and follow .agents/skills/coolpay/SKILL.md.
```

## 4. Sambungkan ke akun sandbox

Lewat [MCP server](https://coolpay.id/docs/mcp-server.md), asisten AI bisa membuat tagihan dan mengecek transaksi sandbox langsung dari percakapan. Plugin Claude Code memasang skill dan MCP server sekaligus.

```
/plugin marketplace add cool-payment/skills
/plugin install coolpay@coolpay
```
