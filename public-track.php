<?php
/**
 * Router for the public open-tracking port.
 * Serves the tracking pixel, click redirects, unsubscribe, and the reply form.
 * Everything else is rejected so SMTP secrets stay on the private app port.
 */
$path = parse_url(isset($_SERVER['REQUEST_URI']) ? (string) $_SERVER['REQUEST_URI'] : '/', PHP_URL_PATH);
$path = is_string($path) ? $path : '/';
$allowed = ($path === '/track.php')
    || ($path === '/reply.php')
    || ($path === '/respond.html')
    || preg_match('#^/o/[A-Za-z0-9_-]+\.gif$#', $path) === 1;
if (!$allowed) {
    http_response_code(404);
    header('Content-Type: text/plain; charset=utf-8');
    header('Cache-Control: no-store');
    echo 'Not found';
    return true;
}

if ($path === '/reply.php') {
    require __DIR__ . '/reply.php';
    return true;
}
if ($path === '/respond.html') {
    require __DIR__ . '/respond.html';
    return true;
}

require __DIR__ . '/track.php';
return true;
