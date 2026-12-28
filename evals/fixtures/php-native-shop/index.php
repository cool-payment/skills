<?php
require __DIR__ . '/lib/orders.php';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $order = order_create(trim($_POST['name'] ?? ''), trim($_POST['email'] ?? ''), 254500);
    header('Location: /order.php?number=' . urlencode($order['number']));
    exit;
}
?>
<!doctype html>
<html lang="id">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Toko Kue</title>
<h1>Toko Kue</h1>
<p>Paket kue lebaran Rp 254.500, sudah termasuk ongkos kirim.</p>
<form method="post">
  <label>Nama <input name="name" required></label>
  <label>Email <input name="email" type="email" required></label>
  <button>Pesan</button>
</form>
