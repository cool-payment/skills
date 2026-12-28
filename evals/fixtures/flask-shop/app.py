"""Kasir kecil dengan Flask. Tagihan dibuat lewat API CoolPay, tetapi status pesanan belum otomatis berubah."""
import json
import os
import sqlite3

import requests
from flask import Flask, g, jsonify, request

app = Flask(__name__)
DATABASE = os.environ.get("DATABASE", "kasir.db")
API = "https://api.coolpay.id"


def db():
    if "db" not in g:
        g.db = sqlite3.connect(DATABASE)
        g.db.row_factory = sqlite3.Row
        g.db.execute(
            "CREATE TABLE IF NOT EXISTS orders ("
            "number TEXT PRIMARY KEY, total INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'pending',"
            "coolpay_reference TEXT, paid_at TEXT)"
        )
    return g.db


@app.teardown_appcontext
def close_db(_exc):
    connection = g.pop("db", None)
    if connection is not None:
        connection.close()


@app.post("/orders")
def create_order():
    """Kasir membuat pesanan, lalu tagihan QRIS untuk pesanan itu."""
    body = request.get_json()
    number, total = body["number"], int(body["total"])
    db().execute("INSERT INTO orders (number, total) VALUES (?, ?)", (number, total))
    db().commit()
    response = requests.post(
        f"{API}/v1/transactions",
        headers={
            "Authorization": f"Bearer {os.environ['COOLPAY_SECRET_KEY']}",
            "Idempotency-Key": f"kasir-{number}-{total}-1",
        },
        json={"method": "qris", "merchant_ref": number, "amount": total},
        timeout=30,
    )
    bill = response.json()
    if response.status_code != 201:
        return jsonify(error=bill.get("errorCode")), 502
    db().execute("UPDATE orders SET coolpay_reference = ? WHERE number = ?", (bill["reference"], number))
    db().commit()
    return jsonify(number=number, qr_string=bill["instructions"]["qr_string"]), 201


@app.get("/orders/<number>")
def show_order(number):
    row = db().execute("SELECT * FROM orders WHERE number = ?", (number,)).fetchone()
    if row is None:
        return jsonify(error="not_found"), 404
    return jsonify(dict(row))


if __name__ == "__main__":
    app.run(port=int(os.environ.get("PORT", "5000")))
