<?php
require_once __DIR__ . '/db.php';
if (function_exists('db_migrate')) {
    db_migrate();
}

$provider = isset($_GET['provider']) ? (string) $_GET['provider'] : '';
$token = '';
if ($provider === 'paystack') {
    $token = isset($_GET['reference']) ? (string) $_GET['reference'] : '';
} elseif ($provider === 'stripe') {
    $token = isset($_GET['session_id']) ? (string) $_GET['session_id'] : '';
}

$result = function_exists('studio_payment_verify')
    ? studio_payment_verify($provider, $token)
    : array('ok' => false, 'error' => 'Payments are not available.');

$ok = !empty($result['ok']);
$plan = $ok && !empty($result['planName']) ? (string) $result['planName'] : '';
$title = $ok ? ($plan !== '' ? $plan . ' is now active' : 'Payment confirmed') : 'Payment not confirmed';
$detail = $ok
    ? ($plan !== '' ? 'The payment is confirmed, so ' . $plan . ' is the plan for the next 12 months.' : 'The payment is confirmed.')
    : (isset($result['error']) ? (string) $result['error'] : 'The payment could not be confirmed.');

function pay_h($value) {
    return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
}
?><!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title><?php echo pay_h($title); ?></title>
    <link rel="stylesheet" href="style.css?v=20261201ps">
</head>
<body class="public-page">
<main class="app-container" style="max-width:640px;margin:32px auto;padding:0 16px;">
    <p>Purchase</p>
    <h1><?php echo pay_h($title); ?></h1>
    <p><?php echo pay_h($detail); ?></p>
    <p><a href="billing.html">Back to plans</a></p>
</main>
<?php if ($ok) { ?>
<script>window.setTimeout(function () { window.location.href = 'billing.html'; }, 1200);</script>
<?php } ?>
</body>
</html>
