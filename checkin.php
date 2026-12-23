<?php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/nkabom.php';
db_available();

function nk_h($value) {
    return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
}

$eventId = isset($_REQUEST['event']) ? (string) $_REQUEST['event'] : '';
$result = null;
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $result = nkabom_checkin(0, $eventId, isset($_POST['email']) ? $_POST['email'] : '', isset($_POST['name']) ? $_POST['name'] : '');
}
?><!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Check in</title>
    <link rel="stylesheet" href="style.css?v=20261130nk">
    <link rel="stylesheet" href="nkabom.css?v=20261130nk">
</head>
<body class="public-page">
<main class="app-container" style="max-width:640px;margin:32px auto;padding:0 16px;">
    <p class="nk-kicker">Nkabom · Reach</p>
    <h1>Event check-in</h1>
    <?php if ($result && !empty($result['ok'])) { ?>
        <p>Checked in for <?php echo nk_h($result['event']); ?>. Attendance is now on that person's timeline.</p>
    <?php } else { ?>
        <?php if ($result && empty($result['ok'])) { ?><p><?php echo nk_h($result['error']); ?></p><?php } ?>
        <form method="post" class="nk-form">
            <label class="form-section">Event id
                <input class="modern-input" name="event" value="<?php echo nk_h($eventId); ?>" required>
            </label>
            <label class="form-section">Name
                <input class="modern-input" name="name" required>
            </label>
            <label class="form-section">Email
                <input class="modern-input" type="email" name="email" required>
            </label>
            <button class="btn-primary" type="submit">Check in</button>
        </form>
    <?php } ?>
</main>
</body>
</html>
