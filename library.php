<?php
/**
 * Shared templates, events, and settings for Campaign Studio.
 * Upload this file with the rest of the site. It writes library.json
 * in this folder so every browser sees the same saved workspace.
 */
ob_start();
if (function_exists('ini_set')) {
    @ini_set('display_errors', '0');
}

header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: SAMEORIGIN');
header('Referrer-Policy: strict-origin-when-cross-origin');
header('Cache-Control: no-store');
library_send_cors();

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    while (ob_get_level() > 0) {
        ob_end_clean();
    }
    http_response_code(204);
    exit;
}

define('LIBRARY_WRITE_KEY', 'tha-campaign-library');

require_once __DIR__ . '/db.php';

$file = __DIR__ . '/library.json';
$key = library_request_key();
if (!hash_equals(LIBRARY_WRITE_KEY, $key)) {
    library_deny(403, 'Not allowed');
}

$method = isset($_SERVER['REQUEST_METHOD']) ? $_SERVER['REQUEST_METHOD'] : 'GET';
try {
    if (db_available()) {
        library_handle_with_database($method);
    }
} catch (Throwable $err) {
    library_deny(500, 'Could not save to the database.');
}
library_deny(503, 'The workspace database is not reachable. Try again shortly.');
if ($method === 'GET') {
    $data = library_with_lock($file, false, function ($fp, $data) {
        return $data;
    });
    library_send($data);
}

if ($method !== 'POST') {
    library_deny(405, 'Method not allowed');
}

$raw = file_get_contents('php://input');
if (!is_string($raw) || strlen($raw) > 8000000) {
    library_deny(413, 'That save is too large to share.');
}

$body = json_decode($raw, true);
if (!is_array($body)) {
    library_deny(400, 'Could not read that save.');
}

$kind = isset($body['kind']) ? (string) $body['kind'] : '';
$action = isset($body['action']) ? (string) $body['action'] : '';
if ($kind === 'history') {
    $data = library_with_lock($file, true, function ($fp, $data) use ($action, $body) {
        if (!isset($data['history']) || !is_array($data['history'])) {
            $data['history'] = array();
        }
        if ($action === 'clear') {
            $data['history'] = array();
            library_write($fp, $data);
            return $data;
        }
        if ($action === 'delete') {
            $id = library_clean_id(isset($body['id']) ? $body['id'] : '');
            if ($id === '') {
                library_deny(400, 'Missing item id.');
            }
            $data['history'] = library_remove_id($data['history'], $id);
            library_write($fp, $data);
            return $data;
        }
        if ($action !== 'upsert') {
            library_deny(400, 'Unknown save action.');
        }
        $item = isset($body['item']) && is_array($body['item']) ? library_clean_history($body['item']) : null;
        if (!$item) {
            library_deny(400, 'Missing item.');
        }
        $data['history'] = library_upsert_item($data['history'], $item);
        library_write($fp, $data);
        return $data;
    });
    library_send($data);
}
if ($kind !== 'templates' && $kind !== 'events' && $kind !== 'settings') {
    library_deny(400, 'Unknown library.');
}
if ($action !== 'upsert' && $action !== 'delete') {
    library_deny(400, 'Unknown save action.');
}
if ($kind === 'settings' && $action !== 'upsert') {
    library_deny(400, 'Unknown save action.');
}

$data = library_with_lock($file, true, function ($fp, $data) use ($kind, $action, $body) {
    if ($kind === 'settings') {
        $item = isset($body['item']) && is_array($body['item']) ? $body['item'] : null;
        $scope = $item && isset($item['scope']) ? (string) $item['scope'] : '';
        if ($scope === 'config') {
            $current = isset($data['settings']['config']) && is_array($data['settings']['config'])
                ? $data['settings']['config']
                : array();
            $data['settings']['config'] = library_stamp_settings(array_merge($current, library_clean_config($item)));
            if (function_exists('studio_cache_org_logo')) {
                studio_cache_org_logo($data['settings']['config']);
            }
        } elseif ($scope === 'auth') {
            $clean = library_clean_auth($item);
            if (!$clean) {
                library_deny(400, 'Login email and password are required.');
            }
            $data['settings']['auth'] = library_stamp_settings($clean);
        } else {
            library_deny(400, 'Unknown settings.');
        }
        library_write($fp, $data);
        return $data;
    }
    if ($action === 'delete') {
        $id = library_clean_id(isset($body['id']) ? $body['id'] : '');
        if ($id === '') {
            library_deny(400, 'Missing item id.');
        }
        $data[$kind] = library_remove_id($data[$kind], $id);
    } else {
        $item = isset($body['item']) && is_array($body['item']) ? $body['item'] : null;
        if (!$item) {
            library_deny(400, 'Missing item.');
        }
        $clean = $kind === 'templates' ? library_clean_template($item) : library_clean_event($item);
        if (!$clean) {
            library_deny(400, 'Name is required.');
        }
        $clean = library_stamp($clean, library_find($data[$kind], $clean['id']));
        $data[$kind] = library_upsert_item($data[$kind], $clean);
    }
    library_write($fp, $data);
    return $data;
});

library_send($data);

function library_send_cors() {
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

function library_request_key() {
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

function library_json_flags() {
    $flags = JSON_UNESCAPED_UNICODE;
    if (defined('JSON_UNESCAPED_SLASHES')) {
        $flags |= JSON_UNESCAPED_SLASHES;
    }
    if (defined('JSON_INVALID_UTF8_SUBSTITUTE')) {
        $flags |= JSON_INVALID_UTF8_SUBSTITUTE;
    }
    return $flags;
}

function library_flush_output() {
    while (ob_get_level() > 0) {
        ob_end_clean();
    }
}

function library_deny($code, $message) {
    library_flush_output();
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(array('ok' => false, 'error' => $message), library_json_flags());
    exit;
}

function library_send($data) {
    library_flush_output();
    header('Content-Type: application/json; charset=utf-8');
    $payload = array(
        'ok' => true,
        'templates' => array_values($data['templates']),
        'events' => array_values($data['events']),
        'settings' => $data['settings']
    );
    if (isset($data['history']) && is_array($data['history'])) {
        $history = array_values($data['history']);
        if (function_exists('studio_apply_opens_to_history')) {
            $history = studio_apply_opens_to_history($history);
        }
        $payload['history'] = $history;
    }
    if (isset($data['workspace'])) {
        $payload['workspace'] = $data['workspace'];
    }
    $json = json_encode($payload, library_json_flags());
    if ($json === false) {
        $json = json_encode(array('ok' => true, 'saved' => true), library_json_flags());
    }
    echo $json;
    exit;
}

function library_empty_settings() {
    return array(
        'config' => array('updatedAt' => 0),
        'auth' => array('updatedAt' => 0)
    );
}

function library_normalize($data) {
    if (!isset($data['templates']) || !is_array($data['templates'])) {
        $data['templates'] = array();
    }
    if (!isset($data['events']) || !is_array($data['events'])) {
        $data['events'] = array();
    }
    if (!isset($data['settings']) || !is_array($data['settings'])) {
        $data['settings'] = library_empty_settings();
    }
    if (!isset($data['settings']['config']) || !is_array($data['settings']['config'])) {
        $data['settings']['config'] = array('updatedAt' => 0);
    }
    if (!isset($data['settings']['auth']) || !is_array($data['settings']['auth'])) {
        $data['settings']['auth'] = array('updatedAt' => 0);
    }
    if (!isset($data['history']) || !is_array($data['history'])) {
        $data['history'] = array();
    }
    return $data;
}

function library_empty() {
    return library_normalize(array());
}

function library_decode($raw) {
    $data = json_decode($raw, true);
    if (!is_array($data)) {
        return library_empty();
    }
    return library_normalize($data);
}

function library_read_handle($fp) {
    rewind($fp);
    $raw = stream_get_contents($fp);
    return library_decode(is_string($raw) ? $raw : '');
}

function library_write($fp, $data) {
    rewind($fp);
    ftruncate($fp, 0);
    $data = library_normalize($data);
    fwrite($fp, json_encode(array(
        'templates' => array_values($data['templates']),
        'events' => array_values($data['events']),
        'settings' => $data['settings'],
        'history' => array_values($data['history'])
    ), library_json_flags()));
    fflush($fp);
}

function library_with_lock($file, $exclusive, $fn) {
    $fp = fopen($file, 'c+');
    if (!$fp) {
        library_deny(500, 'Could not open the shared library. Make this folder writable.');
    }
    if (!flock($fp, $exclusive ? LOCK_EX : LOCK_SH)) {
        fclose($fp);
        library_deny(500, 'Could not lock the shared library.');
    }
    $data = library_read_handle($fp);
    $result = $fn($fp, $data);
    flock($fp, LOCK_UN);
    fclose($fp);
    return $result;
}

function library_stamp_settings($item) {
    $item['updatedAt'] = (int) round(microtime(true) * 1000);
    return $item;
}

function library_clean_http_url($value) {
    $url = trim((string) $value);
    if ($url === '') {
        return '';
    }
    if (strlen($url) > 2000 || !preg_match('/^https?:\/\//i', $url)) {
        return '';
    }
    return $url;
}

function library_clean_config($item) {
    $config = array();
    $textKeys = array(
        'publicKey' => 200,
        'serviceId' => 200,
        'templateId' => 200,
        'fromName' => 200
    );
    foreach ($textKeys as $key => $max) {
        if (array_key_exists($key, $item)) {
            $config[$key] = library_clean_text($item[$key], $max);
        }
    }
    if (array_key_exists('openTrackUrl', $item)) {
        $config['openTrackUrl'] = library_clean_http_url($item['openTrackUrl']);
    }
    if (array_key_exists('logoUrl', $item)) {
        $config['logoUrl'] = library_clean_logo_url($item['logoUrl']);
    }
    if (array_key_exists('logoDataUrl', $item)) {
        $config['logoDataUrl'] = library_clean_logo_data($item['logoDataUrl']);
    }
    foreach (array('fromEmail', 'senderEmail') as $key) {
        if (!array_key_exists($key, $item)) {
            continue;
        }
        $email = strtolower(trim((string) $item[$key]));
        $config[$key] = filter_var($email, FILTER_VALIDATE_EMAIL) ? $email : '';
    }
    if (array_key_exists('repliesEnabled', $item)) {
        $config['repliesEnabled'] = !empty($item['repliesEnabled']);
    }
    if (array_key_exists('sendMode', $item)) {
        $config['sendMode'] = ((string) $item['sendMode'] === 'batch') ? 'batch' : 'immediate';
    }
    if (array_key_exists('batchSize', $item)) {
        $size = (int) $item['batchSize'];
        if ($size < 1) {
            $size = 1;
        }
        if ($size > 1000) {
            $size = 1000;
        }
        $config['batchSize'] = $size;
    }
    if (array_key_exists('batchIntervalMinutes', $item)) {
        $minutes = (int) $item['batchIntervalMinutes'];
        if ($minutes < 1) {
            $minutes = 1;
        }
        if ($minutes > 120) {
            $minutes = 120;
        }
        $config['batchIntervalMinutes'] = $minutes;
    }
    return $config;
}

function library_clean_auth($item) {
    $email = strtolower(trim((string) (isset($item['email']) ? $item['email'] : '')));
    $password = (string) (isset($item['password']) ? $item['password'] : '');
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || $password === '' || strlen($password) > 200) {
        return null;
    }
    return array(
        'email' => $email,
        'password' => $password
    );
}

function library_clean_id($value) {
    $id = preg_replace('/[^a-zA-Z0-9_-]/', '', (string) $value);
    $length = strlen($id);
    if ($length < 8 || $length > 80) {
        return '';
    }
    return $id;
}

function library_clean_text($value, $max) {
    $text = trim(preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F]/', '', (string) $value));
    if (strlen($text) > $max) {
        $text = substr($text, 0, $max);
    }
    return $text;
}

function library_clean_logo_url($value) {
    $url = trim((string) $value);
    if (strlen($url) > 2000 || !preg_match('/^https?:\/\//i', $url)) {
        return '';
    }
    return $url;
}

function library_clean_logo_data($value) {
    $logo = trim((string) $value);
    if (strlen($logo) < 32 || strlen($logo) >= 700000) {
        return '';
    }
    if (!preg_match('/^data:image\/(jpeg|jpg|png|gif|webp);base64,/i', $logo)) {
        return '';
    }
    return $logo;
}

function library_clean_people($people, $emails) {
    $clean = array();
    $seen = array();
    $sources = array();
    if (is_array($people)) {
        foreach ($people as $person) {
            if (!is_array($person)) {
                continue;
            }
            $sources[] = array(
                'name' => isset($person['name']) ? $person['name'] : '',
                'email' => isset($person['email']) ? $person['email'] : ''
            );
        }
    }
    if (!count($sources) && is_array($emails)) {
        foreach ($emails as $email) {
            $sources[] = array('name' => '', 'email' => $email);
        }
    }
    foreach ($sources as $person) {
        $email = strtolower(trim((string) $person['email']));
        if ($email === '' || isset($seen[$email]) || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            continue;
        }
        $seen[$email] = true;
        $clean[] = array(
            'name' => library_clean_text($person['name'], 200),
            'email' => $email
        );
        if (count($clean) >= 8000) {
            break;
        }
    }
    return $clean;
}

function library_stamp($item, $existing) {
    $now = (int) round(microtime(true) * 1000);
    $created = 0;
    if ($existing && !empty($existing['createdAt'])) {
        $created = (int) $existing['createdAt'];
    } elseif (!empty($item['createdAt'])) {
        $created = (int) $item['createdAt'];
    }
    if ($created <= 0) {
        $created = $now;
    }
    $item['createdAt'] = $created;
    $item['updatedAt'] = $now;
    return $item;
}

function library_find($list, $id) {
    foreach ($list as $item) {
        if (is_array($item) && isset($item['id']) && $item['id'] === $id) {
            return $item;
        }
    }
    return null;
}

function library_remove_id($list, $id) {
    $next = array();
    foreach ($list as $item) {
        if (!is_array($item) || !isset($item['id']) || $item['id'] !== $id) {
            $next[] = $item;
        }
    }
    return $next;
}

function library_upsert_item($list, $item) {
    $next = array();
    $replaced = false;
    foreach ($list as $current) {
        if (is_array($current) && isset($current['id']) && $current['id'] === $item['id']) {
            $next[] = $item;
            $replaced = true;
        } else {
            $next[] = $current;
        }
    }
    if (!$replaced) {
        $next[] = $item;
    }
    return $next;
}

function library_clean_template($item) {
    $id = library_clean_id(isset($item['id']) ? $item['id'] : '');
    $name = library_clean_text(isset($item['name']) ? $item['name'] : '', 200);
    if ($id === '' || $name === '') {
        return null;
    }
    return array(
        'id' => $id,
        'name' => $name,
        'subject' => library_clean_text(isset($item['subject']) ? $item['subject'] : '', 300),
        'message' => library_clean_text(isset($item['message']) ? $item['message'] : '', 50000),
        'logoUrl' => library_clean_logo_url(isset($item['logoUrl']) ? $item['logoUrl'] : ''),
        'logoDataUrl' => library_clean_logo_data(isset($item['logoDataUrl']) ? $item['logoDataUrl'] : ''),
        'category' => library_clean_text(isset($item['category']) ? $item['category'] : 'announcement', 40),
        'isDefault' => !empty($item['isDefault']),
        'createdAt' => isset($item['createdAt']) ? (int) $item['createdAt'] : 0,
        'updatedAt' => isset($item['updatedAt']) ? (int) $item['updatedAt'] : 0
    );
}

function library_clean_event($item) {
    $id = library_clean_id(isset($item['id']) ? $item['id'] : '');
    $name = library_clean_text(isset($item['name']) ? $item['name'] : '', 200);
    if ($id === '' || $name === '') {
        return null;
    }
    $people = library_clean_people(
        isset($item['people']) ? $item['people'] : array(),
        isset($item['emails']) ? $item['emails'] : array()
    );
    $emails = array();
    foreach ($people as $person) {
        $emails[] = $person['email'];
    }
    return array(
        'id' => $id,
        'name' => $name,
        'description' => library_clean_text(isset($item['description']) ? $item['description'] : '', 1000),
        'people' => $people,
        'emails' => $emails,
        'createdAt' => isset($item['createdAt']) ? (int) $item['createdAt'] : 0,
        'updatedAt' => isset($item['updatedAt']) ? (int) $item['updatedAt'] : 0
    );
}

function library_clean_email_list($value, $limit) {
    $clean = array();
    $seen = array();
    if (!is_array($value)) {
        return $clean;
    }
    foreach ($value as $email) {
        $email = strtolower(trim((string) $email));
        if ($email === '' || isset($seen[$email]) || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            continue;
        }
        $seen[$email] = true;
        $clean[] = $email;
        if (count($clean) >= $limit) {
            break;
        }
    }
    return $clean;
}

function library_clean_history($item) {
    if (!is_array($item)) {
        return null;
    }
    $id = library_clean_id(isset($item['id']) ? $item['id'] : '');
    if ($id === '') {
        return null;
    }
    $recipients = library_clean_email_list(isset($item['recipients']) ? $item['recipients'] : array(), 8000);
    $succeeded = library_clean_email_list(isset($item['succeededEmails']) ? $item['succeededEmails'] : array(), 8000);
    $failed = library_clean_email_list(isset($item['failedEmails']) ? $item['failedEmails'] : array(), 8000);
    $opens = array();
    if (isset($item['recipientOpens']) && is_array($item['recipientOpens'])) {
        foreach ($item['recipientOpens'] as $email => $rec) {
            $key = strtolower(trim((string) $email));
            if ($key === '' || !filter_var($key, FILTER_VALIDATE_EMAIL) || !is_array($rec)) {
                continue;
            }
            $token = preg_replace('/[^a-zA-Z0-9_-]/', '', (string) (isset($rec['token']) ? $rec['token'] : ''));
            $opens[$key] = array(
                'token' => $token,
                'openedAt' => !empty($rec['openedAt']) ? (int) $rec['openedAt'] : null,
                'lastOpenedAt' => !empty($rec['lastOpenedAt']) ? (int) $rec['lastOpenedAt'] : null,
                'openCount' => isset($rec['openCount']) ? (int) $rec['openCount'] : 0
            );
        }
    }
    $details = array();
    if (isset($item['failedDetails']) && is_array($item['failedDetails'])) {
        foreach ($item['failedDetails'] as $line) {
            $details[] = library_clean_text($line, 2000);
            if (count($details) >= 8000) {
                break;
            }
        }
    }
    $attachments = array();
    if (isset($item['attachmentNames']) && is_array($item['attachmentNames'])) {
        foreach ($item['attachmentNames'] as $name) {
            $attachments[] = library_clean_text($name, 300);
            if (count($attachments) >= 20) {
                break;
            }
        }
    }
    $created = isset($item['createdAt']) ? (int) $item['createdAt'] : 0;
    if ($created <= 0) {
        $created = db_now();
    }
    $updated = isset($item['updatedAt']) ? (int) $item['updatedAt'] : $created;
    return array(
        'id' => $id,
        'createdAt' => $created,
        'updatedAt' => $updated,
        'eventName' => library_clean_text(isset($item['eventName']) ? $item['eventName'] : '', 200),
        'subject' => library_clean_text(isset($item['subject']) ? $item['subject'] : '', 300),
        'message' => library_clean_text(isset($item['message']) ? $item['message'] : '', 200000),
        'fromName' => library_clean_text(isset($item['fromName']) ? $item['fromName'] : '', 200),
        'fromEmail' => library_clean_text(isset($item['fromEmail']) ? $item['fromEmail'] : '', 190),
        'replyTo' => library_clean_text(isset($item['replyTo']) ? $item['replyTo'] : '', 190),
        'logoUrl' => library_clean_logo_url(isset($item['logoUrl']) ? $item['logoUrl'] : ''),
        'attachmentNames' => $attachments,
        'recipients' => $recipients,
        'succeededEmails' => $succeeded,
        'failedEmails' => $failed,
        'recipientOpens' => $opens,
        'success' => isset($item['success']) ? (int) $item['success'] : count($succeeded),
        'failed' => isset($item['failed']) ? (int) $item['failed'] : count($failed),
        'failedDetails' => $details,
        'sendMode' => (isset($item['sendMode']) && (string) $item['sendMode'] === 'batch') ? 'batch' : 'immediate',
        'batchSize' => isset($item['batchSize']) ? (int) $item['batchSize'] : 0,
        'batchCount' => isset($item['batchCount']) ? (int) $item['batchCount'] : 0,
        'batchesDone' => isset($item['batchesDone']) ? (int) $item['batchesDone'] : 0,
        'stopped' => !empty($item['stopped']),
        'pendingEmails' => library_clean_email_list(isset($item['pendingEmails']) ? $item['pendingEmails'] : array(), 8000),
        'reminderMinutes' => isset($item['reminderMinutes'])
            ? max(0, min(20160, (int) $item['reminderMinutes']))
            : (isset($item['reminderHours']) ? max(0, min(20160, (int) $item['reminderHours'] * 60)) : 0),
        'reminderHours' => isset($item['reminderHours'])
            ? (int) $item['reminderHours']
            : (isset($item['reminderMinutes']) ? (int) ceil(((int) $item['reminderMinutes']) / 60) : 0),
        'reminderCondition' => in_array((string) (isset($item['reminderCondition']) ? $item['reminderCondition'] : ''), array('not_opened', 'not_clicked', 'not_replied'), true)
            ? (string) $item['reminderCondition'] : 'not_opened',
        'reminderSubject' => library_clean_text(isset($item['reminderSubject']) ? $item['reminderSubject'] : '', 300),
        'reminderMessage' => library_clean_text(isset($item['reminderMessage']) ? $item['reminderMessage'] : '', 20000)
    );
}

function library_import_legacy_library() {
    if (db_meta_get('legacy_library_import') === '1') {
        return;
    }
    $file = __DIR__ . '/library.json';
    if (is_file($file)) {
        $data = json_decode((string) file_get_contents($file), true);
        if (is_array($data)) {
            if (!empty($data['templates']) && is_array($data['templates'])) {
                foreach ($data['templates'] as $item) {
                    if (!is_array($item)) {
                        continue;
                    }
                    $clean = library_clean_template($item);
                    if (!$clean) {
                        continue;
                    }
                    if (!empty($item['createdAt'])) {
                        $clean['createdAt'] = (int) $item['createdAt'];
                    }
                    if (!empty($item['updatedAt'])) {
                        $clean['updatedAt'] = (int) $item['updatedAt'];
                    }
                    db_upsert_template($clean);
                }
            }
            if (!empty($data['events']) && is_array($data['events'])) {
                foreach ($data['events'] as $item) {
                    if (!is_array($item)) {
                        continue;
                    }
                    $clean = library_clean_event($item);
                    if (!$clean) {
                        continue;
                    }
                    if (!empty($item['createdAt'])) {
                        $clean['createdAt'] = (int) $item['createdAt'];
                    }
                    if (!empty($item['updatedAt'])) {
                        $clean['updatedAt'] = (int) $item['updatedAt'];
                    }
                    db_upsert_event($clean);
                }
            }
            if (!empty($data['settings']['config']) && is_array($data['settings']['config'])) {
                db_save_config(library_clean_config($data['settings']['config']));
            }
            if (!empty($data['settings']['auth']) && is_array($data['settings']['auth'])) {
                $auth = $data['settings']['auth'];
                $email = isset($auth['email']) ? $auth['email'] : '';
                $password = isset($auth['password']) ? $auth['password'] : '';
                $updated = isset($auth['updatedAt']) ? (int) $auth['updatedAt'] : db_now();
                if ($email !== '' && $password !== '') {
                    db_set_user_password($email, $password, $updated);
                }
            }
        }
    }
    db_meta_set('legacy_library_import', '1');
}

function library_handle_with_database($method) {
    try {
        library_handle_with_database_body($method);
    } catch (Throwable $err) {
        library_deny(500, 'Could not save to the database.');
    }
}

function library_handle_with_database_body($method) {
    library_import_legacy_library();
    if (function_exists('studio_bind_request')) {
        studio_bind_request();
    }
    if (function_exists('studio_sweep_retention')) {
        studio_sweep_retention();
    }
    $view = isset($_GET['view']) ? preg_replace('/[^a-z_]/', '', (string) $_GET['view']) : '';
    if ($method === 'GET' && ($view === 'plans' || $view === 'status' || $view === 'public_config') && function_exists('studio_handle_view')) {
        studio_handle_view($view);
    }
    if ($method === 'GET' && $view === 'auth_config') {
        library_flush_output();
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(array(
            'ok' => true,
            'googleClientId' => function_exists('studio_google_ready') && studio_google_ready() ? studio_google_client_id() : '',
            'googleEnabled' => function_exists('studio_google_ready') && studio_google_ready()
        ), library_json_flags());
        exit;
    }
    if ($method === 'GET') {
        if (function_exists('studio_require_session')) {
            studio_require_session();
        }
        if ($view !== '' && function_exists('studio_handle_view')) {
            studio_handle_view($view);
        }
        library_send(db_library());
    }
    if ($method !== 'POST') {
        library_deny(405, 'Method not allowed');
    }

    $raw = file_get_contents('php://input');
    if (!is_string($raw) || strlen($raw) > 8000000) {
        library_deny(413, 'That save is too large to share.');
    }
    $body = json_decode($raw, true);
    if (!is_array($body)) {
        library_deny(400, 'Could not read that save.');
    }

    $kind = isset($body['kind']) ? (string) $body['kind'] : '';
    $action = isset($body['action']) ? (string) $body['action'] : '';

    if ($kind === 'public_contact' && $action === 'submit') {
        if (!function_exists('studio_submit_public_contact')) {
            library_deny(503, 'Contact service is unavailable.');
        }
        $item = isset($body['item']) && is_array($body['item']) ? $body['item'] : $body;
        $res = studio_submit_public_contact($item);
        if (empty($res['ok'])) {
            library_deny(400, isset($res['error']) ? (string) $res['error'] : 'Could not send your message.');
        }
        library_flush_output();
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($res, library_json_flags());
        exit;
    }

    if ($kind === 'auth' && $action === 'google_report') {
        $code = isset($body['code']) ? (string) $body['code'] : '';
        $origin = isset($body['origin']) ? (string) $body['origin'] : '';
        if (function_exists('studio_google_note_fault')) {
            studio_google_note_fault($code, $origin);
        }
        library_flush_output();
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(array('ok' => true), library_json_flags());
        exit;
    }

    if ($kind === 'auth' && ($action === 'login' || $action === 'google')) {
        if ($action === 'google') {
            $user = function_exists('studio_google_login')
                ? studio_google_login(isset($body['credential']) ? $body['credential'] : '')
                : array('error' => 'Google sign-in is not available.');
            if (is_array($user) && !empty($user['needsSignup']) && !empty($user['signup'])) {
                library_flush_output();
                header('Content-Type: application/json; charset=utf-8');
                echo json_encode(array(
                    'ok' => true,
                    'needsSignup' => true,
                    'signup' => $user['signup']
                ), library_json_flags());
                exit;
            }
            $email = is_array($user) && !empty($user['email']) ? strtolower((string) $user['email']) : '';
        } else {
            $email = strtolower(trim((string) (isset($body['email']) ? $body['email'] : '')));
            $password = (string) (isset($body['password']) ? $body['password'] : '');
            $user = function_exists('studio_login_user') ? studio_login_user($email, $password) : null;
        }
        if (!$user || empty($user['id'])) {
            $message = is_array($user) && !empty($user['error']) ? $user['error'] : 'Those credentials do not match this workspace.';
            library_deny(401, $message);
        }
        $scope = isset($body['scope']) && $body['scope'] === 'platform' ? 'platform' : 'workspace';
        $isPlatform = isset($user['role']) && (string) $user['role'] === 'platform';
        if ($scope === 'platform' && !$isPlatform) {
            if (function_exists('studio_audit')) {
                studio_audit('login.denied', $email . ' tried the platform admin sign-in');
            }
            library_deny(403, 'This sign-in is only for platform administrators. Institution accounts sign in on the regular sign-in page.');
        }
        if ($scope === 'workspace' && $isPlatform) {
            library_deny(403, 'Platform administrator accounts sign in on the admin sign-in page.');
        }
        $portalCode = isset($body['portalCode']) ? trim((string) $body['portalCode']) : '';
        if ($portalCode !== '' && function_exists('studio_validate_portal_binding')) {
            $binding = studio_validate_portal_binding($portalCode, $user);
            if (empty($binding['ok'])) {
                if (function_exists('studio_audit')) {
                    studio_audit('login.portal_denied', $email . ' attempted portal ' . $portalCode);
                }
                library_deny(403, isset($binding['error']) ? (string) $binding['error'] : 'You cannot sign in through this unique portal link.');
            }
        }
        if (function_exists('studio_ensure_user_portal_code')) {
            $user['portal_code'] = studio_ensure_user_portal_code($user);
        }
        if ($action !== 'google' && function_exists('studio_user_needs_2fa') && studio_user_needs_2fa($user)
            && !empty($user['totp_enabled']) && function_exists('studio_2fa_issue')) {
            library_flush_output();
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(array(
                'ok' => true,
                'needs2fa' => true,
                'challenge' => studio_2fa_issue($user),
                'email' => $email
            ), library_json_flags());
            exit;
        }
        $session = function_exists('studio_open_session') ? studio_open_session($user) : array();
        if (function_exists('studio_audit')) {
            studio_audit($action === 'google' ? 'login.google' : 'login', $email);
        }
        if (function_exists('studio_record_login_event')) {
            studio_record_login_event($email, $action === 'google' ? 'google' : 'success', (int) $user['id'], (int) $user['organization_id']);
        }
        library_flush_output();
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(array(
            'ok' => true,
            'email' => $email,
            'token' => isset($session['token']) ? $session['token'] : '',
            'role' => isset($session['role']) ? $session['role'] : 'owner',
            'organization' => isset($session['organization']) ? $session['organization'] : null,
            'locale' => isset($user['locale']) ? $user['locale'] : 'en',
            'mustReset' => !empty($user['must_reset']),
            'created' => !empty($user['created'])
        ), library_json_flags());
        exit;
    }

    if ($kind === 'auth' && $action === 'verify2fa') {
        $user = function_exists('studio_2fa_consume')
            ? studio_2fa_consume(isset($body['challenge']) ? $body['challenge'] : '', isset($body['code']) ? $body['code'] : '')
            : array('error' => 'Two-factor authentication is not available.');
        if (!$user || empty($user['id'])) {
            library_deny(401, is_array($user) && !empty($user['error']) ? $user['error'] : 'That authentication code is not valid.');
        }
        $session = function_exists('studio_open_session') ? studio_open_session($user) : array();
        if (function_exists('studio_audit')) {
            studio_audit('login.2fa', (string) $user['email']);
        }
        if (function_exists('studio_record_login_event')) {
            studio_record_login_event((string) $user['email'], 'success', (int) $user['id'], (int) $user['organization_id']);
        }
        library_flush_output();
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(array(
            'ok' => true,
            'email' => (string) $user['email'],
            'token' => isset($session['token']) ? $session['token'] : '',
            'role' => isset($session['role']) ? $session['role'] : 'owner',
            'organization' => isset($session['organization']) ? $session['organization'] : null,
            'locale' => isset($user['locale']) ? $user['locale'] : 'en',
            'mustReset' => !empty($user['must_reset'])
        ), library_json_flags());
        exit;
    }

    if ($kind === 'auth' && $action === 'logout') {
        if (function_exists('studio_close_session')) {
            studio_close_session();
        }
        library_flush_output();
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(array('ok' => true), library_json_flags());
        exit;
    }

    $publicSubscribe = $kind === 'subscribe' && ($action === 'create' || $action === 'assign');
    if (!$publicSubscribe && function_exists('studio_require_session')) {
        studio_require_session();
        studio_authorize($kind, $action, $body);
    }

    if (function_exists('studio_dispatch') && studio_dispatch($kind, $action, $body)) {
        library_send(db_library());
    }

    if ($kind === 'history') {
        if ($action === 'clear') {
            $GLOBALS['STUDIO_RETIRE_MODE'] = (isset($body['mode']) && $body['mode'] === 'archive') ? 'archive' : 'trash';
            db_clear_history();
            library_send(db_library());
        }
        if ($action === 'delete') {
            $id = library_clean_id(isset($body['id']) ? $body['id'] : '');
            if ($id === '') {
                library_deny(400, 'Missing item id.');
            }
            $GLOBALS['STUDIO_RETIRE_MODE'] = (isset($body['mode']) && $body['mode'] === 'archive') ? 'archive' : 'trash';
            if (!db_delete_campaign($id)) {
                library_deny(404, 'That send is not in this workspace, so it could not go to Trash or Archive.');
            }
            library_send(db_library());
        }
        if ($action !== 'upsert') {
            library_deny(400, 'Unknown save action.');
        }
        $item = isset($body['item']) && is_array($body['item']) ? library_clean_history($body['item']) : null;
        if (!$item) {
            library_deny(400, 'Missing item.');
        }
        db_upsert_campaign($item);
        library_send(db_library());
    }

    if ($kind !== 'templates' && $kind !== 'events' && $kind !== 'settings') {
        library_deny(400, 'Unknown library.');
    }
    if ($action !== 'upsert' && $action !== 'delete') {
        library_deny(400, 'Unknown save action.');
    }
    if ($kind === 'settings' && $action !== 'upsert') {
        library_deny(400, 'Unknown save action.');
    }

    if ($kind === 'settings') {
        $item = isset($body['item']) && is_array($body['item']) ? $body['item'] : null;
        $scope = $item && isset($item['scope']) ? (string) $item['scope'] : '';
        if ($scope === 'config') {
            $clean = library_clean_config($item);
            $current = db_read_config();
            db_save_config(library_stamp_settings(array_merge($current, $clean)));
        } elseif ($scope === 'auth') {
            $result = db_update_login($item);
            if (empty($result['ok'])) {
                library_deny(400, isset($result['error']) ? $result['error'] : 'Could not update the login.');
            }
        } else {
            library_deny(400, 'Unknown settings.');
        }
        library_send(db_library());
    }

    if ($action === 'delete') {
        $id = library_clean_id(isset($body['id']) ? $body['id'] : '');
        if ($id === '') {
            library_deny(400, 'Missing item id.');
        }
        $GLOBALS['STUDIO_RETIRE_MODE'] = (isset($body['mode']) && $body['mode'] === 'archive') ? 'archive' : 'trash';
        $ok = $kind === 'templates' ? db_delete_template($id) : db_delete_event($id);
        if (!$ok) {
            library_deny(404, 'That item is not in this workspace, so it could not go to Trash or Archive.');
        }
        library_send(db_library());
    }

    $item = isset($body['item']) && is_array($body['item']) ? $body['item'] : null;
    if (!$item) {
        library_deny(400, 'Missing item.');
    }
    $clean = $kind === 'templates' ? library_clean_template($item) : library_clean_event($item);
    if (!$clean) {
        library_deny(400, 'Name is required.');
    }
    $existing = $kind === 'templates' ? db_find_template($clean['id']) : db_find_event($clean['id']);
    $clean = library_stamp($clean, $existing);
    if ($kind === 'templates') {
        db_upsert_template($clean);
    } else {
        db_upsert_event($clean);
    }
    library_send(db_library());
}
