# Skill CoolPay untuk asisten AI coding

Panduan resmi CoolPay untuk asisten AI coding seperti Claude Code, Codex, Cursor, Gemini CLI, dan GitHub Copilot.

Dokumentasi memberi tahu AI apa yang diterima API. Skill ini memberi tahu AI cara mengerjakan integrasi pembayaran
dengan benar: memilih cara integrasi, membuat tagihan, memeriksa callback, menguji di sandbox, dan memeriksa kesiapan
sebelum live.

## Pasang

Jalankan di folder proyek Anda:

```bash
npx skills add cool-payment/skills
```

Perintah ini butuh Node.js 22.20 atau lebih baru. Pilih aplikasi AI yang Anda pakai saat ditanya.

Cara lain:

| Cara | Perintah |
| --- | --- |
| Plugin Claude Code (skill dan sambungan ke akun sandbox sekaligus) | `/plugin marketplace add cool-payment/skills`, lalu `/plugin install coolpay@coolpay` |
| Untuk semua proyek di komputer ini | `npx skills add cool-payment/skills -g` |
| Lewat alamat situs | `npx skills add coolpay.id`. Yang dipasang arsip rilis dari repo ini, dan installer menolaknya kalau isinya berbeda dari yang dicatat situs |
| Tanpa Node.js | Salin folder `skills/coolpay` dari repo ini ke folder skill aplikasi Anda, misalnya `.claude/skills/` atau `.agents/skills/` |

## Pakai

Setelah terpasang, minta lewat percakapan. Contohnya:

```text
Pakai skill coolpay untuk menambahkan pembayaran QRIS dan virtual account ke proyek ini.
Pakai skill coolpay untuk memeriksa kenapa callback saya tidak mengubah status pesanan.
Pakai skill coolpay untuk menyiapkan daftar periksa sebelum live.
```

AI akan bekerja dalam enam langkah:

1. **Cek kesiapan.** Akun, API key sandbox, dan URL callback. AI membaca proyek Anda dulu, lalu hanya menanyakan yang
   belum ada.
2. **Pilih cara integrasi.** Plugin toko, link pembayaran, popup, atau tagihan langsung dari server.
3. **Baca proyek Anda.** Bahasa, framework, data pesanan, dan cara proyek menyimpan pengaturan.
4. **Tulis kode.** Pakai library resmi kalau cocok: `@cool-payment/node`, `cool-payment/coolpay-php`, atau
   `cool-payment/coolpay-laravel`.
5. **Buktikan di sandbox.** Buat tagihan, simulasikan pembayaran, lalu pastikan callback diterima.
6. **Laporkan.** Apa yang sudah terbukti, apa yang belum, dan apa yang masih perlu Anda lakukan sendiri.

## Aturan yang dijaga skill

- API key hanya di server dan dibaca dari env var. Tidak di browser, aplikasi mobile, repositori, atau percakapan.
- Pesanan dianggap lunas hanya dari callback yang signature-nya sudah diperiksa, bukan dari tampilan di browser.
- Callback yang sama diproses sekali saja, walaupun dikirim berkali-kali.
- Setiap pembuatan tagihan memakai `Idempotency-Key`, supaya tidak ada tagihan ganda.
- Nama endpoint, field, biaya, dan batas diambil dari dokumentasi resmi. AI tidak boleh mengarangnya.
- AI hanya menyebut "berhasil" untuk hal yang sudah terbukti.

## Keamanan

- Skill ini hanya berisi teks panduan dan contoh. Tidak ada skrip yang berjalan di komputer Anda.
- Jangan tempel API key live ke percakapan AI. Untuk membangun dan menguji, pakai API key sandbox (`cp_test_sk_`).
- Sambungan MCP di plugin hanya menerima API key sandbox. Plugin menyimpannya di tempat penyimpanan rahasia Claude
  Code, bukan di file proyek.
- Kalau API key bocor, buat ulang di Dashboard › Pengaturan › Keamanan › Akses API.

## Aplikasi yang belum membaca skill

Salin folder `skills/coolpay` ke `.agents/skills/coolpay` di proyek Anda, lalu tambahkan satu baris ke `AGENTS.md`
atau aturan proyek di aplikasi AI Anda. Teksnya ada di [`snippets/AGENTS.md`](snippets/AGENTS.md). Untuk Cursor,
salin [`snippets/cursor-rule.mdc`](snippets/cursor-rule.mdc) ke `.cursor/rules/coolpay.mdc`.

Pakai ChatGPT, Claude, Lovable, Bolt, atau v0 tanpa folder proyek? Minta AI membaca `https://coolpay.id/llms.txt`
sebelum menulis kode. Contoh perintahnya ada di [coolpay.id/docs/ai-coding](https://coolpay.id/docs/ai-coding).

## Isi repo

| Folder | Isi |
| --- | --- |
| `skills/coolpay/SKILL.md` | Aturan dan langkah kerja untuk AI |
| `skills/coolpay/references/` | Panduan per topik: memilih cara integrasi, popup, tagihan dari server, callback, uji sandbox, pemecahan masalah, siap live, MCP |
| `skills/coolpay/references/docs/` | Salinan dokumentasi resmi dari [coolpay.id/llms.txt](https://coolpay.id/llms.txt), supaya skill tetap bisa dipakai tanpa internet |
| `skills/coolpay/assets/` | Data uji tetap untuk pemeriksaan signature callback |
| `evals/` | Delapan skenario uji yang dijalankan sebelum tiap rilis |
| `.claude-plugin/`, `.mcp.json` | Plugin Claude Code |

Bahasa: panduan untuk AI ditulis dalam bahasa Inggris dengan kata kunci bahasa Indonesia, karena begitulah AI
membacanya paling baik. Salinan dokumentasi resmi tetap berbahasa Indonesia. AI menjawab dalam bahasa Anda.

## Versi

Perubahan tiap versi dicatat di [CHANGELOG.md](CHANGELOG.md). Skill ini masih versi awal (0.x): isinya bisa berubah
mengikuti masukan. Dokumentasi dan kontrak API di coolpay.id tetap menjadi acuan utama.

Menemukan AI menulis kode CoolPay yang salah walaupun skill terpasang? Buka
[issue](https://github.com/cool-payment/skills/issues) dengan perintah yang Anda ketik dan potongan kode hasilnya,
tanpa API key.

## Dokumentasi

- Panduan: [coolpay.id/docs/ai-coding](https://coolpay.id/docs/ai-coding)
- Dokumentasi developer: [coolpay.id/docs](https://coolpay.id/docs)
- Kontrak API (OpenAPI 3.1): [api.coolpay.id/v1/openapi.json](https://api.coolpay.id/v1/openapi.json)
- Kebijakan privasi: [coolpay.id/privacy](https://coolpay.id/privacy)

## Lisensi

MIT. Hak cipta PT Hobicode Teknologi Indonesia. Lihat [LICENSE](LICENSE).
