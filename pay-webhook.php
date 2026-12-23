<?php
require_once __DIR__ . '/db.php';
if (function_exists('db_migrate')) {
    db_migrate();
}

$provider = isset($_GET['provider']) ? (string) $_GET['provider'] : '';
$raw = file_get_contents('php://input');
$signature = '';
if ($provider === 'paystack' && isset($_SERVER['HTTP_X_PAYSTACK_SIGNATURE'])) {
    $signature = (string) $_SERVER['HTTP_X_PAYSTACK_SIGNATURE'];
} elseif ($provider === 'stripe' && isset($_SERVER['HTTP_STRIPE_SIGNATURE'])) {
    $signature = (string) $_SERVER['HTTP_STRIPE_SIGNATURE'];
}
$result = function_exists('studio_payment_webhook')
    ? studio_payment_webhook($provider, is_string($raw) ? $raw : '', $signature)
    : array('ok' => false, 'status' => 500);
$status = isset($result['status']) ? (int) $result['status'] : 400;
http_response_code($status);
header('Content-Type: application/json; charset=utf-8');
echo json_encode(array('ok' => $status === 200));
