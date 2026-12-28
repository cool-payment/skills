# Plugin dan library

Terima pembayaran di toko online tanpa menulis kode, atau pakai library resmi di server Anda.

## Daftar plugin dan library

**Plugin dan library CoolPay**

| Nama | Jenis | Versi minimal | Tautan |
| --- | --- | --- | --- |
| WooCommerce | Plugin | WordPress 6.4, WooCommerce 8.5, PHP 7.4 | [Rilis terbaru](https://github.com/cool-payment/coolpay-wp/releases/latest) |
| WHMCS | Plugin | WHMCS 8.10 | [Rilis terbaru](https://github.com/cool-payment/coolpay-whmcs/releases/latest) |
| PrestaShop | Plugin | PrestaShop 8.1, 8.2, atau 9.0 | [Rilis terbaru](https://github.com/cool-payment/coolpay-prestashop/releases/latest) |
| OpenCart | Plugin | OpenCart 4.1, PHP 8.0 | [Rilis terbaru](https://github.com/cool-payment/coolpay-opencart/releases/latest) |
| PHP | Library | PHP 7.4 | [Lihat paket](https://github.com/cool-payment/coolpay-php#readme) |
| Laravel | Library | Laravel 12, PHP 8.2 | [Lihat paket](https://github.com/cool-payment/coolpay-laravel#readme) |
| Node.js | Library | Node.js 18 | [Lihat paket](https://github.com/cool-payment/coolpay-node#readme) |

## Cara pasang

Siapkan API key dan callback secret dari Dashboard › Integrasi. Plugin juga butuh toko HTTPS dengan mata uang Rupiah.

**WooCommerce**

1. **Unduh plugin** Unduh `coolpay-for-woocommerce-<versi>.zip` dari [halaman rilis](https://github.com/cool-payment/coolpay-wp/releases/latest).
2. **Pasang di WordPress** Buka Plugin › Tambah Baru › Unggah Plugin, pilih file zip itu, lalu aktifkan.
3. **Isi pengaturan** Buka WooCommerce › Pengaturan › Pembayaran › CoolPay. Pilih mode, isi secret key dan callback secret, lalu tekan Tes koneksi.
4. **Pasang URL callback** Salin URL callback dari halaman pengaturan plugin, misalnya `https://toko-anda.com/?wc-api=coolpay`, lalu tempel di Dashboard › Integrasi › Callback.

**WHMCS**

1. **Unduh modul** Unduh `coolpay-whmcs-<versi>.zip` dari [halaman rilis](https://github.com/cool-payment/coolpay-whmcs/releases/latest), lalu ekstrak.
2. **Unggah folder modules** Unggah folder `modules/` dari zip ke folder utama WHMCS (folder yang berisi `configuration.php`), digabung dengan folder `modules/` yang sudah ada.
3. **Isi pengaturan** Buka Configuration › System Settings › Payment Gateways, tab All Payment Gateways, lalu pilih CoolPay. Isi secret key dan callback secret, lalu simpan.
4. **Pasang URL callback** URL callback Anda `https://<alamat-whmcs>/modules/gateways/callback/coolpay.php`, juga tertulis di keterangan kolom callback secret. Tempel di Dashboard › Integrasi › Callback.

**PrestaShop**

1. **Unduh modul** Unduh `coolpay-<versi>.zip` dari [halaman rilis](https://github.com/cool-payment/coolpay-prestashop/releases/latest). File ini sudah berisi library CoolPay, jadi tidak perlu Composer.
2. **Pasang di back office** Buka Modul › Manajer Modul › Unggah modul, lalu pilih file zip itu.
3. **Isi pengaturan** Tekan Konfigurasi pada modul CoolPay. Pilih mode, isi kunci rahasia dan rahasia callback, lalu tekan Tes koneksi.
4. **Pasang URL callback** Salin URL callback dari halaman pengaturan modul, lalu tempel di Dashboard › Integrasi › Callback.

**OpenCart**

1. **Unduh ekstensi** Unduh `coolpay.ocmod.zip` dari [halaman rilis](https://github.com/cool-payment/coolpay-opencart/releases/latest). Jangan ganti nama filenya.
2. **Unggah di admin** Buka Extensions › Installer, tekan Upload, pilih file zip itu, lalu tekan Install di baris CoolPay.
3. **Aktifkan dan isi pengaturan** Buka Extensions › Extensions, pilih jenis Payments, tekan Install pada CoolPay, lalu Edit. Pilih mode, isi kunci rahasia dan rahasia callback, lalu tekan Tes koneksi.
4. **Pasang URL callback** Salin URL callback dari halaman pengaturan ekstensi, lalu tempel di Dashboard › Integrasi › Callback.

**PHP**

```shell
composer require cool-payment/coolpay-php
```

**Laravel**

```shell
composer require cool-payment/coolpay-laravel
```

**Node.js**

```shell
npm install @cool-payment/node
```

## Setelah terpasang

- Coba satu pembayaran dengan key sandbox lewat Simulator pembayaran.
- Satu akun punya satu URL callback. Pakai akun terpisah untuk setiap toko.
- Simpan callback secret sandbox dan live sekaligus.
