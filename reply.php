<?php
ob_start();
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    while (ob_get_level() > 0) {
        ob_end_clean();
    }
    http_response_code(204);
    exit;
}
require_once __DIR__ . '/tenant.php';

function reply_json($payload, $code = 200) {
    while (ob_get_level() > 0) {
        ob_end_clean();
    }
    http_response_code((int) $code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($payload);
    exit;
}

function reply_contact_name($email, $orgId = 0) {
    $email = strtolower(trim((string) $email));
    $orgId = (int) $orgId;
    if ($email === '' || !function_exists('db') || !function_exists('db_available') || !db_available()) {
        return '';
    }
    try {
        if ($orgId > 0) {
            $stmt = db()->prepare('SELECT name FROM contacts WHERE organization_id = ? AND email = ? ORDER BY updated_at DESC LIMIT 1');
            $stmt->bind_param('is', $orgId, $email);
        } else {
            $stmt = db()->prepare('SELECT name FROM contacts WHERE email = ? ORDER BY updated_at DESC LIMIT 1');
            $stmt->bind_param('s', $email);
        }
        $stmt->execute();
        $row = $stmt->get_result()->fetch_assoc();
        if ($row && trim((string) $row['name']) !== '') {
            return trim((string) $row['name']);
        }
    } catch (Throwable $err) {
        /* Prefill without a directory name is fine. */
    }
    $local = strstr($email, '@', true);
    if (!is_string($local) || $local === '') {
        return '';
    }
    return ucwords(str_replace(array('.', '_', '-'), ' ', $local));
}

try {
    db_available();
} catch (Throwable $err) {
    reply_json(array('ok' => false, 'error' => 'The response service is temporarily unavailable.'), 503);
}

$method = isset($_SERVER['REQUEST_METHOD']) ? $_SERVER['REQUEST_METHOD'] : 'GET';

if ($method === 'GET') {
    $token = isset($_GET['t']) ? (string) $_GET['t'] : '';
    $row = studio_recipient_by_token($token);
    if (!$row) {
        reply_json(array('ok' => false, 'error' => 'This response link is no longer valid.'), 404);
    }
    $email = (string) $row['email'];
    $orgId = (int) $row['organization_id'];
    reply_json(array(
        'ok' => true,
        'token' => (string) $row['open_token'],
        'fromEmail' => $email,
        'fromName' => reply_contact_name($email, $orgId),
        'subject' => (string) $row['subject'],
        'organizationId' => $orgId
    ));
}

if ($method !== 'POST') {
    reply_json(array('ok' => false, 'error' => 'Method not allowed'), 405);
}

try {
    $raw = (string) file_get_contents('php://input');
    $body = json_decode($raw, true);
    if (!is_array($body)) {
        /* Brevo inbound / form posts may arrive as multipart or urlencoded. */
        if (!empty($_POST)) {
            $body = $_POST;
        } else {
            throw new RuntimeException('Could not read that response.');
        }
    }

    /* Inbound email webhook (Brevo or a forwarded reply). */
    if (!empty($body['items']) && is_array($body['items'])) {
        $saved = 0;
        foreach ($body['items'] as $item) {
            if (!is_array($item)) {
                continue;
            }
            $result = studio_ingest_inbound_reply($item);
            if (!empty($result['ok'])) {
                $saved += 1;
            }
        }
        reply_json(array('ok' => true, 'saved' => $saved));
    }
    if (!empty($body['From']) || !empty($body['from']) || !empty($body['sender'])) {
        $result = studio_ingest_inbound_reply($body);
        if (empty($result['ok'])) {
            throw new RuntimeException(isset($result['error']) ? $result['error'] : 'Could not save that reply.');
        }
        reply_json(array('ok' => true, 'id' => isset($result['id']) ? $result['id'] : 0));
    }

    $token = isset($body['token']) ? (string) $body['token'] : '';
    $row = studio_recipient_by_token($token);
    if (!$row) {
        throw new RuntimeException('This response link is no longer valid.');
    }
    studio_set_org((int) $row['organization_id']);
    $fromEmail = isset($body['fromEmail']) ? (string) $body['fromEmail'] : (string) $row['email'];
    $fromName = isset($body['fromName']) ? (string) $body['fromName'] : '';
    if (trim($fromName) === '') {
        $fromName = reply_contact_name($fromEmail, (int) $row['organization_id']);
    }
    $result = studio_save_reply(array(
        'token' => $token,
        'fromName' => $fromName,
        'fromEmail' => $fromEmail,
        'body' => isset($body['body']) ? $body['body'] : ''
    ));
    if (empty($result['ok'])) {
        throw new RuntimeException($result['error']);
    }
    /* Forward a copy of the response to the institution's configured Reply-To email using the institution's own SMTP. */
    try {
        $orgId = (int) $row['organization_id'];
        $profile = function_exists('studio_org_profile') ? studio_org_profile($orgId, true) : null;
        if ($profile && !empty($profile['ready']) && !empty($profile['replyTo'])) {
            if (!function_exists('brevo_send_mail') && is_file(__DIR__ . '/mailer.php')) {
                require_once __DIR__ . '/mailer.php';
            }
            if (function_exists('brevo_send_mail')) {
                $replyBody = trim((string) (isset($body['body']) ? $body['body'] : ''));
                $subj = 'New reply: ' . (string) $row['subject'];
                $html = '<p><strong>' . htmlspecialchars($fromName ?: $fromEmail, ENT_QUOTES, 'UTF-8')
                    . '</strong> (&lt;' . htmlspecialchars($fromEmail, ENT_QUOTES, 'UTF-8') . '&gt;) replied to <em>'
                    . htmlspecialchars((string) $row['subject'], ENT_QUOTES, 'UTF-8') . '</em>:</p>'
                    . '<blockquote style="border-left:3px solid #6d28d9;padding:8px 14px;background:#f8fafc;white-space:pre-wrap;">'
                    . htmlspecialchars($replyBody, ENT_QUOTES, 'UTF-8') . '</blockquote>';
                brevo_send_mail(array(
                    'to_email' => $profile['replyTo'],
                    'to_name' => $profile['fromName'],
                    'reply_to' => $fromEmail,
                    'subject' => $subj,
                    'message' => ($fromName ?: $fromEmail) . " replied:\n\n" . $replyBody,
                    'message_html' => $html
                ));
            }
        }
    } catch (Throwable $mailErr) {
        /* Saving the response already succeeded; never fail the respondent on notification mail errors. */
    }
    reply_json(array('ok' => true, 'id' => isset($result['id']) ? $result['id'] : 0));
} catch (Throwable $err) {
    reply_json(array('ok' => false, 'error' => $err->getMessage()), 400);
}
