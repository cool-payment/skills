<?php
/** Contoh konfigurasi WordPress untuk Toko Batik Sari. */
define( 'DB_NAME', 'toko_batik' );
define( 'DB_USER', 'toko' );
define( 'DB_PASSWORD', 'ganti-saya' );
define( 'DB_HOST', 'localhost' );
$table_prefix = 'wp_';
define( 'WP_DEBUG', false );
require_once ABSPATH . 'wp-settings.php';
