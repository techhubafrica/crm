<?php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/suite.php';
db_available();

function sx_h($value) {
    return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
}

$token = isset($_REQUEST['t']) ? (string) $_REQUEST['t'] : '';
$program = suite_find_program_token($token);
$result = null;
if ($program && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $result = suite_public_register($token, isset($_POST['email']) ? $_POST['email'] : '', isset($_POST['name']) ? $_POST['name'] : '', isset($_POST['phone']) ? $_POST['phone'] : '');
}
$brand = $program ? suite_brand((int) $program['organization_id']) : array('publicName' => 'Campaign Studio', 'accent' => '#0f6b4c');
?><!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Register</title>
    <link rel="stylesheet" href="style.css?v=20261201sx">
    <link rel="stylesheet" href="nkabom.css?v=20261201sx">
</head>
<body>
<main class="sx-public">
    <p class="nk-kicker"><?php echo sx_h($brand['publicName']); ?></p>
    <h1><?php echo $program ? sx_h($program['name']) : 'Registration'; ?></h1>
    <?php if (!$program || (string) $program['status'] !== 'open') { ?>
        <p>Registration is not open.</p>
    <?php } elseif ($result && !empty($result['ok'])) { ?>
        <p>You are registered. Ticket <strong><?php echo sx_h($result['ticket']); ?></strong>. Status: <?php echo sx_h($result['status']); ?>.</p>
        <?php if (!empty($result['payUrl'])) { ?><p><a href="<?php echo sx_h($result['payUrl']); ?>">Pay now</a></p><?php } ?>
    <?php } else { ?>
        <?php if ($result && empty($result['ok'])) { ?><p><?php echo sx_h($result['error']); ?></p><?php } ?>
        <p><?php echo sx_h($program['summary']); ?></p>
        <p><?php echo sx_h($program['venue']); ?><?php if ((int) $program['price_cents'] > 0) { echo ' · ' . sx_h(nkabom_money((int) $program['price_cents'], (string) $program['currency'])); } ?></p>
        <form method="post" class="nk-form">
            <input type="hidden" name="t" value="<?php echo sx_h($token); ?>">
            <label class="form-section">Name<input class="modern-input" name="name" required></label>
            <label class="form-section">Email<input class="modern-input" type="email" name="email" required></label>
            <label class="form-section">Phone<input class="modern-input" name="phone"></label>
            <button class="btn-primary" type="submit">Register</button>
        </form>
    <?php } ?>
</main>
</body>
</html>
