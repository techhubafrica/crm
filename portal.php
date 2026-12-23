<?php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/suite.php';
db_available();

function sx_h($value) {
    return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
}

$portal = suite_public_portal(isset($_GET['t']) ? $_GET['t'] : '');
?><!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Member portal</title>
    <link rel="stylesheet" href="style.css?v=20261201sx">
    <link rel="stylesheet" href="nkabom.css?v=20261201sx">
</head>
<body>
<main class="sx-public">
    <?php if (!$portal) { ?>
        <h1>This portal link is not active.</h1>
    <?php } else { ?>
        <p class="nk-kicker"><?php echo sx_h($portal['org']); ?></p>
        <h1><?php echo sx_h($portal['plan']); ?></h1>
        <p><?php echo sx_h($portal['email']); ?> · <?php echo sx_h($portal['status']); ?> · <?php echo sx_h($portal['amount']); ?></p>
        <?php if ($portal['renewsAt']) { ?><p>Renews <?php echo sx_h(date('j M Y', ((int) $portal['renewsAt']) / 1000)); ?>.</p><?php } ?>
        <?php if ($portal['benefits'] !== '') { ?><p><?php echo sx_h($portal['benefits']); ?></p><?php } ?>
        <?php if ($portal['programs']) { ?>
            <h2>Tickets</h2>
            <?php foreach ($portal['programs'] as $program) { ?>
                <p><?php echo sx_h($program['program']); ?> · <?php echo sx_h($program['ticket']); ?> · <?php echo sx_h($program['status']); ?></p>
            <?php } ?>
        <?php } ?>
    <?php } ?>
</main>
</body>
</html>
