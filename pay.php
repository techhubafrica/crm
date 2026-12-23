<?php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/nkabom.php';
db_available();

function nk_h($value) {
    return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
}

$invoice = nkabom_public_invoice(isset($_GET['t']) ? $_GET['t'] : '');
?><!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title><?php echo $invoice ? nk_h($invoice['number']) : 'Payment'; ?></title>
    <link rel="stylesheet" href="style.css?v=20261130nk">
    <link rel="stylesheet" href="nkabom.css?v=20261130nk">
</head>
<body class="public-page">
<main class="app-container" style="max-width:640px;margin:32px auto;padding:0 16px;">
    <?php if (!$invoice) { ?>
        <h1>This payment link is not active.</h1>
    <?php } else { ?>
        <p class="nk-kicker"><?php echo nk_h($invoice['organization']); ?></p>
        <h1><?php echo nk_h($invoice['title']); ?></h1>
        <p><?php echo nk_h($invoice['amount']); ?> · <?php echo nk_h($invoice['number']); ?></p>
        <p>Status: <?php echo nk_h($invoice['status']); ?></p>
        <h2>Pay with</h2>
        <ul>
            <li>MTN MoMo</li>
            <li>Telecel Cash</li>
            <li>AirtelTigo Money</li>
            <li>Visa or Mastercard</li>
            <li>Bank transfer</li>
        </ul>
        <?php if ($invoice['phone'] !== '') { ?><p>Till or phone: <?php echo nk_h($invoice['phone']); ?></p><?php } ?>
        <p>Use <strong><?php echo nk_h($invoice['number']); ?></strong> as the reference so the payment lands on the right person.</p>
    <?php } ?>
</main>
</body>
</html>
