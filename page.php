<?php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/nkabom.php';
db_available();

function nk_h($value) {
    return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
}

$page = nkabom_public_page(isset($_GET['org']) ? $_GET['org'] : '', isset($_GET['page']) ? $_GET['page'] : '');
?><!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title><?php echo $page ? nk_h($page['title']) : 'Page'; ?></title>
    <link rel="stylesheet" href="style.css?v=20261130nk">
    <link rel="stylesheet" href="nkabom.css?v=20261130nk">
</head>
<body class="public-page">
<main class="app-container" style="max-width:720px;margin:32px auto;padding:0 16px;">
    <?php if (!$page) { ?>
        <h1>This page is not available.</h1>
    <?php } else { ?>
        <p class="nk-kicker"><?php echo nk_h($page['organization']); ?></p>
        <h1><?php echo nk_h($page['title']); ?></h1>
        <div class="nk-answer"><?php echo nl2br(nk_h($page['body'])); ?></div>
    <?php } ?>
</main>
</body>
</html>
