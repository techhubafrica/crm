<?php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/suite.php';
db_available();

function sx_h($value) {
    return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
}

$cert = suite_public_certificate(isset($_GET['t']) ? $_GET['t'] : '');
?><!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Certificate</title>
    <link rel="stylesheet" href="nkabom.css?v=20261201sx">
</head>
<body>
<main class="sx-public">
    <?php if (!$cert) { ?>
        <h1>Certificate not found</h1>
    <?php } else { ?>
        <article class="sx-cert" style="border-color: <?php echo sx_h($cert['accent']); ?>">
            <p class="nk-kicker"><?php echo sx_h($cert['org']); ?></p>
            <h1>Certificate</h1>
            <p>This confirms that</p>
            <h2><?php echo sx_h($cert['name'] !== '' ? $cert['name'] : $cert['email']); ?></h2>
            <p>completed <?php echo sx_h($cert['program']); ?>.</p>
        </article>
    <?php } ?>
</main>
</body>
</html>
