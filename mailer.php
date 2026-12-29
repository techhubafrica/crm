<?php
/**
 * Brevo SMTP helper for Campaign Studio.
 * Credentials live in the database (app_settings.smtp), with file fallbacks.
 */
if (isset($_SERVER['SCRIPT_FILENAME']) && realpath((string) $_SERVER['SCRIPT_FILENAME']) === realpath(__FILE__)) {
    http_response_code(403);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Forbidden';
    exit;
}

if (is_file(__DIR__ . '/db.php') && extension_loaded('mysqli')) {
    require_once __DIR__ . '/db.php';
}
require_once __DIR__ . '/vendor/phpmailer/Exception.php';
require_once __DIR__ . '/vendor/phpmailer/PHPMailer.php';
require_once __DIR__ . '/vendor/phpmailer/SMTP.php';

use PHPMailer\PHPMailer\Exception as MailException;
use PHPMailer\PHPMailer\PHPMailer;

function brevo_secrets_file() {
    $privateDir = dirname(__DIR__, 2) . '/apps/crm';
    if (is_dir($privateDir) && is_writable($privateDir)) {
        return $privateDir . '/brevo.secrets.json';
    }
    return __DIR__ . '/brevo.secrets.json';
}

function brevo_default_config() {
    return array(
        'host' => '',
        'port' => 587,
        'encryption' => 'tls',
        'username' => '',
        'password' => ''
    );
}

function brevo_normalize_config($config) {
    $config['host'] = trim((string) $config['host']);
    $config['username'] = trim((string) $config['username']);
    $config['password'] = trim((string) $config['password']);
    $config['encryption'] = strtolower(trim((string) $config['encryption']));
    $config['port'] = (int) $config['port'];
    if ($config['port'] <= 0) {
        $config['port'] = 587;
    }
    return $config;
}

function brevo_file_config() {
    $config = brevo_default_config();
    $file = __DIR__ . '/brevo.config.php';
    if (is_file($file)) {
        $custom = include $file;
        if (is_array($custom)) {
            $config = array_merge($config, $custom);
        }
    }
    $secretsFile = brevo_secrets_file();
    if (is_file($secretsFile) && is_readable($secretsFile)) {
        $raw = file_get_contents($secretsFile);
        $secrets = is_string($raw) ? json_decode($raw, true) : null;
        if (is_array($secrets)) {
            $config = array_merge($config, $secrets);
        }
    }
    return brevo_normalize_config($config);
}

function brevo_smtp_ready($config) {
    return is_array($config)
        && trim((string) (isset($config['username']) ? $config['username'] : '')) !== ''
        && trim((string) (isset($config['password']) ? $config['password'] : '')) !== '';
}

function brevo_uses_platform_relay() {
    return !function_exists('studio_org_id') || studio_org_id() <= 1;
}

/** The platform relay always reads organization 1, whichever institution is sending. */
function brevo_platform_config() {
    $file = brevo_file_config();
    if (!function_exists('db_available') || !db_available()) {
        return $file;
    }
    try {
        $smtp = function_exists('studio_org_json_for') ? studio_org_json_for(1, 'smtp_json') : array();
        if (!brevo_smtp_ready($smtp) && function_exists('db_read_scope')) {
            $smtp = db_read_scope('smtp');
        }
        if (brevo_smtp_ready($smtp)) {
            return brevo_normalize_config(array_merge($file, $smtp));
        }
    } catch (Throwable $err) {
        return $file;
    }
    return $file;
}

function brevo_own_config($orgId) {
    $smtp = function_exists('studio_org_json_for') ? studio_org_json_for((int) $orgId, 'smtp_json') : array();
    $own = array('host' => '', 'port' => 587, 'encryption' => 'tls', 'username' => '', 'password' => '');
    return brevo_normalize_config(is_array($smtp) ? array_merge($own, $smtp) : $own);
}

/** SMTP settings an institution edits: the relay for the platform, its own server for everyone else. */
function brevo_config() {
    return brevo_uses_platform_relay() ? brevo_platform_config() : brevo_own_config(studio_org_id());
}

function brevo_configured($config = null) {
    $config = $config ?: brevo_config();
    return $config['username'] !== '' && $config['password'] !== '';
}

/** How the current institution's mail leaves: Platform Admin uses org 1 relay; every user institution strictly uses its own SMTP server. */
function brevo_route() {
    $orgId = function_exists('studio_org_id') ? studio_org_id() : 1;
    $profile = function_exists('studio_org_profile') ? studio_org_profile($orgId) : null;
    if ($orgId <= 1) {
        return array('profile' => $profile, 'config' => brevo_platform_config());
    }
    return array('profile' => $profile, 'config' => brevo_own_config($orgId));
}

function brevo_public_status() {
    $route = brevo_route();
    $profile = $route['profile'];
    $own = brevo_uses_platform_relay() ? brevo_platform_config() : brevo_own_config(studio_org_id());
    $showServer = brevo_uses_platform_relay()
        ? (function_exists('studio_actor_role') && studio_actor_role() === 'platform')
        : true;
    $status = array(
        'ok' => true,
        'configured' => $profile ? (bool) $profile['ready'] : brevo_configured($route['config']),
        'mode' => $profile ? $profile['deliveryMode'] : 'platform',
        'fromName' => $profile ? $profile['fromName'] : '',
        'fromEmail' => $profile ? $profile['effectiveFrom'] : '',
        'replyTo' => $profile ? $profile['replyTo'] : '',
        'onBehalf' => $profile && $profile['deliveryMode'] === 'shared',
        'ownReady' => brevo_configured($own),
        'host' => $showServer ? $own['host'] : '',
        'port' => $showServer ? $own['port'] : 0,
        'encryption' => $showServer ? $own['encryption'] : '',
        'username' => $showServer ? $own['username'] : '',
        'provider' => $showServer
            ? (isset($own['provider']) && $own['provider'] !== ''
                ? (string) $own['provider']
                : brevo_smtp_provider_from_host($own['host']))
            : ''
    );
    if ($profile && !$profile['ready']) {
        $status['error'] = $profile['problem'];
    }
    return $status;
}

function brevo_disconnect_own() {
    if (brevo_uses_platform_relay()) {
        throw new RuntimeException('The platform relay cannot be disconnected here.');
    }
    $orgId = studio_org_id();
    studio_save_org_json_for($orgId, 'smtp_json', array());
    $profile = studio_org_json_for($orgId, 'profile_json');
    $profile['deliveryMode'] = 'own';
    $profile['relayAllowed'] = false;
    studio_save_org_json_for($orgId, 'profile_json', $profile);
    if (function_exists('studio_audit')) {
        studio_audit('mail.disconnect', 'Own mail server removed');
    }
}

function brevo_smtp_provider_from_host($host) {
    $host = strtolower(trim((string) $host));
    if ($host === '') {
        return 'webmail';
    }
    if (strpos($host, 'gmail.com') !== false || strpos($host, 'google.com') !== false) {
        return 'google';
    }
    if (strpos($host, 'office365.com') !== false || strpos($host, 'outlook.com') !== false) {
        return 'microsoft';
    }
    if (strpos($host, 'mailgun') !== false) {
        return 'mailgun';
    }
    if (strpos($host, 'zoho') !== false) {
        return 'zoho';
    }
    return 'webmail';
}

function brevo_save_secrets($partial) {
    $current = brevo_config();
    $allowedProviders = array('webmail', 'google', 'microsoft', 'mailgun', 'zoho', 'custom');
    $provider = isset($partial['provider']) ? strtolower(trim((string) $partial['provider'])) : '';
    if ($provider === '' || !in_array($provider, $allowedProviders, true)) {
        $provider = isset($current['provider']) ? (string) $current['provider'] : '';
    }
    $next = array(
        'host' => isset($partial['host']) && trim((string) $partial['host']) !== ''
            ? trim((string) $partial['host'])
            : $current['host'],
        'port' => isset($partial['port']) && (int) $partial['port'] > 0
            ? (int) $partial['port']
            : $current['port'],
        'encryption' => isset($partial['encryption']) && trim((string) $partial['encryption']) !== ''
            ? strtolower(trim((string) $partial['encryption']))
            : $current['encryption'],
        'username' => array_key_exists('username', $partial)
            ? trim((string) $partial['username'])
            : $current['username'],
        'password' => array_key_exists('password', $partial) && trim((string) $partial['password']) !== ''
            ? brevo_clean_secret($partial['password'])
            : $current['password']
    );
    if ($provider === '' || !in_array($provider, $allowedProviders, true)) {
        $provider = brevo_smtp_provider_from_host($next['host']);
    }
    $next['provider'] = $provider;
    if ($next['host'] === '' || !preg_match('/^[a-z0-9.-]+$/i', $next['host'])) {
        throw new RuntimeException('Enter the SMTP server host, for example smtp.yourdomain.com.');
    }
    if (!in_array($next['encryption'], array('tls', 'ssl', 'smtps', 'starttls'), true)) {
        $next['encryption'] = 'tls';
    }
    if ($next['username'] === '' || $next['password'] === '') {
        throw new RuntimeException('The SMTP username and password are required.');
    }
    $smtpLoginEmail = filter_var($next['username'], FILTER_VALIDATE_EMAIL) ? strtolower($next['username']) : '';
    brevo_verify_smtp($next);
    $next['updatedAt'] = function_exists('db_now') ? db_now() : (int) round(microtime(true) * 1000);
    if (!brevo_uses_platform_relay()) {
        studio_save_org_json_for(studio_org_id(), 'smtp_json', $next);
        if (!empty($partial['activate'])) {
            $profile = studio_org_json_for(studio_org_id(), 'profile_json');
            $profile['deliveryMode'] = 'own';
            $profile['relayAllowed'] = false;
            if (empty($profile['fromEmail']) && $smtpLoginEmail !== '') {
                $profile['fromEmail'] = $smtpLoginEmail;
            }
            if (empty($profile['replyTo']) && $smtpLoginEmail !== '') {
                $profile['replyTo'] = $smtpLoginEmail;
            }
            studio_save_org_json_for(studio_org_id(), 'profile_json', $profile);
        }
        if (function_exists('studio_audit')) {
            studio_audit('mail.connect', $next['host']);
        }
        return $next;
    }
    if (function_exists('db_available') && db_available()) {
        db_save_smtp($next);
    }

    $file = brevo_secrets_file();
    $fp = fopen($file, 'c+');
    if (!$fp) {
        throw new RuntimeException('Could not save SMTP settings on the server.');
    }
    try {
        if (!flock($fp, LOCK_EX)) {
            throw new RuntimeException('Could not save SMTP settings on the server.');
        }
        ftruncate($fp, 0);
        rewind($fp);
        $written = fwrite($fp, json_encode($next, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
        fflush($fp);
        flock($fp, LOCK_UN);
        if ($written === false) {
            throw new RuntimeException('Could not save SMTP settings on the server.');
        }
    } finally {
        fclose($fp);
    }
    @chmod($file, 0600);
    return $next;
}

function brevo_clean_secret($value) {
    $secret = preg_replace('/\s+/', '', (string) $value);
    return is_string($secret) ? $secret : '';
}

function brevo_valid_email($value) {
    $email = strtolower(trim((string) $value));
    return filter_var($email, FILTER_VALIDATE_EMAIL) ? $email : '';
}

function brevo_clean_text($value, $max = 2000) {
    $text = trim((string) $value);
    if (function_exists('mb_substr')) {
        return mb_substr($text, 0, $max);
    }
    return substr($text, 0, $max);
}

function brevo_mailer_secure($encryption, $port) {
    if ($port === 465 || $encryption === 'ssl' || $encryption === 'smtps') {
        return PHPMailer::ENCRYPTION_SMTPS;
    }
    return PHPMailer::ENCRYPTION_STARTTLS;
}

function brevo_email_domain($email) {
    $email = brevo_valid_email($email);
    if ($email === '') {
        return '';
    }
    $at = strrpos($email, '@');
    if ($at === false) {
        return '';
    }
    $domain = strtolower(trim(substr($email, $at + 1)));
    return preg_match('/^[a-z0-9.-]+\.[a-z]{2,}$/', $domain) ? $domain : '';
}

function brevo_registrable_domain($host) {
    $host = strtolower(trim((string) $host));
    $host = preg_replace('/:\d+$/', '', $host);
    $host = trim($host, '.');
    if ($host === '' || filter_var($host, FILTER_VALIDATE_IP)) {
        return $host;
    }
    $parts = explode('.', $host);
    $count = count($parts);
    if ($count <= 2) {
        return $host;
    }
    $twoLevelTlds = array('co.uk', 'org.uk', 'ac.uk', 'gov.uk', 'com.gh', 'edu.gh', 'org.gh', 'gov.gh', 'com.ng', 'org.ng', 'edu.ng', 'co.ke', 'or.ke', 'ac.ke', 'co.za', 'org.za', 'ac.za', 'com.au', 'org.au', 'co.nz', 'com.br', 'co.in');
    $tail2 = $parts[$count - 2] . '.' . $parts[$count - 1];
    if (in_array($tail2, $twoLevelTlds, true) && $count >= 3) {
        return $parts[$count - 3] . '.' . $tail2;
    }
    return $tail2;
}

function brevo_phpmailer($config, $fromEmail = '') {
    $mail = new PHPMailer(true);
    $mail->isSMTP();
    $mail->Host = $config['host'];
    $mail->Port = (int) $config['port'];
    $mail->SMTPAuth = true;
    $mail->AuthType = 'LOGIN';
    $mail->Username = $config['username'];
    $mail->Password = $config['password'];
    $mail->SMTPSecure = brevo_mailer_secure($config['encryption'], (int) $config['port']);
    $mail->CharSet = PHPMailer::CHARSET_UTF8;
    $mail->Encoding = PHPMailer::ENCODING_QUOTED_PRINTABLE;
    /* Suppress PHPMailer fingerprint header that triggers spam filters. */
    $mail->XMailer = ' ';
    /* Align Message-ID and EHLO hostname with the sending domain for SPF/DMARC/SpamAssassin hygiene. */
    $hostDomain = brevo_email_domain($fromEmail);
    if ($hostDomain === '') {
        $hostDomain = brevo_email_domain(isset($config['username']) ? $config['username'] : '');
    }
    if ($hostDomain === '' && !empty($_SERVER['HTTP_HOST'])) {
        $hostDomain = strtolower(preg_replace('/:\d+$/', '', (string) $_SERVER['HTTP_HOST']));
    }
    if ($hostDomain !== '' && preg_match('/^[a-z0-9.-]+\.[a-z]{2,}$/', $hostDomain)) {
        $mail->Hostname = $hostDomain;
    }
    $mail->Timeout = 30;
    $mail->SMTPKeepAlive = false;
    return $mail;
}

/**
 * Keep SMTP envelope Return-Path ($mail->Sender) aligned with the From domain
 * so strict SPF (aspf=s) and DKIM (adkim=s) DMARC policies pass cleanly.
 */
function brevo_align_envelope($mail, $fromEmail, $config) {
    $fromEmail = brevo_valid_email($fromEmail);
    $smtpUser = brevo_valid_email(isset($config['username']) ? $config['username'] : '');
    $host = strtolower(trim((string) (isset($config['host']) ? $config['host'] : '')));
    $fromDomain = brevo_email_domain($fromEmail);
    $smtpDomain = brevo_email_domain($smtpUser);
    $isGmailSmtp = strpos($host, 'gmail.com') !== false || strpos($host, 'googlemail.com') !== false;
    $isMsSmtp = strpos($host, 'office365.com') !== false || strpos($host, 'outlook.com') !== false;
    if (($isGmailSmtp || $isMsSmtp) && $smtpUser !== '' && $smtpDomain !== '' && $fromDomain !== $smtpDomain) {
        /* Consumer Gmail/Outlook SMTP rejects or breaks DMARC if From domain differs from authenticated mailbox. */
        $mail->Sender = $smtpUser;
        return $smtpUser;
    }
    if ($fromEmail !== '') {
        $mail->Sender = $fromEmail;
        return $fromEmail;
    }
    if ($smtpUser !== '') {
        $mail->Sender = $smtpUser;
        return $smtpUser;
    }
    return '';
}

function brevo_wrap_html_document($innerHtml, $subject = '', $lang = 'en') {
    $inner = (string) $innerHtml;
    if (stripos($inner, '<!doctype') !== false || stripos($inner, '<html') !== false) {
        return $inner;
    }
    $safeLang = preg_replace('/[^a-zA-Z-]/', '', (string) $lang);
    if ($safeLang === '') {
        $safeLang = 'en';
    }
    $safeTitle = htmlspecialchars(trim((string) $subject), ENT_QUOTES, 'UTF-8');
    return '<!DOCTYPE html>'
        . '<html lang="' . $safeLang . '">'
        . '<head>'
        . '<meta charset="UTF-8">'
        . '<meta name="viewport" content="width=device-width,initial-scale=1.0">'
        . '<meta name="color-scheme" content="light">'
        . '<title>' . $safeTitle . '</title>'
        . '</head>'
        . '<body style="margin:0;padding:0;background-color:#ffffff;color:#111827;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6;-webkit-font-smoothing:antialiased;">'
        . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;background-color:#ffffff;">'
        . '<tr><td align="left" style="padding:20px 24px;">'
        . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;max-width:600px;">'
        . '<tr><td style="font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6;color:#111827;">'
        . $inner
        . '</td></tr></table>'
        . '</td></tr></table>'
        . '</body></html>';
}

function brevo_html_to_plain($html) {
    $s = (string) $html;
    $s = preg_replace('/<head\b[^>]*>.*?<\/head>/is', '', $s);
    $s = preg_replace('/<style\b[^>]*>.*?<\/style>/is', '', $s);
    $s = preg_replace('/<script\b[^>]*>.*?<\/script>/is', '', $s);
    $s = preg_replace_callback('/<a\b[^>]*href=(["\'])(https?:\/\/[^"\']+)\1[^>]*>(.*?)<\/a>/is', function ($m) {
        $label = trim(html_entity_decode(strip_tags($m[3]), ENT_QUOTES, 'UTF-8'));
        $url = html_entity_decode($m[2], ENT_QUOTES, 'UTF-8');
        if ($label === '' || strcasecmp($label, $url) === 0) {
            return $url;
        }
        return $label . ' (' . $url . ')';
    }, $s);
    $s = preg_replace('/<br\s*\/?>/i', "\n", $s);
    $s = preg_replace('/<\/(?:p|div|tr|h[1-6]|blockquote|table)>/i', "\n\n", $s);
    $s = preg_replace('/<li\b[^>]*>/i', "- ", $s);
    $s = preg_replace('/<\/li>/i', "\n", $s);
    $s = strip_tags($s);
    $s = html_entity_decode($s, ENT_QUOTES, 'UTF-8');
    $s = preg_replace("/[ \t]+\n/", "\n", $s);
    $s = preg_replace("/\n{3,}/", "\n\n", $s);
    return trim($s);
}

function brevo_auth_error_message($detail, $username, $host = '') {
    $text = trim((string) $detail);
    if (preg_match('/connect\(\)|could not connect|connection refused|timed out|getaddrinfo/i', $text)) {
        return 'Could not reach the mail server' . ($host !== '' ? ' at ' . $host : '') . '. Check the host, port, and encryption.';
    }
    if (!preg_match('/authenticate|535|invalid credentials|username and password/i', $text)) {
        return $text !== '' ? $text : 'The mail server rejected the login.';
    }
    return 'The mail server rejected that username or password. For Gmail or Microsoft 365 with 2-Step Verification, use a 16-character App Password instead of your normal password.';
}

function brevo_verify_smtp($config) {
    $mail = brevo_phpmailer($config);
    $mail->Timeout = 15;
    try {
        if (!$mail->smtpConnect()) {
            throw new RuntimeException(brevo_auth_error_message($mail->ErrorInfo, $config['username'], $config['host']));
        }
        $mail->smtpClose();
    } catch (MailException $err) {
        $detail = trim($mail->ErrorInfo !== '' ? $mail->ErrorInfo : $err->getMessage());
        throw new RuntimeException(brevo_auth_error_message($detail, $config['username'], $config['host']));
    }
}

function brevo_open_token_from_payload($payload) {
    if (!is_array($payload)) {
        return '';
    }
    if (!empty($payload['open_token'])) {
        return preg_replace('/[^a-zA-Z0-9_-]/', '', (string) $payload['open_token']);
    }
    $url = isset($payload['open_pixel_url']) ? (string) $payload['open_pixel_url'] : '';
    if ($url === '') {
        return '';
    }
    if (preg_match('/[?&]t=([A-Za-z0-9_-]+)/', $url, $match)) {
        return $match[1];
    }
    if (preg_match('/\/o\/([A-Za-z0-9_-]+)\.gif/i', $url, $match)) {
        return $match[1];
    }
    return '';
}

function brevo_autolink_html($html) {
    $linked = preg_replace_callback(
        '/(<a\b[^>]*>.*?<\/a>)|(<[^>]+>)|(https?:\/\/[^\s<]+)/is',
        function ($match) {
            if ($match[1] !== '' || $match[2] !== '') {
                return $match[0];
            }
            $decoded = html_entity_decode($match[3], ENT_QUOTES, 'UTF-8');
            $url = rtrim($decoded, ".,);:!");
            $tail = substr($decoded, strlen($url));
            if (!preg_match('#^https?://#i', $url) || stripos($url, 'track.php') !== false) {
                return $match[0];
            }
            $safe = htmlspecialchars($url, ENT_QUOTES, 'UTF-8');
            return '<a href="' . $safe . '">' . $safe . '</a>' . htmlspecialchars($tail, ENT_QUOTES, 'UTF-8');
        },
        (string) $html
    );
    return is_string($linked) ? $linked : (string) $html;
}

function brevo_rewrite_tracked_links($html, $payload, $fromEmail = '') {
    $token = brevo_open_token_from_payload($payload);
    if ($token === '' || !function_exists('studio_wrap_href')) {
        return $html;
    }
    /* Avoid cross-domain link wrapping: redirecting client-domain links through a different host triggers Gmail/Outlook phishing & spam filters. */
    $trackUrl = function_exists('studio_track_url') ? studio_track_url(true) : '';
    $trackHost = $trackUrl !== '' ? (string) parse_url($trackUrl, PHP_URL_HOST) : '';
    $fromDomain = brevo_email_domain($fromEmail);
    if ($fromDomain !== '' && $trackHost !== '' && brevo_registrable_domain($fromDomain) !== brevo_registrable_domain($trackHost)) {
        return $html;
    }
    $rewritten = preg_replace_callback('/(<a\b[^>]*\bhref=)(["\'])(https?:\/\/[^"\']+)\2([^>]*>)(.*?)(<\/a>)/is', function ($match) use ($token) {
        $url = $match[3];
        $anchorText = trim(strip_tags($match[5]));
        /* Never rewrite a link whose visible text is itself a URL (deceptive-link phishing trigger). */
        if (preg_match('/^(?:https?:\/\/|www\.)/i', $anchorText)) {
            return $match[0];
        }
        if (stripos($url, 'track.php') !== false || stripos($url, 'go=1') !== false) {
            return $match[0];
        }
        $wrapped = studio_wrap_href($url, $token);
        return $match[1] . $match[2] . htmlspecialchars($wrapped, ENT_QUOTES, 'UTF-8') . $match[2] . $match[4] . $match[5] . $match[6];
    }, (string) $html);
    return is_string($rewritten) ? $rewritten : (string) $html;
}

function brevo_flyer_html($mail, $payload, $fromDomain = '') {
    $flyers = isset($payload['flyers']) && is_array($payload['flyers']) ? $payload['flyers'] : array();
    if (!$flyers || !function_exists('studio_flyer_file')) {
        return '';
    }
    $cidDomain = $fromDomain !== '' ? $fromDomain : 'techhubafrica.org';
    $html = '';
    $index = 0;
    foreach ($flyers as $flyer) {
        if ($index >= 4 || !is_array($flyer)) {
            break;
        }
        $path = studio_flyer_file(isset($flyer['id']) ? $flyer['id'] : '');
        if ($path === '') {
            continue;
        }
        $cid = 'flyer' . $index . '@' . $cidDomain;
        $mime = 'image/jpeg';
        if (substr($path, -4) === '.png') {
            $mime = 'image/png';
        } elseif (substr($path, -4) === '.gif') {
            $mime = 'image/gif';
        } elseif (substr($path, -5) === '.webp') {
            $mime = 'image/webp';
        }
        $mail->addEmbeddedImage($path, $cid, 'flyer-' . $index, PHPMailer::ENCODING_BASE64, $mime);
        $alt = htmlspecialchars(isset($flyer['name']) ? (string) $flyer['name'] : 'Flyer', ENT_QUOTES, 'UTF-8');
        $html .= '<img src="cid:' . $cid . '" alt="' . $alt . '" style="display:block;width:100%;max-width:560px;height:auto;margin:16px 0;border:0;" />';
        $index += 1;
    }
    return $html;
}

function brevo_compliance_footer($payload) {
    $token = brevo_open_token_from_payload($payload);
    $noReply = !empty($payload['no_reply']);
    $base = function_exists('studio_track_url') ? studio_track_url(true) : '';
    $unsub = '';
    $reply = '';
    if ($token !== '') {
        if ($base !== '') {
            $sep = strpos($base, '?') !== false ? '&' : '?';
            $unsubUrl = $base . $sep . 'e=unsub&t=' . rawurlencode($token);
            $replyUrl = $base . $sep . 'e=reply&t=' . rawurlencode($token);
            $unsub = '<a href="' . htmlspecialchars($unsubUrl, ENT_QUOTES, 'UTF-8') . '" style="color:#64748b;">Unsubscribe</a>';
        } else {
            $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
            $host = !empty($_SERVER['HTTP_HOST']) ? $_SERVER['HTTP_HOST'] : 'crm.techhubafrica.org';
            $replyUrl = $scheme . '://' . $host . '/respond?t=' . rawurlencode($token);
        }
        if (!$noReply && !empty($replyUrl)) {
            $reply = '<a href="' . htmlspecialchars($replyUrl, ENT_QUOTES, 'UTF-8') . '" style="display:inline-block;padding:8px 16px;border-radius:8px;background:#028043;color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;">Send a response</a>';
        }
    }
    $org = null;
    $address = '';
    if (function_exists('studio_public_org') && function_exists('studio_org_id')) {
        $org = studio_public_org(studio_org_id());
        if ($org && $org['postalAddress'] !== '') {
            $address = htmlspecialchars($org['postalAddress'], ENT_QUOTES, 'UTF-8') . '<br>';
        } elseif ($org && $org['name'] !== '') {
            $address = htmlspecialchars($org['name'], ENT_QUOTES, 'UTF-8') . '<br>';
        }
    }
    $replyBlock = $reply !== '' ? '<p style="margin:22px 0 8px 0;">' . $reply . '</p>' : '';
    return $replyBlock
        . '<p style="font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:#64748b;margin:18px 0 0 0;">'
        . $address
        . 'You received this from ' . ($org && $org['name'] !== '' ? htmlspecialchars($org['name'], ENT_QUOTES, 'UTF-8') : 'this sender') . '.'
        . ($unsub !== '' ? ' ' . $unsub : '')
        . '</p>';
}

function brevo_inject_tracking_pixel($html, $payload = array()) {
    $action = isset($payload['action']) ? strtolower((string) $payload['action']) : 'send';
    $audience = isset($payload['audience']) ? strtolower((string) $payload['audience']) : '';
    if ($action === 'test' || $audience === 'internal') {
        return $html;
    }
    $token = brevo_open_token_from_payload($payload);
    if ($token === '' || !function_exists('studio_pixel_url')) {
        return $html;
    }
    $url = studio_pixel_url($token);
    if ($url === '') {
        return $html;
    }
    $stripped = preg_replace('/<img\b[^>]{0,500}track\.php[^>]{0,200}>/i', '', (string) $html);
    $html = is_string($stripped) ? $stripped : (string) $html;
    $pixel = '<img src="' . htmlspecialchars($url, ENT_QUOTES, 'UTF-8')
        . '" width="1" height="1" alt="" role="presentation" border="0" '
        . 'style="display:block;width:1px;height:1px;border:0;line-height:1px;" />';
    return $html . $pixel;
}

function brevo_strip_leading_images($html) {
    $count = 1;
    while ($count) {
        $html = preg_replace('/^\s*(?:<p[^>]*>\s*)?<img\b[^>]*>\s*(?:<\/p>)?\s*/i', '', $html, 1, $count);
    }
    return $html;
}

/** The logo always comes from the sending institution's own profile, never from the request. */
function brevo_embed_org_logo($mail, $html, $payload = array(), $brandName = '', $fromDomain = '') {
    $html = brevo_strip_leading_images($html);
    $html = brevo_inject_tracking_pixel($html, $payload);
    $path = function_exists('studio_logo_file') ? studio_logo_file() : '';
    if ($path === '') {
        return $html;
    }
    $cidDomain = $fromDomain !== '' ? $fromDomain : 'techhubafrica.org';
    $cid = 'brand-logo@' . $cidDomain;
    $mail->addEmbeddedImage($path, $cid, 'logo.jpg', PHPMailer::ENCODING_BASE64, 'image/jpeg');
    $alt = htmlspecialchars($brandName !== '' ? $brandName : 'Logo', ENT_QUOTES, 'UTF-8');
    $img = '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:0 0 20px 0;">'
        . '<tr><td style="padding:0;">'
        . '<img src="cid:' . $cid . '" width="180" alt="' . $alt . '" '
        . 'style="display:block;border:0;outline:none;text-decoration:none;width:180px;max-width:180px;height:auto;" />'
        . '</td></tr></table>';
    return $img . $html;
}

/**
 * The server decides the From address: the platform workspace uses its verified relay sender,
 * shared-mode institutions send through the relay on their own behalf (their name, their Reply-To),
 * and own-server institutions send as the address configured for their server.
 */
function brevo_resolve_identity($profile, $payload) {
    $requestedFrom = brevo_valid_email(isset($payload['from_email']) ? $payload['from_email'] : '');
    $noReply = !empty($payload['no_reply']) || ($requestedFrom !== '' && preg_match('/^no-?reply@/i', $requestedFrom));
    if (!empty($profile['organizationId']) && (int) $profile['organizationId'] > 1 && !empty($profile['organizationName'])) {
        /* Institution messages always carry the institution's official registered name. */
        $name = brevo_clean_text(str_replace(array('"', '<', '>'), '', (string) $profile['organizationName']), 120);
    } else {
        $name = brevo_clean_text(isset($payload['from_name']) ? str_replace(array('"', '<', '>'), '', $payload['from_name']) : '', 120);
        if ($name === '') {
            $name = $profile['fromName'];
        }
    }
    $from = $noReply ? $profile['effectiveNoreply'] : $profile['effectiveFrom'];
    if ($requestedFrom !== '' && !$noReply) {
        $allowed = array();
        if (!empty($profile['effectiveFrom'])) {
            $allowed[] = strtolower((string) $profile['effectiveFrom']);
        }
        if (!empty($profile['effectiveNoreply'])) {
            $allowed[] = strtolower((string) $profile['effectiveNoreply']);
        }
        if (!empty($profile['senderEmails']) && is_array($profile['senderEmails'])) {
            foreach ($profile['senderEmails'] as $candidate) {
                $clean = brevo_valid_email($candidate);
                if ($clean !== '') {
                    $allowed[] = strtolower($clean);
                }
            }
        }
        if ($profile['deliveryMode'] === 'platform') {
            $relay = function_exists('studio_relay_sender') ? studio_relay_sender() : array('fromEmail' => '', 'noreplyEmail' => '');
            foreach (array($relay['fromEmail'], $relay['noreplyEmail']) as $rAddr) {
                $clean = brevo_valid_email($rAddr);
                if ($clean !== '') {
                    $allowed[] = strtolower($clean);
                }
            }
        }
        if (in_array(strtolower($requestedFrom), $allowed, true)) {
            $from = $requestedFrom;
        }
    }
    $replyTo = $noReply ? '' : brevo_valid_email(isset($payload['reply_to']) ? $payload['reply_to'] : '');
    if (!$noReply && $replyTo === '') {
        $replyTo = $profile['replyTo'] !== '' ? $profile['replyTo'] : $from;
    }
    return array('fromEmail' => $from, 'fromName' => $name, 'replyTo' => $replyTo, 'noReply' => $noReply);
}

function brevo_send_mail($payload) {
    $route = brevo_route();
    $config = $route['config'];
    $profile = $route['profile'];
    if ($profile && !$profile['ready']) {
        throw new RuntimeException($profile['problem'] !== '' ? $profile['problem'] : 'Mail sending is not set up yet. Open Settings to finish it.');
    }
    if (!brevo_configured($config)) {
        throw new RuntimeException('Mail sending is not set up yet. Open Settings to finish it.');
    }

    $toEmail = brevo_valid_email(isset($payload['to_email']) ? $payload['to_email'] : '');
    $toName = brevo_clean_text(isset($payload['to_name']) ? $payload['to_name'] : $toEmail, 200);
    if ($profile) {
        $identity = brevo_resolve_identity($profile, $payload);
        $fromEmail = $identity['fromEmail'];
        $fromName = $identity['fromName'];
        $replyTo = $identity['replyTo'];
    } else {
        $fromEmail = brevo_valid_email(isset($payload['from_email']) ? $payload['from_email'] : '');
        $replyTo = brevo_valid_email(isset($payload['reply_to']) ? $payload['reply_to'] : $fromEmail);
        $fromName = brevo_clean_text(isset($payload['from_name']) ? $payload['from_name'] : 'Campaign Studio', 200);
    }
    $subject = preg_replace('/[\r\n\t]+/', ' ', brevo_clean_text(isset($payload['subject']) ? $payload['subject'] : '', 300));
    $text = (string) (isset($payload['message']) ? $payload['message'] : '');
    $html = (string) (isset($payload['message_html']) ? $payload['message_html'] : '');
    if ($html === '' && $text !== '') {
        $html = '<div style="font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Arial,sans-serif;font-size:15px;line-height:1.6;color:#111827;">'
            . nl2br(htmlspecialchars($text, ENT_QUOTES, 'UTF-8'))
            . '</div>';
    }
    if (!$toEmail) {
        throw new RuntimeException('A valid recipient email is required.');
    }
    if (!$fromEmail) {
        throw new RuntimeException('A valid From email is required.');
    }
    if ($subject === '' || ($text === '' && $html === '')) {
        throw new RuntimeException('Subject and message are required.');
    }

    $fromDomain = brevo_email_domain($fromEmail);
    $mail = brevo_phpmailer($config, $fromEmail);
    $alignedFrom = brevo_align_envelope($mail, $fromEmail, $config);
    /* For consumer Gmail/Outlook SMTP where From domain != authenticated mailbox domain, align From with authenticated account and keep Reply-To so DMARC never quarantines. */
    $smtpHost = strtolower(trim((string) (isset($config['host']) ? $config['host'] : '')));
    if ((strpos($smtpHost, 'gmail.com') !== false || strpos($smtpHost, 'office365.com') !== false || strpos($smtpHost, 'outlook.com') !== false)
        && $alignedFrom !== ''
        && brevo_email_domain($alignedFrom) !== $fromDomain) {
        if ($replyTo === '') {
            $replyTo = $fromEmail;
        }
        $fromEmail = $alignedFrom;
        $fromDomain = brevo_email_domain($fromEmail);
        if ($fromDomain !== '') {
            $mail->Hostname = $fromDomain;
        }
    }
    $mail->setFrom($fromEmail, $fromName, false);
    $mail->addAddress($toEmail, $toName !== '' ? $toName : $toEmail);
    if ($replyTo && strcasecmp($replyTo, $fromEmail) !== 0) {
        $mail->addReplyTo($replyTo, $fromName);
    } elseif ($replyTo) {
        $mail->addReplyTo($replyTo, $fromName);
    }
    $mail->CharSet = PHPMailer::CHARSET_UTF8;
    $mail->Encoding = PHPMailer::ENCODING_QUOTED_PRINTABLE;
    $mail->Subject = $subject;
    $body = $html !== '' ? $html : nl2br(htmlspecialchars($text, ENT_QUOTES, 'UTF-8'));
    $body = brevo_autolink_html($body);
    $body = brevo_rewrite_tracked_links($body, $payload, $fromEmail);
    $flyers = brevo_flyer_html($mail, $payload, $fromDomain);
    if ($flyers !== '') {
        $body = preg_replace('/(<div\b)/i', $flyers . '$1', $body, 1);
        if (strpos($body, $flyers) !== 0 && strpos($body, $flyers) === false) {
            $body = $flyers . $body;
        }
    }
    $actionType = isset($payload['action']) ? strtolower((string) $payload['action']) : 'send';
    $audienceType = isset($payload['audience']) ? strtolower((string) $payload['audience']) : '';
    $isBulkExternal = ($actionType !== 'test' && $audienceType !== 'internal');
    if ($isBulkExternal) {
        $body .= brevo_compliance_footer($payload);
    }
    $built = brevo_embed_org_logo($mail, $body, $payload, $profile ? $profile['organizationName'] : '', $fromDomain);
    $locale = ($profile && !empty($profile['locale'])) ? (string) $profile['locale'] : 'en';
    $wrappedHtml = brevo_wrap_html_document($built, $subject, $locale);
    $token = brevo_open_token_from_payload($payload);
    $trackBase = function_exists('studio_track_url') ? studio_track_url(true) : '';
    if ($isBulkExternal && $token !== '') {
        $unsubParts = array();
        $mailtoAddr = $replyTo !== '' ? $replyTo : $fromEmail;
        if ($mailtoAddr !== '') {
            $unsubParts[] = '<mailto:' . $mailtoAddr . '?subject=Unsubscribe>';
        }
        if ($trackBase !== '') {
            $sep = strpos($trackBase, '?') !== false ? '&' : '?';
            $unsubUrl = $trackBase . $sep . 'e=unsub&t=' . rawurlencode($token);
            $unsubParts[] = '<' . $unsubUrl . '>';
        }
        if ($unsubParts) {
            $mail->addCustomHeader('List-Unsubscribe', implode(', ', $unsubParts));
            if ($trackBase !== '') {
                $mail->addCustomHeader('List-Unsubscribe-Post', 'List-Unsubscribe=One-Click');
            }
        }
    }
    $mail->isHTML(true);
    $mail->Body = $wrappedHtml;
    /* Keep text/plain closely aligned with text/html to avoid MPART_ALT_DIFF spam penalties. */
    $plain = brevo_html_to_plain($built);
    if ($plain === '') {
        $plain = trim($text);
    }
    $mail->AltBody = $plain;

    $files = isset($payload['attachments']) && is_array($payload['attachments']) ? $payload['attachments'] : array();
    foreach ($files as $file) {
        if (!is_array($file)) {
            continue;
        }
        $name = brevo_clean_text(isset($file['name']) ? $file['name'] : 'attachment', 180);
        $type = brevo_clean_text(isset($file['type']) ? $file['type'] : 'application/octet-stream', 120);
        $content = isset($file['content']) ? (string) $file['content'] : '';
        if ($content === '' || $name === '') {
            continue;
        }
        $binary = base64_decode($content, true);
        if ($binary === false) {
            throw new RuntimeException('An attachment could not be read.');
        }
        if (strlen($binary) > 2 * 1024 * 1024) {
            throw new RuntimeException($name . ' is larger than 2 MB.');
        }
        $mail->addStringAttachment($binary, $name, PHPMailer::ENCODING_BASE64, $type !== '' ? $type : 'application/octet-stream');
    }

    try {
        $mail->send();
    } catch (MailException $err) {
        $detail = trim($mail->ErrorInfo !== '' ? $mail->ErrorInfo : $err->getMessage());
        throw new RuntimeException(brevo_auth_error_message($detail, $config['username'], $config['host']));
    }

    return array(
        'ok' => true,
        'messageId' => (string) $mail->getLastMessageID(),
        'from' => $fromEmail,
        'fromName' => $fromName,
        'replyTo' => $replyTo
    );
}

/**
 * Send a platform-level system/contact/support email using the Platform Admin's
 * configured SMTP relay and sending identity (independent of any tenant session).
 */
function brevo_send_platform_system_mail($toEmail, $toName, $subject, $htmlBody, $textBody = '', $replyToEmail = '', $replyToName = '') {
    $config = brevo_platform_config();
    if (!brevo_smtp_ready($config)) {
        return array('ok' => false, 'error' => 'Platform SMTP is not configured yet.');
    }
    $toEmail = brevo_valid_email($toEmail);
    if (!$toEmail) {
        return array('ok' => false, 'error' => 'A valid recipient email is required.');
    }
    $relay = function_exists('studio_relay_sender') ? studio_relay_sender() : array('fromEmail' => '', 'fromName' => 'Campaign Studio');
    $settings = function_exists('studio_platform_settings') ? studio_platform_settings() : array();
    $fromEmail = brevo_valid_email(isset($relay['fromEmail']) ? $relay['fromEmail'] : '');
    if (!$fromEmail && brevo_valid_email($config['username'])) {
        $fromEmail = brevo_valid_email($config['username']);
    }
    if (!$fromEmail) {
        return array('ok' => false, 'error' => 'Platform sending email is not configured.');
    }
    $fromName = brevo_clean_text(
        !empty($relay['fromName']) ? $relay['fromName'] : (!empty($settings['name']) ? $settings['name'] : 'Campaign Studio'),
        160
    );
    $toName = brevo_clean_text($toName !== '' ? $toName : $toEmail, 160);
    $subject = brevo_clean_text($subject, 260);
    $replyTo = brevo_valid_email($replyToEmail);
    $replyName = brevo_clean_text($replyToName !== '' ? $replyToName : $replyTo, 160);

    try {
        $mail = brevo_phpmailer($config, $fromEmail);
        $alignedFrom = brevo_align_envelope($mail, $fromEmail, $config);
        $smtpHost = strtolower(trim((string) (isset($config['host']) ? $config['host'] : '')));
        if ((strpos($smtpHost, 'gmail.com') !== false || strpos($smtpHost, 'office365.com') !== false || strpos($smtpHost, 'outlook.com') !== false)
            && $alignedFrom !== ''
            && brevo_email_domain($alignedFrom) !== brevo_email_domain($fromEmail)) {
            if ($replyTo === '') {
                $replyTo = $fromEmail;
            }
            $fromEmail = $alignedFrom;
            $mail->Hostname = brevo_email_domain($fromEmail);
        }
        $mail->setFrom($fromEmail, $fromName, false);
        $mail->addAddress($toEmail, $toName);
        if ($replyTo) {
            $mail->addReplyTo($replyTo, $replyName);
        }
        $mail->CharSet = PHPMailer::CHARSET_UTF8;
        $mail->Encoding = PHPMailer::ENCODING_QUOTED_PRINTABLE;
        $mail->Subject = preg_replace('/[\r\n\t]+/', ' ', $subject);
        $innerHtml = $htmlBody !== '' ? $htmlBody : nl2br(htmlspecialchars((string) $textBody, ENT_QUOTES, 'UTF-8'));
        $mail->isHTML(true);
        $mail->Body = brevo_wrap_html_document($innerHtml, $mail->Subject, 'en');
        $mail->AltBody = $textBody !== '' ? trim((string) $textBody) : brevo_html_to_plain($innerHtml);
        $mail->send();
        return array(
            'ok' => true,
            'messageId' => (string) $mail->getLastMessageID(),
            'from' => $fromEmail,
            'fromName' => $fromName,
            'to' => $toEmail
        );
    } catch (Throwable $err) {
        $detail = trim($err->getMessage());
        return array('ok' => false, 'error' => brevo_auth_error_message($detail, $config['username'], $config['host']));
    }
}
