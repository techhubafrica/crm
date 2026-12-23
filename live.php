<?php
/**
 * Long-poll channel for Campaign Studio.
 * Holds the request until a new studio_live row appears, or about 18 seconds pass.
 */
if (function_exists('ini_set')) {
    @ini_set('display_errors', '0');
}
@set_time_limit(30);
@ignore_user_abort(true);

while (ob_get_level() > 0) {
    ob_end_clean();
}

header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
header('X-Accel-Buffering: no');
header('Content-Type: application/json; charset=utf-8');

function library_deny($code, $message) {
    http_response_code((int) $code);
    echo json_encode(array('ok' => false, 'error' => (string) $message), JSON_UNESCAPED_UNICODE);
    exit;
}

if (isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$key = '';
if (!empty($_SERVER['HTTP_X_STUDIO_KEY'])) {
    $key = (string) $_SERVER['HTTP_X_STUDIO_KEY'];
}
if (!hash_equals('tha-campaign-library', $key)) {
    library_deny(403, 'Not allowed');
}

require_once __DIR__ . '/db.php';
if (!function_exists('studio_bind_request')) {
    require_once __DIR__ . '/tenant.php';
}

try {
    studio_bind_request();
    studio_require_session();
    $since = isset($_GET['since']) ? (int) $_GET['since'] : 0;
    if (!empty($_GET['boot'])) {
        echo json_encode(array(
            'ok' => true,
            'cursor' => studio_live_cursor(),
            'events' => array()
        ), JSON_UNESCAPED_UNICODE);
        exit;
    }
    $platform = studio_actor_role() === 'platform';
    $orgId = studio_org_id();
    $deadline = microtime(true) + 18;
    $events = array();
    while (microtime(true) < $deadline) {
        if (connection_aborted()) {
            exit;
        }
        $events = studio_live_since($since, $platform, $orgId);
        if ($events) {
            break;
        }
        usleep(350000);
    }
    $cursor = $since;
    if ($events) {
        $cursor = (int) $events[count($events) - 1]['id'];
    }
    echo json_encode(array(
        'ok' => true,
        'cursor' => $cursor,
        'events' => $events
    ), JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
    library_deny(500, 'Live channel unavailable.');
}
