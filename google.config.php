<?php
/**
 * System default for Google sign-in.
 * Admin → Sign-in can save a different client ID. That saved value is used instead of this file.
 * Leave clientId empty here to require the admin setting.
 *
 * The client ID is the OAuth web client from Google Cloud Console.
 * Authorized JavaScript origins must include each address below, with no path.
 */
if (isset($_SERVER['SCRIPT_FILENAME']) && realpath((string) $_SERVER['SCRIPT_FILENAME']) === realpath(__FILE__)) {
    http_response_code(403);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Forbidden';
    exit;
}

return array(
    'clientId' => '832131039363-g9k75roi3g86qi1v33p0f0fr90qubgkm.apps.googleusercontent.com',
    'origins' => array(
        'https://crm.techhubafrica.org',
        'http://localhost:81',
        'http://127.0.0.1:81'
    )
);
