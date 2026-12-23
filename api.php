<?php
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/suite.php';
db_available();
header('Content-Type: application/json; charset=utf-8');

$secret = '';
if (isset($_SERVER['HTTP_AUTHORIZATION']) && stripos($_SERVER['HTTP_AUTHORIZATION'], 'Bearer ') === 0) {
    $secret = trim(substr($_SERVER['HTTP_AUTHORIZATION'], 7));
} elseif (isset($_SERVER['REDIRECT_HTTP_AUTHORIZATION']) && stripos($_SERVER['REDIRECT_HTTP_AUTHORIZATION'], 'Bearer ') === 0) {
    $secret = trim(substr($_SERVER['REDIRECT_HTTP_AUTHORIZATION'], 7));
}
$org = suite_api_org($secret);
if ($org < 1) {
    http_response_code(401);
    echo json_encode(array('ok' => false, 'error' => 'Send Authorization: Bearer with a workspace key.'));
    exit;
}
if (function_exists('studio_set_org')) {
    studio_set_org($org);
}
$resource = isset($_GET['resource']) ? preg_replace('/[^a-z_]/', '', (string) $_GET['resource']) : '';
$raw = file_get_contents('php://input');
$body = json_decode((string) $raw, true);
if (!is_array($body)) {
    $body = $_POST;
}
echo json_encode(suite_api($org, $_SERVER['REQUEST_METHOD'] === 'POST' ? 'POST' : 'GET', $resource, $body));
