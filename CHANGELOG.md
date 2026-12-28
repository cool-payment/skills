# Changelog

Semua perubahan penting pada skill ini dicatat di sini. Format mengikuti
[Keep a Changelog](https://keepachangelog.com/id-ID/1.1.0/) dan versi mengikuti
[Semantic Versioning](https://semver.org/lang/id/).

## [0.1.0] - 2026-12-28

### Ditambahkan

- Skill `coolpay` untuk asisten AI coding: sepuluh aturan wajib, enam langkah kerja, dan panduan per topik (memilih
  cara integrasi, popup checkout, tagihan dari server, callback, uji sandbox, pemecahan masalah, siap live, dan MCP).
- Salinan dokumentasi resmi dari `coolpay.id/llms.txt` di `references/docs/`, supaya skill bisa dipakai tanpa
  internet.
- Data uji tetap untuk pemeriksaan signature callback (`assets/callback-signature-vector.json`).
- Plugin Claude Code: skill dan sambungan ke MCP server sandbox dalam satu kali pasang.
- Potongan teks untuk `AGENTS.md` dan aturan Cursor, bagi aplikasi yang belum membaca skill.
- Delapan skenario uji (`evals/`) dan pemeriksaan mingguan terhadap dokumentasi dan kontrak API terbaru.
- Arsip rilis skill (`npm run pack`). Katalog skill di coolpay.id menunjuk ke arsip ini dan menyematkan sha256-nya,
  jadi installer menolak berkas yang berbeda.
