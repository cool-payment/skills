# Toko Kue

Toko kecil dengan Express dan popup pembayaran CoolPay. Pesanan disimpan di `data/orders.json`.

    npm install
    COOLPAY_SECRET_KEY=... COOLPAY_CALLBACK_SECRET=... npm start

Masalah: di Dashboard CoolPay, semua callback tercatat dibalas 401, dan pesanan tidak pernah berubah jadi lunas.
