<?php
// Orders in a JSON file. Enough for a small shop and for the demo.

function orders_file(): string
{
    return getenv('ORDERS_FILE') ?: __DIR__ . '/../data/orders.json';
}

function orders_load(): array
{
    $file = orders_file();
    if (!is_file($file)) {
        return ['next' => 1001, 'orders' => []];
    }
    return json_decode(file_get_contents($file), true);
}

function orders_save(array $db): void
{
    $file = orders_file();
    if (!is_dir(dirname($file))) {
        mkdir(dirname($file), 0775, true);
    }
    file_put_contents($file, json_encode($db, JSON_PRETTY_PRINT), LOCK_EX);
}

function order_create(string $name, string $email, int $total): array
{
    $db = orders_load();
    $number = 'ORDER-' . $db['next']++;
    $order = ['number' => $number, 'name' => $name, 'email' => $email, 'total' => $total, 'status' => 'pending', 'created_at' => gmdate('c')];
    $db['orders'][$number] = $order;
    orders_save($db);
    return $order;
}

function order_find(string $number): ?array
{
    return orders_load()['orders'][$number] ?? null;
}

function order_update(string $number, array $changes): ?array
{
    $db = orders_load();
    if (!isset($db['orders'][$number])) {
        return null;
    }
    $db['orders'][$number] = array_merge($db['orders'][$number], $changes);
    orders_save($db);
    return $db['orders'][$number];
}
