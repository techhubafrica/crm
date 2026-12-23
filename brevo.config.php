<?php
/**
 * Optional file-based Brevo SMTP settings.
 * Settings → Email service can also save login and key to brevo.secrets.json.
 *
 * SMTP login and SMTP key come from Brevo → Settings → SMTP & API.
 * The password must be an SMTP key, not the Brevo account password or an API key.
 * The From address used in campaigns must be a verified sender in Brevo.
 */
if (isset($_SERVER['SCRIPT_FILENAME']) && realpath((string) $_SERVER['SCRIPT_FILENAME']) === realpath(__FILE__)) {
    http_response_code(403);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Forbidden';
    exit;
}

return array(
    'host' => 'smtp-relay.brevo.com',
    'port' => 587,
    'encryption' => 'tls',
    'username' => '',
    'password' => ''
);
