<?php
require __DIR__ . '/lib/orders.php';

$order = order_find($_GET['number'] ?? '');
if ($order === null) {
    http_response_code(404);
    exit('Pesanan tidak ditemukan.');
}
if (($_GET['format'] ?? '') === 'json') {
    header('Content-Type: application/json');
    exit(json_encode($order));
}
?>
<!doctype html>
<html lang="id">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Pesanan <?= htmlspecialchars($order['number']) ?></title>
<h1>Pesanan <?= htmlspecialchars($order['number']) ?></h1>
<p>Total Rp <?= number_format($order['total'], 0, ',', '.') ?></p>
<p>Status: <?= $order['status'] === 'paid' ? 'Lunas' : 'Menunggu pembayaran' ?></p>
