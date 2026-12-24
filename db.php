<?php
/**
 * MySQL connection and storage for Campaign Studio.
 * Uses XAMPP MariaDB (localhost, root, empty password, the XAMPP socket)
 * unless db.config.php overrides it.
 */
if (isset($_SERVER['SCRIPT_FILENAME']) && realpath((string) $_SERVER['SCRIPT_FILENAME']) === realpath(__FILE__)) {
    http_response_code(403);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Forbidden';
    exit;
}

if (extension_loaded('mysqli') && function_exists('mysqli_report')) {
    mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
}

function db_config() {
    $config = array(
        'host' => 'localhost',
        'port' => 3306,
        'name' => 'tha_campaign_studio',
        'user' => 'root',
        'pass' => '',
        'socket' => '/opt/lampp/var/mysql/mysql.sock'
    );
    $candidates = array();
    $envFile = getenv('CRM_DB_CONFIG');
    if (is_string($envFile) && $envFile !== '') {
        $candidates[] = $envFile;
    }
    $candidates[] = dirname(__DIR__, 2) . '/apps/crm/db.config.php';
    $candidates[] = __DIR__ . '/db.config.php';
    foreach ($candidates as $file) {
        if (is_file($file) && is_readable($file)) {
            $custom = include $file;
            if (is_array($custom)) {
                $config = array_merge($config, $custom);
                break;
            }
        }
    }
    return $config;
}

function db() {
    static $mysqli = null;
    if ($mysqli instanceof mysqli) {
        return $mysqli;
    }
    $config = db_config();
    if (!preg_match('/^[A-Za-z0-9_]+$/', (string) $config['name'])) {
        throw new RuntimeException('Invalid database name.');
    }
    $socket = isset($config['socket']) ? (string) $config['socket'] : '';
    $name = (string) $config['name'];
    try {
        $mysqli = new mysqli(
            (string) $config['host'],
            (string) $config['user'],
            (string) $config['pass'],
            $name,
            (int) $config['port'],
            $socket !== '' ? $socket : null
        );
        $mysqli->set_charset('utf8mb4');
    } catch (Throwable $err) {
        $mysqli = new mysqli(
            (string) $config['host'],
            (string) $config['user'],
            (string) $config['pass'],
            '',
            (int) $config['port'],
            $socket !== '' ? $socket : null
        );
        $mysqli->set_charset('utf8mb4');
        $mysqli->query(
            "CREATE DATABASE IF NOT EXISTS `{$name}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
        );
        $mysqli->select_db($name);
    }
    studio_publish_track_async();
    return $mysqli;
}

function db_now() {
    return (int) round(microtime(true) * 1000);
}

function db_migrate() {
    static $done = false;
    if ($done) {
        return;
    }
    $hasTenant = is_file(__DIR__ . '/tenant.php');
    if ($hasTenant) {
        require_once __DIR__ . '/tenant.php';
    }
    $revision = db_schema_revision();
    try {
        if ($revision !== '' && db_meta_get('schema_revision') === $revision) {
            $done = true;
            return;
        }
    } catch (Throwable $err) {
        /* First run: studio_meta does not exist yet. */
    }
    $sql = file_get_contents(__DIR__ . '/schema.sql');
    if (!is_string($sql) || trim($sql) === '') {
        throw new RuntimeException('schema.sql is missing.');
    }
    $sql = preg_replace('/^\s*--.*$/m', '', $sql);
    $parts = preg_split('/;\s*(?:\r?\n|$)/', $sql);
    if (!is_array($parts)) {
        throw new RuntimeException('Could not read schema.sql.');
    }
    $conn = db();
    foreach ($parts as $statement) {
        $statement = trim((string) $statement);
        if ($statement === '' || preg_match('/^(?:CREATE\s+DATABASE|USE)\b/i', $statement)) {
            continue;
        }
        $conn->query($statement);
    }
    db_seed_user();
    db_import_opens_file();
    if ($hasTenant) {
        studio_ensure_platform_schema();
        studio_seed_platform();
    }
    if (is_file(__DIR__ . '/nkabom.php')) {
        require_once __DIR__ . '/nkabom.php';
        if (function_exists('nkabom_migrate')) {
            nkabom_migrate();
        }
    }
    if (is_file(__DIR__ . '/suite.php')) {
        require_once __DIR__ . '/suite.php';
        if (function_exists('suite_migrate')) {
            suite_migrate();
        }
    }
    if ($revision !== '') {
        db_meta_set('schema_revision', $revision);
    }
    $done = true;
}

/** Changes whenever the schema or migration code changes, so upgrades run once instead of on every request. */
function db_schema_revision() {
    $stamp = '';
    foreach (array('schema.sql', 'db.php', 'tenant.php', 'studio-ops.php', 'nkabom.php', 'suite.php') as $file) {
        $path = __DIR__ . '/' . $file;
        $stamp .= $file . ':' . (is_file($path) ? filemtime($path) . ':' . filesize($path) : '0') . ';';
    }
    return md5($stamp);
}

function db_available() {
    try {
        db_migrate();
        return true;
    } catch (Throwable $e) {
        return false;
    }
}

function db_meta_get($key) {
    $stmt = db()->prepare('SELECT meta_value FROM studio_meta WHERE meta_key = ?');
    $stmt->bind_param('s', $key);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    return $row ? (string) $row['meta_value'] : '';
}

function db_meta_set($key, $value) {
    $stmt = db()->prepare(
        'INSERT INTO studio_meta (meta_key, meta_value) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE meta_value = VALUES(meta_value)'
    );
    $stmt->bind_param('ss', $key, $value);
    $stmt->execute();
}

function db_seed_user() {
    $any = db()->query('SELECT id FROM users LIMIT 1');
    if ($any && $any->num_rows) {
        return;
    }
    $email = 'events@techhubafrica.org';
    $hash = password_hash('events@techhubafrica.org', PASSWORD_DEFAULT);
    $now = db_now();
    $stmt = db()->prepare(
        'INSERT INTO users (email, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?)'
    );
    $stmt->bind_param('ssii', $email, $hash, $now, $now);
    $stmt->execute();
}

function db_import_opens_file() {
    if (db_meta_get('legacy_opens_import') === '1') {
        return;
    }
    $file = __DIR__ . '/opens.json';
    if (is_file($file)) {
        $data = json_decode((string) file_get_contents($file), true);
        $opens = is_array($data) && isset($data['opens']) && is_array($data['opens']) ? $data['opens'] : array();
        foreach ($opens as $token => $rec) {
            $clean = preg_replace('/[^a-zA-Z0-9_-]/', '', (string) $token);
            if ($clean === '' || !is_array($rec)) {
                continue;
            }
            $first = (int) (isset($rec['firstOpenedAt']) ? $rec['firstOpenedAt'] : (isset($rec['openedAt']) ? $rec['openedAt'] : 0));
            $last = (int) (isset($rec['lastOpenedAt']) ? $rec['lastOpenedAt'] : $first);
            $count = (int) (isset($rec['count']) ? $rec['count'] : (isset($rec['openCount']) ? $rec['openCount'] : 1));
            if ($first <= 0) {
                $first = $last > 0 ? $last : db_now();
            }
            if ($last <= 0) {
                $last = $first;
            }
            if ($count < 1) {
                $count = 1;
            }
            db_write_open($clean, $first, $last, $count, true);
        }
    }
    db_meta_set('legacy_opens_import', '1');
}

function db_user() {
    if (function_exists('studio_actor_id') && studio_actor_id() > 0) {
        $id = studio_actor_id();
        $stmt = db()->prepare('SELECT id, email, password_hash, created_at, updated_at FROM users WHERE id = ?');
        $stmt->bind_param('i', $id);
        $stmt->execute();
        $row = $stmt->get_result()->fetch_assoc();
        if ($row) {
            return $row;
        }
    }
    if (function_exists('studio_actor_id')) {
        return null;
    }
    $result = db()->query(
        'SELECT id, email, password_hash, created_at, updated_at FROM users ORDER BY id ASC LIMIT 1'
    );
    $row = $result ? $result->fetch_assoc() : null;
    return $row ?: null;
}

function db_verify_login($email, $password) {
    if (function_exists('studio_login_user')) {
        $user = studio_login_user($email, $password);
        return is_array($user) && !empty($user['id']);
    }
    $user = db_user();
    if (!$user) {
        return false;
    }
    $expected = strtolower(trim((string) $user['email']));
    if (strtolower(trim((string) $email)) !== $expected) {
        return false;
    }
    return password_verify((string) $password, (string) $user['password_hash']);
}

function db_update_login($item) {
    $email = strtolower(trim((string) (isset($item['email']) ? $item['email'] : '')));
    $current = (string) (isset($item['currentPassword']) ? $item['currentPassword'] : '');
    $password = (string) (isset($item['password']) ? $item['password'] : '');
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        return array('ok' => false, 'error' => 'Enter a valid login email.');
    }
    $user = db_user();
    if (!$user || $current === '' || !password_verify($current, (string) $user['password_hash'])) {
        return array('ok' => false, 'error' => 'Current password is incorrect.');
    }
    $taken = db()->prepare('SELECT id FROM users WHERE email = ? AND id <> ? LIMIT 1');
    $selfId = (int) $user['id'];
    $taken->bind_param('si', $email, $selfId);
    $taken->execute();
    if ($taken->get_result()->fetch_assoc()) {
        return array('ok' => false, 'error' => 'That email already belongs to another account.');
    }
    $hash = (string) $user['password_hash'];
    if ($password !== '' && !hash_equals($password, $current)) {
        if (strlen($password) < 8 || strlen($password) > 200) {
            return array('ok' => false, 'error' => 'New password must be at least 8 characters.');
        }
        $hash = password_hash($password, PASSWORD_DEFAULT);
    }
    $now = db_now();
    $id = (int) $user['id'];
    $stmt = db()->prepare('UPDATE users SET email = ?, password_hash = ?, updated_at = ? WHERE id = ?');
    $stmt->bind_param('ssii', $email, $hash, $now, $id);
    $stmt->execute();
    if (function_exists('studio_audit')) {
        studio_audit('login.update', 'Updated the workspace sign-in');
    }
    return array('ok' => true, 'email' => $email);
}

function db_set_user_password($email, $password, $updatedAt) {
    $email = strtolower(trim((string) $email));
    $password = (string) $password;
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || $password === '') {
        return;
    }
    $hash = password_hash($password, PASSWORD_DEFAULT);
    $updatedAt = (int) $updatedAt;
    if ($updatedAt <= 0) {
        $updatedAt = db_now();
    }
    $user = db_user();
    if ($user) {
        $id = (int) $user['id'];
        $created = (int) $user['created_at'];
        $stmt = db()->prepare(
            'UPDATE users SET email = ?, password_hash = ?, created_at = ?, updated_at = ?, must_reset = 0 WHERE id = ?'
        );
        $stmt->bind_param('ssiii', $email, $hash, $created, $updatedAt, $id);
        $stmt->execute();
        return;
    }
    $stmt = db()->prepare(
        'INSERT INTO users (email, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?)'
    );
    $stmt->bind_param('ssii', $email, $hash, $updatedAt, $updatedAt);
    $stmt->execute();
}

function db_json_flags() {
    $flags = JSON_UNESCAPED_UNICODE;
    if (defined('JSON_UNESCAPED_SLASHES')) {
        $flags |= JSON_UNESCAPED_SLASHES;
    }
    return $flags;
}

function db_save_scope($scope, $payload) {
    $scope = preg_replace('/[^a-z0-9_]/', '', strtolower((string) $scope));
    if ($scope === '') {
        throw new RuntimeException('Invalid settings scope.');
    }
    if (!is_array($payload)) {
        $payload = array();
    }
    if (empty($payload['updatedAt'])) {
        $payload['updatedAt'] = db_now();
    }
    $json = json_encode($payload, db_json_flags());
    $updated = (int) $payload['updatedAt'];
    $stmt = db()->prepare(
        'INSERT INTO app_settings (scope, payload, updated_at) VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE payload = VALUES(payload), updated_at = VALUES(updated_at)'
    );
    $stmt->bind_param('ssi', $scope, $json, $updated);
    $stmt->execute();
}

function db_read_scope($scope) {
    $scope = preg_replace('/[^a-z0-9_]/', '', strtolower((string) $scope));
    if ($scope === '') {
        return array();
    }
    $stmt = db()->prepare('SELECT payload FROM app_settings WHERE scope = ?');
    $stmt->bind_param('s', $scope);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if (!$row) {
        return array();
    }
    $decoded = json_decode((string) $row['payload'], true);
    return is_array($decoded) ? $decoded : array();
}

function studio_upload_dir($name) {
    $dir = __DIR__ . '/assets/' . preg_replace('/[^a-z]/', '', (string) $name);
    if (!is_dir($dir)) {
        @mkdir($dir, 0777, true);
    }
    return $dir;
}

function studio_org_logo_path($org = 0) {
    $org = (int) $org > 0 ? (int) $org : (function_exists('studio_org_id') ? studio_org_id() : 1);
    return studio_upload_dir('logos') . '/org-' . $org . '-email.jpg';
}

function studio_default_logo_path() {
    return __DIR__ . '/assets/tha-logo-email.jpg';
}

/** Only the platform workspace falls back to the built-in logo; other institutions send their own or none. */
function studio_logo_file($org = 0) {
    $org = (int) $org > 0 ? (int) $org : (function_exists('studio_org_id') ? studio_org_id() : 1);
    $cache = studio_org_logo_path($org);
    if (is_file($cache) && filesize($cache) > 32) {
        return $cache;
    }
    if ($org > 1) {
        return '';
    }
    $legacy = __DIR__ . '/assets/org-logo-email.jpg';
    if (is_file($legacy) && filesize($legacy) > 32) {
        return $legacy;
    }
    $default = studio_default_logo_path();
    return is_file($default) ? $default : '';
}

function studio_cache_org_logo($config) {
    if (!is_array($config)) {
        return;
    }
    $data = isset($config['logoDataUrl']) ? trim((string) $config['logoDataUrl']) : '';
    $url = isset($config['logoUrl']) ? trim((string) $config['logoUrl']) : '';
    $binary = '';
    if ($data !== '' && preg_match('/^data:image\/[a-z0-9.+-]+(?:;charset=[^;]+)?;base64,(.+)$/is', $data, $match)) {
        $decoded = base64_decode($match[1], true);
        if (is_string($decoded) && $decoded !== '') {
            $binary = $decoded;
        }
    } elseif ($url !== '' && preg_match('/^https?:\/\//i', $url)) {
        $fetched = @file_get_contents($url);
        if (is_string($fetched) && $fetched !== '') {
            $binary = $fetched;
        }
    }
    if ($binary === '') {
        return;
    }
    $path = studio_org_logo_path();
    if (function_exists('imagecreatefromstring')) {
        $image = @imagecreatefromstring($binary);
        if ($image) {
            $width = imagesx($image);
            $height = imagesy($image);
            $canvas = imagecreatetruecolor($width, $height);
            $white = imagecolorallocate($canvas, 255, 255, 255);
            imagefilledrectangle($canvas, 0, 0, $width, $height, $white);
            imagecopy($canvas, $image, 0, 0, 0, 0, $width, $height);
            imagejpeg($canvas, $path, 85);
            imagedestroy($image);
            imagedestroy($canvas);
            return;
        }
    }
    file_put_contents($path, $binary);
}

/** Sender identity and logo belong to the institution profile, never to browser-synced settings. */
function db_profile_owned_keys() {
    return array('fromName', 'fromEmail', 'senderEmail', 'noreplyEmail', 'logoUrl', 'logoDataUrl');
}

function db_save_config($config) {
    $payload = is_array($config) ? $config : array();
    foreach (db_profile_owned_keys() as $key) {
        unset($payload[$key]);
    }
    $published = studio_file_track_url();
    if ($published !== '') {
        $payload['openTrackUrl'] = $published;
    }
    $org = function_exists('studio_org_id') ? studio_org_id() : 1;
    if ($org <= 1) {
        db_save_scope('config', $payload);
    }
    if (function_exists('studio_save_org_json')) {
        studio_save_org_json('settings_json', $payload);
    }
}

function db_read_config_raw() {
    if (function_exists('studio_org_id') && studio_org_id() > 1) {
        $decoded = function_exists('studio_org_json') ? studio_org_json('settings_json') : array();
        return $decoded ? $decoded : array('updatedAt' => 0);
    }
    if (function_exists('studio_org_json')) {
        $orgSettings = studio_org_json('settings_json');
        if ($orgSettings && !empty($orgSettings['updatedAt'])) {
            return $orgSettings;
        }
    }
    $decoded = db_read_scope('config');
    if (!$decoded) {
        return array('updatedAt' => 0);
    }
    return $decoded;
}

function db_read_config() {
    $config = db_read_config_raw();
    foreach (db_profile_owned_keys() as $key) {
        unset($config[$key]);
    }
    if (function_exists('studio_org_profile')) {
        $profile = studio_org_profile();
        $config['fromName'] = $profile['fromName'];
        $config['fromEmail'] = $profile['effectiveFrom'];
        $config['senderEmail'] = $profile['replyTo'];
        $config['noreplyEmail'] = $profile['effectiveNoreply'];
        $config['logoUrl'] = $profile['logoUrl'];
    }
    return $config;
}

function db_save_smtp($smtp) {
    $payload = is_array($smtp) ? $smtp : array();
    $org = function_exists('studio_org_id') ? studio_org_id() : 1;
    if ($org <= 1) {
        db_save_scope('smtp', $payload);
    }
    if (function_exists('studio_save_org_json')) {
        studio_save_org_json('smtp_json', $payload);
    }
}

function db_read_smtp() {
    if (function_exists('studio_org_id') && studio_org_id() > 1) {
        return function_exists('studio_org_json') ? studio_org_json('smtp_json') : array();
    }
    if (function_exists('studio_org_json')) {
        $orgSmtp = studio_org_json('smtp_json');
        if (is_array($orgSmtp) && !empty($orgSmtp['username']) && !empty($orgSmtp['password'])) {
            return $orgSmtp;
        }
    }
    return db_read_scope('smtp');
}

function db_find_template($id) {
    $org = function_exists('studio_org_id') ? studio_org_id() : 1;
    $stmt = db()->prepare(
        'SELECT id, name, subject, message, logo_url, logo_data, created_at, updated_at, category, is_default
         FROM templates WHERE id = ? AND organization_id = ? AND lifecycle = \'active\''
    );
    $stmt->bind_param('si', $id, $org);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    return $row ? db_template_from_row($row) : null;
}

function db_template_from_row($row) {
    return array(
        'id' => (string) $row['id'],
        'name' => (string) $row['name'],
        'subject' => (string) $row['subject'],
        'message' => (string) $row['message'],
        'logoUrl' => (string) $row['logo_url'],
        'logoDataUrl' => (string) $row['logo_data'],
        'createdAt' => (int) $row['created_at'],
        'updatedAt' => (int) $row['updated_at'],
        'category' => isset($row['category']) && $row['category'] !== '' ? (string) $row['category'] : 'announcement',
        'isDefault' => !empty($row['is_default'])
    );
}

function db_templates() {
    $org = function_exists('studio_org_id') ? studio_org_id() : 1;
    $stmt = db()->prepare(
        'SELECT id, name, subject, message, logo_url, logo_data, created_at, updated_at, category, is_default
         FROM templates WHERE organization_id = ? AND lifecycle = \'active\' ORDER BY updated_at DESC'
    );
    $stmt->bind_param('i', $org);
    $stmt->execute();
    $result = $stmt->get_result();
    $list = array();
    while ($row = $result->fetch_assoc()) {
        $list[] = db_template_from_row($row);
    }
    return $list;
}

function db_upsert_template($item) {
    $id = (string) $item['id'];
    $org = function_exists('studio_org_id') ? studio_org_id() : 1;
    $guard = db()->prepare('SELECT organization_id, lifecycle FROM templates WHERE id = ?');
    $guard->bind_param('s', $id);
    $guard->execute();
    $existingRow = $guard->get_result()->fetch_assoc();
    if ($existingRow && (int) $existingRow['organization_id'] !== $org) {
        return;
    }
    if ($existingRow && (string) $existingRow['lifecycle'] !== 'active') {
        return;
    }
    $name = (string) $item['name'];
    $subject = (string) (isset($item['subject']) ? $item['subject'] : '');
    $message = (string) (isset($item['message']) ? $item['message'] : '');
    $logoUrl = (string) (isset($item['logoUrl']) ? $item['logoUrl'] : '');
    $logoData = (string) (isset($item['logoDataUrl']) ? $item['logoDataUrl'] : '');
    $created = (int) (isset($item['createdAt']) ? $item['createdAt'] : db_now());
    $updated = (int) (isset($item['updatedAt']) ? $item['updatedAt'] : $created);
    $category = preg_replace('/[^a-z_]/', '', strtolower((string) (isset($item['category']) ? $item['category'] : 'announcement')));
    if ($category === '') {
        $category = 'announcement';
    }
    $isDefault = !empty($item['isDefault']) ? 1 : 0;
    if ($isDefault) {
        $clear = db()->prepare('UPDATE templates SET is_default = 0 WHERE organization_id = ?');
        $clear->bind_param('i', $org);
        $clear->execute();
    }
    $stmt = db()->prepare(
        'INSERT INTO templates (id, organization_id, name, subject, message, logo_url, logo_data, created_at, updated_at, category, is_default)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
            name = VALUES(name),
            subject = VALUES(subject),
            message = VALUES(message),
            logo_url = VALUES(logo_url),
            logo_data = VALUES(logo_data),
            updated_at = VALUES(updated_at),
            category = VALUES(category),
            is_default = VALUES(is_default)'
    );
    $stmt->bind_param('sisssssiisi', $id, $org, $name, $subject, $message, $logoUrl, $logoData, $created, $updated, $category, $isDefault);
    $stmt->execute();
    if (function_exists('studio_live_touch')) {
        studio_live_touch('workspace', $org);
    }
}

function db_delete_template($id) {
    $mode = isset($GLOBALS['STUDIO_RETIRE_MODE']) ? (string) $GLOBALS['STUDIO_RETIRE_MODE'] : 'trash';
    if (function_exists('studio_retire_row')) {
        return studio_retire_row('templates', $id, $mode === 'archive' ? 'archive' : 'trash');
    }
    $stmt = db()->prepare('DELETE FROM templates WHERE id = ?');
    $stmt->bind_param('s', $id);
    $stmt->execute();
    return $stmt->affected_rows > 0;
}

function db_find_event($id) {
    $events = db_events();
    foreach ($events as $event) {
        if ($event['id'] === $id) {
            return $event;
        }
    }
    return null;
}

function db_events() {
    $org = function_exists('studio_org_id') ? studio_org_id() : 1;
    $eventStmt = db()->prepare(
        'SELECT id, name, description, created_at, updated_at
         FROM events WHERE organization_id = ? AND lifecycle = \'active\' ORDER BY updated_at DESC'
    );
    $eventStmt->bind_param('i', $org);
    $eventStmt->execute();
    $result = $eventStmt->get_result();
    $peopleByEvent = array();
    $peopleStmt = db()->prepare(
        'SELECT ep.event_id, ep.name, ep.email
         FROM event_people ep
         INNER JOIN events e ON e.id = ep.event_id
         WHERE e.organization_id = ? AND e.lifecycle = \'active\'
         ORDER BY ep.id ASC'
    );
    $peopleStmt->bind_param('i', $org);
    $peopleStmt->execute();
    $people = $peopleStmt->get_result();
    while ($row = $people->fetch_assoc()) {
        $eventId = (string) $row['event_id'];
        if (!isset($peopleByEvent[$eventId])) {
            $peopleByEvent[$eventId] = array();
        }
        $peopleByEvent[$eventId][] = array(
            'name' => (string) $row['name'],
            'email' => (string) $row['email']
        );
    }
    $list = array();
    while ($row = $result->fetch_assoc()) {
        $id = (string) $row['id'];
        $group = isset($peopleByEvent[$id]) ? $peopleByEvent[$id] : array();
        $emails = array();
        foreach ($group as $person) {
            $emails[] = $person['email'];
        }
        $list[] = array(
            'id' => $id,
            'name' => (string) $row['name'],
            'description' => (string) $row['description'],
            'people' => $group,
            'emails' => $emails,
            'createdAt' => (int) $row['created_at'],
            'updatedAt' => (int) $row['updated_at']
        );
    }
    return $list;
}

function db_upsert_event($item) {
    $id = (string) $item['id'];
    $org = function_exists('studio_org_id') ? studio_org_id() : 1;
    $guard = db()->prepare('SELECT organization_id, lifecycle FROM events WHERE id = ?');
    $guard->bind_param('s', $id);
    $guard->execute();
    $existingRow = $guard->get_result()->fetch_assoc();
    if ($existingRow && (int) $existingRow['organization_id'] !== $org) {
        return;
    }
    if ($existingRow && (string) $existingRow['lifecycle'] !== 'active') {
        return;
    }
    $name = (string) $item['name'];
    $description = (string) (isset($item['description']) ? $item['description'] : '');
    $created = (int) (isset($item['createdAt']) ? $item['createdAt'] : db_now());
    $updated = (int) (isset($item['updatedAt']) ? $item['updatedAt'] : $created);
    $people = isset($item['people']) && is_array($item['people']) ? $item['people'] : array();
    $conn = db();
    $conn->begin_transaction();
    try {
        $stmt = $conn->prepare(
            'INSERT INTO events (id, organization_id, name, description, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
                name = VALUES(name),
                description = VALUES(description),
                updated_at = VALUES(updated_at)'
        );
        $stmt->bind_param('sissii', $id, $org, $name, $description, $created, $updated);
        $stmt->execute();
        $delete = $conn->prepare('DELETE FROM event_people WHERE event_id = ?');
        $delete->bind_param('s', $id);
        $delete->execute();
        $insert = $conn->prepare(
            'INSERT INTO event_people (event_id, name, email) VALUES (?, ?, ?)'
        );
        foreach ($people as $person) {
            if (!is_array($person)) {
                continue;
            }
            $personName = (string) (isset($person['name']) ? $person['name'] : '');
            $email = strtolower(trim((string) (isset($person['email']) ? $person['email'] : '')));
            if ($email === '') {
                continue;
            }
            $insert->bind_param('sss', $id, $personName, $email);
            $insert->execute();
            if (function_exists('studio_save_contact')) {
                studio_save_contact($person);
            }
        }
        $conn->commit();
    } catch (Throwable $e) {
        $conn->rollback();
        throw $e;
    }
    if (function_exists('studio_live_touch')) {
        studio_live_touch('workspace', $org);
    }
}

function db_delete_event($id) {
    $mode = isset($GLOBALS['STUDIO_RETIRE_MODE']) ? (string) $GLOBALS['STUDIO_RETIRE_MODE'] : 'trash';
    if (function_exists('studio_retire_row')) {
        return studio_retire_row('events', $id, $mode === 'archive' ? 'archive' : 'trash');
    }
    $stmt = db()->prepare('DELETE FROM events WHERE id = ?');
    $stmt->bind_param('s', $id);
    $stmt->execute();
    return $stmt->affected_rows > 0;
}

function db_history() {
    $org = function_exists('studio_org_id') ? studio_org_id() : 1;
    $stmt = db()->prepare(
        'SELECT payload FROM campaigns
         WHERE organization_id = ? AND lifecycle = \'active\'
         ORDER BY created_at DESC LIMIT 500'
    );
    $stmt->bind_param('i', $org);
    $stmt->execute();
    $result = $stmt->get_result();
    $list = array();
    while ($row = $result->fetch_assoc()) {
        $item = json_decode((string) $row['payload'], true);
        if (is_array($item) && !empty($item['id'])) {
            $list[] = $item;
        }
    }
    return studio_apply_opens_to_history($list);
}

function db_campaign_reason_map($details) {
    $map = array();
    if (!is_array($details)) {
        return $map;
    }
    foreach ($details as $line) {
        $text = (string) $line;
        $cut = strpos($text, ' — ') !== false ? explode(' — ', $text, 2) : explode(' - ', $text, 2);
        $email = strtolower(trim((string) $cut[0]));
        if ($email === '') {
            continue;
        }
        $map[$email] = isset($cut[1]) ? (string) $cut[1] : '';
    }
    return $map;
}

function db_history_deleted_map() {
    $decoded = json_decode(db_meta_get('history_deleted'), true);
    if (!is_array($decoded)) {
        return array();
    }
    $map = array();
    foreach ($decoded as $id => $when) {
        $key = preg_replace('/[^a-zA-Z0-9_-]/', '', (string) $id);
        if ($key === '') {
            continue;
        }
        $map[$key] = (int) $when;
    }
    return $map;
}

function db_save_history_deleted_map($map) {
    if (count($map) > 400) {
        asort($map, SORT_NUMERIC);
        $map = array_slice($map, -400, null, true);
    }
    db_meta_set('history_deleted', json_encode($map));
}

function db_remember_history_delete($id) {
    $id = preg_replace('/[^a-zA-Z0-9_-]/', '', (string) $id);
    if ($id === '') {
        return;
    }
    $map = db_history_deleted_map();
    $map[$id] = db_now();
    db_save_history_deleted_map($map);
}

function db_forget_history_delete($id) {
    $id = preg_replace('/[^a-zA-Z0-9_-]/', '', (string) $id);
    if ($id === '') {
        return;
    }
    $map = db_history_deleted_map();
    if (!isset($map[$id])) {
        return;
    }
    unset($map[$id]);
    db_save_history_deleted_map($map);
}

function db_upsert_campaign($item) {
    $id = (string) $item['id'];
    $org = function_exists('studio_org_id') ? studio_org_id() : 1;
    $guard = db()->prepare('SELECT organization_id, lifecycle FROM campaigns WHERE id = ?');
    $guard->bind_param('s', $id);
    $guard->execute();
    $existingRow = $guard->get_result()->fetch_assoc();
    if ($existingRow && (int) $existingRow['organization_id'] !== $org) {
        return;
    }
    if ($existingRow && (string) $existingRow['lifecycle'] !== 'active') {
        return;
    }
    $created = (int) $item['createdAt'];
    $updated = (int) $item['updatedAt'];
    /* Deleted campaigns stay gone until Recovery restores them. A newer upsert must not resurrect. */
    $deletedMap = db_history_deleted_map();
    if (isset($deletedMap[$id])) {
        return;
    }
    $currentStmt = db()->prepare('SELECT updated_at, payload FROM campaigns WHERE id = ?');
    $currentStmt->bind_param('s', $id);
    $currentStmt->execute();
    $current = $currentStmt->get_result()->fetch_assoc();
    /*
     * Open/bounce tracking bumps campaigns.updated_at without rewriting payload.
     * Compare against the stored payload stamp so pruning recipients is not rejected.
     */
    $payloadUpdated = 0;
    if ($current && !empty($current['payload'])) {
        $decoded = json_decode((string) $current['payload'], true);
        if (is_array($decoded) && isset($decoded['updatedAt'])) {
            $payloadUpdated = (int) $decoded['updatedAt'];
        }
    }
    if ($payloadUpdated > $updated) {
        return;
    }
    $eventName = (string) (isset($item['eventName']) ? $item['eventName'] : '');
    $subject = (string) (isset($item['subject']) ? $item['subject'] : '');
    $message = (string) (isset($item['message']) ? $item['message'] : '');
    $fromName = (string) (isset($item['fromName']) ? $item['fromName'] : '');
    $fromEmail = (string) (isset($item['fromEmail']) ? $item['fromEmail'] : '');
    $replyTo = (string) (isset($item['replyTo']) ? $item['replyTo'] : '');
    $sendMode = (isset($item['sendMode']) && $item['sendMode'] === 'batch') ? 'batch' : 'immediate';
    $batchSize = (int) (isset($item['batchSize']) ? $item['batchSize'] : 0);
    $batchCount = (int) (isset($item['batchCount']) ? $item['batchCount'] : 0);
    $batchesDone = (int) (isset($item['batchesDone']) ? $item['batchesDone'] : 0);
    $stopped = !empty($item['stopped']) ? 1 : 0;
    $success = (int) (isset($item['success']) ? $item['success'] : 0);
    $failed = (int) (isset($item['failed']) ? $item['failed'] : 0);
    $attachmentNames = json_encode(
        isset($item['attachmentNames']) && is_array($item['attachmentNames']) ? array_values($item['attachmentNames']) : array(),
        db_json_flags()
    );
    $payload = json_encode($item, db_json_flags());
    $conn = db();
    $conn->begin_transaction();
    try {
        $stmt = $conn->prepare(
            'INSERT INTO campaigns (
                id, organization_id, created_at, updated_at, event_name, subject, message, from_name, from_email, reply_to,
                send_mode, batch_size, batch_count, batches_done, stopped, success_count, failed_count,
                attachment_names, payload
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
                updated_at = VALUES(updated_at),
                event_name = VALUES(event_name),
                subject = VALUES(subject),
                message = VALUES(message),
                from_name = VALUES(from_name),
                from_email = VALUES(from_email),
                reply_to = VALUES(reply_to),
                send_mode = VALUES(send_mode),
                batch_size = VALUES(batch_size),
                batch_count = VALUES(batch_count),
                batches_done = VALUES(batches_done),
                stopped = VALUES(stopped),
                success_count = VALUES(success_count),
                failed_count = VALUES(failed_count),
                attachment_names = VALUES(attachment_names),
                payload = VALUES(payload)'
        );
        /* 19 placeholders: id, org, created, updated, 6 strings, send_mode, 6 ints, 2 strings */
        $stmt->bind_param(
            'siiisssssssiiiiiiss',
            $id,
            $org,
            $created,
            $updated,
            $eventName,
            $subject,
            $message,
            $fromName,
            $fromEmail,
            $replyTo,
            $sendMode,
            $batchSize,
            $batchCount,
            $batchesDone,
            $stopped,
            $success,
            $failed,
            $attachmentNames,
            $payload
        );
        $stmt->execute();

        $existingOpens = array();
        $existingStmt = $conn->prepare(
            'SELECT email, open_token, opened_at, last_opened_at, open_count,
                    click_count, first_clicked_at, last_clicked_at, read_at, read_count,
                    bounced_at, bounce_type, bounce_reason, replied_at, reminder_count, unsubscribed_at
             FROM campaign_recipients WHERE campaign_id = ?'
        );
        $existingStmt->bind_param('s', $id);
        $existingStmt->execute();
        $existingRows = $existingStmt->get_result();
        while ($row = $existingRows->fetch_assoc()) {
            $existingOpens[strtolower(trim((string) $row['email']))] = $row;
        }

        $delete = $conn->prepare('DELETE FROM campaign_recipients WHERE campaign_id = ?');
        $delete->bind_param('s', $id);
        $delete->execute();

        $failedSet = array();
        if (isset($item['failedEmails']) && is_array($item['failedEmails'])) {
            foreach ($item['failedEmails'] as $email) {
                $failedSet[strtolower(trim((string) $email))] = true;
            }
        }
        $sentSet = array();
        if (isset($item['succeededEmails']) && is_array($item['succeededEmails'])) {
            foreach ($item['succeededEmails'] as $email) {
                $sentSet[strtolower(trim((string) $email))] = true;
            }
        }
        $reasons = db_campaign_reason_map(isset($item['failedDetails']) ? $item['failedDetails'] : array());
        $opens = isset($item['recipientOpens']) && is_array($item['recipientOpens']) ? $item['recipientOpens'] : array();
        $emails = array();
        $sources = isset($item['recipients']) && is_array($item['recipients']) ? $item['recipients'] : array();
        foreach ($sources as $email) {
            $emails[strtolower(trim((string) $email))] = true;
        }
        foreach (array_keys($sentSet) as $email) {
            $emails[$email] = true;
        }
        foreach (array_keys($failedSet) as $email) {
            $emails[$email] = true;
        }

        $insert = $conn->prepare(
            'INSERT INTO campaign_recipients
                (campaign_id, email, status, reason, open_token, opened_at, last_opened_at, open_count,
                 click_count, first_clicked_at, last_clicked_at, read_at, read_count,
                 bounced_at, bounce_type, bounce_reason, replied_at, reminder_count, unsubscribed_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        foreach (array_keys($emails) as $email) {
            if ($email === '') {
                continue;
            }
            if (isset($failedSet[$email])) {
                $status = 'failed';
            } elseif (isset($sentSet[$email])) {
                $status = 'sent';
            } else {
                $status = 'pending';
            }
            $reason = isset($reasons[$email]) ? substr((string) $reasons[$email], 0, 1000) : '';
            $open = isset($opens[$email]) && is_array($opens[$email]) ? $opens[$email] : array();
            $prev = isset($existingOpens[$email]) ? $existingOpens[$email] : array();
            $token = isset($open['token']) ? preg_replace('/[^a-zA-Z0-9_-]/', '', (string) $open['token']) : '';
            if ($token === '' && !empty($prev['open_token'])) {
                $token = preg_replace('/[^a-zA-Z0-9_-]/', '', (string) $prev['open_token']);
            }
            $openedAt = !empty($open['openedAt']) ? (int) $open['openedAt'] : 0;
            $lastOpened = !empty($open['lastOpenedAt']) ? (int) $open['lastOpenedAt'] : $openedAt;
            $openCount = isset($open['openCount']) ? (int) $open['openCount'] : 0;
            if (!empty($prev['opened_at'])) {
                $openedAt = $openedAt > 0 ? min($openedAt, (int) $prev['opened_at']) : (int) $prev['opened_at'];
            }
            if (!empty($prev['last_opened_at'])) {
                $lastOpened = max($lastOpened, (int) $prev['last_opened_at']);
            }
            if (!empty($prev['open_count'])) {
                $openCount = max($openCount, (int) $prev['open_count']);
            }
            $clickCount = !empty($prev['click_count']) ? (int) $prev['click_count'] : 0;
            $firstClicked = !empty($prev['first_clicked_at']) ? (int) $prev['first_clicked_at'] : 0;
            $lastClicked = !empty($prev['last_clicked_at']) ? (int) $prev['last_clicked_at'] : 0;
            $readAt = !empty($prev['read_at']) ? (int) $prev['read_at'] : 0;
            $readCount = !empty($prev['read_count']) ? (int) $prev['read_count'] : 0;
            $bouncedAt = !empty($prev['bounced_at']) ? (int) $prev['bounced_at'] : 0;
            $bounceType = isset($prev['bounce_type']) ? substr((string) $prev['bounce_type'], 0, 20) : '';
            $bounceReason = isset($prev['bounce_reason']) ? substr((string) $prev['bounce_reason'], 0, 500) : '';
            $repliedAt = !empty($prev['replied_at']) ? (int) $prev['replied_at'] : 0;
            $reminderCount = !empty($prev['reminder_count']) ? (int) $prev['reminder_count'] : 0;
            $unsubscribedAt = !empty($prev['unsubscribed_at']) ? (int) $prev['unsubscribed_at'] : 0;
            $insert->bind_param(
                'sssssiiiiiiiiissiii',
                $id,
                $email,
                $status,
                $reason,
                $token,
                $openedAt,
                $lastOpened,
                $openCount,
                $clickCount,
                $firstClicked,
                $lastClicked,
                $readAt,
                $readCount,
                $bouncedAt,
                $bounceType,
                $bounceReason,
                $repliedAt,
                $reminderCount,
                $unsubscribedAt
            );
            $insert->execute();
        }
        $conn->commit();
    } catch (Throwable $e) {
        $conn->rollback();
        throw $e;
    }
    if (function_exists('studio_live_touch')) {
        studio_live_touch('mail', $org);
    }
    if (function_exists('studio_sync_campaign_reminder')) {
        studio_sync_campaign_reminder($item);
    }
    if (function_exists('studio_reconcile_engagement')) {
        try {
            studio_reconcile_engagement(function_exists('studio_org_id') ? studio_org_id() : 0);
        } catch (Throwable $e) {
            /* The send is already stored. Reports catch up on the next open. */
        }
    }
}

function db_delete_campaign($id) {
    $mode = isset($GLOBALS['STUDIO_RETIRE_MODE']) ? (string) $GLOBALS['STUDIO_RETIRE_MODE'] : 'trash';
    $ok = false;
    /* Retire first so Trash still works if the delete-marker meta write fails. */
    if (function_exists('studio_retire_row')) {
        $ok = studio_retire_row('campaigns', $id, $mode === 'archive' ? 'archive' : 'trash');
    } else {
        $stmt = db()->prepare('DELETE FROM campaigns WHERE id = ?');
        $stmt->bind_param('s', $id);
        $stmt->execute();
        $ok = $stmt->affected_rows > 0;
    }
    if (!$ok) {
        return false;
    }
    if (function_exists('studio_live_touch')) {
        studio_live_touch('mail', function_exists('studio_org_id') ? studio_org_id() : 0);
    }
    try {
        db_remember_history_delete($id);
    } catch (Throwable $e) {
        /* Lifecycle already marks it gone; marker is only an extra guard. */
    }
    return true;
}

function db_clear_history() {
    $org = function_exists('studio_org_id') ? studio_org_id() : 1;
    $stmt = db()->prepare('SELECT id FROM campaigns WHERE organization_id = ? AND lifecycle = \'active\'');
    $stmt->bind_param('i', $org);
    $stmt->execute();
    $result = $stmt->get_result();
    if ($result) {
        while ($row = $result->fetch_assoc()) {
            db_delete_campaign($row['id']);
        }
    }
}

function db_library() {
    $user = db_user();
    $auth = array('updatedAt' => 0);
    if ($user) {
        $auth = array(
            'email' => (string) $user['email'],
            'updatedAt' => (int) $user['updated_at']
        );
    }
    $library = array(
        'templates' => db_templates(),
        'events' => db_events(),
        'settings' => array(
            'config' => db_read_config(),
            'auth' => $auth
        ),
        'history' => db_history()
    );
    if (function_exists('studio_workspace_public')) {
        $workspace = studio_workspace_public();
        $workspace['email'] = isset($auth['email']) ? (string) $auth['email'] : '';
        $library['workspace'] = $workspace;
    }
    return $library;
}

function db_write_open($token, $first, $last, $count, $replace) {
    if ($replace) {
        $stmt = db()->prepare(
            'INSERT INTO email_opens (token, first_opened_at, last_opened_at, open_count)
             VALUES (?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
                first_opened_at = LEAST(first_opened_at, VALUES(first_opened_at)),
                last_opened_at = GREATEST(last_opened_at, VALUES(last_opened_at)),
                open_count = GREATEST(open_count, VALUES(open_count))'
        );
        $stmt->bind_param('siii', $token, $first, $last, $count);
        $stmt->execute();
        return;
    }
    $stmt = db()->prepare(
        'INSERT INTO email_opens (token, first_opened_at, last_opened_at, open_count)
         VALUES (?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE
            last_opened_at = VALUES(last_opened_at),
            open_count = open_count + 1'
    );
    $stmt->bind_param('sii', $token, $first, $last);
    $stmt->execute();
}

function db_record_open($token) {
    $token = preg_replace('/[^a-zA-Z0-9_-]/', '', (string) $token);
    if ($token === '') {
        return;
    }
    $now = db_now();
    db_write_open($token, $now, $now, 1, false);
    $stmt = db()->prepare(
        'UPDATE campaign_recipients
         SET opened_at = IF(opened_at IS NULL OR opened_at = 0, ?, opened_at),
             last_opened_at = ?,
             open_count = open_count + 1
         WHERE open_token = ?'
    );
    $stmt->bind_param('iis', $now, $now, $token);
    $stmt->execute();
    if (function_exists('studio_promote_read')) {
        studio_promote_read($token, $now);
    }
    if (function_exists('studio_live_touch')) {
        $orgStmt = db()->prepare(
            'SELECT c.organization_id
             FROM campaign_recipients r
             INNER JOIN campaigns c ON c.id = r.campaign_id
             WHERE r.open_token = ?
             LIMIT 1'
        );
        $orgStmt->bind_param('s', $token);
        $orgStmt->execute();
        $orgRow = $orgStmt->get_result()->fetch_assoc();
        studio_live_touch('mail', $orgRow ? (int) $orgRow['organization_id'] : 0);
    }
}

function studio_opens_file() {
    $privateDir = dirname(__DIR__, 2) . '/apps/crm';
    if (is_dir($privateDir) && is_writable($privateDir)) {
        return $privateDir . '/opens.json';
    }
    return __DIR__ . '/opens.json';
}

function studio_file_open_map() {
    $file = studio_opens_file();
    if (!is_file($file)) {
        return array();
    }
    $data = json_decode((string) file_get_contents($file), true);
    if (!is_array($data) || !isset($data['opens']) || !is_array($data['opens'])) {
        return array();
    }
    $opens = array();
    foreach ($data['opens'] as $token => $rec) {
        if (!is_array($rec)) {
            continue;
        }
        $key = preg_replace('/[^a-zA-Z0-9_-]/', '', (string) $token);
        if ($key === '') {
            continue;
        }
        $first = (int) (isset($rec['firstOpenedAt']) ? $rec['firstOpenedAt'] : (isset($rec['openedAt']) ? $rec['openedAt'] : 0));
        $last = (int) (isset($rec['lastOpenedAt']) ? $rec['lastOpenedAt'] : $first);
        $count = (int) (isset($rec['count']) ? $rec['count'] : (isset($rec['openCount']) ? $rec['openCount'] : 0));
        if ($first <= 0 && $count <= 0) {
            continue;
        }
        $opens[$key] = array(
            'firstOpenedAt' => $first > 0 ? $first : $last,
            'lastOpenedAt' => $last > 0 ? $last : $first,
            'count' => $count > 0 ? $count : 1
        );
    }
    return $opens;
}

function studio_merge_open_hit($current, $incoming) {
    if (!is_array($incoming)) {
        return $current;
    }
    if (!is_array($current)) {
        return $incoming;
    }
    $first = (int) $current['firstOpenedAt'];
    $inFirst = (int) $incoming['firstOpenedAt'];
    if ($first <= 0 || ($inFirst > 0 && $inFirst < $first)) {
        $first = $inFirst;
    }
    $last = max((int) $current['lastOpenedAt'], (int) $incoming['lastOpenedAt']);
    $count = max((int) $current['count'], (int) $incoming['count']);
    return array(
        'firstOpenedAt' => $first,
        'lastOpenedAt' => $last > 0 ? $last : $first,
        'count' => $count > 0 ? $count : 1
    );
}

function studio_open_map() {
    $opens = array();
    $org = function_exists('studio_org_id') ? studio_org_id() : 1;
    try {
        if (function_exists('db_available') && db_available()) {
            $report = db_open_report($org);
            if (isset($report['opens']) && is_array($report['opens'])) {
                $opens = $report['opens'];
            }
        }
    } catch (Throwable $err) {
        $opens = array();
    }
    $owned = studio_org_tokens($org);
    foreach (studio_file_open_map() as $token => $rec) {
        if ($owned !== null && !isset($owned[$token])) {
            continue;
        }
        $opens[$token] = studio_merge_open_hit(isset($opens[$token]) ? $opens[$token] : null, $rec);
    }
    return $opens;
}

function studio_org_tokens($org) {
    try {
        if (!function_exists('db_available') || !db_available()) {
            return null;
        }
        $stmt = db()->prepare(
            'SELECT r.open_token FROM campaign_recipients r
             INNER JOIN campaigns c ON c.id = r.campaign_id
             WHERE c.organization_id = ? AND r.open_token <> \'\''
        );
        $stmt->bind_param('i', $org);
        $stmt->execute();
        $result = $stmt->get_result();
        $tokens = array();
        while ($row = $result->fetch_assoc()) {
            $tokens[(string) $row['open_token']] = true;
        }
        return $tokens;
    } catch (Throwable $err) {
        return array();
    }
}

function studio_apply_opens_to_history($history) {
    if (!is_array($history)) {
        return array();
    }
    $map = studio_open_map();
    if (!$map) {
        return $history;
    }
    foreach ($history as &$item) {
        if (!is_array($item) || !isset($item['recipientOpens']) || !is_array($item['recipientOpens'])) {
            continue;
        }
        foreach ($item['recipientOpens'] as $email => &$rec) {
            if (!is_array($rec)) {
                continue;
            }
            $token = isset($rec['token']) ? preg_replace('/[^a-zA-Z0-9_-]/', '', (string) $rec['token']) : '';
            if ($token === '' || !isset($map[$token])) {
                continue;
            }
            $hit = $map[$token];
            $first = (int) $hit['firstOpenedAt'];
            $last = (int) $hit['lastOpenedAt'];
            $count = (int) $hit['count'];
            if ($first <= 0 && $count <= 0) {
                continue;
            }
            $rec['token'] = $token;
            $rec['openedAt'] = $first > 0 ? $first : (!empty($rec['openedAt']) ? (int) $rec['openedAt'] : $last);
            $rec['lastOpenedAt'] = $last > 0 ? $last : $rec['openedAt'];
            $rec['openCount'] = max(isset($rec['openCount']) ? (int) $rec['openCount'] : 0, $count > 0 ? $count : 1);
        }
        unset($rec);
    }
    unset($item);
    return $history;
}

function studio_is_local_host($host) {
    $host = strtolower(preg_replace('/:\d+$/', '', (string) $host));
    return $host === '' || $host === 'localhost' || $host === '127.0.0.1' || $host === '::1' || substr($host, -6) === '.local';
}

function studio_request_track_url() {
    if (empty($_SERVER['HTTP_HOST'])) {
        return '';
    }
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (isset($_SERVER['SERVER_PORT']) && (int) $_SERVER['SERVER_PORT'] === 443)
        || (isset($_SERVER['HTTP_X_FORWARDED_PROTO']) && strtolower((string) $_SERVER['HTTP_X_FORWARDED_PROTO']) === 'https');
    $scheme = $https ? 'https' : 'http';
    $script = isset($_SERVER['SCRIPT_NAME']) ? str_replace('\\', '/', (string) $_SERVER['SCRIPT_NAME']) : '/track.php';
    $dir = dirname($script);
    if ($dir === '/' || $dir === '.' || $dir === '\\') {
        $dir = '';
    }
    return $scheme . '://' . $_SERVER['HTTP_HOST'] . $dir . '/track.php';
}

function studio_published_track_file() {
    return __DIR__ . '/track.public.url';
}

function studio_file_track_url() {
    $file = studio_published_track_file();
    if (!is_file($file)) {
        return '';
    }
    $url = trim((string) file_get_contents($file));
    if (!preg_match('#^https://#i', $url)) {
        return '';
    }
    $host = parse_url($url, PHP_URL_HOST);
    if (!is_string($host) || studio_is_local_host($host)) {
        return '';
    }
    return rtrim($url, '/');
}

function studio_remote_track_body($url) {
    $url = rtrim((string) $url, '/');
    if ($url === '') {
        return '';
    }
    /* Never probe the same public-track PHP process from inside a track request.
       The built-in server is single-threaded and deadlocks on a self-request. */
    if (!empty($GLOBALS['STUDIO_SERVING_TRACK'])) {
        return '';
    }
    $probe = $url . (strpos($url, '?') !== false ? '&' : '?') . 'report=1';
    if (function_exists('curl_init')) {
        $attempts = array(CURL_IPRESOLVE_WHATEVER, CURL_IPRESOLVE_V4);
        foreach ($attempts as $resolve) {
            $ch = curl_init($probe);
            if ($ch === false) {
                continue;
            }
            $opts = array(
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_TIMEOUT => 4,
                CURLOPT_CONNECTTIMEOUT => 3,
                CURLOPT_FOLLOWLOCATION => true,
                CURLOPT_SSL_VERIFYPEER => true
            );
            if ($resolve !== CURL_IPRESOLVE_WHATEVER) {
                $opts[CURLOPT_IPRESOLVE] = $resolve;
            }
            curl_setopt_array($ch, $opts);
            $body = curl_exec($ch);
            $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
            curl_close($ch);
            if ($code === 200 && is_string($body) && $body !== '') {
                return $body;
            }
        }
    }
    $ctx = stream_context_create(array(
        'http' => array('timeout' => 4, 'ignore_errors' => true),
        'ssl' => array('verify_peer' => true, 'verify_peer_name' => true)
    ));
    $body = @file_get_contents($probe, false, $ctx);
    return is_string($body) ? $body : '';
}

function studio_remote_track_ok($url) {
    static $cache = array();
    $url = rtrim((string) $url, '/');
    if ($url === '') {
        return false;
    }
    $now = time();
    if (isset($cache[$url]) && ($now - (int) $cache[$url]['at']) < 45) {
        return !empty($cache[$url]['ok']);
    }
    if (!empty($GLOBALS['STUDIO_SERVING_TRACK'])) {
        /* Inside track.php: trust a published non-local URL instead of probing ourselves. */
        $host = parse_url($url, PHP_URL_HOST);
        $ok = is_string($host) && !studio_is_local_host($host) && preg_match('#^https://#i', $url);
        $cache[$url] = array('at' => $now, 'ok' => $ok);
        return $ok;
    }
    $body = studio_remote_track_body($url);
    $ok = $body !== '' && strpos($body, '"opens"') !== false;
    $cache[$url] = array('at' => $now, 'ok' => $ok);
    return $ok;
}

function studio_remember_track_url($url) {
    $url = rtrim((string) $url, '/');
    if ($url === '' || !preg_match('#^https://#i', $url)) {
        return;
    }
    $host = parse_url($url, PHP_URL_HOST);
    if (!is_string($host) || studio_is_local_host($host)) {
        return;
    }
    @file_put_contents(studio_published_track_file(), $url . "\n");
    try {
        if (function_exists('db_available') && db_available() && function_exists('db_read_config_raw') && function_exists('db_save_config')) {
            $config = db_read_config_raw();
            if (!is_array($config)) {
                $config = array();
            }
            if (empty($config['openTrackUrl']) || (string) $config['openTrackUrl'] !== $url) {
                $config['openTrackUrl'] = $url;
                $config['updatedAt'] = db_now();
                db_save_config($config);
            }
        }
    } catch (Throwable $err) {
        /* File URL is enough for the next send. */
    }
}

function studio_publish_track_async() {
    static $started = false;
    if ($started || !function_exists('exec')) {
        return;
    }
    if (!empty($_SERVER['HTTP_HOST']) && !studio_is_local_host($_SERVER['HTTP_HOST'])) {
        $started = true;
        return;
    }
    $started = true;
    $pidFile = __DIR__ . '/.tools/keeper.pid';
    if (is_file($pidFile)) {
        $pid = (int) trim((string) file_get_contents($pidFile));
        if ($pid > 0 && function_exists('posix_kill') && @posix_kill($pid, 0)) {
            return;
        }
    }
    $script = __DIR__ . '/studio-keeper.sh';
    if (!is_file($script)) {
        return;
    }
    $logDir = __DIR__ . '/.tools';
    if (!is_dir($logDir)) {
        @mkdir($logDir, 0700, true);
    }
    $log = $logDir . '/keeper.log';
    $target = (is_dir($logDir) && is_writable($logDir)) ? $log : '/dev/null';
    $cmd = 'setsid nohup bash ' . escapeshellarg($script) . ' >> ' . escapeshellarg($target) . ' 2>&1 < /dev/null &';
    @exec($cmd);
}

function studio_track_tunnel_alive() {
    $pidFile = __DIR__ . '/.tools/cloudflared.pid';
    if (!is_file($pidFile)) {
        return false;
    }
    $pid = (int) trim((string) file_get_contents($pidFile));
    if ($pid <= 0) {
        return false;
    }
    if (function_exists('posix_kill')) {
        return @posix_kill($pid, 0);
    }
    $out = array();
    @exec('kill -0 ' . $pid . ' 2>/dev/null', $out, $code);
    return $code === 0;
}

function studio_ensure_public_track_url() {
    static $ready = null;
    if (is_string($ready) && $ready !== '') {
        return $ready;
    }
    $existing = studio_file_track_url();
    if ($existing !== '' && studio_remote_track_ok($existing)) {
        studio_remember_track_url($existing);
        $ready = $existing;
        return $ready;
    }
    /* If the tunnel process is still up, keep stamping its URL even when a local probe times out. */
    if ($existing !== '' && studio_track_tunnel_alive()) {
        $ready = $existing;
        return $ready;
    }
    /* Republish in the background so a send is not blocked for tens of seconds. */
    studio_publish_track_async();
    for ($i = 0; $i < 4; $i += 1) {
        usleep(350000);
        $candidate = studio_file_track_url();
        if ($candidate === '') {
            continue;
        }
        if (studio_track_tunnel_alive() || studio_remote_track_ok($candidate)) {
            studio_remember_track_url($candidate);
            $ready = $candidate;
            return $ready;
        }
    }
    $ready = '';
    return $ready;
}

function studio_track_url($ensurePublic = false) {
    $configured = '';
    try {
        if (function_exists('db_available') && db_available()) {
            $config = db_read_config();
            if (!empty($config['openTrackUrl'])) {
                $configured = rtrim((string) $config['openTrackUrl'], '/');
            }
        }
    } catch (Throwable $err) {
        $configured = '';
    }
    $request = rtrim(studio_request_track_url(), '/');
    $published = studio_file_track_url();
    $configuredHost = $configured !== '' ? parse_url($configured, PHP_URL_HOST) : '';
    $requestHost = $request !== '' ? parse_url($request, PHP_URL_HOST) : '';
    $publishedHost = $published !== '' ? parse_url($published, PHP_URL_HOST) : '';

    /* The address the tunnel just published is the one mail should use. */
    $tunnelOwnsPublished = $published !== '' && studio_track_tunnel_alive();
    if ($published !== '' && is_string($publishedHost) && !studio_is_local_host($publishedHost)) {
        if (!$ensurePublic || studio_remote_track_ok($published) || $tunnelOwnsPublished) {
            return $published;
        }
    }
    if ($configured !== '' && !studio_is_local_host($configuredHost)) {
        $configuredIsCurrent = $published !== '' && strcasecmp($configured, $published) === 0;
        if (!$ensurePublic || studio_remote_track_ok($configured) || ($configuredIsCurrent && $tunnelOwnsPublished)) {
            return $configured;
        }
    }
    if ($request !== '' && !studio_is_local_host($requestHost)) {
        return $request;
    }
    if ($ensurePublic) {
        $ensured = studio_ensure_public_track_url();
        if ($ensured !== '') {
            return $ensured;
        }
        /* Stale tunnel URLs must not be stamped into new mail. */
        return '';
    }
    if ($published !== '') {
        return $published;
    }
    if ($configured !== '') {
        return $configured;
    }
    return $request;
}

function studio_pixel_url($token) {
    $base = rtrim((string) studio_track_url(true), '/');
    $token = preg_replace('/[^a-zA-Z0-9_-]/', '', (string) $token);
    if ($base === '' || $token === '') {
        return '';
    }
    $sep = strpos($base, '?') !== false ? '&' : '?';
    return $base . $sep . 't=' . rawurlencode($token);
}

function db_open_report($org) {
    $opens = array();
    $org = (int) $org;
    $stmt = db()->prepare(
        'SELECT o.token, o.first_opened_at, o.last_opened_at, o.open_count
         FROM email_opens o
         INNER JOIN campaign_recipients r ON r.open_token = o.token
         INNER JOIN campaigns c ON c.id = r.campaign_id
         WHERE c.organization_id = ?'
    );
    $stmt->bind_param('i', $org);
    $stmt->execute();
    $result = $stmt->get_result();
    while ($row = $result->fetch_assoc()) {
        $opens[(string) $row['token']] = array(
            'firstOpenedAt' => (int) $row['first_opened_at'],
            'lastOpenedAt' => (int) $row['last_opened_at'],
            'count' => (int) $row['open_count']
        );
    }
    return array('opens' => $opens);
}
