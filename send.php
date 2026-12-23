<?php
/**
 * Campaign Studio mail endpoint. Sends one message through Brevo SMTP.
 */
ob_start();
if (function_exists('ini_set')) {
    @ini_set('display_errors', '0');
}
if (function_exists('error_reporting')) {
    error_reporting(0);
}

function send_cors() {
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: SAMEORIGIN');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('Cache-Control: no-store');
    header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, X-Studio-Key, X-Studio-Session');
    $origin = isset($_SERVER['HTTP_ORIGIN']) ? (string) $_SERVER['HTTP_ORIGIN'] : '';
    $host = isset($_SERVER['HTTP_HOST']) ? (string) $_SERVER['HTTP_HOST'] : '';
    if ($origin === '' || $host === '') {
        return;
    }
    $parts = parse_url($origin);
    $originHost = is_array($parts) && isset($parts['host']) ? (string) $parts['host'] : '';
    $expected = preg_replace('/:\d+$/', '', $host);
    if ($originHost !== '' && strcasecmp($originHost, $expected) === 0) {
        header('Access-Control-Allow-Origin: ' . $origin);
        header('Vary: Origin');
    }
}

function send_json($payload, $code = 200) {
    while (ob_get_level() > 0) {
        ob_end_clean();
    }
    if (!headers_sent()) {
        http_response_code((int) $code);
        send_cors();
        header('Content-Type: application/json; charset=utf-8');
    }
    $flags = JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE;
    if (defined('JSON_INVALID_UTF8_SUBSTITUTE')) {
        $flags |= JSON_INVALID_UTF8_SUBSTITUTE;
    }
    $json = json_encode($payload, $flags);
    if ($json === false) {
        $json = json_encode(array(
            'ok' => !empty($payload['ok']),
            'messageId' => isset($payload['messageId']) ? (string) $payload['messageId'] : '',
            'error' => empty($payload['ok']) ? 'Could not encode the mail response.' : ''
        ));
    }
    echo $json;
    exit;
}

if (isset($_SERVER['REQUEST_METHOD']) && $_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    while (ob_get_level() > 0) {
        ob_end_clean();
    }
    http_response_code(204);
    send_cors();
    exit;
}

if (!defined('LIBRARY_WRITE_KEY')) {
    define('LIBRARY_WRITE_KEY', 'tha-campaign-library');
}

try {
    require_once __DIR__ . '/mailer.php';
} catch (Throwable $err) {
    send_json(array(
        'ok' => false,
        'configured' => false,
        'error' => 'The mail helper could not load.'
    ), 500);
}

function send_request_key() {
    if (!empty($_SERVER['HTTP_X_STUDIO_KEY'])) {
        return (string) $_SERVER['HTTP_X_STUDIO_KEY'];
    }
    if (function_exists('apache_request_headers')) {
        $headers = apache_request_headers();
        if (is_array($headers)) {
            foreach ($headers as $name => $value) {
                if (strcasecmp((string) $name, 'X-Studio-Key') === 0) {
                    return (string) $value;
                }
            }
        }
    }
    return '';
}

$key = send_request_key();
if (!hash_equals(LIBRARY_WRITE_KEY, $key)) {
    send_json(array('ok' => false, 'error' => 'Not allowed'), 403);
}

if (!function_exists('db_available')) {
    send_json(array('ok' => false, 'error' => 'Sign in to continue.'), 401);
}
try {
    if (!db_available() || !function_exists('studio_bind_request')) {
        send_json(array('ok' => false, 'error' => 'Sign in to continue.'), 401);
    }
    studio_bind_request();
} catch (Throwable $err) {
    send_json(array('ok' => false, 'error' => 'Sign in to continue.'), 401);
}
if (!function_exists('studio_actor_id') || studio_actor_id() <= 0) {
    send_json(array('ok' => false, 'error' => 'Sign in to continue.'), 401);
}

function send_status_payload() {
    try {
        return brevo_public_status();
    } catch (Throwable $err) {
        return array(
            'ok' => false,
            'configured' => false,
            'error' => 'Could not read mail settings.'
        );
    }
}

$method = isset($_SERVER['REQUEST_METHOD']) ? $_SERVER['REQUEST_METHOD'] : 'GET';
if ($method === 'GET') {
    $status = send_status_payload();
    send_json($status, !empty($status['ok']) ? 200 : 400);
}

if ($method !== 'POST') {
    send_json(array('ok' => false, 'error' => 'Method not allowed'), 405);
}

$raw = file_get_contents('php://input');
if (!is_string($raw) || strlen($raw) > 12000000) {
    send_json(array('ok' => false, 'error' => 'That message is too large to send.'), 413);
}

$body = json_decode($raw, true);
if (!is_array($body)) {
    send_json(array('ok' => false, 'error' => 'Could not read that request.'), 400);
}

$action = isset($body['action']) ? (string) $body['action'] : 'send';
try {
    if (function_exists('db_available')) {
        db_available();
    }
    if ($action === 'status') {
        $status = send_status_payload();
        send_json($status, !empty($status['ok']) ? 200 : 400);
    }
    if ($action === 'save') {
        if (!function_exists('studio_is_org_admin') || !studio_is_org_admin()) {
            send_json(array('ok' => false, 'error' => 'Only an institution admin can change the mail settings.'), 403);
        }
        if (studio_org_id() <= 1 && studio_actor_role() !== 'platform') {
            send_json(array('ok' => false, 'error' => 'Only a platform admin can change the platform mail relay.'), 403);
        }
        brevo_save_secrets($body);
        $status = send_status_payload();
        $status['saved'] = true;
        send_json($status);
    }
    if ($action === 'disconnect') {
        if (!function_exists('studio_is_org_admin') || !studio_is_org_admin()) {
            send_json(array('ok' => false, 'error' => 'Only an institution admin can change the mail settings.'), 403);
        }
        brevo_disconnect_own();
        send_json(send_status_payload());
    }
    if (function_exists('studio_bind_request')) {
        studio_bind_request();
    }
    if ($action === 'flyer') {
        $content = isset($body['content']) ? (string) $body['content'] : '';
        $binary = base64_decode($content, true);
        if ($binary === false) {
            send_json(array('ok' => false, 'error' => 'Could not read that image.'), 400);
        }
        $stored = studio_store_flyer(
            isset($body['name']) ? $body['name'] : 'flyer',
            isset($body['type']) ? $body['type'] : 'image/jpeg',
            $binary
        );
        send_json(array('ok' => true, 'flyer' => $stored));
    }
    if ($action === 'send' || $action === 'test') {
        $email = isset($body['to_email']) ? $body['to_email'] : '';
        if (function_exists('studio_assert_can_send')) {
            studio_assert_can_send($email);
        }
        $result = brevo_send_mail($body);
        if (function_exists('studio_charge_send')) {
            studio_charge_send(1);
        }
        send_json($result);
    }
    send_json(array('ok' => false, 'error' => 'Unknown mail action.'), 400);
} catch (RuntimeException $err) {
    if (function_exists('studio_note_send_failure')) {
        studio_note_send_failure(
            isset($body['to_email']) ? $body['to_email'] : '',
            $err->getMessage(),
            isset($body['open_token']) ? $body['open_token'] : ''
        );
    }
    send_json(array('ok' => false, 'error' => $err->getMessage()), 400);
} catch (Throwable $err) {
    send_json(array('ok' => false, 'error' => 'The mail server could not send this message.'), 500);
}
