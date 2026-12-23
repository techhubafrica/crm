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
    $result = suite_public_attend($token, isset($_POST['identity']) ? $_POST['identity'] : '');
}
$brand = $program ? suite_brand((int) $program['organization_id']) : array('publicName' => 'Campaign Studio', 'accent' => '#0f6b4c');
?><!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Check in</title>
    <link rel="stylesheet" href="style.css?v=20261201sx">
    <link rel="stylesheet" href="nkabom.css?v=20261201sx">
</head>
<body>
<main class="sx-public">
    <p class="nk-kicker"><?php echo sx_h($brand['publicName']); ?></p>
    <h1><?php echo $program ? sx_h($program['name']) : 'Check-in'; ?></h1>
    <?php if (!$program) { ?>
        <p>This desk is not active.</p>
    <?php } elseif ($result && !empty($result['ok'])) { ?>
        <p><?php echo sx_h($result['name']); ?> is checked in. Ticket <?php echo sx_h($result['ticket']); ?>.</p>
        <p><a href="attend.php?t=<?php echo sx_h($token); ?>">Next person</a></p>
    <?php } else { ?>
        <?php if ($result && empty($result['ok'])) { ?><p><?php echo sx_h($result['error']); ?></p><?php } ?>
        <form method="post" class="nk-form">
            <input type="hidden" name="t" value="<?php echo sx_h($token); ?>">
            <label class="form-section">Ticket or email
                <input class="modern-input" name="identity" autofocus required>
            </label>
            <button class="btn-primary" type="submit">Check in</button>
        </form>
    <?php } ?>
</main>
</body>
</html>
