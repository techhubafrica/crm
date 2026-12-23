<?php
/**
 * Unique Personal, Organization & Platform Admin Portal Router (/portal/<code>).
 * Enforces strict Succession-style portal link binding so no user can sign in
 * through another user's or another institution's unique link.
 */
require_once __DIR__ . '/db.php';
if (is_file(__DIR__ . '/tenant.php')) {
    require_once __DIR__ . '/tenant.php';
}
db_available();

$rawCode = isset($_GET['code']) ? (string) $_GET['code'] : '';
$profile = function_exists('studio_find_portal_profile') ? studio_find_portal_profile($rawCode) : null;

if (!$profile) {
    header('Location: /login', true, 302);
    exit;
}

$templateFile = !empty($profile['isPlatform']) ? (__DIR__ . '/admin-login.html') : (__DIR__ . '/login.html');
if (!is_file($templateFile)) {
    http_response_code(404);
    echo 'Portal unavailable.';
    exit;
}

$html = (string) file_get_contents($templateFile);
$portalData = array(
    'code' => $profile['code'],
    'isPlatform' => !empty($profile['isPlatform']),
    'isOrgPortal' => !empty($profile['isOrgPortal']),
    'displayName' => $profile['displayName'],
    'roleLabel' => $profile['roleLabel'],
    'orgName' => $profile['orgName'],
    'isTestAccount' => !empty($profile['isTestAccount']),
    'expiresAt' => !empty($profile['expiresAt']) ? (int) $profile['expiresAt'] : null,
    'expired' => !empty($profile['expired']),
    'blocked' => !empty($profile['blocked'])
);

$json = json_encode($portalData, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
$title = !empty($profile['isPlatform'])
    ? 'Platform Admin Portal · ' . $profile['displayName'] . ' | Campaign Studio'
    : (!empty($profile['isOrgPortal'])
        ? $profile['orgName'] . ' Portal | Campaign Studio'
        : $profile['orgName'] . ' · ' . $profile['displayName'] . ' | Campaign Studio');

$inject = '<base href="/">' . "\n"
    . '<script>window.__STUDIO_PORTAL = ' . $json . ';</script>' . "\n";

$html = preg_replace('/<title>.*?<\/title>/is', '<title>' . htmlspecialchars($title, ENT_QUOTES, 'UTF-8') . '</title>', $html, 1);
$html = preg_replace('/<head>/i', "<head>\n" . $inject, $html, 1);

header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate');
header('X-Robots-Tag: noindex, nofollow');
echo $html;
