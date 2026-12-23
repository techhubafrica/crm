<?php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/suite.php';
db_available();

function sx_h($value) {
    return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
}

$token = isset($_REQUEST['t']) ? (string) $_REQUEST['t'] : '';
$form = suite_public_form($token);
$result = null;
if ($form && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $answers = isset($_POST['q']) && is_array($_POST['q']) ? $_POST['q'] : array();
    $result = suite_apply((int) $form['organization_id'], $form, isset($_POST['email']) ? $_POST['email'] : '', isset($_POST['name']) ? $_POST['name'] : '', $answers);
}
$brand = $form ? suite_brand((int) $form['organization_id']) : array('publicName' => 'Campaign Studio', 'accent' => '#0f6b4c');
$questions = $form ? json_decode((string) $form['schema_json'], true) : array();
if (!is_array($questions)) {
    $questions = array();
}
?><!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Form</title>
    <link rel="stylesheet" href="style.css?v=20261201sx">
    <link rel="stylesheet" href="nkabom.css?v=20261201sx">
</head>
<body>
<main class="sx-public">
    <p class="nk-kicker"><?php echo sx_h($brand['publicName']); ?></p>
    <h1><?php echo $form ? sx_h($form['title']) : 'Form'; ?></h1>
    <?php if (!$form) { ?>
        <p>This form is not available.</p>
    <?php } elseif ($result && !empty($result['ok'])) { ?>
        <p>Received. Status: <?php echo sx_h($result['status']); ?>.</p>
    <?php } else { ?>
        <?php if ($result && empty($result['ok'])) { ?><p><?php echo sx_h($result['error']); ?></p><?php } ?>
        <form method="post" class="nk-form">
            <input type="hidden" name="t" value="<?php echo sx_h($token); ?>">
            <label class="form-section">Name<input class="modern-input" name="name" required></label>
            <label class="form-section">Email<input class="modern-input" type="email" name="email" required></label>
            <?php foreach ($questions as $question) {
                $key = preg_replace('/[^a-z0-9_]/', '', (string) $question['key']);
                $type = isset($question['type']) ? (string) $question['type'] : 'text';
                echo '<label class="form-section">' . sx_h($question['label']);
                if ($type === 'textarea') {
                    echo '<textarea class="modern-input" name="q[' . sx_h($key) . ']" rows="4"></textarea>';
                } else {
                    $input = $type === 'email' || $type === 'number' ? $type : 'text';
                    echo '<input class="modern-input" type="' . sx_h($input) . '" name="q[' . sx_h($key) . ']">';
                }
                echo '</label>';
            } ?>
            <button class="btn-primary" type="submit">Submit</button>
        </form>
    <?php } ?>
</main>
</body>
</html>
