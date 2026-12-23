<?php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/nkabom.php';
db_available();
header('Content-Type: application/json; charset=utf-8');
$raw = file_get_contents('php://input');
$body = json_decode((string) $raw, true);
if (!is_array($body)) {
    $body = $_POST;
}
echo json_encode(nkabom_ussd(
    isset($body['org']) ? $body['org'] : '',
    isset($body['identity']) ? $body['identity'] : '',
    isset($body['choice']) ? $body['choice'] : ''
));
