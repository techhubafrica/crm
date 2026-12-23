<?php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/nkabom.php';
db_available();

function nk_h($value) {
    return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
}

$id = isset($_GET['id']) ? (int) $_GET['id'] : (isset($_POST['id']) ? (int) $_POST['id'] : 0);
$survey = nkabom_public_survey($id);
$done = null;
$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST' && $survey) {
    $answers = isset($_POST['answers']) && is_array($_POST['answers']) ? $_POST['answers'] : array();
    $done = nkabom_public_answer($id, isset($_POST['email']) ? $_POST['email'] : '', $answers);
    if (empty($done['ok'])) {
        $error = isset($done['error']) ? $done['error'] : 'Could not save that response.';
        $done = null;
    }
}
$kiosk = isset($_GET['kiosk']);
$voice = $survey && ($survey['channel'] === 'voice' || isset($_GET['voice']));
?><!DOCTYPE html>
<html lang="<?php echo $survey ? nk_h($survey['language']) : 'en'; ?>">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title><?php echo $survey ? nk_h($survey['title']) : 'Survey'; ?></title>
    <link rel="stylesheet" href="style.css?v=20261130nk">
    <link rel="stylesheet" href="nkabom.css?v=20261130nk">
</head>
<body class="public-page<?php echo $kiosk ? ' nk-kiosk' : ''; ?>">
<main class="app-container" style="max-width:720px;margin:32px auto;padding:0 16px;">
    <?php if (!$survey) { ?>
        <h1>This survey is closed.</h1>
    <?php } elseif ($done) { ?>
        <h1>Thank you.</h1>
        <p>Your answer is on the relationship, not in a spreadsheet.<?php if ((int) $done['score'] <= 6) { ?> Someone on the team has a task to follow up.<?php } ?></p>
    <?php } else { ?>
        <p class="nk-kicker">Nkabom · Listen<?php echo $voice ? ' · Voice' : ''; ?></p>
        <h1><?php echo nk_h($survey['title']); ?></h1>
        <?php if ($error !== '') { ?><p><?php echo nk_h($error); ?></p><?php } ?>
        <form method="post" class="nk-form" id="nkSurvey">
            <input type="hidden" name="id" value="<?php echo (int) $survey['id']; ?>">
            <label class="form-section">Email, if you want a reply
                <input class="modern-input" type="email" name="email" placeholder="optional">
            </label>
            <?php foreach ($survey['questions'] as $question) {
                $show = '';
                if (!empty($question['showIf']['id']) && isset($question['showIf']['lte'])) {
                    $show = ' data-show-id="' . nk_h($question['showIf']['id']) . '" data-show-lte="' . (int) $question['showIf']['lte'] . '" hidden';
                }
                ?>
                <label class="form-section"<?php echo $show; ?>>
                    <span class="nk-q"><?php echo nk_h($question['prompt']); ?></span>
                    <?php if ($question['type'] === 'score') { ?>
                        <input class="modern-input" type="number" min="0" max="10" name="answers[<?php echo nk_h($question['id']); ?>]" data-qid="<?php echo nk_h($question['id']); ?>">
                    <?php } else { ?>
                        <textarea class="modern-input" name="answers[<?php echo nk_h($question['id']); ?>]" rows="3"></textarea>
                    <?php } ?>
                </label>
            <?php } ?>
            <div class="nk-actions">
                <?php if ($voice) { ?><button type="button" class="btn-secondary" id="nkRead">Read aloud</button><?php } ?>
                <button class="btn-primary" type="submit">Submit</button>
            </div>
        </form>
    <?php } ?>
</main>
<script>
document.querySelectorAll('[data-qid]').forEach((input) => {
    input.addEventListener('input', () => {
        document.querySelectorAll('[data-show-id]').forEach((field) => {
            const source = document.querySelector('[data-qid="' + field.dataset.showId + '"]');
            const value = source ? Number(source.value) : NaN;
            field.hidden = !(source && source.value !== '' && value <= Number(field.dataset.showLte));
        });
    });
});
const read = document.getElementById('nkRead');
if (read && window.speechSynthesis) {
    read.addEventListener('click', () => {
        const text = Array.from(document.querySelectorAll('.nk-q')).map((node) => node.textContent).join('. ');
        const utter = new SpeechSynthesisUtterance(text);
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utter);
    });
}
</script>
</body>
</html>
