<?php
ob_start();
if (function_exists('ini_set')) {
    @ini_set('display_errors', '0');
}

/* Prevent studio_track_url() from HTTP-probing this same single-threaded process. */
$GLOBALS['STUDIO_SERVING_TRACK'] = true;

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, X-Studio-Key, X-Studio-Session');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    while (ob_get_level() > 0) {
        ob_end_clean();
    }
    http_response_code(204);
    exit;
}

require_once __DIR__ . '/db.php';

$file = function_exists('studio_opens_file') ? studio_opens_file() : (__DIR__ . '/opens.json');
$gif = base64_decode('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7');

function track_flush() {
    while (ob_get_level() > 0) {
        ob_end_clean();
    }
}

function track_token_from_request() {
    if (!empty($_GET['t'])) {
        return preg_replace('/[^a-zA-Z0-9_-]/', '', (string) $_GET['t']);
    }
    $candidates = array();
    if (!empty($_SERVER['PATH_INFO'])) {
        $candidates[] = (string) $_SERVER['PATH_INFO'];
    }
    if (!empty($_SERVER['REQUEST_URI'])) {
        $path = parse_url((string) $_SERVER['REQUEST_URI'], PHP_URL_PATH);
        if (is_string($path) && $path !== '') {
            $candidates[] = $path;
        }
    }
    foreach ($candidates as $path) {
        if (preg_match('/\/o\/([A-Za-z0-9_-]+)\.gif/i', $path, $match)) {
            return $match[1];
        }
    }
    return '';
}

function empty_opens() {
    return array('opens' => array());
}

function decode_opens($raw) {
    $data = json_decode($raw, true);
    if (!is_array($data) || !isset($data['opens']) || !is_array($data['opens'])) {
        return empty_opens();
    }
    return $data;
}

function track_record_file($token) {
    global $file;
    $token = preg_replace('/[^a-zA-Z0-9_-]/', '', (string) $token);
    if ($token === '') {
        return;
    }
    $fp = fopen($file, 'c+');
    if (!$fp) {
        return;
    }
    flock($fp, LOCK_EX);
    $contents = stream_get_contents($fp);
    $data = decode_opens($contents);
    $now = (int) round(microtime(true) * 1000);
    $prev = isset($data['opens'][$token]) && is_array($data['opens'][$token])
        ? $data['opens'][$token]
        : null;
    $data['opens'][$token] = array(
        'firstOpenedAt' => $prev && !empty($prev['firstOpenedAt']) ? $prev['firstOpenedAt'] : $now,
        'lastOpenedAt' => $now,
        'count' => ($prev && !empty($prev['count']) ? (int) $prev['count'] : 0) + 1
    );
    rewind($fp);
    ftruncate($fp, 0);
    fwrite($fp, json_encode($data));
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
}

if (isset($_GET['report'])) {
    track_flush();
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    $opens = array();
    $key = isset($_SERVER['HTTP_X_STUDIO_KEY']) ? (string) $_SERVER['HTTP_X_STUDIO_KEY'] : '';
    try {
        if ($key === 'tha-campaign-library' && function_exists('db_available') && db_available() && function_exists('studio_bind_request')) {
            studio_bind_request();
            if (studio_actor_id() > 0 && function_exists('studio_open_map')) {
                $opens = studio_open_map();
            }
        }
    } catch (Throwable $e) {
        $opens = array();
    }
    $trackUrl = function_exists('studio_track_url') ? studio_track_url(false) : '';
    echo json_encode(array(
        'ok' => true,
        'opens' => $opens,
        'trackUrl' => $trackUrl
    ));
    exit;
}

if (function_exists('db_available')) {
    try {
        db_available();
    } catch (Throwable $e) {
        /* Tracking still returns a pixel if the database is down. */
    }
}

if (!empty($_GET['go'])) {
    $clickToken = track_token_from_request();
    $destination = function_exists('studio_click_destination') ? studio_click_destination(isset($_GET['u']) ? $_GET['u'] : '') : '';
    if ($clickToken !== '' && $destination !== '') {
        try {
            if (function_exists('db_available') && db_available() && function_exists('studio_record_click')) {
                studio_record_click($clickToken, $destination);
            }
        } catch (Throwable $e) {
            /* Redirect even if the click log fails. */
        }
        header('Location: ' . $destination, true, 302);
        exit;
    }
}

$token = track_token_from_request();
$event = isset($_GET['e']) ? (string) $_GET['e'] : '';
if ($token !== '' && $event === 'unsub') {
    $recorded = null;
    try {
        if (function_exists('db_available') && db_available() && function_exists('studio_record_unsub')) {
            $recorded = studio_record_unsub($token);
        }
    } catch (Throwable $e) {
        $recorded = null;
    }
    track_flush();
    header('Content-Type: text/html; charset=utf-8');
    $address = $recorded ? htmlspecialchars((string) $recorded['email'], ENT_QUOTES, 'UTF-8') : 'this address';
    echo '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Unsubscribed</title></head><body style="font-family:Georgia,serif;background:#0b0f19;color:#f8fafc;display:grid;place-items:center;min-height:100vh;margin:0;"><main style="max-width:32rem;padding:2rem;"><h1>You are unsubscribed.</h1><p>' . $address . ' will no longer receive these messages.</p></main></body></html>';
    exit;
}
if ($event === 'reply') {
    $row = null;
    try {
        if ($token !== '' && function_exists('db_available') && db_available() && function_exists('studio_recipient_by_token')) {
            $row = studio_recipient_by_token($token);
        }
    } catch (Throwable $e) {
        $row = null;
    }
    track_flush();
    header('Content-Type: text/html; charset=utf-8');
    header('Cache-Control: no-store');
    $fromEmailRaw = $row ? (string) $row['email'] : '';
    $fromNameRaw = '';
    if ($fromEmailRaw !== '') {
        try {
            $stmt = db()->prepare('SELECT name FROM contacts WHERE email = ? ORDER BY updated_at DESC LIMIT 1');
            $stmt->bind_param('s', $fromEmailRaw);
            $stmt->execute();
            $contact = $stmt->get_result()->fetch_assoc();
            if ($contact && trim((string) $contact['name']) !== '') {
                $fromNameRaw = trim((string) $contact['name']);
            }
        } catch (Throwable $e) {
            $fromNameRaw = '';
        }
        if ($fromNameRaw === '') {
            $local = strstr($fromEmailRaw, '@', true);
            if (is_string($local) && $local !== '') {
                $fromNameRaw = ucwords(str_replace(array('.', '_', '-'), ' ', $local));
            }
        }
    }
    $fromName = htmlspecialchars($fromNameRaw, ENT_QUOTES, 'UTF-8');
    $fromEmail = htmlspecialchars($fromEmailRaw, ENT_QUOTES, 'UTF-8');
    $subject = $row ? htmlspecialchars((string) $row['subject'], ENT_QUOTES, 'UTF-8') : '';
    $orgName = '';
    if ($row && function_exists('studio_public_org')) {
        $org = studio_public_org((int) $row['organization_id']);
        if ($org && !empty($org['name'])) {
            $orgName = htmlspecialchars((string) $org['name'], ENT_QUOTES, 'UTF-8');
        }
    }
    $invalid = ($token === '' || !$row);
    echo '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
        . '<title>Send a response</title>'
        . '<style>body{margin:0;font-family:Georgia,serif;background:#0b0f19;color:#f8fafc;display:grid;place-items:center;min-height:100vh}'
        . 'main{width:min(32rem,92vw);padding:2rem}h1{font-size:1.75rem;margin:0 0 .5rem}p{color:#94a3b8;line-height:1.5}'
        . 'label{display:block;margin:1rem 0 .35rem;font-size:.9rem;color:#cbd5e1}'
        . 'input,textarea{width:100%;box-sizing:border-box;padding:.75rem .9rem;border-radius:.65rem;border:1px solid #334155;background:#111827;color:#f8fafc;font:inherit}'
        . 'button{margin-top:1.25rem;padding:.8rem 1.2rem;border:0;border-radius:.65rem;background:#ea580c;color:#fff;font:inherit;cursor:pointer}'
        . '#status{min-height:1.4rem;margin-top:.75rem}</style></head><body><main>';
    if ($invalid) {
        echo '<h1>This reply link is no longer valid.</h1><p>Ask the sender for a fresh message if you still need to respond.</p>';
    } else {
        echo '<h1>Reply to this message</h1>'
            . '<p>' . ($orgName !== '' ? $orgName : 'The sender') . ($subject !== '' ? ' · ' . $subject : '')
            . '. Your note is saved in their Responses tab.</p>'
            . '<form id="replyForm">'
            . '<label for="fromName">Your name</label><input id="fromName" name="fromName" required value="' . $fromName . '">'
            . '<label for="fromEmail">Your email</label><input id="fromEmail" name="fromEmail" type="email" required value="' . $fromEmail . '">'
            . '<label for="body">Message</label><textarea id="body" name="body" rows="6" required></textarea>'
            . '<button type="submit">Send response</button>'
            . '<p id="status"></p></form>'
            . '<script>(function(){var form=document.getElementById("replyForm");var status=document.getElementById("status");'
            . 'form.addEventListener("submit",function(ev){ev.preventDefault();status.textContent="Sending…";'
            . 'fetch("reply.php",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({'
            . 'token:' . json_encode($token) . ','
            . 'fromName:document.getElementById("fromName").value,'
            . 'fromEmail:document.getElementById("fromEmail").value,'
            . 'body:document.getElementById("body").value'
            . '})}).then(function(r){return r.json().then(function(p){return {ok:r.ok,p:p};});})'
            . '.then(function(res){if(!res.ok||!res.p||res.p.ok===false){status.textContent=(res.p&&res.p.error)||"Could not send that response.";return;}'
            . 'status.textContent="Sent. The institution can read it in Campaign Studio.";form.reset();'
            . 'document.getElementById("fromName").value=' . json_encode($fromNameRaw) . ';'
            . 'document.getElementById("fromEmail").value=' . json_encode($fromEmailRaw) . ';})'
            . '.catch(function(){status.textContent="Could not send that response.";});});})();</script>';
    }
    echo '</main></body></html>';
    exit;
}
if ($token !== '') {
    try {
        if (function_exists('db_available') && db_available()) {
            if ($event === 'read' && function_exists('studio_record_read')) {
                studio_record_read($token);
            } else {
                db_record_open($token);
            }
        }
    } catch (Throwable $e) {
        /* File log below keeps the open if MySQL fails mid-request. */
    }
    if ($event !== 'read') {
        try {
            track_record_file($token);
        } catch (Throwable $e) {
            /* Still return a pixel so mail clients do not retry forever. */
        }
    }
}

track_flush();
header('Content-Type: image/gif');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');
header('Expires: 0');
echo $gif;
