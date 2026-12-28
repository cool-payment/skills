# Kasir

Aplikasi kasir kecil dengan Flask dan SQLite. Kasir membuat pesanan, pelanggan memindai QRIS dari CoolPay.
Sekarang kasir masih mengecek pembayaran secara manual di Dashboard CoolPay.

    python -m venv .venv && .venv/bin/pip install -r requirements.txt
    COOLPAY_SECRET_KEY=... .venv/bin/python app.py
