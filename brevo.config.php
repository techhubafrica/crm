<?php
/**
 * Optional file-based SMTP settings.
 * Credentials are managed from Platform Settings → Email & Contact and stored in the database.
 */
if (isset($_SERVER['SCRIPT_FILENAME']) && realpath((string) $_SERVER['SCRIPT_FILENAME']) === realpath(__FILE__)) {
    http_response_code(403);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Forbidden';
    exit;
}

return array(
    'host' => '',
    'port' => 587,
    'encryption' => 'tls',
    'username' => '',
    'password' => ''
);
