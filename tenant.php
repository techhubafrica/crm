<?php
/**
 * Institutions, sessions, contacts, segments, engagement, and retention.
 */
if (isset($_SERVER['SCRIPT_FILENAME']) && realpath((string) $_SERVER['SCRIPT_FILENAME']) === realpath(__FILE__)) {
    http_response_code(403);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Forbidden';
    exit;
}

if (is_file(__DIR__ . '/studio-ops.php')) {
    require_once __DIR__ . '/studio-ops.php';
}
if (is_file(__DIR__ . '/payments.php')) {
    require_once __DIR__ . '/payments.php';
}
if (!function_exists('db')) {
    require_once __DIR__ . '/db.php';
}

function studio_org_id() {
    $id = isset($GLOBALS['STUDIO_ORG_ID']) ? (int) $GLOBALS['STUDIO_ORG_ID'] : 1;
    return $id > 0 ? $id : 1;
}

function studio_set_org($id) {
    $GLOBALS['STUDIO_ORG_ID'] = max(1, (int) $id);
}

function studio_actor_id() {
    return isset($GLOBALS['STUDIO_USER_ID']) ? (int) $GLOBALS['STUDIO_USER_ID'] : 0;
}

function studio_actor_role() {
    return isset($GLOBALS['STUDIO_USER_ROLE']) ? (string) $GLOBALS['STUDIO_USER_ROLE'] : '';
}

function studio_client_ip() {
    $ip = isset($_SERVER['REMOTE_ADDR']) ? (string) $_SERVER['REMOTE_ADDR'] : '';
    $ip = preg_replace('/[^0-9a-fA-F:.]/', '', $ip);
    return substr((string) $ip, 0, 64);
}

function studio_require_session() {
    if (studio_actor_id() > 0) {
        return;
    }
    if (function_exists('library_deny')) {
        library_deny(401, 'Sign in to continue.');
    }
    throw new RuntimeException('Sign in to continue.');
}

function studio_login_blocked($email) {
    $email = strtolower(trim((string) $email));
    $ip = studio_client_ip();
    $limit = 8;
    $minutes = 15;
    if (function_exists('studio_lockout_limit')) {
        $lock = studio_lockout_limit();
        $limit = (int) $lock['attempts'];
        $minutes = (int) $lock['minutes'];
    }
    $since = db_now() - ($minutes * 60 * 1000);
    $stmt = db()->prepare(
        'SELECT COUNT(*) AS n FROM studio_login_attempts WHERE created_at >= ? AND (email = ? OR ip = ?)'
    );
    $stmt->bind_param('iss', $since, $email, $ip);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    return $row && (int) $row['n'] >= $limit;
}

function studio_note_login_attempt($email) {
    $email = strtolower(trim((string) $email));
    $ip = studio_client_ip();
    $now = db_now();
    $stmt = db()->prepare('INSERT INTO studio_login_attempts (email, ip, created_at) VALUES (?, ?, ?)');
    $stmt->bind_param('ssi', $email, $ip, $now);
    $stmt->execute();
    $cut = $now - (24 * 60 * 60 * 1000);
    $sweep = db()->prepare('DELETE FROM studio_login_attempts WHERE created_at < ?');
    $sweep->bind_param('i', $cut);
    $sweep->execute();
}

function studio_clear_login_attempts($email) {
    $email = strtolower(trim((string) $email));
    $stmt = db()->prepare('DELETE FROM studio_login_attempts WHERE email = ?');
    $stmt->bind_param('s', $email);
    $stmt->execute();
}

function studio_audit($action, $detail = '') {
    $action = substr(trim((string) $action), 0, 80);
    if ($action === '') {
        return;
    }
    $detail = substr(trim((string) $detail), 0, 300);
    $org = function_exists('studio_org_id') ? studio_org_id() : 0;
    $user = studio_actor_id();
    $ip = studio_client_ip();
    $now = db_now();
    $stmt = db()->prepare(
        'INSERT INTO studio_audit (organization_id, user_id, action, detail, ip, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    );
    $stmt->bind_param('iisssi', $org, $user, $action, $detail, $ip, $now);
    $stmt->execute();
    studio_live_from_audit($action, $org);
}

function studio_live_ensure() {
    static $ready = false;
    if ($ready) {
        return;
    }
    $check = db()->query("SHOW TABLES LIKE 'studio_live'");
    if ($check && $check->num_rows > 0) {
        $ready = true;
        return;
    }
    db()->query(
        'CREATE TABLE IF NOT EXISTS studio_live (
            id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
            topic VARCHAR(24) NOT NULL,
            organization_id INT NOT NULL DEFAULT 0,
            created_at BIGINT NOT NULL,
            PRIMARY KEY (id),
            KEY idx_live_org (organization_id, id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4'
    );
    $ready = true;
}

function studio_live_touch($topic, $orgId) {
    static $seen = array();
    $topic = preg_replace('/[^a-z]/', '', strtolower((string) $topic));
    if ($topic === '') {
        $topic = 'workspace';
    }
    $orgId = (int) $orgId;
    if ($orgId < 0) {
        $orgId = 0;
    }
    $key = $topic . ':' . $orgId;
    if (isset($seen[$key])) {
        return;
    }
    $seen[$key] = true;
    try {
        studio_live_ensure();
        $now = db_now();
        $stmt = db()->prepare('INSERT INTO studio_live (topic, organization_id, created_at) VALUES (?, ?, ?)');
        $stmt->bind_param('sii', $topic, $orgId, $now);
        $stmt->execute();
    } catch (Throwable $e) {
        /* A live-channel failure must not block the save that just succeeded. */
    }
}

function studio_live_from_audit($action, $org) {
    $action = (string) $action;
    $topic = 'workspace';
    $liveOrg = (int) $org;
    if (strpos($action, 'support') === 0) {
        $topic = 'support';
    } elseif (strpos($action, 'mail') === 0) {
        $topic = 'mail';
    } elseif (
        strpos($action, 'login') === 0
        || strpos($action, 'platform') === 0
        || strpos($action, 'institution') === 0
        || strpos($action, 'plan') === 0
        || strpos($action, 'org') === 0
        || strpos($action, 'domain') === 0
    ) {
        $topic = 'admin';
        if (
            strpos($action, 'platform') === 0
            || strpos($action, 'plan') === 0
            || strpos($action, 'org') === 0
        ) {
            $liveOrg = 0;
        }
    }
    if (strpos($action, 'platform.notice') === 0 || strpos($action, 'platform.settings') === 0) {
        $topic = 'notify';
        $liveOrg = 0;
    }
    studio_live_touch($topic, $liveOrg);
}

function studio_live_since($since, $platform, $orgId) {
    studio_live_ensure();
    static $pruned = false;
    if (!$pruned) {
        $pruned = true;
        $cutoff = db_now() - 600000;
        $drop = db()->prepare('DELETE FROM studio_live WHERE created_at < ?');
        $drop->bind_param('i', $cutoff);
        $drop->execute();
    }
    $since = (string) max(0, (int) $since);
    if ($platform) {
        $stmt = db()->prepare(
            'SELECT id, topic, organization_id, created_at FROM studio_live WHERE id > ? ORDER BY id ASC LIMIT 40'
        );
        $stmt->bind_param('s', $since);
    } else {
        $orgId = (int) $orgId;
        $stmt = db()->prepare(
            'SELECT id, topic, organization_id, created_at
             FROM studio_live
             WHERE id > ? AND (organization_id = 0 OR organization_id = ?)
             ORDER BY id ASC LIMIT 40'
        );
        $stmt->bind_param('si', $since, $orgId);
    }
    $stmt->execute();
    $result = $stmt->get_result();
    $events = array();
    while ($row = $result->fetch_assoc()) {
        $events[] = array(
            'id' => (int) $row['id'],
            'topic' => (string) $row['topic'],
            'organizationId' => (int) $row['organization_id'],
            'at' => (int) $row['created_at']
        );
    }
    return $events;
}

function studio_live_cursor() {
    studio_live_ensure();
    $result = db()->query('SELECT COALESCE(MAX(id), 0) AS cursor_id FROM studio_live');
    $row = $result ? $result->fetch_assoc() : null;
    return $row ? (int) $row['cursor_id'] : 0;
}

function studio_recent_audit($limit = 12) {
    $limit = max(1, min(40, (int) $limit));
    $result = db()->query(
        'SELECT a.id, a.action, a.detail, a.created_at, a.ip, u.email, o.name AS org_name
         FROM studio_audit a
         LEFT JOIN users u ON u.id = a.user_id
         LEFT JOIN organizations o ON o.id = a.organization_id
         ORDER BY a.id DESC
         LIMIT ' . $limit
    );
    $rows = array();
    if ($result) {
        while ($row = $result->fetch_assoc()) {
            $rows[] = array(
                'id' => (int) $row['id'],
                'action' => (string) $row['action'],
                'detail' => (string) $row['detail'],
                'email' => (string) $row['email'],
                'organization' => (string) $row['org_name'],
                'at' => (int) $row['created_at']
            );
        }
    }
    return $rows;
}

function studio_close_session() {
    $token = studio_request_token();
    if ($token === '' || studio_actor_id() <= 0) {
        return;
    }
    studio_audit('logout', 'Signed out');
    $stmt = db()->prepare('DELETE FROM studio_sessions WHERE token = ?');
    $stmt->bind_param('s', $token);
    $stmt->execute();
    $GLOBALS['STUDIO_USER_ID'] = 0;
    $GLOBALS['STUDIO_USER_ROLE'] = '';
}

function studio_add_index($table, $name, $columns) {
    $check = db()->prepare(
        'SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ? LIMIT 1'
    );
    $check->bind_param('ss', $table, $name);
    $check->execute();
    if ($check->get_result()->fetch_assoc()) {
        return;
    }
    db()->query("ALTER TABLE `{$table}` ADD INDEX `{$name}` ({$columns})");
}

function studio_add_column($table, $column, $definition) {
    if (!preg_match('/^[A-Za-z0-9_]+$/', $table) || !preg_match('/^[A-Za-z0-9_]+$/', $column)) {
        return;
    }
    $conn = db();
    $like = $conn->real_escape_string($column);
    $result = $conn->query("SHOW COLUMNS FROM `{$table}` LIKE '{$like}'");
    if ($result && $result->num_rows > 0) {
        return;
    }
    $conn->query("ALTER TABLE `{$table}` ADD COLUMN `{$column}` {$definition}");
}

function studio_ensure_platform_schema() {
    $conn = db();
    $statements = array(
        'CREATE TABLE IF NOT EXISTS organizations (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            name VARCHAR(200) NOT NULL,
            slug VARCHAR(80) NOT NULL,
            plan VARCHAR(40) NOT NULL DEFAULT \'institution\',
            status VARCHAR(20) NOT NULL DEFAULT \'active\',
            country VARCHAR(80) NOT NULL DEFAULT \'\',
            timezone VARCHAR(64) NOT NULL DEFAULT \'UTC\',
            locale VARCHAR(12) NOT NULL DEFAULT \'en\',
            seats INT UNSIGNED NOT NULL DEFAULT 10,
            monthly_quota INT UNSIGNED NOT NULL DEFAULT 20000,
            sent_this_month INT UNSIGNED NOT NULL DEFAULT 0,
            quota_month CHAR(7) NOT NULL DEFAULT \'\',
            subscription_ends BIGINT NULL,
            postal_address VARCHAR(300) NOT NULL DEFAULT \'\',
            settings_json LONGTEXT NULL,
            smtp_json LONGTEXT NULL,
            created_at BIGINT NOT NULL,
            updated_at BIGINT NOT NULL,
            PRIMARY KEY (id),
            UNIQUE KEY uq_org_slug (slug)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
        'CREATE TABLE IF NOT EXISTS studio_sessions (
            token VARCHAR(80) NOT NULL,
            user_id INT UNSIGNED NOT NULL,
            organization_id INT UNSIGNED NOT NULL,
            created_at BIGINT NOT NULL,
            expires_at BIGINT NOT NULL,
            PRIMARY KEY (token),
            KEY idx_session_user (user_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
        'CREATE TABLE IF NOT EXISTS contacts (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            organization_id INT UNSIGNED NOT NULL,
            email VARCHAR(190) NOT NULL,
            name VARCHAR(200) NOT NULL DEFAULT \'\',
            gender VARCHAR(60) NOT NULL DEFAULT \'\',
            ethnicity VARCHAR(80) NOT NULL DEFAULT \'\',
            language VARCHAR(40) NOT NULL DEFAULT \'\',
            country VARCHAR(80) NOT NULL DEFAULT \'\',
            city VARCHAR(80) NOT NULL DEFAULT \'\',
            department VARCHAR(120) NOT NULL DEFAULT \'\',
            tags VARCHAR(500) NOT NULL DEFAULT \'\',
            custom_json LONGTEXT NULL,
            consent TINYINT(1) NOT NULL DEFAULT 1,
            suppressed TINYINT(1) NOT NULL DEFAULT 0,
            suppress_reason VARCHAR(80) NOT NULL DEFAULT \'\',
            source VARCHAR(40) NOT NULL DEFAULT \'import\',
            lifecycle VARCHAR(20) NOT NULL DEFAULT \'active\',
            trashed_at BIGINT NULL,
            purge_after BIGINT NULL,
            vault_at BIGINT NULL,
            created_at BIGINT NOT NULL,
            updated_at BIGINT NOT NULL,
            PRIMARY KEY (id),
            UNIQUE KEY uq_contact_org_email (organization_id, email),
            KEY idx_contact_org (organization_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
        'CREATE TABLE IF NOT EXISTS segments (
            id VARCHAR(80) NOT NULL,
            organization_id INT UNSIGNED NOT NULL,
            name VARCHAR(200) NOT NULL,
            description VARCHAR(1000) NOT NULL DEFAULT \'\',
            rules_json LONGTEXT NOT NULL,
            lifecycle VARCHAR(20) NOT NULL DEFAULT \'active\',
            trashed_at BIGINT NULL,
            purge_after BIGINT NULL,
            vault_at BIGINT NULL,
            created_at BIGINT NOT NULL,
            updated_at BIGINT NOT NULL,
            PRIMARY KEY (id),
            KEY idx_segment_org (organization_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
        'CREATE TABLE IF NOT EXISTS replies (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            organization_id INT UNSIGNED NOT NULL,
            campaign_id VARCHAR(80) NOT NULL DEFAULT \'\',
            token VARCHAR(80) NOT NULL DEFAULT \'\',
            from_email VARCHAR(190) NOT NULL DEFAULT \'\',
            from_name VARCHAR(200) NOT NULL DEFAULT \'\',
            subject VARCHAR(300) NOT NULL DEFAULT \'\',
            body MEDIUMTEXT NOT NULL,
            received_at BIGINT NOT NULL,
            PRIMARY KEY (id),
            KEY idx_replies_org (organization_id, received_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
        'CREATE TABLE IF NOT EXISTS reminders (
            id VARCHAR(80) NOT NULL,
            organization_id INT UNSIGNED NOT NULL,
            campaign_id VARCHAR(80) NOT NULL,
            delay_hours INT UNSIGNED NOT NULL DEFAULT 24,
            delay_minutes INT UNSIGNED NOT NULL DEFAULT 0,
            condition_key VARCHAR(40) NOT NULL DEFAULT \'not_opened\',
            subject VARCHAR(300) NOT NULL DEFAULT \'\',
            message MEDIUMTEXT NOT NULL,
            status VARCHAR(20) NOT NULL DEFAULT \'pending\',
            sent_count INT UNSIGNED NOT NULL DEFAULT 0,
            due_at BIGINT NOT NULL,
            created_at BIGINT NOT NULL,
            updated_at BIGINT NOT NULL,
            PRIMARY KEY (id),
            KEY idx_reminder_due (status, due_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
        'CREATE TABLE IF NOT EXISTS subscriptions (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            organization_id INT UNSIGNED NOT NULL,
            plan VARCHAR(40) NOT NULL,
            status VARCHAR(20) NOT NULL,
            amount_cents INT UNSIGNED NOT NULL DEFAULT 0,
            currency CHAR(3) NOT NULL DEFAULT \'USD\',
            term_days INT UNSIGNED NOT NULL DEFAULT 365,
            note VARCHAR(300) NOT NULL DEFAULT \'\',
            started_at BIGINT NOT NULL,
            ends_at BIGINT NULL,
            created_at BIGINT NOT NULL,
            PRIMARY KEY (id),
            KEY idx_sub_org (organization_id, created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
        'CREATE TABLE IF NOT EXISTS click_events (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            token VARCHAR(80) NOT NULL,
            url VARCHAR(2000) NOT NULL,
            clicked_at BIGINT NOT NULL,
            PRIMARY KEY (id),
            KEY idx_click_token (token)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
        'CREATE TABLE IF NOT EXISTS studio_login_attempts (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            email VARCHAR(190) NOT NULL,
            ip VARCHAR(64) NOT NULL,
            created_at BIGINT NOT NULL,
            PRIMARY KEY (id),
            KEY idx_login_attempt (email, created_at),
            KEY idx_login_ip (ip, created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
        'CREATE TABLE IF NOT EXISTS studio_audit (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            organization_id INT UNSIGNED NOT NULL DEFAULT 0,
            user_id INT UNSIGNED NOT NULL DEFAULT 0,
            action VARCHAR(80) NOT NULL,
            detail VARCHAR(300) NOT NULL DEFAULT \'\',
            ip VARCHAR(64) NOT NULL DEFAULT \'\',
            created_at BIGINT NOT NULL,
            PRIMARY KEY (id),
            KEY idx_audit_time (created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
        'CREATE TABLE IF NOT EXISTS support_messages (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            organization_id INT UNSIGNED NOT NULL,
            user_id INT UNSIGNED NOT NULL DEFAULT 0,
            author_role VARCHAR(20) NOT NULL DEFAULT \'institution\',
            body VARCHAR(2000) NOT NULL,
            created_at BIGINT NOT NULL,
            PRIMARY KEY (id),
            KEY idx_support_org (organization_id, id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
        'CREATE TABLE IF NOT EXISTS platform_notices (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            message VARCHAR(500) NOT NULL,
            tone VARCHAR(16) NOT NULL DEFAULT \'info\',
            active TINYINT(1) NOT NULL DEFAULT 1,
            created_by INT UNSIGNED NOT NULL DEFAULT 0,
            created_at BIGINT NOT NULL,
            PRIMARY KEY (id),
            KEY idx_notice_active (active, created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
    );
    foreach ($statements as $sql) {
        $conn->query($sql);
    }

    studio_add_column('organizations', 'requested_plan', "VARCHAR(40) NOT NULL DEFAULT ''");
    studio_add_column('organizations', 'requested_at', 'BIGINT NULL');
    studio_add_column('organizations', 'request_note', "VARCHAR(300) NOT NULL DEFAULT ''");
    studio_add_column('organizations', 'upgrade_ready', 'TINYINT(1) NOT NULL DEFAULT 0');
    studio_add_column('organizations', 'profile_json', 'LONGTEXT NULL');

    studio_add_column('users', 'organization_id', 'INT UNSIGNED NOT NULL DEFAULT 1');
    studio_add_column('users', 'display_name', "VARCHAR(160) NOT NULL DEFAULT ''");
    studio_add_column('users', 'role', "VARCHAR(24) NOT NULL DEFAULT 'owner'");
    studio_add_column('users', 'locale', "VARCHAR(12) NOT NULL DEFAULT 'en'");
    studio_add_column('users', 'auth_provider', "VARCHAR(20) NOT NULL DEFAULT 'password'");
    studio_add_column('users', 'google_sub', "VARCHAR(64) NOT NULL DEFAULT ''");
    studio_add_column('users', 'avatar_url', "VARCHAR(500) NOT NULL DEFAULT ''");
    studio_add_column('users', 'last_login_at', 'BIGINT NULL');
    studio_add_column('users', 'status', "VARCHAR(16) NOT NULL DEFAULT 'active'");
    studio_add_column('users', 'invited_by', 'INT UNSIGNED NULL');
    studio_add_column('users', 'portal_code', "VARCHAR(120) NOT NULL DEFAULT ''");
    studio_add_index('studio_audit', 'idx_audit_org', 'organization_id, created_at');
    studio_add_index('users', 'idx_users_org', 'organization_id');
    studio_add_index('users', 'idx_users_portal_code', 'portal_code');
    studio_backfill_portal_codes();

    foreach (array('templates', 'events', 'campaigns') as $table) {
        studio_add_column($table, 'organization_id', 'INT UNSIGNED NOT NULL DEFAULT 1');
        studio_add_column($table, 'lifecycle', "VARCHAR(20) NOT NULL DEFAULT 'active'");
        studio_add_column($table, 'trashed_at', 'BIGINT NULL');
        studio_add_column($table, 'purge_after', 'BIGINT NULL');
        studio_add_column($table, 'vault_at', 'BIGINT NULL');
    }

    /* history_deleted JSON outgrew VARCHAR(255) and was aborting Trash deletes. */
    try {
        db()->query('ALTER TABLE studio_meta MODIFY meta_value MEDIUMTEXT NOT NULL');
    } catch (Throwable $e) {
        /* Already widened, or table missing on first boot before schema.sql runs. */
    }

    studio_add_column('campaign_recipients', 'click_count', 'INT UNSIGNED NOT NULL DEFAULT 0');
    studio_add_column('campaign_recipients', 'first_clicked_at', 'BIGINT NULL');
    studio_add_column('campaign_recipients', 'last_clicked_at', 'BIGINT NULL');
    studio_add_column('campaign_recipients', 'read_at', 'BIGINT NULL');
    studio_add_column('campaign_recipients', 'read_count', 'INT UNSIGNED NOT NULL DEFAULT 0');
    studio_add_column('campaign_recipients', 'bounced_at', 'BIGINT NULL');
    studio_add_column('campaign_recipients', 'bounce_type', "VARCHAR(20) NOT NULL DEFAULT ''");
    studio_add_column('campaign_recipients', 'bounce_reason', "VARCHAR(500) NOT NULL DEFAULT ''");
    studio_add_column('campaign_recipients', 'replied_at', 'BIGINT NULL');
    studio_add_column('campaign_recipients', 'reminder_count', 'INT UNSIGNED NOT NULL DEFAULT 0');
    studio_add_column('campaign_recipients', 'unsubscribed_at', 'BIGINT NULL');
    studio_add_column('reminders', 'delay_minutes', 'INT UNSIGNED NOT NULL DEFAULT 0');
    try {
        db()->query(
            'UPDATE reminders
             SET delay_minutes = delay_hours * 60
             WHERE (delay_minutes IS NULL OR delay_minutes = 0) AND delay_hours > 0'
        );
    } catch (Throwable $e) {
        /* Column may already be populated. */
    }
    if (function_exists('studio_ensure_ops_schema')) {
        studio_ensure_ops_schema();
    }
    studio_add_column('subscriptions', 'provider', "VARCHAR(20) NOT NULL DEFAULT ''");
    studio_add_column('subscriptions', 'provider_ref', "VARCHAR(180) NOT NULL DEFAULT ''");
    if (function_exists('studio_ensure_checkout_schema')) {
        studio_ensure_checkout_schema();
    }
}

function studio_seed_platform() {
    $conn = db();
    $now = db_now();
    $existing = $conn->query('SELECT id FROM organizations WHERE id = 1');
    if (!$existing || !$existing->num_rows) {
        $name = 'Tech Hub Africa';
        $slug = 'tech-hub-africa';
        $plan = 'global';
        $status = 'active';
        $country = 'Ghana';
        $timezone = 'Africa/Accra';
        $locale = 'en';
        $seats = 25;
        $quota = 100000;
        $stmt = $conn->prepare(
            'INSERT INTO organizations
                (name, slug, plan, status, country, timezone, locale, seats, monthly_quota, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->bind_param('sssssssiiii', $name, $slug, $plan, $status, $country, $timezone, $locale, $seats, $quota, $now, $now);
        $stmt->execute();
    }
    $platform = $conn->query("SELECT id FROM users WHERE role = 'platform' LIMIT 1");
    if (!$platform || !$platform->num_rows) {
        $conn->query("UPDATE users SET organization_id = 1, role = 'platform' ORDER BY id ASC LIMIT 1");
    }
    studio_seed_platform_login();
    studio_migrate_tenant_profiles();
}

function studio_seed_platform_login() {
    if (db_meta_get('platform_login_v3') === '1') {
        return;
    }
    $email = 'crm@techhubafrica.org';
    $hash = password_hash($email, PASSWORD_DEFAULT);
    $now = db_now();
    $display = 'Tech Hub Africa';
    $existing = studio_find_user_by_email($email);
    $userId = 0;
    if ($existing) {
        $userId = (int) $existing['id'];
        $stmt = db()->prepare(
            "UPDATE users SET password_hash = ?, role = 'platform', organization_id = 1, status = 'active', must_reset = 0, updated_at = ? WHERE id = ?"
        );
        $stmt->bind_param('sii', $hash, $now, $userId);
        $stmt->execute();
    } else {
        $primary = null;
        $res = db()->query("SELECT id FROM users WHERE role = 'platform' ORDER BY id ASC LIMIT 1");
        if ($res) {
            $primary = $res->fetch_assoc();
        }
        if ($primary && !empty($primary['id'])) {
            $userId = (int) $primary['id'];
            $stmt = db()->prepare(
                "UPDATE users SET email = ?, password_hash = ?, role = 'platform', organization_id = 1, status = 'active', must_reset = 0, updated_at = ? WHERE id = ?"
            );
            $stmt->bind_param('ssii', $email, $hash, $now, $userId);
            $stmt->execute();
        } else {
            $stmt = db()->prepare(
                "INSERT INTO users (email, password_hash, created_at, updated_at, organization_id, display_name, role, locale, status)
                 VALUES (?, ?, ?, ?, 1, ?, 'platform', 'en', 'active')"
            );
            $stmt->bind_param('ssiis', $email, $hash, $now, $now, $display);
            $stmt->execute();
            $userId = (int) db()->insert_id;
        }
    }
    if ($userId > 0) {
        $del = db()->prepare('DELETE FROM studio_sessions WHERE user_id = ?');
        $del->bind_param('i', $userId);
        $del->execute();
    }
    db_meta_set('platform_login_v2', '1');
    db_meta_set('platform_login_v3', '1');
}

function studio_unique_slug($name) {
    $slug = studio_slug($name);
    $base = $slug;
    $n = 2;
    while (true) {
        $check = db()->prepare('SELECT id FROM organizations WHERE slug = ?');
        $check->bind_param('s', $slug);
        $check->execute();
        if (!$check->get_result()->fetch_assoc()) {
            return $slug;
        }
        $slug = substr($base, 0, 54) . '-' . $n;
        $n += 1;
    }
}

function studio_google_file_config() {
    $config = array('clientId' => '', 'origins' => array());
    $file = __DIR__ . '/google.config.php';
    if (!is_file($file)) {
        return $config;
    }
    $custom = include $file;
    if (!is_array($custom)) {
        return $config;
    }
    $clientId = trim((string) (isset($custom['clientId']) ? $custom['clientId'] : ''));
    if ($clientId !== '' && preg_match('/^[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com$/i', $clientId)) {
        $config['clientId'] = $clientId;
    }
    $origins = isset($custom['origins']) && is_array($custom['origins']) ? $custom['origins'] : array();
    foreach ($origins as $origin) {
        $clean = studio_google_origin($origin);
        if ($clean !== '' && !in_array($clean, $config['origins'], true)) {
            $config['origins'][] = $clean;
        }
    }
    return $config;
}

function studio_google_saved_client_id() {
    return trim(db_meta_get('google_client_id'));
}

function studio_google_client_id() {
    $saved = studio_google_saved_client_id();
    if ($saved !== '') {
        return $saved;
    }
    $file = studio_google_file_config();
    return (string) $file['clientId'];
}

function studio_google_ready() {
    if (studio_google_client_id() === '') {
        return false;
    }
    if (!function_exists('studio_platform_settings')) {
        return true;
    }
    $settings = studio_platform_settings();
    return !empty($settings['googleEnabled']);
}

function studio_google_origin($value) {
    $value = trim((string) $value);
    if (!preg_match('#^https?://[A-Za-z0-9.-]+(?::\d+)?$#', $value)) {
        return '';
    }
    return $value;
}

function studio_google_saved_origins() {
    $raw = json_decode(db_meta_get('google_origins'), true);
    $list = array();
    if (!is_array($raw)) {
        return $list;
    }
    foreach ($raw as $origin) {
        $clean = studio_google_origin($origin);
        if ($clean !== '' && !in_array($clean, $list, true)) {
            $list[] = $clean;
        }
    }
    return $list;
}

function studio_google_origins() {
    $list = studio_google_file_config()['origins'];
    foreach (studio_google_saved_origins() as $origin) {
        if (!in_array($origin, $list, true)) {
            $list[] = $origin;
        }
    }
    return $list;
}

function studio_google_fault_catalog() {
    return array(
        'missing' => array(
            'Google sign-in has no client ID yet.',
            'Put the client ID in google.config.php, or paste it on this screen and save.'
        ),
        'disabled' => array(
            'Google sign-in is turned off.',
            'Turn on Allow Google sign-in under Authentication policy, then save.'
        ),
        'script' => array(
            'The sign-in page could not load Google.',
            'Use Check setup. This server must be able to reach accounts.google.com.'
        ),
        'rejected' => array(
            'Google did not return a sign-in token.',
            'Confirm the client ID, and add the site origin on the Google OAuth client with no path.'
        ),
        'audience' => array(
            'A Google sign-in was issued for a different app.',
            'Paste the client ID from the same OAuth web client the sign-in page uses.'
        ),
        'confirm' => array(
            'Google could not confirm a sign-in.',
            'Use Check setup. This server must be able to reach oauth2.googleapis.com.'
        ),
        'email' => array(
            'Google did not share a verified email address.',
            'The person needs a Google account with a verified email.'
        ),
        'expired' => array(
            'A Google sign-in token expired before it was checked.',
            'Ask the person to try again. Use Check setup if it keeps happening.'
        ),
        'token' => array(
            'Google returned an unusable sign-in token.',
            'Ask the person to try again. Save the client ID again if it keeps happening.'
        )
    );
}

function studio_google_note_fault($code, $origin = '') {
    $catalog = studio_google_fault_catalog();
    $code = (string) $code;
    if (!isset($catalog[$code])) {
        return;
    }
    $cleanOrigin = studio_google_origin($origin);
    if ($cleanOrigin === '' && !empty($_SERVER['HTTP_ORIGIN'])) {
        $cleanOrigin = studio_google_origin($_SERVER['HTTP_ORIGIN']);
    }
    db_meta_set('google_last_fault', json_encode(array(
        'code' => $code,
        'message' => $catalog[$code][0],
        'fix' => $catalog[$code][1],
        'origin' => $cleanOrigin,
        'at' => db_now()
    )));
}

function studio_google_fail($code) {
    studio_google_note_fault($code);
    $catalog = studio_google_fault_catalog();
    $message = isset($catalog[$code]) ? $catalog[$code][0] : 'Google sign-in did not go through.';
    return array('error' => $message);
}

function studio_google_clear_fault() {
    db_meta_set('google_last_fault', '');
    db_meta_set('google_last_ok', (string) db_now());
}

function studio_google_status() {
    $savedClientId = studio_google_saved_client_id();
    $defaultClientId = (string) studio_google_file_config()['clientId'];
    $clientId = $savedClientId !== '' ? $savedClientId : $defaultClientId;
    $source = $savedClientId !== '' ? 'settings' : ($defaultClientId !== '' ? 'system' : '');
    $settings = function_exists('studio_platform_settings') ? studio_platform_settings() : array();
    $enabled = !array_key_exists('googleEnabled', $settings) || !empty($settings['googleEnabled']);
    $fault = json_decode(db_meta_get('google_last_fault'), true);
    if (!is_array($fault) || empty($fault['message'])) {
        $fault = null;
    }
    $reach = json_decode(db_meta_get('google_reach'), true);
    if (!is_array($reach) || !isset($reach['ok'])) {
        $reach = null;
    }
    $issues = array();
    if ($clientId === '') {
        $issues[] = 'Put the client ID in google.config.php, or paste it on this screen and save.';
    }
    if (!$enabled) {
        $issues[] = 'Turn on Allow Google sign-in under Authentication policy and save.';
    }
    if ($reach && empty($reach['ok'])) {
        $issues[] = (string) $reach['detail'];
    }
    if ($fault && !empty($fault['fix']) && (string) $fault['code'] !== 'missing' && (string) $fault['code'] !== 'disabled') {
        $issues[] = (string) $fault['fix'];
    }
    if ($fault && !empty($fault['origin'])) {
        $issues[] = 'The last attempt came from ' . $fault['origin'] . '. Add that origin on the Google OAuth client, with no path.';
    }
    $lastOk = (int) db_meta_get('google_last_ok');
    return array(
        'clientId' => $clientId,
        'savedClientId' => $savedClientId,
        'defaultClientId' => $defaultClientId,
        'source' => $source,
        'enabled' => $enabled,
        'ready' => $clientId !== '' && $enabled,
        'savedOrigins' => studio_google_saved_origins(),
        'origins' => studio_google_origins(),
        'fault' => $fault,
        'reach' => $reach,
        'lastOk' => $lastOk,
        'issues' => $issues
    );
}

function studio_save_google_config($clientId, $origins) {
    studio_require_platform();
    $lines = is_array($origins) ? $origins : preg_split('/\r\n|\r|\n/', (string) $origins);
    $clean = array();
    $bad = array();
    if (is_array($lines)) {
        foreach ($lines as $line) {
            $line = trim((string) $line);
            if ($line === '') {
                continue;
            }
            $item = studio_google_origin($line);
            if ($item === '') {
                $bad[] = $line;
            } elseif (!in_array($item, $clean, true)) {
                $clean[] = $item;
            }
            if (count($clean) >= 8) {
                break;
            }
        }
    }
    if ($bad) {
        return array('ok' => false, 'error' => 'Use an origin like https://studio.example.com with no path. Check: ' . implode(', ', $bad));
    }
    $result = studio_set_google_client_id($clientId);
    if (empty($result['ok'])) {
        return $result;
    }
    db_meta_set('google_origins', json_encode($clean));
    if (studio_google_client_id() === '') {
        studio_google_note_fault('missing');
    } else {
        db_meta_set('google_last_fault', '');
    }
    $result['origins'] = $clean;
    $result['google'] = studio_google_status();
    return $result;
}

function studio_google_check() {
    studio_require_platform();
    $reachable = false;
    $detail = 'This server could not reach Google.';
    $url = 'https://oauth2.googleapis.com/tokeninfo';
    $code = 0;
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, array(
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT => 8,
            CURLOPT_CONNECTTIMEOUT => 5
        ));
        curl_exec($ch);
        $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
    }
    if ($code === 400 || $code === 200) {
        $reachable = true;
        $detail = 'This server can reach Google.';
    } elseif ($code > 0) {
        $detail = 'Google answered with HTTP ' . $code . '. Save the client ID again if sign-up still fails.';
    }
    db_meta_set('google_reach', json_encode(array(
        'ok' => $reachable,
        'detail' => $detail,
        'at' => db_now()
    )));
    return array('ok' => true, 'google' => studio_google_status());
}

function studio_google_signup_key($token) {
    $token = strtolower((string) $token);
    if (!preg_match('/^[a-f0-9]{32}$/', $token)) {
        return '';
    }
    return 'gsu_' . $token;
}

function studio_google_signup_put($google) {
    $token = bin2hex(random_bytes(16));
    $key = studio_google_signup_key($token);
    db_meta_set($key, json_encode(array(
        'exp' => time() + 1200,
        'sub' => $google['sub'],
        'email' => $google['email'],
        'name' => $google['name'],
        'picture' => $google['picture']
    )));
    $rows = db()->query("SELECT meta_key, meta_value FROM studio_meta WHERE meta_key LIKE 'gsu\\_%'");
    while ($rows && ($row = $rows->fetch_assoc())) {
        if ((string) $row['meta_key'] === $key) {
            continue;
        }
        $saved = json_decode((string) $row['meta_value'], true);
        if (!is_array($saved) || (int) (isset($saved['exp']) ? $saved['exp'] : 0) < time()) {
            $drop = db()->prepare('DELETE FROM studio_meta WHERE meta_key = ?');
            $dropKey = (string) $row['meta_key'];
            $drop->bind_param('s', $dropKey);
            $drop->execute();
        }
    }
    return array(
        'token' => $token,
        'email' => $google['email'],
        'name' => $google['name']
    );
}

function studio_google_signup_get($token) {
    $key = studio_google_signup_key($token);
    if ($key === '') {
        return null;
    }
    $saved = json_decode(db_meta_get($key), true);
    if (!is_array($saved) || (int) (isset($saved['exp']) ? $saved['exp'] : 0) < time() || empty($saved['email']) || empty($saved['sub'])) {
        $drop = db()->prepare('DELETE FROM studio_meta WHERE meta_key = ?');
        $drop->bind_param('s', $key);
        $drop->execute();
        return null;
    }
    return $saved;
}

function studio_google_signup_clear($token) {
    $key = studio_google_signup_key($token);
    if ($key === '') {
        return;
    }
    $drop = db()->prepare('DELETE FROM studio_meta WHERE meta_key = ?');
    $drop->bind_param('s', $key);
    $drop->execute();
}

function studio_set_google_client_id($clientId) {
    studio_require_platform();
    $clientId = trim((string) $clientId);
    if ($clientId !== '' && !preg_match('/^[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com$/i', $clientId)) {
        return array('ok' => false, 'error' => 'That does not look like a Google OAuth web client ID.');
    }
    db_meta_set('google_client_id', $clientId);
    studio_audit('platform.google', $clientId === '' ? 'Admin Google client ID cleared' : 'Google sign-in client ID saved in admin settings');
    return array('ok' => true, 'googleClientId' => studio_google_client_id());
}

function studio_verify_google_credential($credential) {
    $clientId = studio_google_client_id();
    if ($clientId === '') {
        return studio_google_fail('missing');
    }
    if (!studio_google_ready()) {
        return studio_google_fail('disabled');
    }
    $credential = trim((string) $credential);
    if ($credential === '' || strlen($credential) > 4096) {
        return studio_google_fail('token');
    }
    $url = 'https://oauth2.googleapis.com/tokeninfo?id_token=' . rawurlencode($credential);
    $body = false;
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, array(CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 10));
        $body = curl_exec($ch);
        $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        if ($code !== 200) {
            $body = false;
        }
    } else {
        $body = @file_get_contents($url);
    }
    $claims = is_string($body) ? json_decode($body, true) : null;
    if (!is_array($claims) || empty($claims['sub'])) {
        return studio_google_fail('confirm');
    }
    $issuer = isset($claims['iss']) ? (string) $claims['iss'] : '';
    if ((string) $claims['aud'] !== $clientId || ($issuer !== 'accounts.google.com' && $issuer !== 'https://accounts.google.com')) {
        return studio_google_fail('audience');
    }
    if ((int) (isset($claims['exp']) ? $claims['exp'] : 0) < time()) {
        return studio_google_fail('expired');
    }
    $verified = isset($claims['email_verified']) && ($claims['email_verified'] === true || $claims['email_verified'] === 'true');
    $email = strtolower(trim((string) (isset($claims['email']) ? $claims['email'] : '')));
    if (!$verified || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        return studio_google_fail('email');
    }
    studio_google_clear_fault();
    return array(
        'sub' => substr((string) $claims['sub'], 0, 64),
        'email' => $email,
        'name' => studio_text(isset($claims['name']) ? $claims['name'] : '', 160),
        'picture' => substr((string) (isset($claims['picture']) ? $claims['picture'] : ''), 0, 500),
        'domain' => (string) (isset($claims['hd']) ? $claims['hd'] : '')
    );
}

function studio_google_login($credential) {
    $google = studio_verify_google_credential($credential);
    if (!empty($google['error'])) {
        return $google;
    }
    $stmt = db()->prepare('SELECT id FROM users WHERE google_sub = ? LIMIT 1');
    $stmt->bind_param('s', $google['sub']);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    $user = $row ? studio_find_user_by_email_id((int) $row['id']) : studio_find_user_by_email($google['email']);
    $now = db_now();
    if ($user) {
        $id = (int) $user['id'];
        $link = db()->prepare("UPDATE users SET google_sub = ?, avatar_url = ?, auth_provider = 'google', updated_at = ? WHERE id = ?");
        $link->bind_param('ssii', $google['sub'], $google['picture'], $now, $id);
        $link->execute();
    } else {
        return array('needsSignup' => true, 'signup' => studio_google_signup_put($google));
    }
    if (!$user) {
        return array('error' => 'Could not open that account.');
    }
    if (isset($user['status']) && $user['status'] === 'disabled') {
        if (studio_user_is_expired($user)) {
            return array('error' => 'This testing account expired on ' . studio_format_expiry_label($user['expires_at']) . ' and was automatically disabled.');
        }
        return array('error' => 'This account is turned off. Ask your institution admin to turn it back on.');
    }
    if (studio_enforce_user_expiry($user)) {
        return array('error' => 'This testing account expired on ' . studio_format_expiry_label($user['expires_at']) . ' and has been automatically disabled.');
    }
    $org = studio_public_org((int) $user['organization_id']);
    if ($org && $org['status'] === 'suspended' && (string) $user['role'] !== 'platform') {
        return array('error' => 'This institution subscription is suspended.');
    }
    $user['created'] = false;
    return $user;
}

function studio_format_expiry_label($ms) {
    $ts = (int) floor(((int) $ms) / 1000);
    if ($ts <= 0) {
        return '';
    }
    return gmdate('M j, Y H:i', $ts) . ' UTC';
}

function studio_user_is_expired($user) {
    if (!is_array($user)) {
        return false;
    }
    $exp = isset($user['expires_at']) && $user['expires_at'] !== null ? (int) $user['expires_at'] : 0;
    return $exp > 0 && $exp <= db_now();
}

function studio_enforce_user_expiry($user) {
    if (!studio_user_is_expired($user)) {
        return false;
    }
    $uid = isset($user['id']) ? (int) $user['id'] : 0;
    if ($uid > 0 && (!isset($user['status']) || (string) $user['status'] !== 'disabled')) {
        $now = db_now();
        $stmt = db()->prepare("UPDATE users SET status = 'disabled', updated_at = ? WHERE id = ?");
        $stmt->bind_param('ii', $now, $uid);
        $stmt->execute();
        studio_end_user_sessions($uid);
        studio_audit('account.expired', (isset($user['email']) ? (string) $user['email'] : ('user #' . $uid)) . ' auto-disabled on expiry');
    }
    return true;
}

function studio_sweep_expired_users() {
    static $swept = false;
    if ($swept) {
        return;
    }
    $swept = true;
    try {
        $now = db_now();
        $res = db()->query(
            "SELECT id, email FROM users WHERE expires_at IS NOT NULL AND expires_at > 0 AND expires_at <= {$now} AND status <> 'disabled' LIMIT 100"
        );
        if (!$res) {
            return;
        }
        while ($row = $res->fetch_assoc()) {
            $uid = (int) $row['id'];
            $upd = db()->prepare("UPDATE users SET status = 'disabled', updated_at = ? WHERE id = ?");
            $upd->bind_param('ii', $now, $uid);
            $upd->execute();
            studio_end_user_sessions($uid);
            studio_audit('account.expired', (string) $row['email'] . ' auto-disabled on expiry');
        }
    } catch (Throwable $e) {
        /* Ignore if expires_at column has not been migrated yet. */
    }
}

function studio_find_user_by_email_id($id) {
    $stmt = db()->prepare(
        'SELECT id, email, password_hash, created_at, updated_at, organization_id, display_name, role, locale, status, avatar_url,
                totp_enabled, totp_enabled_at, totp_device, must_reset, portal_code, is_test_account, expires_at, test_notes
         FROM users WHERE id = ? LIMIT 1'
    );
    $stmt->bind_param('i', $id);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    return $row ?: null;
}

function studio_request_token() {
    if (!empty($_SERVER['HTTP_X_STUDIO_SESSION'])) {
        return preg_replace('/[^a-zA-Z0-9_-]/', '', (string) $_SERVER['HTTP_X_STUDIO_SESSION']);
    }
    if (function_exists('apache_request_headers')) {
        $headers = apache_request_headers();
        if (is_array($headers)) {
            foreach ($headers as $name => $value) {
                if (strcasecmp((string) $name, 'X-Studio-Session') === 0) {
                    return preg_replace('/[^a-zA-Z0-9_-]/', '', (string) $value);
                }
            }
        }
    }
    return '';
}

function studio_bind_request() {
    studio_set_org(1);
    $GLOBALS['STUDIO_USER_ID'] = 0;
    $GLOBALS['STUDIO_USER_ROLE'] = '';
    $token = studio_request_token();
    if ($token === '') {
        return;
    }
    $now = db_now();
    $stmt = db()->prepare(
        'SELECT s.token, s.organization_id, s.expires_at, u.id AS user_id, u.role, u.email, u.status,
                u.expires_at AS user_expires_at,
                u.organization_id AS home_org, o.status AS org_status
         FROM studio_sessions s
         INNER JOIN users u ON u.id = s.user_id
         LEFT JOIN organizations o ON o.id = u.organization_id
         WHERE s.token = ? LIMIT 1'
    );
    $stmt->bind_param('s', $token);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if (!$row) {
        return;
    }
    $platform = (string) $row['role'] === 'platform';
    $userExpired = !empty($row['user_expires_at']) && (int) $row['user_expires_at'] > 0 && (int) $row['user_expires_at'] <= $now;
    if ($userExpired) {
        studio_enforce_user_expiry(array(
            'id' => (int) $row['user_id'],
            'email' => (string) $row['email'],
            'status' => (string) $row['status'],
            'expires_at' => (int) $row['user_expires_at']
        ));
    }
    $revoked = $userExpired
        || (int) $row['expires_at'] < $now
        || (string) $row['status'] === 'disabled'
        || (!$platform && (int) $row['organization_id'] !== (int) $row['home_org'])
        || (!$platform && (string) $row['org_status'] === 'suspended');
    if ($revoked) {
        $drop = db()->prepare('DELETE FROM studio_sessions WHERE token = ?');
        $drop->bind_param('s', $token);
        $drop->execute();
        return;
    }
    $GLOBALS['STUDIO_USER_ID'] = (int) $row['user_id'];
    $GLOBALS['STUDIO_USER_ROLE'] = (string) $row['role'];
    $GLOBALS['STUDIO_HOME_ORG'] = (int) $row['home_org'];
    studio_set_org((int) $row['organization_id']);
    $seen = db_now();
    $touch = db()->prepare('UPDATE studio_sessions SET last_seen = ? WHERE token = ?');
    $touch->bind_param('is', $seen, $token);
    $touch->execute();
}

function studio_role_rank($role) {
    $ranks = array('platform' => 3, 'owner' => 2, 'admin' => 1);
    return isset($ranks[$role]) ? $ranks[$role] : 0;
}

function studio_is_org_admin() {
    return studio_role_rank(studio_actor_role()) >= 1;
}

function studio_require_org_admin() {
    if (studio_is_org_admin()) {
        return;
    }
    if (function_exists('library_deny')) {
        library_deny(403, 'Only an institution admin can do that.');
    }
    throw new RuntimeException('Only an institution admin can do that.');
}

function studio_home_org() {
    return isset($GLOBALS['STUDIO_HOME_ORG']) ? (int) $GLOBALS['STUDIO_HOME_ORG'] : studio_org_id();
}

/**
 * Platform admins may do anything. Institution owners and admins run their own institution.
 * Members only work inside it. Nobody but a platform admin touches other institutions,
 * plans, platform settings, or the platform's own workspace (organization 1).
 */
function studio_authorize($kind, $action, $body) {
    if (studio_actor_role() === 'platform') {
        return;
    }
    if ($kind === 'support' || $kind === 'help') {
        return;
    }
    if ($kind === 'nkabom') {
        $memberReads = array('board', 'brief', 'timeline', 'pipelines', 'journeys', 'surveys', 'revenue', 'ask', 'people', 'pages');
        if (in_array($action, $memberReads, true)) {
            return;
        }
    }
    if ($kind === 'suite') {
        $memberReads = array('programs', 'flows', 'inbox', 'memberships', 'field', 'records', 'signals', 'connect', 'ask');
        if (in_array($action, $memberReads, true)) {
            return;
        }
    }
    if ($kind === 'orgs' || $kind === 'platform') {
        studio_require_platform();
    }
    if ($kind === 'units') {
        studio_require_org_admin();
        return;
    }
    $memberAllowed = array(
        'history:upsert', 'history:delete', 'history:clear', 'templates:upsert', 'events:upsert',
        'replies:create', 'replies:update', 'contacts:upsert', 'reminders:run', 'auth:logout',
        'account:update', 'account:complete_reset', 'segments:preview', 'account:2fa_begin', 'account:2fa_confirm',
        'account:2fa_disable', 'account:2fa_device', 'account:sessions', 'account:revoke'
    );
    if (in_array($kind . ':' . $action, $memberAllowed, true)) {
        return;
    }
    if ($kind === 'settings' && $action === 'upsert') {
        $scope = isset($body['item']['scope']) ? (string) $body['item']['scope'] : '';
        if ($scope === 'auth') {
            return;
        }
    }
    if (studio_org_id() <= 1) {
        library_deny(403, 'Only a platform admin can change the platform workspace.');
    }
    studio_require_org_admin();
}

function studio_public_org($id) {
    $id = (int) $id;
    $stmt = db()->prepare(
        'SELECT id, name, slug, plan, status, country, timezone, locale, seats, monthly_quota,
                sent_this_month, quota_month, subscription_ends, postal_address, created_at,
                requested_plan, requested_at, request_note, upgrade_ready, org_type, description, phone, website
         FROM organizations WHERE id = ?'
    );
    $stmt->bind_param('i', $id);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if (!$row) {
        return null;
    }
    return array(
        'id' => (int) $row['id'],
        'name' => (string) $row['name'],
        'slug' => (string) $row['slug'],
        'plan' => (string) $row['plan'],
        'status' => (string) $row['status'],
        'country' => (string) $row['country'],
        'timezone' => (string) $row['timezone'],
        'locale' => (string) $row['locale'],
        'seats' => (int) $row['seats'],
        'monthlyQuota' => (int) $row['monthly_quota'],
        'sentThisMonth' => (int) $row['sent_this_month'],
        'quotaMonth' => (string) $row['quota_month'],
        'subscriptionEnds' => $row['subscription_ends'] !== null ? (int) $row['subscription_ends'] : null,
        'postalAddress' => (string) $row['postal_address'],
        'createdAt' => (int) $row['created_at'],
        'requestedPlan' => (string) $row['requested_plan'],
        'requestedAt' => $row['requested_at'] !== null ? (int) $row['requested_at'] : null,
        'requestNote' => (string) $row['request_note'],
        'upgradeReady' => !empty($row['upgrade_ready']),
        'orgType' => isset($row['org_type']) ? (string) $row['org_type'] : '',
        'description' => isset($row['description']) ? (string) $row['description'] : '',
        'phone' => isset($row['phone']) ? (string) $row['phone'] : '',
        'website' => isset($row['website']) ? (string) $row['website'] : '',
        'portalUrl' => !empty($row['slug']) && (int) $row['id'] > 1 ? ('/portal/' . (string) $row['slug']) : '',
        'expired' => function_exists('studio_org_is_expired') ? studio_org_is_expired(array(
            'id' => (int) $row['id'],
            'status' => (string) $row['status'],
            'subscriptionEnds' => $row['subscription_ends'] !== null ? (int) $row['subscription_ends'] : null
        )) : false
    );
}

function studio_workspace_public() {
    $org = studio_public_org(studio_org_id());
    $home = studio_home_org();
    $profile = $org ? studio_org_profile((int) $org['id']) : null;
    $me = studio_actor_id() > 0 ? studio_find_user_by_email_id(studio_actor_id()) : null;
    $platSettings = function_exists('studio_platform_settings') ? studio_platform_settings() : array();
    $payStatus = function_exists('studio_payment_status') ? studio_payment_status() : array();
    $currency = !empty($payStatus['currency'])
        ? (string) $payStatus['currency']
        : (!empty($platSettings['currency']) ? (string) $platSettings['currency'] : 'USD');
    return array(
        'email' => '',
        'role' => studio_actor_role(),
        'organization' => $org,
        'locale' => $org ? $org['locale'] : 'en',
        'homeOrganizationId' => $home,
        'viewingAs' => studio_actor_role() === 'platform' && $org && (int) $org['id'] !== $home,
        'notice' => studio_active_notice(),
        'platform' => array(
            'name' => !empty($platSettings['name']) ? (string) $platSettings['name'] : 'Campaign Studio',
            'description' => isset($platSettings['description']) ? (string) $platSettings['description'] : '',
            'logoUrl' => isset($platSettings['logoUrl']) ? (string) $platSettings['logoUrl'] : '',
            'faviconUrl' => isset($platSettings['faviconUrl']) ? (string) $platSettings['faviconUrl'] : '',
            'currency' => $currency,
            'platformStatus' => isset($platSettings['platformStatus']) ? (string) $platSettings['platformStatus'] : 'live',
            'maintenanceMode' => !empty($platSettings['maintenanceMode']),
            'supportEmail' => isset($platSettings['supportEmail']) ? (string) $platSettings['supportEmail'] : '',
            'contactEmail' => isset($platSettings['contactEmail']) ? (string) $platSettings['contactEmail'] : '',
            'supportPhone' => isset($platSettings['supportPhone']) ? (string) $platSettings['supportPhone'] : '',
            'supportHours' => isset($platSettings['supportHours']) ? (string) $platSettings['supportHours'] : '',
            'trialDays' => isset($platSettings['trialDays']) ? (int) $platSettings['trialDays'] : 14,
            'trialSends' => isset($platSettings['trialSends']) ? (int) $platSettings['trialSends'] : 500
        ),
        'sender' => $profile ? studio_public_sender($profile) : null,
        'brand' => $profile ? studio_public_brand($profile) : null,
        'prefs' => $org ? studio_org_prefs((int) $org['id']) : studio_org_prefs_defaults(),
        'user' => $me ? array(
            'name' => (string) $me['display_name'],
            'email' => (string) $me['email'],
            'avatarUrl' => (isset($me['avatar_url']) && trim((string) $me['avatar_url']) !== '')
                ? (string) $me['avatar_url']
                : studio_default_avatar_for((string) $me['email'], (string) $me['display_name']),
            'hasCustomAvatar' => isset($me['avatar_url']) && trim((string) $me['avatar_url']) !== '',
            'portalCode' => studio_ensure_user_portal_code($me),
            'portalUrl' => '/portal/' . studio_ensure_user_portal_code($me),
            'isTestAccount' => !empty($me['is_test_account']),
            'expiresAt' => !empty($me['expires_at']) ? (int) $me['expires_at'] : null,
            'totpEnabled' => !empty($me['totp_enabled']),
            'totpEnabledAt' => !empty($me['totp_enabled_at']) ? (int) $me['totp_enabled_at'] : 0,
            'totpDevice' => !empty($me['totp_device']) ? (string) $me['totp_device'] : (!empty($me['totp_enabled']) ? 'Authenticator app' : ''),
            'mustReset' => !empty($me['must_reset'])
        ) : null
    );
}

function studio_active_notice() {
    if (function_exists('studio_ops_active_notice')) {
        return studio_ops_active_notice();
    }
    $result = db()->query('SELECT id, message, tone, created_at FROM platform_notices WHERE active = 1 ORDER BY id DESC LIMIT 1');
    $row = $result ? $result->fetch_assoc() : null;
    if (!$row) {
        return null;
    }
    return array(
        'id' => (int) $row['id'],
        'message' => (string) $row['message'],
        'tone' => (string) $row['tone'],
        'at' => (int) $row['created_at']
    );
}

function studio_set_notice($message, $tone) {
    studio_require_platform();
    $message = studio_text($message, 500);
    $tone = in_array($tone, array('info', 'success', 'warn'), true) ? $tone : 'info';
    db()->query('UPDATE platform_notices SET active = 0 WHERE active = 1');
    if ($message === '') {
        studio_audit('platform.notice', 'Announcement cleared');
        return array('ok' => true, 'notice' => null);
    }
    $by = studio_actor_id();
    $now = db_now();
    $stmt = db()->prepare('INSERT INTO platform_notices (message, tone, active, created_by, created_at) VALUES (?, ?, 1, ?, ?)');
    $stmt->bind_param('ssii', $message, $tone, $by, $now);
    $stmt->execute();
    studio_audit('platform.notice', substr($message, 0, 120));
    return array('ok' => true, 'notice' => studio_active_notice());
}

function studio_open_session($user, $days = 14) {
    if (function_exists('studio_session_days')) {
        $days = studio_session_days();
    }
    $token = bin2hex(random_bytes(24));
    $now = db_now();
    $expires = $now + ((int) $days * 86400000);
    $userId = (int) $user['id'];
    $orgId = (int) (isset($user['organization_id']) ? $user['organization_id'] : 1);
    if ($orgId <= 0) {
        $orgId = 1;
    }
    $ip = studio_client_ip();
    $ua = function_exists('studio_client_ua') ? studio_client_ua() : '';
    $stmt = db()->prepare(
        'INSERT INTO studio_sessions (token, user_id, organization_id, created_at, expires_at, ip, user_agent, last_seen)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->bind_param('siiiissi', $token, $userId, $orgId, $now, $expires, $ip, $ua, $now);
    $stmt->execute();
    $seen = db()->prepare('UPDATE users SET last_login_at = ? WHERE id = ?');
    $seen->bind_param('ii', $now, $userId);
    $seen->execute();
    $GLOBALS['STUDIO_USER_ID'] = $userId;
    $GLOBALS['STUDIO_USER_ROLE'] = (string) (isset($user['role']) ? $user['role'] : 'owner');
    studio_set_org($orgId);
    return array(
        'token' => $token,
        'email' => isset($user['email']) ? strtolower((string) $user['email']) : '',
        'organization' => studio_public_org($orgId),
        'role' => $GLOBALS['STUDIO_USER_ROLE'],
        'locale' => isset($user['locale']) ? (string) $user['locale'] : 'en',
        'homeOrganizationId' => (int) $orgId
    );
}

function studio_find_user_by_email($email) {
    $email = strtolower(trim((string) $email));
    $stmt = db()->prepare(
        'SELECT id, email, password_hash, created_at, updated_at, organization_id, display_name, role, locale, status,
                totp_enabled, must_reset, portal_code, is_test_account, expires_at, test_notes
         FROM users WHERE email = ? LIMIT 1'
    );
    $stmt->bind_param('s', $email);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    return $row ?: null;
}

function studio_login_user($email, $password) {
    $email = strtolower(trim((string) $email));
    if (studio_login_blocked($email)) {
        if (function_exists('studio_record_login_event')) {
            studio_record_login_event($email, 'blocked');
        }
        studio_audit('login.failed', $email . ' locked out');
        return array('error' => 'Too many sign-in attempts. Wait a few minutes and try again.');
    }
    $user = studio_find_user_by_email($email);
    if (!$user || !password_verify((string) $password, (string) $user['password_hash'])) {
        studio_note_login_attempt($email);
        if (function_exists('studio_record_login_event')) {
            studio_record_login_event($email, 'failed', $user ? (int) $user['id'] : 0, $user ? (int) $user['organization_id'] : 0);
        }
        studio_audit('login.failed', $email);
        return null;
    }
    $platSettings = function_exists('studio_platform_settings') ? studio_platform_settings() : array();
    if (array_key_exists('authPassword', $platSettings) && empty($platSettings['authPassword']) && (string) $user['role'] !== 'platform') {
        return array('error' => 'Password sign-in is currently disabled by the platform administrator. Use Google sign-in instead.');
    }
    if (studio_enforce_user_expiry($user)) {
        if (function_exists('studio_record_login_event')) {
            studio_record_login_event($email, 'expired', (int) $user['id'], (int) $user['organization_id']);
        }
        return array('error' => 'This testing account expired on ' . studio_format_expiry_label($user['expires_at']) . ' and has been automatically disabled.');
    }
    if (isset($user['status']) && $user['status'] === 'disabled') {
        if (function_exists('studio_record_login_event')) {
            studio_record_login_event($email, 'disabled', (int) $user['id'], (int) $user['organization_id']);
        }
        if (studio_user_is_expired($user)) {
            return array('error' => 'This testing account expired on ' . studio_format_expiry_label($user['expires_at']) . ' and was automatically disabled.');
        }
        return array('error' => 'This account is turned off. Ask your institution admin to turn it back on.');
    }
    $org = studio_public_org((int) $user['organization_id']);
    if ($org && $org['status'] === 'suspended' && (string) $user['role'] !== 'platform') {
        return array('error' => 'This institution subscription is suspended.');
    }
    studio_clear_login_attempts($email);
    return $user;
}

function studio_slug($name) {
    $slug = strtolower(trim((string) $name));
    $slug = preg_replace('/[^a-z0-9]+/', '-', $slug);
    $slug = trim((string) $slug, '-');
    if ($slug === '') {
        $slug = 'institution';
    }
    return substr($slug, 0, 60);
}

function studio_plans() {
    if (function_exists('studio_plans_catalog')) {
        $catalog = studio_plans_catalog();
        if ($catalog) {
            return $catalog;
        }
    }
    return array(
        array('id' => 'starter', 'name' => 'Starter', 'sends' => 2000, 'amountCents' => 4900, 'seats' => 5, 'blurb' => 'A single team finding its rhythm.'),
        array('id' => 'institution', 'name' => 'Institution', 'sends' => 8000, 'amountCents' => 12000, 'seats' => 15, 'blurb' => 'Departments, events, and a shared audience.'),
        array('id' => 'campus', 'name' => 'Campus', 'sends' => 20000, 'amountCents' => 24000, 'seats' => 40, 'blurb' => 'A whole campus or company sending through the year.'),
        array('id' => 'global', 'name' => 'Global', 'sends' => 100000, 'amountCents' => 96000, 'seats' => 100, 'blurb' => 'Networks that write to people in many countries.')
    );
}

function studio_plan_catalog($plan) {
    foreach (studio_plans() as $item) {
        if ($item['id'] === $plan) {
            return $item;
        }
    }
    return null;
}

function studio_plan_quota($plan) {
    $item = studio_plan_catalog($plan);
    return $item ? (int) $item['sends'] : 8000;
}

function studio_access_open($org) {
    if (!is_array($org)) {
        return false;
    }
    $status = (string) $org['status'];
    if ($status === 'suspended' || $status === 'pending' || $status === 'cancelled') {
        return false;
    }
    $openEnded = $org['plan'] === 'global' && $status === 'active';
    if (!empty($org['subscriptionEnds']) && (int) $org['subscriptionEnds'] < db_now() && !$openEnded) {
        return false;
    }
    return $status === 'active' || $status === 'trialing';
}

define('STUDIO_TRIAL_DAYS', 14);
define('STUDIO_TRIAL_SENDS', 500);

function studio_has_trialed($orgId) {
    $orgId = (int) $orgId;
    $stmt = db()->prepare("SELECT 1 FROM subscriptions WHERE organization_id = ? AND status = 'trialing' LIMIT 1");
    $stmt->bind_param('i', $orgId);
    $stmt->execute();
    return (bool) $stmt->get_result()->fetch_assoc();
}

function studio_set_upgrade_ready($orgId, $ready) {
    $orgId = (int) $orgId;
    $ready = $ready ? 1 : 0;
    $stmt = db()->prepare('UPDATE organizations SET upgrade_ready = ? WHERE id = ?');
    $stmt->bind_param('ii', $ready, $orgId);
    $stmt->execute();
}

function studio_apply_paid_upgrade($orgId, $plan, $note, $extra = array()) {
    $orgId = (int) $orgId;
    $org = studio_public_org($orgId);
    $catalog = studio_plan_catalog($plan);
    if (!$org || !$catalog) {
        return array('ok' => false, 'error' => 'Choose a subscription plan.');
    }
    $now = db_now();
    $status = 'active';
    $quota = (int) $catalog['sends'];
    $ends = $now + (365 * 86400000);
    $ready = 0;
    $planId = (string) $catalog['id'];
    $stmt = db()->prepare(
        'UPDATE organizations SET plan = ?, status = ?, monthly_quota = ?, subscription_ends = ?, upgrade_ready = ?, updated_at = ? WHERE id = ?'
    );
    $stmt->bind_param('ssiiiii', $planId, $status, $quota, $ends, $ready, $now, $orgId);
    $stmt->execute();
    studio_set_plan_request($orgId, '', '');
    studio_record_subscription($orgId, $planId, 'active', $ends, $note, is_array($extra) ? $extra : array());
    studio_audit('plan.upgrade', $org['name'] . ' · ' . $catalog['name']);
    $planName = (string) $catalog['name'];
    if (function_exists('studio_notify_platform')) {
        studio_notify_platform('plan', $org['name'] . ' upgraded to ' . $planName, $note, 'admin#institutions');
    }
    if (function_exists('studio_notify')) {
        studio_notify($orgId, 0, 'plan', 'Upgraded to ' . $planName, 'The payment is complete, so this plan is now active.', 'billing');
    }
    return array('ok' => true, 'upgraded' => true, 'organization' => studio_public_org($orgId));
}

function studio_set_plan_request($orgId, $plan, $note) {
    $orgId = (int) $orgId;
    $plan = (string) $plan;
    $note = studio_text($note, 300);
    $at = $plan === '' ? null : db_now();
    $stmt = db()->prepare('UPDATE organizations SET requested_plan = ?, requested_at = ?, request_note = ? WHERE id = ?');
    $stmt->bind_param('sisi', $plan, $at, $note, $orgId);
    $stmt->execute();
}

/**
 * A trial opens the workspace for STUDIO_TRIAL_DAYS with a small send allowance, and leaves
 * the chosen plan as a request for the platform admin to activate.
 */
function studio_start_trial($orgId, $plan, $note) {
    $orgId = (int) $orgId;
    $catalog = studio_plan_catalog($plan);
    if (!$catalog) {
        return array('ok' => false, 'error' => 'Choose a subscription plan.');
    }
    $now = db_now();
    $trialDays = function_exists('studio_trial_days') ? studio_trial_days() : STUDIO_TRIAL_DAYS;
    $trialSends = function_exists('studio_trial_sends') ? studio_trial_sends() : STUDIO_TRIAL_SENDS;
    $ends = $now + ($trialDays * 86400000);
    $quota = min((int) $catalog['sends'], $trialSends);
    $status = 'trialing';
    $stmt = db()->prepare(
        'UPDATE organizations SET plan = ?, status = ?, monthly_quota = ?, subscription_ends = ?, updated_at = ? WHERE id = ?'
    );
    $stmt->bind_param('ssiiii', $plan, $status, $quota, $ends, $now, $orgId);
    $stmt->execute();
    studio_set_plan_request($orgId, '', '');
    studio_record_subscription($orgId, $plan, 'trialing', $ends, $note);
    $named = studio_public_org($orgId);
    $planName = (string) $catalog['name'];
    if (studio_actor_role() !== 'platform' && $named && function_exists('studio_notify_platform')) {
        studio_notify_platform('plan', $named['name'] . ' started a free trial', $planName . ' is open for the trial window.', 'admin#institutions');
    }
    if (function_exists('studio_notify')) {
        studio_notify($orgId, 0, 'plan', 'Free trial started', $planName . ' is open for the trial window.', 'billing');
    }
    return array('ok' => true, 'organization' => studio_public_org($orgId), 'trial' => true);
}

function studio_record_subscription($orgId, $plan, $status, $ends, $note, $extra = array()) {
    $catalog = studio_plan_catalog($plan);
    $amount = $catalog && $status !== 'trialing' ? (int) $catalog['amountCents'] : 0;
    $currency = 'USD';
    $provider = '';
    $reference = '';
    if (is_array($extra)) {
        if (!empty($extra['currency'])) {
            $currency = strtoupper(substr(preg_replace('/[^A-Za-z]/', '', (string) $extra['currency']), 0, 3));
            if ($currency === '') {
                $currency = 'USD';
            }
        }
        $provider = studio_text(isset($extra['provider']) ? $extra['provider'] : '', 20);
        $reference = studio_text(isset($extra['reference']) ? $extra['reference'] : '', 180);
    }
    $days = $status === 'trialing' ? (function_exists('studio_trial_days') ? studio_trial_days() : STUDIO_TRIAL_DAYS) : 365;
    $now = db_now();
    $note = studio_text($note, 300);
    $stmt = db()->prepare(
        'INSERT INTO subscriptions
            (organization_id, plan, status, amount_cents, currency, term_days, note, provider, provider_ref, started_at, ends_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->bind_param('issisisssiii', $orgId, $plan, $status, $amount, $currency, $days, $note, $provider, $reference, $now, $ends, $now);
    $stmt->execute();
}

function studio_require_platform() {
    if (studio_actor_role() !== 'platform') {
        if (function_exists('library_deny')) {
            library_deny(403, 'Only a platform admin can manage institutions.');
        }
        throw new RuntimeException('Only a platform admin can manage institutions.');
    }
}

function studio_list_orgs() {
    studio_require_platform();
    $result = db()->query(
        'SELECT id FROM organizations ORDER BY name ASC'
    );
    $list = array();
    while ($row = $result->fetch_assoc()) {
        $org = studio_public_org((int) $row['id']);
        if ($org) {
            $list[] = $org;
        }
    }
    return $list;
}

function studio_geo_catalog() {
    return array(
        'GH' => array('Ghana', 'Africa/Accra', '+233', 'GHS'),
        'NG' => array('Nigeria', 'Africa/Lagos', '+234', 'NGN'),
        'KE' => array('Kenya', 'Africa/Nairobi', '+254', 'KES'),
        'ZA' => array('South Africa', 'Africa/Johannesburg', '+27', 'USD'),
        'EG' => array('Egypt', 'Africa/Cairo', '+20', 'USD'),
        'CI' => array('Côte d’Ivoire', 'Africa/Abidjan', '+225', 'USD'),
        'SN' => array('Senegal', 'Africa/Dakar', '+221', 'USD'),
        'UG' => array('Uganda', 'Africa/Kampala', '+256', 'USD'),
        'TZ' => array('Tanzania', 'Africa/Dar_es_Salaam', '+255', 'USD'),
        'RW' => array('Rwanda', 'Africa/Kigali', '+250', 'USD'),
        'ET' => array('Ethiopia', 'Africa/Addis_Ababa', '+251', 'USD'),
        'CM' => array('Cameroon', 'Africa/Douala', '+237', 'USD'),
        'TG' => array('Togo', 'Africa/Lome', '+228', 'USD'),
        'BJ' => array('Benin', 'Africa/Porto-Novo', '+229', 'USD'),
        'BF' => array('Burkina Faso', 'Africa/Ouagadougou', '+226', 'USD'),
        'SL' => array('Sierra Leone', 'Africa/Freetown', '+232', 'USD'),
        'LR' => array('Liberia', 'Africa/Monrovia', '+231', 'USD'),
        'GM' => array('Gambia', 'Africa/Banjul', '+220', 'USD'),
        'ZM' => array('Zambia', 'Africa/Lusaka', '+260', 'USD'),
        'ZW' => array('Zimbabwe', 'Africa/Harare', '+263', 'USD'),
        'BW' => array('Botswana', 'Africa/Gaborone', '+267', 'USD'),
        'NA' => array('Namibia', 'Africa/Windhoek', '+264', 'USD'),
        'MA' => array('Morocco', 'Africa/Casablanca', '+212', 'USD'),
        'TN' => array('Tunisia', 'Africa/Tunis', '+216', 'USD'),
        'DZ' => array('Algeria', 'Africa/Algiers', '+213', 'USD'),
        'MU' => array('Mauritius', 'Indian/Mauritius', '+230', 'USD'),
        'GB' => array('United Kingdom', 'Europe/London', '+44', 'GBP'),
        'US' => array('United States', 'America/New_York', '+1', 'USD'),
        'CA' => array('Canada', 'America/Toronto', '+1', 'USD'),
        'FR' => array('France', 'Europe/Paris', '+33', 'EUR'),
        'DE' => array('Germany', 'Europe/Berlin', '+49', 'EUR'),
        'ES' => array('Spain', 'Europe/Madrid', '+34', 'EUR'),
        'PT' => array('Portugal', 'Europe/Lisbon', '+351', 'EUR'),
        'IT' => array('Italy', 'Europe/Rome', '+39', 'EUR'),
        'NL' => array('Netherlands', 'Europe/Amsterdam', '+31', 'EUR'),
        'BE' => array('Belgium', 'Europe/Brussels', '+32', 'EUR'),
        'CH' => array('Switzerland', 'Europe/Zurich', '+41', 'EUR'),
        'IE' => array('Ireland', 'Europe/Dublin', '+353', 'EUR'),
        'SE' => array('Sweden', 'Europe/Stockholm', '+46', 'EUR'),
        'PL' => array('Poland', 'Europe/Warsaw', '+48', 'EUR'),
        'TR' => array('Turkey', 'Europe/Istanbul', '+90', 'USD'),
        'AE' => array('United Arab Emirates', 'Asia/Dubai', '+971', 'USD'),
        'SA' => array('Saudi Arabia', 'Asia/Riyadh', '+966', 'USD'),
        'IN' => array('India', 'Asia/Kolkata', '+91', 'USD'),
        'CN' => array('China', 'Asia/Shanghai', '+86', 'USD'),
        'JP' => array('Japan', 'Asia/Tokyo', '+81', 'USD'),
        'KR' => array('South Korea', 'Asia/Seoul', '+82', 'USD'),
        'SG' => array('Singapore', 'Asia/Singapore', '+65', 'USD'),
        'ID' => array('Indonesia', 'Asia/Jakarta', '+62', 'USD'),
        'AU' => array('Australia', 'Australia/Sydney', '+61', 'USD'),
        'BR' => array('Brazil', 'America/Sao_Paulo', '+55', 'USD'),
        'MX' => array('Mexico', 'America/Mexico_City', '+52', 'USD')
    );
}

function studio_detect_request_geo() {
    $code = '';
    foreach (array('HTTP_CF_IPCOUNTRY', 'HTTP_X_COUNTRY_CODE', 'GEOIP_COUNTRY_CODE') as $key) {
        if (!empty($_SERVER[$key])) {
            $raw = strtoupper(trim((string) $_SERVER[$key]));
            if (preg_match('/^[A-Z]{2}$/', $raw) && $raw !== 'XX' && $raw !== 'T1') {
                $code = $raw;
                break;
            }
        }
    }
    $catalog = studio_geo_catalog();
    $entry = ($code !== '' && isset($catalog[$code])) ? $catalog[$code] : null;
    $acceptLang = isset($_SERVER['HTTP_ACCEPT_LANGUAGE']) ? strtolower((string) $_SERVER['HTTP_ACCEPT_LANGUAGE']) : '';
    $locale = 'en';
    if (preg_match('/^([a-z]{2})/', $acceptLang, $m)) {
        $supported = array('en', 'fr', 'es', 'pt', 'de', 'it', 'nl', 'pl', 'ru', 'tr', 'ar', 'hi', 'zh', 'ja', 'ko', 'sw', 'ha', 'id');
        if (in_array($m[1], $supported, true)) {
            $locale = $m[1];
        }
    }
    return array(
        'countryCode' => $code,
        'country' => $entry ? $entry[0] : '',
        'timezone' => $entry ? $entry[1] : '',
        'dialCode' => $entry ? $entry[2] : '',
        'currency' => $entry ? $entry[3] : '',
        'locale' => $locale
    );
}

function studio_timezone_for_country($countryName) {
    $needle = strtolower(trim((string) $countryName));
    if ($needle === '') {
        return '';
    }
    foreach (studio_geo_catalog() as $entry) {
        if (strtolower($entry[0]) === $needle) {
            return $entry[1];
        }
    }
    return '';
}

function studio_create_org($item) {
    studio_require_platform();
    $name = trim((string) (isset($item['name']) ? $item['name'] : ''));
    $email = strtolower(trim((string) (isset($item['adminEmail']) ? $item['adminEmail'] : '')));
    $plan = (string) (isset($item['plan']) ? $item['plan'] : 'institution');
    if (!studio_plan_catalog($plan)) {
        $plan = 'institution';
    }
    if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        return array('ok' => false, 'error' => 'Institution name and a valid admin email are required.');
    }
    if (studio_find_user_by_email($email)) {
        return array('ok' => false, 'error' => 'That admin email already belongs to a workspace.');
    }
    $customPassword = trim((string) (isset($item['password']) ? $item['password'] : ''));
    if ($customPassword !== '' && strlen($customPassword) < 8) {
        return array('ok' => false, 'error' => 'The login password must be at least 8 characters long.');
    }
    $password = $customPassword !== '' ? $customPassword : substr(bin2hex(random_bytes(6)), 0, 12);
    $now = db_now();
    $slug = studio_unique_slug($name);
    $status = 'pending';
    $geo = studio_detect_request_geo();
    $country = substr(trim((string) (isset($item['country']) ? $item['country'] : '')), 0, 80);
    if ($country === '' && $geo['country'] !== '') {
        $country = $geo['country'];
    }
    $timezone = substr(trim((string) (isset($item['timezone']) ? $item['timezone'] : '')), 0, 64);
    if ($timezone === '' || $timezone === 'UTC') {
        $byCountry = studio_timezone_for_country($country);
        $timezone = $byCountry !== '' ? $byCountry : ($geo['timezone'] !== '' ? $geo['timezone'] : 'UTC');
    }
    $locale = substr(trim((string) (isset($item['locale']) ? $item['locale'] : '')), 0, 12);
    if ($locale === '') {
        $locale = $geo['locale'] !== '' ? $geo['locale'] : 'en';
    }
    $address = substr(trim((string) (isset($item['postalAddress']) ? $item['postalAddress'] : '')), 0, 300);
    $seats = 10;
    $quota = studio_plan_quota($plan);
    $ends = 0;
    $conn = db();
    $conn->begin_transaction();
    $newUserId = 0;
    try {
        $stmt = $conn->prepare(
            'INSERT INTO organizations
                (name, slug, plan, status, country, timezone, locale, seats, monthly_quota, subscription_ends, postal_address, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->bind_param(
            'sssssssiiisii',
            $name,
            $slug,
            $plan,
            $status,
            $country,
            $timezone,
            $locale,
            $seats,
            $quota,
            $ends,
            $address,
            $now,
            $now
        );
        $stmt->execute();
        $orgId = (int) $conn->insert_id;
        $hash = password_hash($password, PASSWORD_DEFAULT);
        $role = 'owner';
        $display = $name . ' Admin';
        $mustReset = 1;
        $user = $conn->prepare(
            'INSERT INTO users (email, password_hash, created_at, updated_at, organization_id, display_name, role, locale, must_reset)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $user->bind_param('ssiiisssi', $email, $hash, $now, $now, $orgId, $display, $role, $locale, $mustReset);
        $user->execute();
        $newUserId = (int) $conn->insert_id;
        $conn->commit();
    } catch (Throwable $err) {
        $conn->rollback();
        return array('ok' => false, 'error' => 'Could not create that institution.');
    }
    $portalUrl = '';
    if ($newUserId > 0) {
        $createdUser = studio_find_user_by_email_id($newUserId);
        if ($createdUser) {
            $portalUrl = '/portal/' . studio_ensure_user_portal_code($createdUser);
        }
    }
    studio_record_subscription($orgId, $plan, 'pending', 0, 'Provisioned by the platform admin');
    studio_audit('institution.create', $name);
    if (function_exists('studio_notify')) {
        studio_notify($orgId, 0, 'plan', 'Your institution is ready', 'Sign in and choose a plan when you are ready to send.', 'billing');
    }
    return array(
        'ok' => true,
        'organization' => studio_public_org($orgId),
        'adminEmail' => $email,
        'temporaryPassword' => $password,
        'portalUrl' => $portalUrl,
        'mustReset' => true,
        'pending' => true
    );
}

function studio_complete_password_reset($item) {
    studio_require_session();
    $me = studio_find_user_by_email_id(studio_actor_id());
    if (!$me) {
        return array('ok' => false, 'error' => 'Account not found.');
    }
    $new = (string) (isset($item['newPassword']) ? $item['newPassword'] : '');
    $confirm = (string) (isset($item['confirmPassword']) ? $item['confirmPassword'] : '');
    if (strlen($new) < 8) {
        return array('ok' => false, 'error' => 'Your new password must be at least 8 characters long.');
    }
    if ($confirm !== '' && $new !== $confirm) {
        return array('ok' => false, 'error' => 'The passwords do not match. Please enter the same new password twice.');
    }
    if (empty($me['must_reset'])) {
        $current = (string) (isset($item['currentPassword']) ? $item['currentPassword'] : '');
        if ($current === '' || !password_verify($current, (string) $me['password_hash'])) {
            return array('ok' => false, 'error' => 'Confirm your current password to change it.');
        }
    } elseif (password_verify($new, (string) $me['password_hash'])) {
        return array('ok' => false, 'error' => 'Choose a new password different from the temporary password assigned by your administrator.');
    }
    $hash = password_hash($new, PASSWORD_DEFAULT);
    $now = db_now();
    $uid = (int) $me['id'];
    $stmt = db()->prepare('UPDATE users SET password_hash = ?, must_reset = 0, updated_at = ? WHERE id = ?');
    $stmt->bind_param('sii', $hash, $now, $uid);
    $stmt->execute();
    studio_audit('account.password_updated', 'Completed first-login password update');
    $workspace = studio_workspace_public();
    $workspace['email'] = (string) $me['email'];
    return array('ok' => true, 'mustReset' => false, 'workspace' => $workspace);
}

function studio_subscribe($item) {
    $platSettings = function_exists('studio_platform_settings') ? studio_platform_settings() : array();
    if (isset($platSettings['orgRegistration']) && $platSettings['orgRegistration'] === 'closed') {
        return array('ok' => false, 'error' => 'Self-service registration is currently closed. Contact the platform administrator for an invitation.');
    }
    $name = trim((string) (isset($item['name']) ? $item['name'] : ''));
    $email = strtolower(trim((string) (isset($item['adminEmail']) ? $item['adminEmail'] : '')));
    $password = (string) (isset($item['password']) ? $item['password'] : '');
    $plan = (string) (isset($item['plan']) ? $item['plan'] : '');
    $googleToken = trim((string) (isset($item['googleToken']) ? $item['googleToken'] : ''));
    $google = $googleToken !== '' ? studio_google_signup_get($googleToken) : null;
    $catalog = studio_plan_catalog($plan);
    $deferPlan = ($plan === '' || $plan === 'later');
    if (empty($item['acceptTerms'])) {
        return array('ok' => false, 'error' => 'Accept the subscription term to continue.');
    }
    if (!$deferPlan && !$catalog) {
        return array('ok' => false, 'error' => 'Choose a subscription plan.');
    }
    if ($googleToken !== '' && !$google) {
        return array('ok' => false, 'error' => 'That Google sign-up expired. Choose Google again.');
    }
    if ($google) {
        $email = strtolower((string) $google['email']);
    }
    if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        return array('ok' => false, 'error' => 'Institution name and a valid admin email are required.');
    }
    $minPw = isset($platSettings['passwordMinLength']) ? max(8, (int) $platSettings['passwordMinLength']) : 8;
    if (!$google && strlen($password) < $minPw) {
        return array('ok' => false, 'error' => 'Use a password of at least ' . $minPw . ' characters.');
    }
    if (studio_find_user_by_email($email)) {
        return array('ok' => false, 'error' => 'That email already belongs to a workspace. Sign in instead.');
    }
    $now = db_now();
    $slug = studio_unique_slug($name);
    $status = 'pending';
    $geo = studio_detect_request_geo();
    $country = substr(trim((string) (isset($item['country']) ? $item['country'] : '')), 0, 80);
    if ($country === '' && $geo['country'] !== '') {
        $country = $geo['country'];
    }
    $timezone = substr(trim((string) (isset($item['timezone']) ? $item['timezone'] : '')), 0, 64);
    if ($timezone === '' || $timezone === 'UTC') {
        $byCountry = studio_timezone_for_country($country);
        $timezone = $byCountry !== '' ? $byCountry : ($geo['timezone'] !== '' ? $geo['timezone'] : 'UTC');
    }
    $locale = substr(trim((string) (isset($item['locale']) ? $item['locale'] : '')), 0, 12);
    if ($locale === '') {
        $locale = $geo['locale'] !== '' ? $geo['locale'] : 'en';
    }
    $address = substr(trim((string) (isset($item['postalAddress']) ? $item['postalAddress'] : '')), 0, 300);
    $seats = 10;
    $chosenPlan = $plan;
    $plan = 'unassigned';
    $quota = 0;
    $ends = 0;
    $hash = password_hash($google ? bin2hex(random_bytes(24)) : $password, PASSWORD_DEFAULT);
    $display = studio_text(isset($item['adminName']) ? $item['adminName'] : ($google && $google['name'] !== '' ? $google['name'] : ($name . ' Admin')), 160);
    if ($display === '') {
        $display = $name . ' Admin';
    }
    $role = 'owner';
    $conn = db();
    $conn->begin_transaction();
    try {
        $stmt = $conn->prepare(
            'INSERT INTO organizations
                (name, slug, plan, status, country, timezone, locale, seats, monthly_quota, subscription_ends, postal_address, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->bind_param(
            'sssssssiiisii',
            $name,
            $slug,
            $plan,
            $status,
            $country,
            $timezone,
            $locale,
            $seats,
            $quota,
            $ends,
            $address,
            $now,
            $now
        );
        $stmt->execute();
        $orgId = (int) $conn->insert_id;
        $user = $conn->prepare(
            'INSERT INTO users (email, password_hash, created_at, updated_at, organization_id, display_name, role, locale)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $user->bind_param('ssiiisss', $email, $hash, $now, $now, $orgId, $display, $role, $locale);
        $user->execute();
        if ($google) {
            $userId = (int) $conn->insert_id;
            $provider = 'google';
            $sub = (string) $google['sub'];
            $picture = substr((string) $google['picture'], 0, 500);
            $mark = $conn->prepare('UPDATE users SET auth_provider = ?, google_sub = ?, avatar_url = ? WHERE id = ?');
            $mark->bind_param('sssi', $provider, $sub, $picture, $userId);
            $mark->execute();
        }
        $conn->commit();
    } catch (Throwable $err) {
        $conn->rollback();
        return array('ok' => false, 'error' => 'Could not open that subscription.');
    }
    if (!$deferPlan) {
        studio_start_trial($orgId, $chosenPlan, 'Free trial from the public sign-up');
    } elseif (function_exists('studio_notify_platform')) {
        $named = studio_public_org($orgId);
        if ($named) {
            studio_notify_platform('signup', $named['name'] . ' joined Campaign Studio', 'No plan is assigned yet.', 'admin#institutions');
        }
    }
    return array(
        'ok' => true,
        'email' => $email,
        'pendingPlan' => $deferPlan,
        'trial' => !$deferPlan,
        'trialDays' => function_exists('studio_trial_days') ? studio_trial_days() : STUDIO_TRIAL_DAYS,
        'organization' => studio_public_org($orgId)
    );
}

function studio_assign_plan($item) {
    $email = strtolower(trim((string) (isset($item['adminEmail']) ? $item['adminEmail'] : '')));
    $password = (string) (isset($item['password']) ? $item['password'] : '');
    $plan = (string) (isset($item['plan']) ? $item['plan'] : '');
    $googleToken = trim((string) (isset($item['googleToken']) ? $item['googleToken'] : ''));
    $google = $googleToken !== '' ? studio_google_signup_get($googleToken) : null;
    $catalog = studio_plan_catalog($plan);
    if (!$catalog) {
        return array('ok' => false, 'error' => 'Choose a subscription plan.');
    }
    if ($googleToken !== '' && !$google) {
        return array('ok' => false, 'error' => 'That Google sign-up expired. Choose Google again.');
    }
    if ($google) {
        $email = strtolower((string) $google['email']);
    }
    $user = studio_find_user_by_email($email);
    $googleMatches = false;
    if ($google && $user) {
        $check = db()->prepare('SELECT google_sub FROM users WHERE id = ? LIMIT 1');
        $userId = (int) $user['id'];
        $check->bind_param('i', $userId);
        $check->execute();
        $linked = $check->get_result()->fetch_assoc();
        $googleMatches = $linked && hash_equals((string) $google['sub'], (string) $linked['google_sub']);
    }
    if (!$user || (!$googleMatches && !password_verify($password, (string) $user['password_hash']))) {
        return array('ok' => false, 'error' => $google && !$googleMatches
            ? 'That Google sign-up expired. Choose Google again.'
            : 'Those credentials do not match this workspace.');
    }
    if ((string) $user['status'] === 'disabled' || studio_role_rank((string) $user['role']) < 1) {
        return array('ok' => false, 'error' => 'Only the institution owner or an admin can choose the plan.');
    }
    $orgId = (int) $user['organization_id'];
    $org = studio_public_org($orgId);
    if (!$org) {
        return array('ok' => false, 'error' => 'That institution was not found.');
    }
    if ((string) $org['status'] === 'suspended') {
        return array('ok' => false, 'error' => 'This institution subscription is suspended.');
    }
    if ((string) $org['plan'] !== 'unassigned' || studio_has_trialed($orgId)) {
        return array('ok' => false, 'error' => 'This workspace already has a plan. Sign in to review it.');
    }
    $result = studio_start_trial($orgId, $plan, 'Free trial after the account was created');
    if (empty($result['ok'])) {
        return $result;
    }
    if ($googleToken !== '') {
        studio_google_signup_clear($googleToken);
    }
    $result['email'] = $email;
    $result['trialDays'] = STUDIO_TRIAL_DAYS;
    return $result;
}

function studio_set_subscription_status($orgId, $status, $plan = '') {
    studio_require_platform();
    $orgId = (int) $orgId;
    if ($orgId === 1 && $status !== 'active') {
        return array('ok' => false, 'error' => 'The platform institution stays active.');
    }
    if (!in_array($status, array('active', 'suspended', 'cancelled', 'pending'), true)) {
        return array('ok' => false, 'error' => 'Unknown subscription status.');
    }
    $org = studio_public_org($orgId);
    if (!$org) {
        return array('ok' => false, 'error' => 'That institution was not found.');
    }
    $now = db_now();
    $ends = (int) $org['subscriptionEnds'];
    if ($status === 'active') {
        $nextPlan = studio_plan_catalog($plan) ? (string) $plan : (string) $org['plan'];
        $catalog = studio_plan_catalog($nextPlan);
        if (!$catalog) {
            return array('ok' => false, 'error' => 'Choose a plan for this institution before activating it.');
        }
        $quota = (int) $catalog['sends'];
        $ends = $now + (365 * 86400000);
        $stmt = db()->prepare('UPDATE organizations SET plan = ?, status = ?, monthly_quota = ?, subscription_ends = ?, updated_at = ? WHERE id = ?');
        $stmt->bind_param('ssiiii', $nextPlan, $status, $quota, $ends, $now, $orgId);
        $stmt->execute();
        studio_set_plan_request($orgId, '', '');
        studio_record_subscription($orgId, $nextPlan, 'active', $ends, 'Activated by the platform admin');
    } else {
        $stmt = db()->prepare('UPDATE organizations SET status = ?, updated_at = ? WHERE id = ?');
        $stmt->bind_param('sii', $status, $now, $orgId);
        $stmt->execute();
        studio_record_subscription($orgId, $org['plan'], $status, $ends, 'Updated by the platform admin');
    }
    studio_audit('institution.status', $org['name'] . ' → ' . $status);
    if (function_exists('studio_notify') && $orgId !== 1) {
        $fresh = studio_public_org($orgId);
        $planName = $fresh && function_exists('studio_plan_catalog') ? studio_plan_catalog($fresh['plan']) : null;
        $label = $planName && !empty($planName['name']) ? (string) $planName['name'] : ($fresh ? (string) $fresh['plan'] : 'The plan');
        if ($status === 'active') {
            studio_notify($orgId, 0, 'plan', $label . ' is active', 'The platform admin activated this plan for 12 months.', 'billing');
        } elseif ($status === 'suspended') {
            studio_notify($orgId, 0, 'plan', 'Subscription suspended', 'Sending stays off until the platform admin restores it.', 'billing');
        } elseif ($status === 'cancelled') {
            studio_notify($orgId, 0, 'plan', 'Subscription cancelled', 'Choose a plan on the billing page when you want to send again.', 'billing');
        } else {
            studio_notify($orgId, 0, 'plan', 'Subscription is pending', 'The platform admin still needs to activate a plan.', 'billing');
        }
    }
    return array('ok' => true, 'organization' => studio_public_org($orgId));
}

/**
 * A priced plan is paid through Paystack or Stripe. The first unused free trial still starts here.
 */
function studio_payment_methods() {
    return array(
        'paystack' => 'Paystack',
        'stripe' => 'Stripe'
    );
}

function studio_clean_payment($item) {
    $methods = studio_payment_methods();
    $method = isset($item['method']) ? (string) $item['method'] : '';
    if (!isset($methods[$method])) {
        return array('ok' => false, 'error' => 'Choose how you want to pay.');
    }
    $payer = studio_text(isset($item['payer']) ? $item['payer'] : '', 80);
    $phone = preg_replace('/[^0-9+]/', '', (string) (isset($item['phone']) ? $item['phone'] : ''));
    $reference = studio_text(isset($item['reference']) ? $item['reference'] : '', 40);
    if ($payer === '') {
        return array('ok' => false, 'error' => 'Enter the name on the payment.');
    }
    $mobile = $method === 'momo' || $method === 'telecel' || $method === 'airteltigo';
    if ($mobile && strlen($phone) < 9) {
        return array('ok' => false, 'error' => 'Enter the mobile money number that paid.');
    }
    if (!$mobile && $reference === '') {
        return array('ok' => false, 'error' => 'Enter the payment reference.');
    }
    return array(
        'ok' => true,
        'method' => $method,
        'label' => $methods[$method],
        'payer' => $payer,
        'phone' => $phone,
        'reference' => $reference
    );
}

function studio_request_plan($plan, $note, $item = array()) {
    $role = studio_actor_role();
    if (studio_role_rank($role) < 1) {
        return array('ok' => false, 'error' => 'Only the institution owner or an admin can ask for a plan.');
    }
    $org = studio_public_org(studio_org_id());
    if (!$org) {
        return array('ok' => false, 'error' => 'This workspace has no institution.');
    }
    $id = (int) $org['id'];
    if ($org['status'] === 'suspended' && $role !== 'platform') {
        return array('ok' => false, 'error' => 'The platform admin must restore a suspended institution.');
    }
    $nextPlan = studio_plan_catalog($plan) ? (string) $plan : (string) $org['plan'];
    $catalog = studio_plan_catalog($nextPlan);
    if (!$catalog) {
        return array('ok' => false, 'error' => 'Choose a subscription plan.');
    }
    if (!is_array($item)) {
        $item = array();
    }
    if (!empty($item['pay'])) {
        return array('ok' => false, 'error' => 'Pay with Paystack or Stripe on the purchase page.');
    }
    if ($role === 'platform') {
        return studio_set_subscription_status($id, 'active', $nextPlan);
    }
    if ($org['plan'] === 'unassigned' && !studio_has_trialed($id)) {
        $result = studio_start_trial($id, $nextPlan, 'Free trial chosen in the workspace');
        studio_audit('plan.trial', $org['name'] . ' · ' . $catalog['name']);
        return $result;
    }
    $nextAmount = (int) $catalog['amountCents'];
    if ($nextAmount > 0) {
        return array('ok' => false, 'error' => 'Pay with Paystack or Stripe on the purchase page.');
    }
    $summary = 'No charge for the ' . $catalog['name'] . ' plan';
    $userNote = studio_text($note, 180);
    $summary = studio_text($userNote !== '' ? $summary . '. ' . $userNote : $summary, 300);
    return studio_apply_paid_upgrade($id, $nextPlan, $summary);
}

function studio_cancel_plan_request() {
    studio_require_org_admin();
    $org = studio_public_org(studio_org_id());
    if (!$org || $org['requestedPlan'] === '') {
        return array('ok' => true, 'organization' => $org);
    }
    studio_set_plan_request((int) $org['id'], '', '');
    return array('ok' => true, 'organization' => studio_public_org((int) $org['id']));
}

function studio_decide_plan_request($orgId, $decision) {
    studio_require_platform();
    $org = studio_public_org($orgId);
    if ($org) {
        studio_set_plan_request((int) $org['id'], '', '');
    }
    return array('ok' => false, 'error' => 'Plan requests are no longer used. An institution pays for a plan on its billing page.');
}

/**
 * Platform-only plan controls: a fresh 12-month term, 12 more months on the current term,
 * or a free trial.
 */
function studio_admin_set_term($orgId, $plan, $term) {
    studio_require_platform();
    $org = studio_public_org($orgId);
    if (!$org) {
        return array('ok' => false, 'error' => 'That institution was not found.');
    }
    $id = (int) $org['id'];
    $nextPlan = studio_plan_catalog($plan) ? (string) $plan : (string) $org['plan'];
    $catalog = studio_plan_catalog($nextPlan);
    if (!$catalog) {
        return array('ok' => false, 'error' => 'Choose a plan for this institution.');
    }
    if ($term === 'trial') {
        $result = studio_start_trial($id, $nextPlan, 'Trial started by the platform admin');
        studio_audit('institution.trial', $org['name'] . ' · ' . $catalog['name']);
        return $result;
    }
    if ($term !== 'extend') {
        return studio_set_subscription_status($id, 'active', $nextPlan);
    }
    $now = db_now();
    $base = !empty($org['subscriptionEnds']) && (int) $org['subscriptionEnds'] > $now ? (int) $org['subscriptionEnds'] : $now;
    $ends = $base + (365 * 86400000);
    $status = 'active';
    $quota = (int) $catalog['sends'];
    $stmt = db()->prepare(
        'UPDATE organizations SET plan = ?, status = ?, monthly_quota = ?, subscription_ends = ?, updated_at = ? WHERE id = ?'
    );
    $stmt->bind_param('ssiiii', $nextPlan, $status, $quota, $ends, $now, $id);
    $stmt->execute();
    studio_set_plan_request($id, '', '');
    studio_record_subscription($id, $nextPlan, 'active', $ends, 'Extended 12 months by the platform admin');
    studio_audit('institution.extend', $org['name'] . ' · ' . $catalog['name']);
    if (function_exists('studio_notify') && $id !== 1) {
        studio_notify($id, 0, 'plan', 'Term extended', $catalog['name'] . ' runs for another 12 months.', 'billing');
    }
    return array('ok' => true, 'organization' => studio_public_org($id));
}

function studio_recent_subscriptions($limit = 12) {
    $limit = max(1, min(40, (int) $limit));
    $result = db()->query(
        'SELECT s.id, s.organization_id, s.plan, s.status, s.amount_cents, s.currency, s.note, s.provider, s.provider_ref, s.started_at, s.ends_at, o.name
         FROM subscriptions s
         LEFT JOIN organizations o ON o.id = s.organization_id
         ORDER BY s.created_at DESC
         LIMIT ' . $limit
    );
    $list = array();
    if ($result) {
        while ($row = $result->fetch_assoc()) {
            $list[] = array(
                'id' => (int) $row['id'],
                'organizationId' => (int) $row['organization_id'],
                'name' => (string) $row['name'],
                'plan' => (string) $row['plan'],
                'status' => (string) $row['status'],
                'amountCents' => (int) $row['amount_cents'],
                'currency' => (string) $row['currency'],
                'note' => (string) $row['note'],
                'provider' => isset($row['provider']) ? (string) $row['provider'] : '',
                'reference' => isset($row['provider_ref']) ? (string) $row['provider_ref'] : '',
                'startedAt' => (int) $row['started_at'],
                'endsAt' => $row['ends_at'] !== null ? (int) $row['ends_at'] : null
            );
        }
    }
    return $list;
}

function studio_admin_overview() {
    studio_require_platform();
    try {
        studio_reconcile_engagement(0);
    } catch (Throwable $e) {
        /* The board still loads if a tracking table is mid-migration. */
    }
    $organizations = studio_list_orgs();
    $summary = array(
        'institutions' => 0, 'active' => 0, 'trialing' => 0, 'pending' => 0, 'suspended' => 0, 'cancelled' => 0,
        'unassigned' => 0, 'sentThisMonth' => 0, 'quotaThisMonth' => 0, 'annualRevenueCents' => 0,
        'users' => 0, 'googleUsers' => 0, 'signups30d' => 0, 'requests' => 0, 'contacts' => 0,
        'campaigns' => 0, 'delivered' => 0, 'activeUsers30d' => 0,
        'tracked' => 0, 'opened' => 0, 'clicked' => 0, 'replied' => 0, 'bounced' => 0,
        'openRate' => 0, 'clickRate' => 0
    );
    $usage = array();
    $usageQueries = array(
        'contacts' => "SELECT organization_id AS org, COUNT(*) AS n FROM contacts WHERE lifecycle = 'active' GROUP BY organization_id",
        'campaigns' => "SELECT organization_id AS org, COUNT(*) AS n FROM campaigns WHERE lifecycle = 'active' GROUP BY organization_id",
        'delivered' => "SELECT organization_id AS org, COALESCE(SUM(success_count), 0) AS n FROM campaigns WHERE lifecycle = 'active' GROUP BY organization_id"
    );
    foreach ($usageQueries as $key => $sql) {
        $rows = db()->query($sql);
        while ($rows && ($row = $rows->fetch_assoc())) {
            $usage[(int) $row['org']][$key] = (int) $row['n'];
            $summary[$key] += (int) $row['n'];
        }
    }
    $engagement = db()->query(
        "SELECT c.organization_id AS org,
                SUM(CASE WHEN r.status = 'sent' THEN 1 ELSE 0 END) AS delivered,
                SUM(CASE WHEN r.open_count > 0 THEN 1 ELSE 0 END) AS opened,
                SUM(CASE WHEN r.click_count > 0 THEN 1 ELSE 0 END) AS clicked,
                SUM(CASE WHEN r.replied_at > 0 THEN 1 ELSE 0 END) AS replied,
                SUM(CASE WHEN r.bounce_type <> '' THEN 1 ELSE 0 END) AS bounced
         FROM campaign_recipients r
         INNER JOIN campaigns c ON c.id = r.campaign_id
         WHERE c.lifecycle = 'active'
         GROUP BY c.organization_id"
    );
    while ($engagement && ($row = $engagement->fetch_assoc())) {
        $usage[(int) $row['org']]['tracked'] = (int) $row['delivered'];
        $usage[(int) $row['org']]['opened'] = (int) $row['opened'];
        $usage[(int) $row['org']]['clicked'] = (int) $row['clicked'];
        $usage[(int) $row['org']]['replied'] = (int) $row['replied'];
        $usage[(int) $row['org']]['bounced'] = (int) $row['bounced'];
        $summary['tracked'] += (int) $row['delivered'];
        $summary['opened'] += (int) $row['opened'];
        $summary['clicked'] += (int) $row['clicked'];
        $summary['replied'] += (int) $row['replied'];
        $summary['bounced'] += (int) $row['bounced'];
    }
    $summary['openRate'] = $summary['tracked'] > 0 ? round(($summary['opened'] / $summary['tracked']) * 100, 1) : 0;
    $summary['clickRate'] = $summary['tracked'] > 0 ? round(($summary['clicked'] / $summary['tracked']) * 100, 1) : 0;
    $summary['bounceRate'] = $summary['tracked'] > 0 ? round(($summary['bounced'] / $summary['tracked']) * 100, 1) : 0;
    $recentLogin = db_now() - (30 * 86400000);
    $active = db()->query("SELECT COUNT(*) AS n FROM users WHERE role <> 'platform' AND last_login_at >= " . (int) $recentLogin);
    $activeRow = $active ? $active->fetch_assoc() : null;
    $summary['activeUsers30d'] = $activeRow ? (int) $activeRow['n'] : 0;
    $planMix = array();
    foreach (studio_plans() as $plan) {
        $planMix[$plan['id']] = 0;
    }
    $planMix['unassigned'] = 0;
    $owners = array();
    $result = db()->query(
        "SELECT organization_id, COUNT(*) AS users, MAX(last_login_at) AS last_login,
                SUM(CASE WHEN google_sub <> '' THEN 1 ELSE 0 END) AS google_users,
                MIN(CASE WHEN role IN ('owner', 'platform') THEN email END) AS owner_email
         FROM users WHERE role <> 'platform' GROUP BY organization_id"
    );
    while ($result && ($row = $result->fetch_assoc())) {
        $owners[(int) $row['organization_id']] = $row;
        $summary['users'] += (int) $row['users'];
        $summary['googleUsers'] += (int) $row['google_users'];
    }
    $since = db_now() - (30 * 86400000);
    foreach ($organizations as &$org) {
        $summary['institutions'] += 1;
        $summary['sentThisMonth'] += (int) $org['sentThisMonth'];
        $summary['quotaThisMonth'] += (int) $org['monthlyQuota'];
        if ($org['plan'] === 'unassigned') {
            $summary['unassigned'] += 1;
        } elseif (isset($summary[$org['status']])) {
            $summary[$org['status']] += 1;
        }
        if (isset($planMix[$org['plan']])) {
            $planMix[$org['plan']] += 1;
        }
        $catalog = studio_plan_catalog($org['plan']);
        if ($catalog && $org['status'] === 'active' && (int) $org['id'] !== 1) {
            $summary['annualRevenueCents'] += (int) $catalog['amountCents'];
        }
        if ((int) $org['createdAt'] >= $since && (int) $org['id'] !== 1) {
            $summary['signups30d'] += 1;
        }
        $info = isset($owners[(int) $org['id']]) ? $owners[(int) $org['id']] : null;
        $org['ownerEmail'] = $info && $info['owner_email'] !== null ? (string) $info['owner_email'] : '';
        $org['users'] = $info ? (int) $info['users'] : 0;
        $org['lastLoginAt'] = $info && $info['last_login'] !== null ? (int) $info['last_login'] : 0;
        $orgUsage = isset($usage[(int) $org['id']]) ? $usage[(int) $org['id']] : array();
        $org['contacts'] = isset($orgUsage['contacts']) ? $orgUsage['contacts'] : 0;
        $org['campaigns'] = isset($orgUsage['campaigns']) ? $orgUsage['campaigns'] : 0;
        $org['delivered'] = isset($orgUsage['delivered']) ? $orgUsage['delivered'] : 0;
        $tracked = isset($orgUsage['tracked']) ? $orgUsage['tracked'] : 0;
        $org['opened'] = isset($orgUsage['opened']) ? $orgUsage['opened'] : 0;
        $org['clicked'] = isset($orgUsage['clicked']) ? $orgUsage['clicked'] : 0;
        $org['replied'] = isset($orgUsage['replied']) ? $orgUsage['replied'] : 0;
        $org['bounced'] = isset($orgUsage['bounced']) ? $orgUsage['bounced'] : 0;
        $org['openRate'] = $tracked > 0 ? round(($org['opened'] / $tracked) * 100, 1) : 0;
        $org['clickRate'] = $tracked > 0 ? round(($org['clicked'] / $tracked) * 100, 1) : 0;
        if ($org['requestedPlan'] !== '') {
            $summary['requests'] += 1;
        }
    }
    unset($org);
    if (function_exists('studio_ops_summary_extras')) {
        $summary = array_merge($summary, studio_ops_summary_extras($organizations));
    }
    $recent = $organizations;
    usort($recent, function ($a, $b) {
        return (int) $b['createdAt'] - (int) $a['createdAt'];
    });
    return array(
        'summary' => $summary,
        'planMix' => $planMix,
        'organizations' => $organizations,
        'recentSignups' => array_slice(array_values(array_filter($recent, function ($o) {
            return (int) $o['id'] !== 1;
        })), 0, 6),
        'subscriptions' => studio_recent_subscriptions(20),
        'payments' => studio_admin_payments(),
        'plans' => studio_plans(),
        'trial' => array(
            'days' => function_exists('studio_trial_days') ? studio_trial_days() : STUDIO_TRIAL_DAYS,
            'sends' => function_exists('studio_trial_sends') ? studio_trial_sends() : STUDIO_TRIAL_SENDS
        ),
        'growth' => studio_platform_growth(6),
        'health' => function_exists('studio_system_health') ? studio_system_health() : null,
        'queue' => function_exists('studio_queue_status') ? studio_queue_status() : null,
        'notice' => studio_active_notice(),
        'audit' => studio_recent_audit(40),
        'googleClientId' => studio_google_client_id(),
        'google' => studio_google_status(),
        'activity' => studio_admin_activity()
    );
}

function studio_admin_activity() {
    try {
        require_once __DIR__ . '/suite.php';
        return studio_platform_activity();
    } catch (Throwable $e) {
        return array('areas' => array(), 'watch' => array(), 'feed' => array(), 'orgs' => array());
    }
}

function studio_platform_growth($months) {
    $months = max(1, min(12, (int) $months));
    $series = array();
    $year = (int) gmdate('Y');
    $month = (int) gmdate('n');
    $start = gmmktime(0, 0, 0, $month - ($months - 1), 1, $year);
    for ($i = 0; $i < $months; $i += 1) {
        $key = gmdate('Y-m', gmmktime(0, 0, 0, $month - ($months - 1) + $i, 1, $year));
        $series[$key] = array('month' => $key, 'signups' => 0, 'campaigns' => 0, 'delivered' => 0);
    }
    $since = (int) $start * 1000;
    $monthSql = "DATE_FORMAT(DATE_ADD('1970-01-01', INTERVAL FLOOR(created_at / 1000) SECOND), '%Y-%m')";
    $signups = db()->query(
        "SELECT {$monthSql} AS m, COUNT(*) AS n
         FROM organizations WHERE id <> 1 AND created_at >= {$since} GROUP BY m"
    );
    while ($signups && ($row = $signups->fetch_assoc())) {
        if (isset($series[$row['m']])) {
            $series[$row['m']]['signups'] = (int) $row['n'];
        }
    }
    $sends = db()->query(
        "SELECT {$monthSql} AS m, COUNT(*) AS c, COALESCE(SUM(success_count), 0) AS n
         FROM campaigns WHERE created_at >= {$since} GROUP BY m"
    );
    while ($sends && ($row = $sends->fetch_assoc())) {
        if (isset($series[$row['m']])) {
            $series[$row['m']]['campaigns'] = (int) $row['c'];
            $series[$row['m']]['delivered'] = (int) $row['n'];
        }
    }
    return array_values($series);
}

function studio_institution_dashboard() {
    $org = studio_public_org(studio_org_id());
    $id = studio_org_id();
    $counts = array('people' => 0, 'segments' => 0, 'templates' => 0, 'events' => 0, 'campaigns' => 0, 'replies' => 0);
    $queries = array(
        'people' => 'SELECT COUNT(*) AS n FROM contacts WHERE organization_id = ? AND lifecycle = \'active\'',
        'segments' => 'SELECT COUNT(*) AS n FROM segments WHERE organization_id = ? AND lifecycle = \'active\'',
        'templates' => 'SELECT COUNT(*) AS n FROM templates WHERE organization_id = ? AND lifecycle = \'active\'',
        'events' => 'SELECT COUNT(*) AS n FROM events WHERE organization_id = ? AND lifecycle = \'active\'',
        'campaigns' => 'SELECT COUNT(*) AS n FROM campaigns WHERE organization_id = ? AND lifecycle = \'active\'',
        'replies' => 'SELECT COUNT(*) AS n FROM replies WHERE organization_id = ?'
    );
    foreach ($queries as $key => $sql) {
        $stmt = db()->prepare($sql);
        $stmt->bind_param('i', $id);
        $stmt->execute();
        $row = $stmt->get_result()->fetch_assoc();
        $counts[$key] = $row ? (int) $row['n'] : 0;
    }
    $profile = studio_org_profile($id);
    $ready = array(
        'subscription' => studio_access_open($org),
        'mail' => !empty($profile['ready']),
        'audience' => $counts['people'] > 0 || $counts['events'] > 0,
        'message' => $counts['templates'] > 0,
        'sent' => $counts['campaigns'] > 0
    );
    $me = studio_find_user_by_email_id(studio_actor_id());
    return array(
        'organization' => $org,
        'open' => studio_access_open($org),
        'needsPlan' => $org && $org['plan'] === 'unassigned',
        'user' => $me ? array(
            'name' => (string) $me['display_name'],
            'email' => (string) $me['email'],
            'role' => (string) $me['role'],
            'totpEnabled' => !empty($me['totp_enabled']),
            'totpEnabledAt' => !empty($me['totp_enabled_at']) ? (int) $me['totp_enabled_at'] : 0,
            'totpDevice' => !empty($me['totp_device']) ? (string) $me['totp_device'] : (!empty($me['totp_enabled']) ? 'Authenticator app' : ''),
            'mustReset' => !empty($me['must_reset'])
        ) : null,
        'counts' => $counts,
        'ready' => $ready,
        'insights' => studio_insights(),
        'plans' => studio_plans(),
        'trial' => array(
            'days' => function_exists('studio_trial_days') ? studio_trial_days() : STUDIO_TRIAL_DAYS,
            'sends' => function_exists('studio_trial_sends') ? studio_trial_sends() : STUDIO_TRIAL_SENDS
        ),
        'directory' => function_exists('studio_directory_counts') ? studio_directory_counts() : null,
        'canTrial' => $org && $org['plan'] === 'unassigned' && !studio_has_trialed($id),
        'logo' => $profile['logoUrl'] !== '',
        'sender' => studio_public_sender($profile)
    );
}

function studio_switch_org($orgId, $newTab = false) {
    studio_require_platform();
    $orgId = (int) $orgId;
    $org = studio_public_org($orgId);
    if (!$org) {
        return array('ok' => false, 'error' => 'That institution was not found.');
    }
    $token = studio_request_token();
    if ($token === '') {
        return array('ok' => false, 'error' => 'Sign in again to switch institution.');
    }
    $homeOrg = function_exists('studio_home_org') ? (int) studio_home_org() : 1;
    $viewToken = '';
    if ($newTab) {
        $viewToken = bin2hex(random_bytes(24));
        $now = db_now();
        $expires = $now + (12 * 3600000);
        $userId = studio_actor_id();
        $ip = studio_client_ip();
        $ua = function_exists('studio_client_ua') ? studio_client_ua() : '';
        $ins = db()->prepare(
            'INSERT INTO studio_sessions (token, user_id, organization_id, created_at, expires_at, ip, user_agent, last_seen)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $ins->bind_param('siiiissi', $viewToken, $userId, $orgId, $now, $expires, $ip, $ua, $now);
        $ins->execute();
    } else {
        $stmt = db()->prepare('UPDATE studio_sessions SET organization_id = ? WHERE token = ?');
        $stmt->bind_param('is', $orgId, $token);
        $stmt->execute();
        studio_set_org($orgId);
    }
    studio_audit('institution.switch', $org['name']);
    if ($orgId > 1 && $orgId !== $homeOrg && function_exists('studio_notify')) {
        studio_notify($orgId, 0, 'access', 'A platform administrator opened your workspace', 'This visit is on your audit log. You can review it in Help.', 'help#audit');
    }
    $out = array('ok' => true, 'organization' => $org);
    if ($viewToken !== '') {
        $out['viewToken'] = $viewToken;
    }
    return $out;
}

function studio_org_json_for($orgId, $column) {
    if (!in_array($column, array('settings_json', 'smtp_json', 'profile_json'), true)) {
        return array();
    }
    $id = (int) $orgId;
    $stmt = db()->prepare("SELECT {$column} AS payload FROM organizations WHERE id = ?");
    $stmt->bind_param('i', $id);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if (!$row || $row['payload'] === null || $row['payload'] === '') {
        return array();
    }
    $decoded = json_decode((string) $row['payload'], true);
    return is_array($decoded) ? $decoded : array();
}

function studio_save_org_json_for($orgId, $column, $payload) {
    if (!in_array($column, array('settings_json', 'smtp_json', 'profile_json'), true)) {
        return;
    }
    $id = (int) $orgId;
    $json = json_encode(is_array($payload) ? $payload : array(), JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    $now = db_now();
    $stmt = db()->prepare("UPDATE organizations SET {$column} = ?, updated_at = ? WHERE id = ?");
    $stmt->bind_param('sii', $json, $now, $id);
    $stmt->execute();
}

function studio_org_json($column) {
    return studio_org_json_for(studio_org_id(), $column);
}

function studio_save_org_json($column, $payload) {
    studio_save_org_json_for(studio_org_id(), $column, $payload);
}

function studio_text($value, $max) {
    $text = trim(preg_replace('/\s+/', ' ', (string) $value));
    if (function_exists('mb_substr')) {
        return mb_substr($text, 0, $max);
    }
    return substr($text, 0, $max);
}

function studio_save_contact($item) {
    if (!is_array($item)) {
        return;
    }
    $email = strtolower(trim((string) (isset($item['email']) ? $item['email'] : '')));
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        return;
    }
    $org = studio_org_id();
    $name = studio_text(isset($item['name']) ? $item['name'] : '', 200);
    $gender = studio_text(isset($item['gender']) ? $item['gender'] : '', 60);
    $ethnicity = studio_text(isset($item['ethnicity']) ? $item['ethnicity'] : '', 80);
    $language = studio_text(isset($item['language']) ? $item['language'] : '', 40);
    $country = studio_text(isset($item['country']) ? $item['country'] : '', 80);
    $city = studio_text(isset($item['city']) ? $item['city'] : '', 80);
    $department = studio_text(isset($item['department']) ? $item['department'] : '', 120);
    $tags = studio_text(isset($item['tags']) ? $item['tags'] : '', 500);
    if ($tags !== '') {
        $tags = studio_text(studio_merge_tag_lists(studio_contact_existing_tags($org, $email), $tags), 500);
    }
    $customList = studio_clean_contact_custom(isset($item['custom']) ? $item['custom'] : null);
    $custom = $customList ? json_encode((object) $customList) : '';
    $source = studio_text(isset($item['source']) ? $item['source'] : 'import', 40);
    if ($source === '') {
        $source = 'import';
    }
    $now = db_now();
    $stmt = db()->prepare(
        'INSERT INTO contacts
            (organization_id, email, name, gender, ethnicity, language, country, city, department, tags, custom_json, source, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
            name = IF(VALUES(name) = \'\', name, VALUES(name)),
            gender = IF(VALUES(gender) = \'\', gender, VALUES(gender)),
            ethnicity = IF(VALUES(ethnicity) = \'\', ethnicity, VALUES(ethnicity)),
            language = IF(VALUES(language) = \'\', language, VALUES(language)),
            country = IF(VALUES(country) = \'\', country, VALUES(country)),
            city = IF(VALUES(city) = \'\', city, VALUES(city)),
            department = IF(VALUES(department) = \'\', department, VALUES(department)),
            tags = IF(VALUES(tags) = \'\', tags, VALUES(tags)),
            custom_json = IF(VALUES(custom_json) = \'\', custom_json,
                IF(custom_json IS NULL OR custom_json = \'\' OR NOT JSON_VALID(custom_json) OR JSON_TYPE(custom_json) <> \'OBJECT\',
                    VALUES(custom_json), JSON_MERGE_PATCH(custom_json, VALUES(custom_json)))),
            lifecycle = \'active\',
            updated_at = VALUES(updated_at)'
    );
    $stmt->bind_param(
        'isssssssssssii',
        $org,
        $email,
        $name,
        $gender,
        $ethnicity,
        $language,
        $country,
        $city,
        $department,
        $tags,
        $custom,
        $source,
        $now,
        $now
    );
    $stmt->execute();
    studio_live_touch('workspace', $org);
}

function studio_tag_tokens($raw) {
    $tokens = array();
    foreach (explode(',', (string) $raw) as $tag) {
        $tag = trim($tag);
        if ($tag === '') {
            continue;
        }
        $tokens[strtolower($tag)] = $tag;
    }
    return $tokens;
}

/** New tags are added to old ones; a new dir: or status: tag replaces the previous one. */
function studio_merge_tag_lists($old, $new) {
    $oldTokens = studio_tag_tokens($old);
    $newTokens = studio_tag_tokens($new);
    foreach (array('dir:', 'status:') as $prefix) {
        $incoming = false;
        foreach ($newTokens as $key => $tag) {
            if (strpos($key, $prefix) === 0) {
                $incoming = true;
                break;
            }
        }
        if (!$incoming) {
            continue;
        }
        foreach ($oldTokens as $key => $tag) {
            if (strpos($key, $prefix) === 0) {
                unset($oldTokens[$key]);
            }
        }
    }
    return implode(', ', array_values(array_merge($oldTokens, $newTokens)));
}

function studio_contact_existing_tags($org, $email) {
    $stmt = db()->prepare('SELECT tags FROM contacts WHERE organization_id = ? AND email = ? LIMIT 1');
    $stmt->bind_param('is', $org, $email);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    return $row ? (string) $row['tags'] : '';
}

/** Extra profile fields: up to 40 short text values keyed by a readable label. */
function studio_clean_contact_custom($custom) {
    if (!is_array($custom)) {
        return array();
    }
    $clean = array();
    foreach ($custom as $key => $value) {
        if (count($clean) >= 40) {
            break;
        }
        $key = trim(preg_replace('/[\x00-\x1F\x7F]+/u', '', (string) $key));
        if ($key === '' || is_numeric($key)) {
            continue;
        }
        $key = studio_text($key, 60);
        if (is_bool($value)) {
            $value = $value ? 'yes' : '';
        }
        if (!is_scalar($value)) {
            continue;
        }
        $clean[$key] = studio_text(trim((string) $value), 300);
    }
    return $clean;
}

/** Edits an existing person in place: every field is replaced, so cleared fields stay cleared. */
function studio_update_contact($item) {
    $org = studio_org_id();
    $id = isset($item['id']) ? (int) $item['id'] : 0;
    $email = strtolower(trim((string) (isset($item['email']) ? $item['email'] : '')));
    if ($id <= 0) {
        return array('ok' => false, 'error' => 'Choose a person to edit.');
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        return array('ok' => false, 'error' => 'Enter a valid email address.');
    }
    $stmt = db()->prepare('SELECT id FROM contacts WHERE id = ? AND organization_id = ? LIMIT 1');
    $stmt->bind_param('ii', $id, $org);
    $stmt->execute();
    if (!$stmt->get_result()->fetch_assoc()) {
        return array('ok' => false, 'error' => 'That person is not in this institution.');
    }
    $stmt = db()->prepare('SELECT id FROM contacts WHERE organization_id = ? AND email = ? AND id <> ? LIMIT 1');
    $stmt->bind_param('isi', $org, $email, $id);
    $stmt->execute();
    if ($stmt->get_result()->fetch_assoc()) {
        return array('ok' => false, 'error' => 'Another person in this institution already uses ' . $email . '.');
    }
    $fields = array(
        'name' => 200, 'gender' => 60, 'ethnicity' => 80, 'language' => 40,
        'country' => 80, 'city' => 80, 'department' => 120, 'tags' => 500
    );
    $values = array();
    foreach ($fields as $field => $max) {
        $values[$field] = studio_text(isset($item[$field]) ? $item[$field] : '', $max);
    }
    $custom = studio_clean_contact_custom(isset($item['custom']) ? $item['custom'] : null);
    $customJson = $custom ? json_encode((object) $custom) : '';
    $now = db_now();
    $stmt = db()->prepare(
        'UPDATE contacts SET email = ?, name = ?, gender = ?, ethnicity = ?, language = ?, country = ?, city = ?,
            department = ?, tags = ?, custom_json = ?, lifecycle = \'active\', updated_at = ?
         WHERE id = ? AND organization_id = ?'
    );
    $stmt->bind_param(
        'ssssssssssiii',
        $email,
        $values['name'],
        $values['gender'],
        $values['ethnicity'],
        $values['language'],
        $values['country'],
        $values['city'],
        $values['department'],
        $values['tags'],
        $customJson,
        $now,
        $id,
        $org
    );
    $stmt->execute();
    studio_live_touch('workspace', $org);
    return array('ok' => true, 'id' => $id);
}

function studio_contact_from_row($row) {
    $custom = json_decode((string) $row['custom_json'], true);
    return array(
        'id' => (int) $row['id'],
        'email' => (string) $row['email'],
        'name' => (string) $row['name'],
        'gender' => (string) $row['gender'],
        'ethnicity' => (string) $row['ethnicity'],
        'language' => (string) $row['language'],
        'country' => (string) $row['country'],
        'city' => (string) $row['city'],
        'department' => (string) $row['department'],
        'tags' => (string) $row['tags'],
        'custom' => is_array($custom) ? $custom : array(),
        'suppressed' => (int) $row['suppressed'] === 1,
        'suppressReason' => (string) $row['suppress_reason'],
        'lifecycle' => (string) $row['lifecycle'],
        'updatedAt' => (int) $row['updated_at']
    );
}

function studio_contacts($lifecycle = 'active') {
    $org = studio_org_id();
    $stmt = db()->prepare(
        'SELECT id, email, name, gender, ethnicity, language, country, city, department, tags,
                custom_json, suppressed, suppress_reason, lifecycle, updated_at
         FROM contacts
         WHERE organization_id = ? AND lifecycle = ?
         ORDER BY updated_at DESC
         LIMIT 5000'
    );
    $stmt->bind_param('is', $org, $lifecycle);
    $stmt->execute();
    $result = $stmt->get_result();
    $list = array();
    while ($row = $result->fetch_assoc()) {
        $list[] = studio_contact_from_row($row);
    }
    return $list;
}

function studio_contact_matches($contact, $rules) {
    if (!is_array($rules)) {
        return true;
    }
    $checks = isset($rules['rules']) && is_array($rules['rules']) ? $rules['rules'] : array();
    if (!$checks) {
        return true;
    }
    $match = isset($rules['match']) && $rules['match'] === 'any' ? 'any' : 'all';
    $results = array();
    foreach ($checks as $rule) {
        if (!is_array($rule)) {
            continue;
        }
        $field = isset($rule['field']) ? (string) $rule['field'] : '';
        $have = studio_contact_rule_value($contact, $field);
        if ($have === null) {
            continue;
        }
        $have = strtolower(trim($have));
        $want = strtolower(trim((string) (isset($rule['value']) ? $rule['value'] : '')));
        $op = isset($rule['op']) ? (string) $rule['op'] : 'eq';
        if ($op === 'empty') {
            $results[] = $have === '';
            continue;
        }
        if ($op === 'not_empty') {
            $results[] = $have !== '';
            continue;
        }
        if ($want === '') {
            continue;
        }
        if ($field === 'tags' && ($op === 'has' || $op === 'not_has')) {
            $has = array_key_exists($want, studio_tag_tokens($have));
            $results[] = $op === 'has' ? $has : !$has;
        } elseif ($op === 'contains') {
            $results[] = strpos($have, $want) !== false;
        } elseif ($op === 'not_contains') {
            $results[] = strpos($have, $want) === false;
        } elseif ($op === 'starts') {
            $results[] = strpos($have, $want) === 0;
        } elseif ($op === 'neq') {
            $results[] = $have !== $want;
        } else {
            $results[] = $have === $want;
        }
    }
    if (!$results) {
        return true;
    }
    if ($match === 'any') {
        return in_array(true, $results, true);
    }
    return !in_array(false, $results, true);
}

/** The value a segment rule reads: a column, the directory, the status tag, or custom.<field>. Null when unknown. */
function studio_contact_rule_value($contact, $field) {
    $columns = array('gender', 'ethnicity', 'language', 'country', 'city', 'department', 'tags', 'name', 'email');
    if (in_array($field, $columns, true)) {
        return (string) (isset($contact[$field]) ? $contact[$field] : '');
    }
    $tokens = studio_tag_tokens(isset($contact['tags']) ? $contact['tags'] : '');
    if ($field === 'directory') {
        return isset($tokens['dir:internal']) ? 'internal' : 'external';
    }
    if ($field === 'status') {
        foreach ($tokens as $key => $tag) {
            if (strpos($key, 'status:') === 0) {
                return substr($key, 7);
            }
        }
        return '';
    }
    if (strpos($field, 'custom.') === 0) {
        $want = strtolower(substr($field, 7));
        $custom = isset($contact['custom']) && is_array($contact['custom']) ? $contact['custom'] : array();
        foreach ($custom as $key => $value) {
            if (strtolower((string) $key) === $want) {
                return is_scalar($value) ? (string) $value : '';
            }
        }
        return '';
    }
    return null;
}

/** Live audience preview for the group builder. */
function studio_segment_preview($rules) {
    $rules = is_array($rules) ? $rules : array('match' => 'all', 'rules' => array());
    $count = 0;
    $total = 0;
    $suppressed = 0;
    $sample = array();
    foreach (studio_contacts('active') as $contact) {
        $total += 1;
        if (!studio_contact_matches($contact, $rules)) {
            continue;
        }
        if (!empty($contact['suppressed'])) {
            $suppressed += 1;
            continue;
        }
        $count += 1;
        if (count($sample) < 8) {
            $sample[] = array('name' => $contact['name'], 'email' => $contact['email']);
        }
    }
    return array('count' => $count, 'total' => $total, 'suppressed' => $suppressed, 'sample' => $sample);
}

function studio_segments() {
    $org = studio_org_id();
    $stmt = db()->prepare(
        'SELECT id, name, description, rules_json, created_at, updated_at
         FROM segments WHERE organization_id = ? AND lifecycle = \'active\'
         ORDER BY updated_at DESC'
    );
    $stmt->bind_param('i', $org);
    $stmt->execute();
    $result = $stmt->get_result();
    $list = array();
    while ($row = $result->fetch_assoc()) {
        $rules = json_decode((string) $row['rules_json'], true);
        $list[] = array(
            'id' => (string) $row['id'],
            'name' => (string) $row['name'],
            'description' => (string) $row['description'],
            'rules' => is_array($rules) ? $rules : array('match' => 'all', 'rules' => array()),
            'createdAt' => (int) $row['created_at'],
            'updatedAt' => (int) $row['updated_at']
        );
    }
    return $list;
}

function studio_save_segment($item) {
    $name = studio_text(isset($item['name']) ? $item['name'] : '', 200);
    if ($name === '') {
        return array('ok' => false, 'error' => 'Segment name is required.');
    }
    $id = preg_replace('/[^a-zA-Z0-9_-]/', '', (string) (isset($item['id']) ? $item['id'] : ''));
    if ($id === '') {
        $id = bin2hex(random_bytes(8));
    }
    $rules = isset($item['rules']) && is_array($item['rules']) ? $item['rules'] : array('match' => 'all', 'rules' => array());
    $json = json_encode($rules);
    $description = studio_text(isset($item['description']) ? $item['description'] : '', 1000);
    $now = db_now();
    $org = studio_org_id();
    if (!studio_row_belongs('segments', $id, $org)) {
        $id = bin2hex(random_bytes(8));
    }
    $stmt = db()->prepare(
        'INSERT INTO segments (id, organization_id, name, description, rules_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
            name = VALUES(name),
            description = VALUES(description),
            rules_json = VALUES(rules_json),
            lifecycle = \'active\',
            updated_at = VALUES(updated_at)'
    );
    $stmt->bind_param('sisssii', $id, $org, $name, $description, $json, $now, $now);
    $stmt->execute();
    studio_live_touch('workspace', $org);
    return array('ok' => true, 'id' => $id);
}

function studio_segment_people($id) {
    $id = preg_replace('/[^a-zA-Z0-9_-]/', '', (string) $id);
    $org = studio_org_id();
    $stmt = db()->prepare(
        'SELECT rules_json FROM segments WHERE id = ? AND organization_id = ? AND lifecycle = \'active\''
    );
    $stmt->bind_param('si', $id, $org);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if (!$row) {
        return array();
    }
    $rules = json_decode((string) $row['rules_json'], true);
    $people = array();
    foreach (studio_contacts('active') as $contact) {
        if (!empty($contact['suppressed'])) {
            continue;
        }
        if (studio_contact_matches($contact, $rules)) {
            $people[] = $contact;
        }
    }
    return $people;
}

function studio_is_suppressed($email) {
    $email = strtolower(trim((string) $email));
    if ($email === '') {
        return false;
    }
    $org = studio_org_id();
    $stmt = db()->prepare(
        'SELECT suppressed FROM contacts WHERE organization_id = ? AND email = ? AND lifecycle = \'active\' LIMIT 1'
    );
    $stmt->bind_param('is', $org, $email);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if ($row && (int) $row['suppressed'] === 1) {
        return true;
    }
    return function_exists('studio_global_suppressed') && studio_global_suppressed($email);
}

function studio_suppress($email, $reason) {
    $email = strtolower(trim((string) $email));
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        return;
    }
    studio_save_contact(array('email' => $email, 'source' => 'suppression'));
    $org = studio_org_id();
    $reason = studio_text($reason, 80);
    $now = db_now();
    $stmt = db()->prepare(
        'UPDATE contacts SET suppressed = 1, suppress_reason = ?, updated_at = ?
         WHERE organization_id = ? AND email = ?'
    );
    $stmt->bind_param('siis', $reason, $now, $org, $email);
    $stmt->execute();
}

function studio_unsuppress($email) {
    $email = strtolower(trim((string) $email));
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        return array('ok' => false, 'error' => 'That address is not valid.');
    }
    $org = studio_org_id();
    $now = db_now();
    $stmt = db()->prepare(
        'UPDATE contacts SET suppressed = 0, suppress_reason = \'\', updated_at = ?
         WHERE organization_id = ? AND email = ? AND lifecycle = \'active\''
    );
    $stmt->bind_param('iis', $now, $org, $email);
    $stmt->execute();
    if ($stmt->affected_rows < 1) {
        return array('ok' => false, 'error' => 'That person was not found on the unsubscribed list.');
    }
    studio_audit('contacts.restore', $email);
    return array('ok' => true, 'email' => $email);
}

function studio_classify_bounce($message) {
    $text = strtolower((string) $message);
    if (preg_match('/user unknown|no such user|mailbox not found|recipient rejected|5\.1\.1|5\.1\.0|invalid recipient|does not exist|undeliverable/', $text)) {
        return 'hard';
    }
    if (preg_match('/mailbox full|over quota|4\.2\.2|temporar|try again later|greylist/', $text)) {
        return 'soft';
    }
    return '';
}

function studio_note_send_failure($email, $message, $token = '') {
    $type = studio_classify_bounce($message);
    if ($type === '') {
        return;
    }
    $email = strtolower(trim((string) $email));
    $now = db_now();
    $reason = studio_text($message, 500);
    $token = preg_replace('/[^a-zA-Z0-9_-]/', '', (string) $token);
    if ($token !== '') {
        $org = studio_org_id();
        $stmt = db()->prepare(
            'UPDATE campaign_recipients r
             INNER JOIN campaigns c ON c.id = r.campaign_id
             SET r.bounced_at = ?, r.bounce_type = ?, r.bounce_reason = ?
             WHERE r.open_token = ? AND c.organization_id = ?'
        );
        $stmt->bind_param('isssi', $now, $type, $reason, $token, $org);
        $stmt->execute();
    }
    if ($type === 'hard') {
        studio_suppress($email, 'hard bounce');
    }
}

function studio_quota_state() {
    $org = studio_public_org(studio_org_id());
    if (!$org) {
        return array('ok' => true, 'remaining' => 100000);
    }
    $month = gmdate('Y-m');
    if ($org['quotaMonth'] !== $month) {
        $id = (int) $org['id'];
        $stmt = db()->prepare('UPDATE organizations SET sent_this_month = 0, quota_month = ? WHERE id = ?');
        $stmt->bind_param('si', $month, $id);
        $stmt->execute();
        $org['sentThisMonth'] = 0;
    }
    if (!studio_access_open($org)) {
        if ($org['status'] === 'pending') {
            return array('ok' => false, 'error' => 'This institution is waiting for an active subscription.');
        }
        if ($org['status'] === 'suspended') {
            return array('ok' => false, 'error' => 'This institution subscription is suspended.');
        }
        if ($org['status'] === 'cancelled') {
            return array('ok' => false, 'error' => 'This institution subscription was cancelled.');
        }
        return array('ok' => false, 'error' => 'This institution subscription has ended. Renew it to keep sending.');
    }
    $remaining = max(0, (int) $org['monthlyQuota'] - (int) $org['sentThisMonth']);
    return array('ok' => $remaining > 0, 'remaining' => $remaining, 'error' => $remaining > 0 ? '' : 'This month’s sending allowance is used up.');
}

function studio_assert_can_send($email) {
    if (studio_actor_role() !== 'platform' && function_exists('studio_platform_settings')) {
        $plat = studio_platform_settings();
        if (!empty($plat['maintenanceMode']) || (isset($plat['platformStatus']) && $plat['platformStatus'] === 'maintenance')) {
            throw new RuntimeException('The platform is currently in maintenance mode. Outgoing sends are paused until maintenance finishes.');
        }
    }
    if (studio_is_suppressed($email)) {
        throw new RuntimeException('This address is suppressed after a bounce or unsubscribe, so it was not mailed.');
    }
    $quota = studio_quota_state();
    if (empty($quota['ok'])) {
        throw new RuntimeException($quota['error']);
    }
}

function studio_charge_send($count) {
    $count = max(0, (int) $count);
    if ($count === 0) {
        return;
    }
    $id = studio_org_id();
    $month = gmdate('Y-m');
    $org = studio_public_org($id);
    $current = ($org && $org['quotaMonth'] === $month) ? (int) $org['sentThisMonth'] : 0;
    $next = $current + $count;
    $stmt = db()->prepare('UPDATE organizations SET sent_this_month = ?, quota_month = ? WHERE id = ?');
    $stmt->bind_param('isi', $next, $month, $id);
    $stmt->execute();
}

function studio_recipient_by_token($token) {
    $token = preg_replace('/[^a-zA-Z0-9_-]/', '', (string) $token);
    if ($token === '') {
        return null;
    }
    $stmt = db()->prepare(
        'SELECT r.campaign_id, r.email, r.open_token, r.opened_at, r.read_at, c.organization_id, c.subject, c.from_name
         FROM campaign_recipients r
         INNER JOIN campaigns c ON c.id = r.campaign_id
         WHERE r.open_token = ? LIMIT 1'
    );
    $stmt->bind_param('s', $token);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    return $row ?: null;
}

function studio_record_click($token, $url) {
    $row = studio_recipient_by_token($token);
    if (!$row) {
        return;
    }
    $url = substr((string) $url, 0, 2000);
    if (!preg_match('#^https?://#i', $url)) {
        return;
    }
    $now = db_now();
    $clean = preg_replace('/[^a-zA-Z0-9_-]/', '', (string) $token);
    $insert = db()->prepare('INSERT INTO click_events (token, url, clicked_at) VALUES (?, ?, ?)');
    $insert->bind_param('ssi', $clean, $url, $now);
    $insert->execute();
    $stmt = db()->prepare(
        'UPDATE campaign_recipients
         SET click_count = click_count + 1,
             first_clicked_at = IF(first_clicked_at IS NULL OR first_clicked_at = 0, ?, first_clicked_at),
             last_clicked_at = ?,
             opened_at = IF(opened_at IS NULL OR opened_at = 0, ?, opened_at),
             last_opened_at = IF(last_opened_at IS NULL OR last_opened_at = 0, ?, last_opened_at),
             open_count = IF(open_count = 0, 1, open_count),
             read_at = IF(read_at IS NULL OR read_at = 0, ?, read_at),
             read_count = IF(read_at IS NULL OR read_at = 0, read_count + 1, read_count)
         WHERE open_token = ?'
    );
    $stmt->bind_param('iiiiis', $now, $now, $now, $now, $now, $clean);
    $stmt->execute();
    studio_live_touch('mail', (int) $row['organization_id']);
}

function studio_promote_read($token, $now) {
    $token = preg_replace('/[^a-zA-Z0-9_-]/', '', (string) $token);
    if ($token === '') {
        return;
    }
    $stmt = db()->prepare(
        'UPDATE campaign_recipients
         SET read_at = ?, read_count = read_count + 1
         WHERE open_token = ?
           AND opened_at > 0
           AND (? - opened_at) >= 8000
           AND (read_at IS NULL OR read_at = 0)'
    );
    $stmt->bind_param('isi', $now, $token, $now);
    $stmt->execute();
}

function studio_record_read($token) {
    $row = studio_recipient_by_token($token);
    if (!$row) {
        return;
    }
    $now = db_now();
    $opened = (int) $row['opened_at'];
    if ($opened <= 0 || ($now - $opened) < 8000) {
        return;
    }
    if ((int) $row['read_at'] > 0) {
        $clean = preg_replace('/[^a-zA-Z0-9_-]/', '', (string) $token);
        $stmt = db()->prepare('UPDATE campaign_recipients SET read_count = read_count + 1 WHERE open_token = ?');
        $stmt->bind_param('s', $clean);
        $stmt->execute();
        return;
    }
    studio_promote_read($token, $now);
}

function studio_record_unsub($token) {
    $row = studio_recipient_by_token($token);
    if (!$row) {
        return null;
    }
    $now = db_now();
    $clean = preg_replace('/[^a-zA-Z0-9_-]/', '', (string) $token);
    $stmt = db()->prepare('UPDATE campaign_recipients SET unsubscribed_at = ? WHERE open_token = ?');
    $stmt->bind_param('is', $now, $clean);
    $stmt->execute();
    studio_set_org((int) $row['organization_id']);
    studio_suppress((string) $row['email'], 'unsubscribe');
    return $row;
}

function studio_save_reply($item) {
    $token = preg_replace('/[^a-zA-Z0-9_-]/', '', (string) (isset($item['token']) ? $item['token'] : ''));
    $row = $token !== '' ? studio_recipient_by_token($token) : null;
    if ($token !== '' && !$row) {
        return array('ok' => false, 'error' => 'This response link is no longer valid.');
    }
    if ($row && studio_actor_id() > 0 && (int) $row['organization_id'] !== studio_org_id()) {
        return array('ok' => false, 'error' => 'That message belongs to another institution.');
    }
    $org = $row ? (int) $row['organization_id'] : studio_org_id();
    $email = strtolower(trim((string) (isset($item['fromEmail']) ? $item['fromEmail'] : ($row ? $row['email'] : ''))));
    $name = studio_text(isset($item['fromName']) ? $item['fromName'] : '', 200);
    $subject = studio_text(isset($item['subject']) ? $item['subject'] : ($row ? 'Re: ' . $row['subject'] : ''), 300);
    $body = trim((string) (isset($item['body']) ? $item['body'] : ''));
    if ($body === '') {
        return array('ok' => false, 'error' => 'Write a response before sending it.');
    }
    if (strlen($body) > 20000) {
        $body = substr($body, 0, 20000);
    }
    $campaignId = $row ? (string) $row['campaign_id'] : studio_text(isset($item['campaignId']) ? $item['campaignId'] : '', 80);
    $now = db_now();
    $stmt = db()->prepare(
        'INSERT INTO replies (organization_id, campaign_id, token, from_email, from_name, subject, body, received_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->bind_param('issssssi', $org, $campaignId, $token, $email, $name, $subject, $body, $now);
    $stmt->execute();
    $replyId = (int) $stmt->insert_id;
    if ($token !== '') {
        $mark = db()->prepare('UPDATE campaign_recipients SET replied_at = ? WHERE open_token = ? AND (replied_at IS NULL OR replied_at = 0)');
        $mark->bind_param('is', $now, $token);
        $mark->execute();
    }
    if (function_exists('studio_notify') && $org > 0) {
        $who = $name !== '' ? $name : ($email !== '' ? $email : 'A recipient');
        $snippet = substr(preg_replace('/\s+/', ' ', $body), 0, 150);
        studio_notify($org, 0, 'mail', 'New response from ' . $who, ($subject !== '' ? $subject . ' — ' : '') . $snippet, 'responses');
    }
    studio_live_touch('mail', $org);
    return array('ok' => true, 'id' => $replyId);
}

/** Match an inbound mailbox reply to a campaign recipient and store it in Responses. */
function studio_ingest_inbound_reply($item) {
    if (!is_array($item)) {
        return array('ok' => false, 'error' => 'Could not read that reply.');
    }
    $fromRaw = '';
    foreach (array('fromEmail', 'From', 'from', 'sender', 'Reply-To', 'replyTo') as $key) {
        if (!empty($item[$key])) {
            $fromRaw = (string) $item[$key];
            break;
        }
    }
    $fromEmail = '';
    $fromName = '';
    if (preg_match('/^\s*"?([^"<]*)"?\s*<\s*([^>]+)\s*>\s*$/', $fromRaw, $match)) {
        $fromName = trim($match[1]);
        $fromEmail = strtolower(trim($match[2]));
    } else {
        $fromEmail = strtolower(trim($fromRaw));
    }
    if ($fromEmail === '' || !filter_var($fromEmail, FILTER_VALIDATE_EMAIL)) {
        return array('ok' => false, 'error' => 'That reply has no usable From address.');
    }
    if ($fromName === '' && !empty($item['fromName'])) {
        $fromName = (string) $item['fromName'];
    }
    $subject = '';
    foreach (array('subject', 'Subject') as $key) {
        if (!empty($item[$key])) {
            $subject = (string) $item[$key];
            break;
        }
    }
    $body = '';
    foreach (array('body', 'text', 'TextBody', 'textBody', 'html', 'HtmlBody', 'htmlBody', 'ExtractedMarkdownMessage') as $key) {
        if (!empty($item[$key]) && is_string($item[$key])) {
            $body = trim(html_entity_decode(strip_tags($item[$key]), ENT_QUOTES, 'UTF-8'));
            if ($body !== '') {
                break;
            }
        }
    }
    if ($body === '') {
        return array('ok' => false, 'error' => 'That reply has no message body.');
    }

    $token = '';
    if (!empty($item['token'])) {
        $token = preg_replace('/[^a-zA-Z0-9_-]/', '', (string) $item['token']);
    }
    if ($token === '' && preg_match('/\[cs:([A-Za-z0-9_-]+)\]/', $subject, $match)) {
        $token = $match[1];
    }
    $row = $token !== '' ? studio_recipient_by_token($token) : null;
    if (!$row) {
        $stmt = db()->prepare(
            'SELECT r.campaign_id, r.email, r.open_token, c.organization_id, c.subject, c.from_name
             FROM campaign_recipients r
             INNER JOIN campaigns c ON c.id = r.campaign_id
             WHERE r.email = ? AND r.status = \'sent\'
             ORDER BY r.id DESC
             LIMIT 1'
        );
        $stmt->bind_param('s', $fromEmail);
        $stmt->execute();
        $row = $stmt->get_result()->fetch_assoc();
        if ($row) {
            $token = (string) $row['open_token'];
        }
    }
    if (!$row) {
        return array('ok' => false, 'error' => 'No matching sent message was found for that reply.');
    }
    studio_set_org((int) $row['organization_id']);
    return studio_save_reply(array(
        'token' => $token,
        'fromName' => $fromName !== '' ? $fromName : $fromEmail,
        'fromEmail' => $fromEmail,
        'subject' => $subject !== '' ? $subject : ('Re: ' . $row['subject']),
        'body' => $body
    ));
}

function studio_replies() {
    $org = studio_org_id();
    $stmt = db()->prepare(
        'SELECT id, campaign_id, token, from_email, from_name, subject, body, received_at,
                starred, archived, labels, assigned_to, notes, status
         FROM replies WHERE organization_id = ? ORDER BY received_at DESC LIMIT 300'
    );
    $stmt->bind_param('i', $org);
    $stmt->execute();
    $result = $stmt->get_result();
    $list = array();
    while ($row = $result->fetch_assoc()) {
        $list[] = array(
            'id' => (int) $row['id'],
            'campaignId' => (string) $row['campaign_id'],
            'token' => (string) $row['token'],
            'fromEmail' => (string) $row['from_email'],
            'fromName' => (string) $row['from_name'],
            'subject' => (string) $row['subject'],
            'body' => (string) $row['body'],
            'receivedAt' => (int) $row['received_at'],
            'starred' => !empty($row['starred']),
            'archived' => !empty($row['archived']),
            'labels' => isset($row['labels']) ? (string) $row['labels'] : '',
            'assignedTo' => isset($row['assigned_to']) ? (int) $row['assigned_to'] : 0,
            'notes' => isset($row['notes']) ? (string) $row['notes'] : '',
            'status' => isset($row['status']) && $row['status'] !== '' ? (string) $row['status'] : 'open'
        );
    }
    return $list;
}

function studio_reminder_minutes_from_item($item) {
    if (!is_array($item)) {
        return 0;
    }
    if (isset($item['reminderMinutes'])) {
        $minutes = (int) $item['reminderMinutes'];
        return $minutes > 0 ? min(20160, $minutes) : 0;
    }
    $hours = isset($item['reminderHours']) ? (int) $item['reminderHours'] : 0;
    if ($hours <= 0) {
        return 0;
    }
    return min(20160, $hours * 60);
}

function studio_sync_campaign_reminder($item) {
    if (!is_array($item)) {
        return;
    }
    $minutes = studio_reminder_minutes_from_item($item);
    $hours = (int) ceil($minutes / 60);
    $id = preg_replace('/[^a-zA-Z0-9_-]/', '', (string) (isset($item['id']) ? $item['id'] : ''));
    if ($id === '') {
        return;
    }
    $org = studio_org_id();
    $reminderId = 'rem_' . $id;
    if (!studio_row_belongs('campaigns', $id, $org)) {
        return;
    }
    if ($minutes <= 0) {
        $clear = db()->prepare('DELETE FROM reminders WHERE id = ? AND organization_id = ? AND status = \'pending\'');
        $clear->bind_param('si', $reminderId, $org);
        $clear->execute();
        return;
    }
    if (!studio_row_belongs('reminders', $reminderId, $org)) {
        return;
    }
    $condition = (string) (isset($item['reminderCondition']) ? $item['reminderCondition'] : 'not_opened');
    if (!in_array($condition, array('not_opened', 'not_clicked', 'not_replied'), true)) {
        $condition = 'not_opened';
    }
    $subject = studio_text(isset($item['reminderSubject']) ? $item['reminderSubject'] : ('Reminder: ' . (isset($item['subject']) ? $item['subject'] : '')), 300);
    $message = trim((string) (isset($item['reminderMessage']) ? $item['reminderMessage'] : ''));
    if ($message === '') {
        $message = "A note is still waiting for you.\n\n" . (isset($item['message']) ? (string) $item['message'] : '');
    }
    $created = isset($item['createdAt']) ? (int) $item['createdAt'] : db_now();
    if ($created <= 0) {
        $created = db_now();
    }
    $due = $created + ($minutes * 60000);
    $now = db_now();
    $stmt = db()->prepare(
        'INSERT INTO reminders
            (id, organization_id, campaign_id, delay_hours, delay_minutes, condition_key, subject, message, status, due_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, \'pending\', ?, ?, ?)
         ON DUPLICATE KEY UPDATE
            delay_hours = VALUES(delay_hours),
            delay_minutes = VALUES(delay_minutes),
            condition_key = VALUES(condition_key),
            subject = VALUES(subject),
            message = VALUES(message),
            status = IF(status = \'sent\' AND VALUES(delay_minutes) <> delay_minutes, \'pending\', status),
            due_at = IF(status = \'pending\' OR (status = \'sent\' AND VALUES(delay_minutes) <> delay_minutes), VALUES(due_at), due_at),
            updated_at = VALUES(updated_at)'
    );
    $stmt->bind_param('sisiisssiii', $reminderId, $org, $id, $hours, $minutes, $condition, $subject, $message, $due, $created, $now);
    $stmt->execute();
}

function studio_run_due_reminders($allOrgs = false) {
    $now = db_now();
    if ($allOrgs) {
        $stmt = db()->prepare(
            'SELECT id, organization_id, campaign_id, condition_key, subject, message
             FROM reminders
             WHERE status = \'pending\' AND due_at <= ?
             ORDER BY due_at ASC
             LIMIT 10'
        );
        $stmt->bind_param('i', $now);
    } else {
        $org = studio_org_id();
        $stmt = db()->prepare(
            'SELECT id, organization_id, campaign_id, condition_key, subject, message
             FROM reminders
             WHERE organization_id = ? AND status = \'pending\' AND due_at <= ?
             ORDER BY due_at ASC
             LIMIT 10'
        );
        $stmt->bind_param('ii', $org, $now);
    }
    $stmt->execute();
    $dueResult = $stmt->get_result();
    $due = array();
    while ($dueRow = $dueResult->fetch_assoc()) {
        $due[] = $dueRow;
    }
    if (!$due) {
        return array('ok' => true, 'sent' => 0);
    }
    if (!function_exists('brevo_send_mail')) {
        require_once __DIR__ . '/mailer.php';
    }
    $sent = 0;
    foreach ($due as $reminder) {
        $prevOrg = function_exists('studio_org_id') ? studio_org_id() : 0;
        if (!empty($reminder['organization_id'])) {
            studio_set_org((int) $reminder['organization_id']);
        }
        $condition = (string) $reminder['condition_key'];
        $where = 'r.status = \'sent\' AND (r.reminder_count IS NULL OR r.reminder_count = 0) AND (r.unsubscribed_at IS NULL OR r.unsubscribed_at = 0) AND (r.bounce_type IS NULL OR r.bounce_type = \'\')';
        if ($condition === 'not_clicked') {
            $where .= ' AND r.click_count = 0';
        } elseif ($condition === 'not_replied') {
            $where .= ' AND (r.replied_at IS NULL OR r.replied_at = 0)';
        } else {
            $where .= ' AND r.open_count = 0';
        }
        $campaignId = (string) $reminder['campaign_id'];
        $people = db()->prepare(
            "SELECT r.email, r.open_token, c.from_name, c.from_email, c.reply_to
             FROM campaign_recipients r
             INNER JOIN campaigns c ON c.id = r.campaign_id
             WHERE r.campaign_id = ? AND {$where}
             LIMIT 40"
        );
        $people->bind_param('s', $campaignId);
        $people->execute();
        $rows = $people->get_result();
        $batchSent = 0;
        $attempted = 0;
        while ($person = $rows->fetch_assoc()) {
            $attempted += 1;
            try {
                studio_assert_can_send($person['email']);
                brevo_send_mail(array(
                    'to_email' => $person['email'],
                    'to_name' => $person['email'],
                    'from_name' => $person['from_name'],
                    'from_email' => $person['from_email'],
                    'reply_to' => $person['reply_to'],
                    'subject' => $reminder['subject'],
                    'message' => $reminder['message'],
                    'open_token' => $person['open_token']
                ));
                studio_charge_send(1);
                $email = strtolower(trim((string) $person['email']));
                $mark = db()->prepare('UPDATE campaign_recipients SET reminder_count = reminder_count + 1 WHERE campaign_id = ? AND email = ?');
                $mark->bind_param('ss', $campaignId, $email);
                $mark->execute();
                $batchSent += 1;
                $sent += 1;
            } catch (Throwable $err) {
                studio_note_send_failure($person['email'], $err->getMessage(), (string) $person['open_token']);
            }
        }
        $remaining = db()->prepare(
            "SELECT COUNT(*) AS left_count
             FROM campaign_recipients r
             WHERE r.campaign_id = ? AND {$where}"
        );
        $remaining->bind_param('s', $campaignId);
        $remaining->execute();
        $leftRow = $remaining->get_result()->fetch_assoc();
        $left = $leftRow ? (int) $leftRow['left_count'] : 0;
        /* Keep pending while eligible people remain; only finish when the queue is clear. */
        $status = ($left > 0 || ($attempted > 0 && $batchSent === 0)) ? 'pending' : 'sent';
        if ($attempted === 0 && $left === 0) {
            $status = 'sent';
        }
        $id = (string) $reminder['id'];
        $done = db()->prepare('UPDATE reminders SET status = ?, sent_count = sent_count + ?, updated_at = ? WHERE id = ?');
        $done->bind_param('siis', $status, $batchSent, $now, $id);
        $done->execute();
        if ($batchSent > 0) {
            studio_live_touch('mail', (int) $reminder['organization_id']);
        }
        if ($prevOrg > 0) {
            studio_set_org($prevOrg);
        }
    }
    return array('ok' => true, 'sent' => $sent);
}

function studio_row_belongs($table, $id, $org) {
    if (!in_array($table, array('segments', 'reminders', 'campaigns', 'templates', 'events'), true)) {
        return false;
    }
    $stmt = db()->prepare("SELECT organization_id FROM `{$table}` WHERE id = ? LIMIT 1");
    $stmt->bind_param('s', $id);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    return !$row || (int) $row['organization_id'] === (int) $org;
}

function studio_safe_table($table) {
    $allowed = array('templates', 'events', 'campaigns', 'segments', 'contacts');
    return in_array($table, $allowed, true) ? $table : '';
}

function studio_retire_row($table, $id, $mode) {
    $table = studio_safe_table($table);
    $id = (string) $id;
    if ($table === '' || $id === '') {
        return false;
    }
    $org = studio_org_id();
    $now = db_now();
    $platform = studio_actor_role() === 'platform';
    $mode = $mode === 'archive' ? 'archive' : 'trash';
    if ($mode === 'archive') {
        if ($platform) {
            $stmt = db()->prepare("UPDATE `{$table}` SET lifecycle = 'archived', updated_at = ? WHERE id = ?");
            $stmt->bind_param('is', $now, $id);
        } else {
            $stmt = db()->prepare("UPDATE `{$table}` SET lifecycle = 'archived', updated_at = ? WHERE id = ? AND organization_id = ?");
            $stmt->bind_param('isi', $now, $id, $org);
        }
        $stmt->execute();
    } else {
        $purge = $now + (30 * 86400000);
        if ($platform) {
            $stmt = db()->prepare(
                "UPDATE `{$table}`
                 SET lifecycle = 'trashed', trashed_at = ?, purge_after = ?, updated_at = ?
                 WHERE id = ?"
            );
            $stmt->bind_param('iiis', $now, $purge, $now, $id);
        } else {
            $stmt = db()->prepare(
                "UPDATE `{$table}`
                 SET lifecycle = 'trashed', trashed_at = ?, purge_after = ?, updated_at = ?
                 WHERE id = ? AND organization_id = ?"
            );
            $stmt->bind_param('iiisi', $now, $purge, $now, $id, $org);
        }
        $stmt->execute();
    }
    if ($stmt->affected_rows > 0) {
        studio_live_touch('workspace', $org);
        return true;
    }
    /* Already in the target state still counts — mysqli may report 0 changed rows. */
    if ($platform) {
        $check = db()->prepare("SELECT lifecycle FROM `{$table}` WHERE id = ? LIMIT 1");
        $check->bind_param('s', $id);
    } else {
        $check = db()->prepare("SELECT lifecycle FROM `{$table}` WHERE id = ? AND organization_id = ? LIMIT 1");
        $check->bind_param('si', $id, $org);
    }
    $check->execute();
    $row = $check->get_result()->fetch_assoc();
    if (!$row) {
        return false;
    }
    $life = (string) $row['lifecycle'];
    $parked = $mode === 'archive' ? $life === 'archived' : ($life === 'trashed' || $life === 'vault');
    if ($parked) {
        studio_live_touch('workspace', $org);
    }
    return $parked;
}

function studio_restore_row($table, $id) {
    $table = studio_safe_table($table);
    $id = (string) $id;
    if ($table === '' || $id === '') {
        return false;
    }
    $org = studio_org_id();
    $now = db_now();
    $platform = studio_actor_role() === 'platform';
    if ($platform) {
        $stmt = db()->prepare(
            "UPDATE `{$table}`
             SET lifecycle = 'active', trashed_at = NULL, purge_after = NULL, vault_at = NULL, updated_at = ?
             WHERE id = ?"
        );
        $stmt->bind_param('is', $now, $id);
    } else {
        $stmt = db()->prepare(
            "UPDATE `{$table}`
             SET lifecycle = 'active', trashed_at = NULL, purge_after = NULL, vault_at = NULL, updated_at = ?
             WHERE id = ? AND organization_id = ?"
        );
        $stmt->bind_param('isi', $now, $id, $org);
    }
    $stmt->execute();
    if ($stmt->affected_rows > 0) {
        studio_live_touch('workspace', $org);
        return true;
    }
    /* Already active counts as restored for the Recovery UI. */
    if ($platform) {
        $check = db()->prepare("SELECT lifecycle FROM `{$table}` WHERE id = ? LIMIT 1");
        $check->bind_param('s', $id);
    } else {
        $check = db()->prepare("SELECT lifecycle FROM `{$table}` WHERE id = ? AND organization_id = ? LIMIT 1");
        $check->bind_param('si', $id, $org);
    }
    $check->execute();
    $row = $check->get_result()->fetch_assoc();
    return $row && (string) $row['lifecycle'] === 'active';
}

function studio_sweep_retention() {
    static $swept = false;
    if ($swept) {
        return;
    }
    $swept = true;
    $now = db_now();
    if (function_exists('db_meta_get') && function_exists('db_meta_set')) {
        $last = (int) db_meta_get('retention_last_sweep');
        if ($last > 0 && ($now - $last) < 900000) {
            return;
        }
        db_meta_set('retention_last_sweep', (string) $now);
    }
    foreach (array('templates', 'events', 'campaigns', 'segments', 'contacts') as $table) {
        db()->query(
            "UPDATE `{$table}`
             SET lifecycle = 'vault', vault_at = {$now}
             WHERE lifecycle = 'trashed' AND purge_after IS NOT NULL AND purge_after > 0 AND purge_after <= {$now}"
        );
    }
}

/**
 * Permanently remove a trashed, vaulted, or archived row (and its dependent rows).
 * Active items must be retired first.
 */
function studio_purge_row($table, $id) {
    $table = studio_safe_table($table);
    $id = (string) $id;
    if ($table === '' || $id === '') {
        return false;
    }
    $org = studio_org_id();
    $platform = studio_actor_role() === 'platform';
    if ($platform) {
        $check = db()->prepare("SELECT lifecycle FROM `{$table}` WHERE id = ? LIMIT 1");
        $check->bind_param('s', $id);
    } else {
        $check = db()->prepare("SELECT lifecycle FROM `{$table}` WHERE id = ? AND organization_id = ? LIMIT 1");
        $check->bind_param('si', $id, $org);
    }
    $check->execute();
    $row = $check->get_result()->fetch_assoc();
    if (!$row) {
        return false;
    }
    $life = (string) $row['lifecycle'];
    if ($life !== 'trashed' && $life !== 'vault' && $life !== 'archived') {
        return false;
    }

    if ($table === 'campaigns') {
        $recipients = db()->prepare('DELETE FROM campaign_recipients WHERE campaign_id = ?');
        $recipients->bind_param('s', $id);
        $recipients->execute();
        $reminders = db()->prepare('DELETE FROM reminders WHERE campaign_id = ?');
        $reminders->bind_param('s', $id);
        $reminders->execute();
        if (function_exists('db_forget_history_delete')) {
            try {
                db_forget_history_delete($id);
            } catch (Throwable $e) {
                /* Marker cleanup is best-effort. */
            }
        }
    } elseif ($table === 'events') {
        $people = db()->prepare('DELETE FROM event_people WHERE event_id = ?');
        $people->bind_param('s', $id);
        $people->execute();
    }

    if ($platform) {
        $stmt = db()->prepare(
            "DELETE FROM `{$table}` WHERE id = ? AND lifecycle IN ('trashed', 'vault', 'archived')"
        );
        $stmt->bind_param('s', $id);
    } else {
        $stmt = db()->prepare(
            "DELETE FROM `{$table}`
             WHERE id = ? AND organization_id = ? AND lifecycle IN ('trashed', 'vault', 'archived')"
        );
        $stmt->bind_param('si', $id, $org);
    }
    $stmt->execute();
    return $stmt->affected_rows > 0;
}

function studio_purge_rows($items) {
    $purged = 0;
    if (!is_array($items)) {
        return 0;
    }
    foreach ($items as $item) {
        if (!is_array($item)) {
            continue;
        }
        $table = isset($item['table']) ? $item['table'] : '';
        $id = isset($item['id']) ? $item['id'] : '';
        if (studio_purge_row($table, $id)) {
            $purged += 1;
            studio_audit('retention.purge', $table . ':' . $id);
        }
    }
    return $purged;
}

function studio_retention_rows($table, $labelSql) {
    $org = studio_org_id();
    $stmt = db()->prepare(
        "SELECT id, {$labelSql} AS label, lifecycle, trashed_at, purge_after, vault_at, updated_at
         FROM `{$table}`
         WHERE organization_id = ? AND lifecycle IN ('trashed', 'vault', 'archived')
         ORDER BY updated_at DESC
         LIMIT 200"
    );
    $stmt->bind_param('i', $org);
    $stmt->execute();
    $result = $stmt->get_result();
    $list = array();
    while ($row = $result->fetch_assoc()) {
        $list[] = array(
            'table' => $table,
            'id' => (string) $row['id'],
            'label' => (string) $row['label'],
            'lifecycle' => (string) $row['lifecycle'],
            'trashedAt' => $row['trashed_at'] !== null ? (int) $row['trashed_at'] : null,
            'purgeAfter' => $row['purge_after'] !== null ? (int) $row['purge_after'] : null,
            'vaultAt' => $row['vault_at'] !== null ? (int) $row['vault_at'] : null
        );
    }
    return $list;
}

function studio_retention_board() {
    studio_sweep_retention();
    $rows = array_merge(
        studio_retention_rows('campaigns', 'subject'),
        studio_retention_rows('templates', 'name'),
        studio_retention_rows('events', 'name'),
        studio_retention_rows('segments', 'name'),
        studio_retention_rows('contacts', 'email')
    );
    $board = array('trash' => array(), 'vault' => array(), 'archived' => array());
    foreach ($rows as $row) {
        if ($row['lifecycle'] === 'vault') {
            $board['vault'][] = $row;
        } elseif ($row['lifecycle'] === 'archived') {
            $board['archived'][] = $row;
        } else {
            $board['trash'][] = $row;
        }
    }
    return $board;
}

/** Copy pixel opens and tracked clicks onto recipient rows so reports stay current after a send is saved. */
function studio_reconcile_engagement($orgId = 0) {
    $orgId = (int) $orgId;
    $scope = $orgId > 0 ? ' AND c.organization_id = ' . $orgId : '';
    db()->query(
        'UPDATE campaign_recipients r
         INNER JOIN email_opens o ON o.token = r.open_token
         INNER JOIN campaigns c ON c.id = r.campaign_id
         SET r.opened_at = IF(r.opened_at IS NULL OR r.opened_at = 0, o.first_opened_at, LEAST(r.opened_at, o.first_opened_at)),
             r.last_opened_at = GREATEST(IFNULL(r.last_opened_at, 0), o.last_opened_at),
             r.open_count = GREATEST(r.open_count, o.open_count)
         WHERE r.open_token <> \'\'' . $scope
    );
    db()->query(
        'UPDATE campaign_recipients r
         INNER JOIN (
             SELECT token, COUNT(*) AS n, MIN(clicked_at) AS first_at, MAX(clicked_at) AS last_at
             FROM click_events
             GROUP BY token
         ) k ON k.token = r.open_token
         INNER JOIN campaigns c ON c.id = r.campaign_id
         SET r.click_count = GREATEST(r.click_count, k.n),
             r.first_clicked_at = IF(r.first_clicked_at IS NULL OR r.first_clicked_at = 0, k.first_at, LEAST(r.first_clicked_at, k.first_at)),
             r.last_clicked_at = GREATEST(IFNULL(r.last_clicked_at, 0), k.last_at),
             r.opened_at = IF(r.opened_at IS NULL OR r.opened_at = 0, k.first_at, r.opened_at),
             r.last_opened_at = IF(r.last_opened_at IS NULL OR r.last_opened_at = 0, k.last_at, r.last_opened_at),
             r.open_count = IF(r.open_count = 0, 1, r.open_count)
         WHERE r.open_token <> \'\'' . $scope
    );
}

function studio_insights() {
    $org = studio_org_id();
    try {
        studio_reconcile_engagement($org);
    } catch (Throwable $e) {
        /* Reports still render from the counts already stored on each recipient. */
    }
    $stmt = db()->prepare(
        'SELECT
            SUM(CASE WHEN r.status = \'sent\' THEN 1 ELSE 0 END) AS delivered,
            SUM(CASE WHEN r.open_count > 0 THEN 1 ELSE 0 END) AS opened,
            SUM(CASE WHEN r.read_at > 0 THEN 1 ELSE 0 END) AS read_total,
            SUM(CASE WHEN r.click_count > 0 THEN 1 ELSE 0 END) AS clicked,
            SUM(CASE WHEN r.bounce_type <> \'\' THEN 1 ELSE 0 END) AS bounced,
            SUM(CASE WHEN r.replied_at > 0 THEN 1 ELSE 0 END) AS replied,
            SUM(CASE WHEN r.status = \'pending\' THEN 1 ELSE 0 END) AS pending,
            SUM(CASE WHEN r.unsubscribed_at > 0 THEN 1 ELSE 0 END) AS unsubscribed
         FROM campaign_recipients r
         INNER JOIN campaigns c ON c.id = r.campaign_id
         WHERE c.organization_id = ? AND c.lifecycle = \'active\''
    );
    $stmt->bind_param('i', $org);
    $stmt->execute();
    $totals = $stmt->get_result()->fetch_assoc();
    $delivered = (int) $totals['delivered'];
    $rate = function ($count) use ($delivered) {
        if ($delivered <= 0) {
            return 0;
        }
        return round(((int) $count / $delivered) * 100, 1);
    };
    $campaigns = db()->prepare(
        'SELECT c.id, c.subject, c.created_at,
                SUM(CASE WHEN r.status = \'sent\' THEN 1 ELSE 0 END) AS delivered,
                SUM(CASE WHEN r.open_count > 0 THEN 1 ELSE 0 END) AS opened,
                SUM(CASE WHEN r.read_at > 0 THEN 1 ELSE 0 END) AS read_total,
                SUM(CASE WHEN r.click_count > 0 THEN 1 ELSE 0 END) AS clicked,
                SUM(CASE WHEN r.replied_at > 0 THEN 1 ELSE 0 END) AS replied,
                SUM(CASE WHEN r.status = \'pending\' THEN 1 ELSE 0 END) AS pending
         FROM campaigns c
         LEFT JOIN campaign_recipients r ON r.campaign_id = c.id
         WHERE c.organization_id = ? AND c.lifecycle = \'active\'
         GROUP BY c.id
         ORDER BY c.created_at DESC
         LIMIT 40'
    );
    $campaigns->bind_param('i', $org);
    $campaigns->execute();
    $result = $campaigns->get_result();
    $rows = array();
    while ($row = $result->fetch_assoc()) {
        $sent = (int) $row['delivered'];
        $rows[] = array(
            'id' => (string) $row['id'],
            'subject' => (string) $row['subject'],
            'createdAt' => (int) $row['created_at'],
            'delivered' => $sent,
            'opened' => (int) $row['opened'],
            'reads' => (int) $row['read_total'],
            'clicked' => (int) $row['clicked'],
            'replied' => (int) $row['replied'],
            'pending' => (int) $row['pending'],
            'openRate' => $sent ? round(((int) $row['opened'] / $sent) * 100, 1) : 0,
            'readRate' => $sent ? round(((int) $row['read_total'] / $sent) * 100, 1) : 0,
            'clickRate' => $sent ? round(((int) $row['clicked'] / $sent) * 100, 1) : 0
        );
    }
    return array(
        'delivered' => $delivered,
        'opened' => (int) $totals['opened'],
        'reads' => (int) $totals['read_total'],
        'clicked' => (int) $totals['clicked'],
        'bounced' => (int) $totals['bounced'],
        'replied' => (int) $totals['replied'],
        'pending' => (int) $totals['pending'],
        'unsubscribed' => (int) $totals['unsubscribed'],
        'openRate' => $rate($totals['opened']),
        'readRate' => $rate($totals['read_total']),
        'clickRate' => $rate($totals['clicked']),
        'replyRate' => $rate($totals['replied']),
        'bounceRate' => $rate($totals['bounced']),
        'campaigns' => $rows
    );
}

function studio_member_roles() {
    return array('owner', 'admin', 'member');
}

function studio_user_public($row) {
    $portalCode = isset($row['portal_code']) ? trim((string) $row['portal_code']) : '';
    if ($portalCode === '' && !empty($row['id']) && function_exists('studio_ensure_user_portal_code')) {
        $portalCode = studio_ensure_user_portal_code($row);
    }
    $expiresAt = isset($row['expires_at']) && $row['expires_at'] !== null && (int) $row['expires_at'] > 0
        ? (int) $row['expires_at']
        : null;
    $expired = $expiresAt !== null && $expiresAt <= db_now();
    return array(
        'id' => (int) $row['id'],
        'email' => (string) $row['email'],
        'name' => (string) $row['display_name'],
        'role' => (string) $row['role'],
        'status' => $expired ? 'expired' : (string) $row['status'],
        'rawStatus' => (string) $row['status'],
        'provider' => (string) $row['auth_provider'],
        'organizationId' => (int) $row['organization_id'],
        'organization' => isset($row['org_name']) ? (string) $row['org_name'] : '',
        'createdAt' => (int) $row['created_at'],
        'lastLoginAt' => $row['last_login_at'] !== null ? (int) $row['last_login_at'] : 0,
        'department' => isset($row['department']) ? (string) $row['department'] : '',
        'jobTitle' => isset($row['job_title']) ? (string) $row['job_title'] : '',
        'totpEnabled' => !empty($row['totp_enabled']),
        'mustReset' => !empty($row['must_reset']),
        'isTestAccount' => !empty($row['is_test_account']),
        'expiresAt' => $expiresAt,
        'expired' => $expired,
        'testNotes' => isset($row['test_notes']) ? (string) $row['test_notes'] : '',
        'portalCode' => $portalCode,
        'portalUrl' => $portalCode !== '' ? ('/portal/' . $portalCode) : '',
        'avatarUrl' => (isset($row['avatar_url']) && trim((string) $row['avatar_url']) !== '')
            ? (string) $row['avatar_url']
            : studio_default_avatar_for((string) $row['email'], (string) $row['display_name']),
        'self' => (int) $row['id'] === studio_actor_id()
    );
}

function studio_user_row($id) {
    $id = (int) $id;
    $stmt = db()->prepare(
        'SELECT u.id, u.email, u.display_name, u.role, u.status, u.auth_provider, u.organization_id,
                u.created_at, u.last_login_at, u.department, u.job_title, u.totp_enabled, u.must_reset,
                u.portal_code, u.is_test_account, u.expires_at, u.test_notes, o.name AS org_name
         FROM users u LEFT JOIN organizations o ON o.id = u.organization_id
         WHERE u.id = ? LIMIT 1'
    );
    $stmt->bind_param('i', $id);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    return $row ?: null;
}

function studio_temp_password() {
    $alphabet = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    $out = '';
    for ($i = 0; $i < 14; $i += 1) {
        $out .= $alphabet[random_int(0, strlen($alphabet) - 1)];
    }
    return $out;
}

function studio_end_user_sessions($userId, $keepCurrent = false) {
    $userId = (int) $userId;
    if ($keepCurrent) {
        $token = studio_request_token();
        $stmt = db()->prepare('DELETE FROM studio_sessions WHERE user_id = ? AND token <> ?');
        $stmt->bind_param('is', $userId, $token);
    } else {
        $stmt = db()->prepare('DELETE FROM studio_sessions WHERE user_id = ?');
        $stmt->bind_param('i', $userId);
    }
    $stmt->execute();
}

/**
 * Who may change whom: platform admins manage everyone, owners manage admins and members,
 * admins manage members. Nobody changes their own role or status here.
 */
function studio_can_manage($target) {
    if (!$target) {
        return 'That person was not found.';
    }
    $actor = studio_actor_role();
    if ((int) $target['id'] === studio_actor_id()) {
        return 'Use Settings to change your own sign-in.';
    }
    if ($actor !== 'platform' && (int) $target['organization_id'] !== studio_org_id()) {
        return 'That person was not found.';
    }
    if (studio_role_rank((string) $target['role']) >= studio_role_rank($actor) && $actor !== 'platform') {
        return 'Only someone above this person can change their account.';
    }
    return '';
}

function studio_platform_admin_count() {
    $result = db()->query("SELECT COUNT(*) AS n FROM users WHERE role = 'platform' AND status = 'active'");
    $row = $result ? $result->fetch_assoc() : null;
    return $row ? (int) $row['n'] : 0;
}

function studio_team_list() {
    studio_require_org_admin();
    $org = studio_org_id();
    $stmt = db()->prepare(
        'SELECT u.id, u.email, u.display_name, u.role, u.status, u.auth_provider, u.organization_id,
                u.created_at, u.last_login_at, u.department, u.job_title, u.totp_enabled, o.name AS org_name
         FROM users u LEFT JOIN organizations o ON o.id = u.organization_id
         WHERE u.organization_id = ?
         ORDER BY FIELD(u.role, \'admin\', \'owner\', \'platform\') DESC, u.display_name, u.email'
    );
    $stmt->bind_param('i', $org);
    $stmt->execute();
    $result = $stmt->get_result();
    $list = array();
    while ($row = $result->fetch_assoc()) {
        $list[] = studio_user_public($row);
    }
    $orgRow = studio_public_org($org);
    $active = count(array_filter($list, function ($u) {
        return $u['status'] === 'active';
    }));
    return array(
        'members' => $list,
        'seats' => $orgRow ? (int) $orgRow['seats'] : 0,
        'activeSeats' => $active,
        'organization' => $orgRow,
        'actorRole' => studio_actor_role()
    );
}

function studio_team_invite($item) {
    studio_require_org_admin();
    $org = studio_org_id();
    $email = strtolower(trim((string) (isset($item['email']) ? $item['email'] : '')));
    $name = studio_text(isset($item['name']) ? $item['name'] : '', 160);
    $role = (string) (isset($item['role']) ? $item['role'] : 'member');
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        return array('ok' => false, 'error' => 'Enter a valid work email.');
    }
    if (!in_array($role, array('admin', 'member'), true)) {
        $role = 'member';
    }
    if (studio_role_rank($role) >= studio_role_rank(studio_actor_role()) && studio_actor_role() !== 'platform') {
        return array('ok' => false, 'error' => 'Only the owner can add another admin.');
    }
    if (studio_find_user_by_email($email)) {
        return array('ok' => false, 'error' => 'That email already has a Campaign Studio account.');
    }
    $team = studio_team_list();
    if ($team['seats'] > 0 && $team['activeSeats'] >= $team['seats'] && studio_actor_role() !== 'platform') {
        return array('ok' => false, 'error' => 'Every seat on this plan is in use. Turn off someone or upgrade the plan.');
    }
    $temp = studio_temp_password();
    $hash = password_hash($temp, PASSWORD_DEFAULT);
    $now = db_now();
    $locale = 'en';
    $by = studio_actor_id();
    $department = studio_text(isset($item['department']) ? $item['department'] : '', 120);
    $jobTitle = studio_text(isset($item['jobTitle']) ? $item['jobTitle'] : '', 120);
    $stmt = db()->prepare(
        "INSERT INTO users (email, password_hash, created_at, updated_at, organization_id, display_name, role, locale, status, invited_by, department, job_title)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?)"
    );
    $stmt->bind_param('ssiiisssiss', $email, $hash, $now, $now, $org, $name, $role, $locale, $by, $department, $jobTitle);
    $stmt->execute();
    $newId = (int) $stmt->insert_id;
    studio_audit('team.invite', $email . ' as ' . $role);
    return array('ok' => true, 'member' => studio_user_public(studio_user_row($newId)), 'temporaryPassword' => $temp);
}

function studio_team_update($item) {
    $target = studio_user_row(isset($item['id']) ? $item['id'] : 0);
    $why = studio_can_manage($target);
    if ($why !== '') {
        return array('ok' => false, 'error' => $why);
    }
    $actor = studio_actor_role();
    $role = isset($item['role']) ? (string) $item['role'] : (string) $target['role'];
    $status = isset($item['status']) ? (string) $item['status'] : (string) $target['status'];
    $allowedRoles = $actor === 'platform' ? array('platform', 'owner', 'admin', 'member') : array('admin', 'member');
    if (!in_array($role, $allowedRoles, true)) {
        return array('ok' => false, 'error' => 'That role is not available.');
    }
    if ($actor !== 'platform' && studio_role_rank($role) >= studio_role_rank($actor)) {
        return array('ok' => false, 'error' => 'Only the owner can make someone an admin.');
    }
    if (!in_array($status, array('active', 'disabled'), true)) {
        return array('ok' => false, 'error' => 'Unknown account status.');
    }
    if ((string) $target['role'] === 'platform' && ($role !== 'platform' || $status !== 'active') && studio_platform_admin_count() <= 1) {
        return array('ok' => false, 'error' => 'The last platform admin stays active.');
    }
    $id = (int) $target['id'];
    $now = db_now();
    $department = studio_text(isset($item['department']) ? $item['department'] : (isset($target['department']) ? $target['department'] : ''), 120);
    $jobTitle = studio_text(isset($item['jobTitle']) ? $item['jobTitle'] : (isset($target['job_title']) ? $target['job_title'] : ''), 120);
    $stmt = db()->prepare('UPDATE users SET role = ?, status = ?, department = ?, job_title = ?, updated_at = ? WHERE id = ?');
    $stmt->bind_param('ssssii', $role, $status, $department, $jobTitle, $now, $id);
    $stmt->execute();
    if ($status === 'disabled' || $role !== (string) $target['role']) {
        studio_end_user_sessions($id);
    }
    studio_audit('team.update', $target['email'] . ' → ' . $role . ', ' . $status);
    return array('ok' => true, 'member' => studio_user_public(studio_user_row($id)));
}

function studio_team_reset($id) {
    $target = studio_user_row($id);
    $why = studio_can_manage($target);
    if ($why !== '') {
        return array('ok' => false, 'error' => $why);
    }
    $temp = studio_temp_password();
    $hash = password_hash($temp, PASSWORD_DEFAULT);
    $now = db_now();
    $uid = (int) $target['id'];
    $stmt = db()->prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?');
    $stmt->bind_param('sii', $hash, $now, $uid);
    $stmt->execute();
    studio_end_user_sessions($uid);
    studio_audit('team.reset', $target['email']);
    return array('ok' => true, 'temporaryPassword' => $temp, 'email' => (string) $target['email']);
}

function studio_team_signout($id) {
    $target = studio_user_row($id);
    $why = studio_can_manage($target);
    if ($why !== '') {
        return array('ok' => false, 'error' => $why);
    }
    studio_end_user_sessions((int) $target['id']);
    studio_audit('team.signout', $target['email']);
    return array('ok' => true);
}

function studio_team_remove($id) {
    $target = studio_user_row($id);
    $why = studio_can_manage($target);
    if ($why !== '') {
        return array('ok' => false, 'error' => $why);
    }
    if ((string) $target['role'] === 'platform' && studio_platform_admin_count() <= 1) {
        return array('ok' => false, 'error' => 'The last platform admin stays.');
    }
    if ((string) $target['role'] === 'owner' && studio_actor_role() !== 'platform') {
        return array('ok' => false, 'error' => 'Only the platform admin can remove an institution owner.');
    }
    $uid = (int) $target['id'];
    studio_end_user_sessions($uid);
    foreach (array('studio_2fa_pending', 'studio_notifications') as $table) {
        if (function_exists('studio_table_ready') && studio_table_ready($table)) {
            $drop = db()->prepare('DELETE FROM `' . $table . '` WHERE user_id = ?');
            $drop->bind_param('i', $uid);
            $drop->execute();
        }
    }
    $stmt = db()->prepare('DELETE FROM users WHERE id = ?');
    $stmt->bind_param('i', $uid);
    $stmt->execute();
    studio_audit('team.remove', $target['email']);
    return array('ok' => true);
}

function studio_update_org_profile($item, $orgId = 0) {
    $platform = studio_actor_role() === 'platform';
    if ($orgId > 0 && !$platform) {
        return array('ok' => false, 'error' => 'Only a platform admin can edit another institution.');
    }
    if ($orgId <= 0) {
        studio_require_org_admin();
        $orgId = studio_org_id();
    }
    $org = studio_public_org($orgId);
    if (!$org) {
        return array('ok' => false, 'error' => 'That institution was not found.');
    }
    $name = studio_text(isset($item['name']) ? $item['name'] : $org['name'], 200);
    $country = studio_text(isset($item['country']) ? $item['country'] : $org['country'], 80);
    $timezone = studio_text(isset($item['timezone']) ? $item['timezone'] : $org['timezone'], 64);
    $address = studio_text(isset($item['postalAddress']) ? $item['postalAddress'] : $org['postalAddress'], 400);
    $locale = isset($item['locale']) && in_array($item['locale'], array('en', 'fr', 'es', 'pt', 'ar'), true) ? $item['locale'] : $org['locale'];
    if ($name === '') {
        return array('ok' => false, 'error' => 'The institution needs a name.');
    }
    if ($timezone !== '' && !in_array($timezone, timezone_identifiers_list(), true)) {
        return array('ok' => false, 'error' => 'Use a time zone such as Africa/Accra.');
    }
    $seats = (int) $org['seats'];
    if ($platform && isset($item['seats'])) {
        $seats = max(1, min(100000, (int) $item['seats']));
    }
    $orgType = studio_text(isset($item['orgType']) ? $item['orgType'] : (isset($org['orgType']) ? $org['orgType'] : ''), 40);
    $description = studio_text(isset($item['description']) ? $item['description'] : (isset($org['description']) ? $org['description'] : ''), 500);
    $phone = studio_text(isset($item['phone']) ? $item['phone'] : (isset($org['phone']) ? $org['phone'] : ''), 40);
    $website = function_exists('studio_clean_website')
        ? studio_clean_website(isset($item['website']) ? $item['website'] : (isset($org['website']) ? $org['website'] : ''))
        : studio_text(isset($item['website']) ? $item['website'] : '', 300);
    $now = db_now();
    $stmt = db()->prepare(
        'UPDATE organizations SET name = ?, country = ?, timezone = ?, postal_address = ?, locale = ?, seats = ?,
            org_type = ?, description = ?, phone = ?, website = ?, updated_at = ? WHERE id = ?'
    );
    $stmt->bind_param('sssssissssii', $name, $country, $timezone, $address, $locale, $seats, $orgType, $description, $phone, $website, $now, $orgId);
    $stmt->execute();
    studio_audit('institution.update', $name);
    return array('ok' => true, 'organization' => studio_public_org($orgId));
}

function studio_org_audit($limit = 40) {
    studio_require_org_admin();
    $limit = max(1, min(100, (int) $limit));
    $org = studio_org_id();
    $stmt = db()->prepare(
        'SELECT a.id, a.action, a.detail, a.created_at, u.email, u.role
         FROM studio_audit a
         LEFT JOIN users u ON u.id = a.user_id
         WHERE a.organization_id = ?
         ORDER BY a.id DESC
         LIMIT ' . $limit
    );
    $stmt->bind_param('i', $org);
    $stmt->execute();
    $result = $stmt->get_result();
    $rows = array();
    while ($row = $result->fetch_assoc()) {
        $rows[] = array(
            'id' => (int) $row['id'],
            'action' => (string) $row['action'],
            'detail' => (string) $row['detail'],
            'email' => (string) $row['role'] === 'platform' ? 'Platform admin' : (string) $row['email'],
            'at' => (int) $row['created_at']
        );
    }
    return $rows;
}

function studio_parse_expiry_ms($item) {
    $now = db_now();
    if (isset($item['expiresInHours']) && (float) $item['expiresInHours'] > 0) {
        $hours = max(0.25, min(24 * 365, (float) $item['expiresInHours']));
        return (int) round($now + ($hours * 3600000));
    }
    if (isset($item['expiresAt']) && $item['expiresAt'] !== '' && $item['expiresAt'] !== null) {
        $raw = $item['expiresAt'];
        if (is_numeric($raw)) {
            $num = (int) $raw;
            return $num > 100000000000 ? $num : ($num * 1000);
        }
        $ts = strtotime((string) $raw);
        if ($ts !== false && $ts > 0) {
            return (int) ($ts * 1000);
        }
    }
    return 0;
}

function studio_platform_create_user($item) {
    studio_require_platform();
    $email = strtolower(trim((string) (isset($item['email']) ? $item['email'] : '')));
    $name = studio_text(isset($item['name']) ? $item['name'] : '', 160);
    $role = (string) (isset($item['role']) ? $item['role'] : 'member');
    $orgId = (int) (isset($item['organizationId']) ? $item['organizationId'] : 0);
    $isTestAccount = !empty($item['isTestAccount']) && $item['isTestAccount'] !== '0' && $item['isTestAccount'] !== 'false';
    $testOrgName = studio_text(isset($item['testInstitutionName']) ? $item['testInstitutionName'] : '', 120);
    $testNotes = studio_text(isset($item['testNotes']) ? $item['testNotes'] : '', 300);
    $customPass = isset($item['password']) ? trim((string) $item['password']) : '';
    $sendEmail = !empty($item['sendEmail']) && $item['sendEmail'] !== '0' && $item['sendEmail'] !== 'false';
    $expiresAt = studio_parse_expiry_ms($item);

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        return array('ok' => false, 'error' => 'Enter a valid email.');
    }
    if (!in_array($role, array('platform', 'owner', 'admin', 'member'), true)) {
        return array('ok' => false, 'error' => 'That role is not available.');
    }
    if ($isTestAccount && $role === 'platform') {
        $role = 'owner';
    }
    if ($isTestAccount) {
        if ($expiresAt <= 0) {
            return array('ok' => false, 'error' => 'Choose when this testing account should automatically disable.');
        }
        if ($expiresAt <= db_now()) {
            return array('ok' => false, 'error' => 'The auto-disable date and time must be in the future.');
        }
    } elseif ($expiresAt > 0 && $expiresAt <= db_now()) {
        return array('ok' => false, 'error' => 'The auto-disable date and time must be in the future.');
    }
    if ($customPass !== '' && strlen($customPass) < 8) {
        return array('ok' => false, 'error' => 'Password must be at least 8 characters (or leave blank to auto-generate).');
    }
    if (studio_find_user_by_email($email)) {
        return array('ok' => false, 'error' => 'That email already has a Campaign Studio account.');
    }

    $now = db_now();
    if ($role === 'platform') {
        $orgId = 1;
    } elseif ($orgId <= 0 && $testOrgName !== '') {
        // Create a dedicated testing workspace on the fly so the tester can log right in.
        $slug = studio_unique_slug($testOrgName);
        $plan = 'institution';
        $status = 'trialing';
        $country = '';
        $timezone = 'Africa/Accra';
        $locale = 'en';
        $seats = 5;
        $quota = function_exists('studio_trial_sends') ? studio_trial_sends() : 500;
        $subEnds = $expiresAt > 0 ? $expiresAt : ($now + ((function_exists('studio_trial_days') ? studio_trial_days() : 14) * 86400000));
        $addr = '';
        $orgStmt = db()->prepare(
            'INSERT INTO organizations (name, slug, plan, status, country, timezone, locale, seats, monthly_quota, subscription_ends, postal_address, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $orgStmt->bind_param('sssssssiiisii', $testOrgName, $slug, $plan, $status, $country, $timezone, $locale, $seats, $quota, $subEnds, $addr, $now, $now);
        $orgStmt->execute();
        $orgId = (int) $orgStmt->insert_id;
        studio_audit('org.create', $testOrgName . ' (testing workspace)');
    }

    $org = studio_public_org($orgId);
    if (!$org) {
        return array('ok' => false, 'error' => 'Choose an institution or enter a new testing institution name.');
    }

    $temp = $customPass !== '' ? $customPass : studio_temp_password();
    $hash = password_hash($temp, PASSWORD_DEFAULT);
    $locale = $org['locale'] !== '' ? $org['locale'] : 'en';
    $by = studio_actor_id();
    $isTestInt = $isTestAccount ? 1 : 0;
    $expVal = $expiresAt > 0 ? $expiresAt : null;
    $stmt = db()->prepare(
        "INSERT INTO users (email, password_hash, created_at, updated_at, organization_id, display_name, role, locale, status, invited_by, is_test_account, expires_at, test_notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?)"
    );
    $stmt->bind_param('ssiiisssiiis', $email, $hash, $now, $now, $orgId, $name, $role, $locale, $by, $isTestInt, $expVal, $testNotes);
    $stmt->execute();
    $newId = (int) $stmt->insert_id;
    $freshRow = studio_user_row($newId);
    $portalCode = function_exists('studio_ensure_user_portal_code') ? studio_ensure_user_portal_code($freshRow) : '';
    $portalUrl = $portalCode !== '' ? ('/portal/' . $portalCode) : '';

    $emailSent = false;
    if ($sendEmail) {
        if (!function_exists('brevo_send_platform_system_mail') && is_file(__DIR__ . '/mailer.php')) {
            require_once __DIR__ . '/mailer.php';
        }
        if (function_exists('brevo_send_platform_system_mail')) {
            $plat = function_exists('studio_platform_settings') ? studio_platform_settings() : array();
            $brand = !empty($plat['name']) ? (string) $plat['name'] : 'Campaign Studio';
            $base = !empty($plat['platformUrl']) ? rtrim((string) $plat['platformUrl'], '/') : 'https://crm.techhubafrica.org';
            $fullPortal = $portalUrl !== '' ? ($base . $portalUrl) : ($base . '/login');
            $subject = $isTestAccount
                ? ("Your {$brand} Testing Account — " . $org['name'])
                : ("Your {$brand} Account Credentials — " . $org['name']);
            $expLine = $expiresAt > 0 ? ('<p><strong>Auto-disable expiry:</strong> ' . htmlspecialchars(studio_format_expiry_label($expiresAt), ENT_QUOTES, 'UTF-8') . '</p>') : '';
            $html = '<div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;border-radius:14px;color:#0f172a;">'
                . '<h2 style="margin:0 0 10px;">Welcome to ' . htmlspecialchars($brand, ENT_QUOTES, 'UTF-8') . '</h2>'
                . '<p>Hi ' . htmlspecialchars($name !== '' ? $name : $email, ENT_QUOTES, 'UTF-8') . ', an account has been created for you under <strong>' . htmlspecialchars($org['name'], ENT_QUOTES, 'UTF-8') . '</strong>.</p>'
                . '<div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;padding:16px;margin:16px 0;">'
                . '<p style="margin:0 0 6px;"><strong>Unique Sign-In Link:</strong> <a href="' . htmlspecialchars($fullPortal, ENT_QUOTES, 'UTF-8') . '">' . htmlspecialchars($fullPortal, ENT_QUOTES, 'UTF-8') . '</a></p>'
                . '<p style="margin:0 0 6px;"><strong>Email:</strong> ' . htmlspecialchars($email, ENT_QUOTES, 'UTF-8') . '</p>'
                . '<p style="margin:0 0 6px;"><strong>Password:</strong> <code>' . htmlspecialchars($temp, ENT_QUOTES, 'UTF-8') . '</code></p>'
                . $expLine
                . '</div></div>';
            $plain = "Welcome to {$brand}\n\nUnique Sign-In Link: {$fullPortal}\nEmail: {$email}\nPassword: {$temp}" . ($expiresAt > 0 ? ("\nAuto-disable expiry: " . studio_format_expiry_label($expiresAt)) : '');
            $res = brevo_send_platform_system_mail($email, $name !== '' ? $name : $email, $subject, $html, $plain);
            $emailSent = !empty($res['ok']);
        }
    }

    studio_audit(
        $isTestAccount ? 'platform.test_user.create' : 'platform.user.create',
        $email . ' as ' . $role . ' in ' . $org['name'] . ($expiresAt > 0 ? (' · disables ' . studio_format_expiry_label($expiresAt)) : '')
    );
    return array(
        'ok' => true,
        'user' => studio_user_public(studio_user_row($newId)),
        'email' => $email,
        'temporaryPassword' => $temp,
        'portalCode' => $portalCode,
        'portalUrl' => $portalUrl,
        'isTestAccount' => $isTestAccount,
        'expiresAt' => $expiresAt > 0 ? $expiresAt : null,
        'emailSent' => $emailSent
    );
}

function studio_platform_set_user_expiry($id, $item) {
    studio_require_platform();
    $target = studio_user_row($id);
    $why = studio_can_manage($target);
    if ($why !== '') {
        return array('ok' => false, 'error' => $why);
    }
    $clear = !empty($item['clear']);
    $now = db_now();
    $uid = (int) $target['id'];
    if ($clear) {
        $stmt = db()->prepare("UPDATE users SET expires_at = NULL, is_test_account = 0, status = 'active', updated_at = ? WHERE id = ?");
        $stmt->bind_param('ii', $now, $uid);
        $stmt->execute();
        studio_audit('platform.user.expiry', $target['email'] . ' expiry cleared');
        return array('ok' => true, 'user' => studio_user_public(studio_user_row($uid)));
    }
    $expiresAt = studio_parse_expiry_ms($item);
    if ($expiresAt <= $now) {
        return array('ok' => false, 'error' => 'Choose an auto-disable time in the future.');
    }
    $isTest = array_key_exists('isTestAccount', $item) ? (!empty($item['isTestAccount']) ? 1 : 0) : (!empty($target['is_test_account']) ? 1 : 1);
    $notes = array_key_exists('testNotes', $item) ? studio_text($item['testNotes'], 300) : (isset($target['test_notes']) ? (string) $target['test_notes'] : '');
    $stmt = db()->prepare("UPDATE users SET expires_at = ?, is_test_account = ?, test_notes = ?, status = 'active', updated_at = ? WHERE id = ?");
    $stmt->bind_param('iisii', $expiresAt, $isTest, $notes, $now, $uid);
    $stmt->execute();
    studio_audit('platform.user.expiry', $target['email'] . ' auto-disable set to ' . studio_format_expiry_label($expiresAt));
    return array('ok' => true, 'user' => studio_user_public(studio_user_row($uid)));
}

function studio_platform_users() {
    studio_require_platform();
    studio_sweep_expired_users();
    $me = studio_actor_id();
    $result = db()->query(
        'SELECT u.id, u.email, u.display_name, u.role, u.status, u.auth_provider, u.organization_id,
                u.created_at, u.last_login_at, u.department, u.job_title, u.totp_enabled, u.must_reset,
                u.portal_code, u.is_test_account, u.expires_at, u.test_notes, o.name AS org_name
         FROM users u LEFT JOIN organizations o ON o.id = u.organization_id
         ORDER BY u.created_at DESC
         LIMIT 2000'
    );
    $list = array();
    while ($result && ($row = $result->fetch_assoc())) {
        if ((int) $row['id'] === $me) {
            continue;
        }
        $list[] = studio_user_public($row);
    }
    return $list;
}

function studio_emit($data) {
    if (!is_array($data)) {
        $data = array();
    }
    $data['ok'] = true;
    if (function_exists('library_flush_output')) {
        library_flush_output();
    }
    if (!headers_sent()) {
        header('Content-Type: application/json; charset=utf-8');
    }
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function studio_handle_view($view) {
    studio_sweep_retention();
    if (function_exists('studio_ops_view') && studio_ops_view($view)) {
        return;
    }
    if ($view === 'contacts') {
        studio_emit(array('contacts' => array_merge(studio_contacts('active'), studio_contacts('inactive'))));
    }
    if ($view === 'segments') {
        $segments = studio_segments();
        $contacts = studio_contacts('active');
        foreach ($segments as &$segment) {
            $count = 0;
            foreach ($contacts as $contact) {
                if (empty($contact['suppressed']) && studio_contact_matches($contact, $segment['rules'])) {
                    $count += 1;
                }
            }
            $segment['count'] = $count;
        }
        unset($segment);
        studio_emit(array('segments' => $segments));
    }
    if ($view === 'replies') {
        studio_emit(array('replies' => studio_replies()));
    }
    if ($view === 'insights') {
        studio_emit(array('insights' => studio_insights()));
    }
    if ($view === 'retention') {
        studio_require_org_admin();
        studio_emit(array('retention' => studio_retention_board()));
    }
    if ($view === 'team') {
        studio_emit(array('team' => studio_team_list(), 'audit' => studio_org_audit(40)));
    }
    if ($view === 'platform_users') {
        studio_emit(array('users' => studio_platform_users()));
    }
    if ($view === 'orgs') {
        studio_emit(array('organizations' => studio_list_orgs(), 'workspace' => studio_workspace_public()));
    }
    if ($view === 'workspace') {
        studio_emit(array('workspace' => studio_workspace_public()));
    }
    if ($view === 'plans') {
        studio_emit(array('plans' => studio_plans()));
    }
    if ($view === 'gateways') {
        studio_emit(array('gateways' => function_exists('studio_payment_status') ? studio_payment_status() : array()));
    }
    if ($view === 'dashboard') {
        if ((int) (isset($GLOBALS['STUDIO_USER_ID']) ? $GLOBALS['STUDIO_USER_ID'] : 0) <= 0) {
            library_deny(401, 'Sign in to open this dashboard.');
        }
        studio_emit(array('dashboard' => studio_institution_dashboard()));
    }
    if ($view === 'admin') {
        studio_require_platform();
        studio_emit(array('admin' => studio_admin_overview()));
    }
    if (strpos($view, 'segment_people') === 0) {
        $id = isset($_GET['id']) ? $_GET['id'] : '';
        studio_emit(array('people' => studio_segment_people($id)));
    }
    if (function_exists('library_deny')) {
        library_deny(404, 'Unknown view.');
    }
    studio_emit(array('error' => 'Unknown view.'));
}

function studio_support_rows($orgId) {
    $orgId = (int) $orgId;
    $stmt = db()->prepare(
        'SELECT m.id, m.author_role, m.body, m.created_at, u.display_name, u.email
         FROM support_messages m
         LEFT JOIN users u ON u.id = m.user_id
         WHERE m.organization_id = ?
         ORDER BY m.id ASC
         LIMIT 200'
    );
    $stmt->bind_param('i', $orgId);
    $stmt->execute();
    $result = $stmt->get_result();
    $messages = array();
    while ($row = $result->fetch_assoc()) {
        $name = trim((string) $row['display_name']);
        $messages[] = array(
            'id' => (int) $row['id'],
            'role' => (string) $row['author_role'],
            'body' => (string) $row['body'],
            'at' => (int) $row['created_at'],
            'name' => $name !== '' ? $name : (string) $row['email']
        );
    }
    return $messages;
}

function studio_support_typing_key($orgId, $role) {
    return 'support_typing_' . ((int) $orgId) . '_' . ($role === 'platform' ? 'platform' : 'institution');
}

function studio_support_set_typing($orgId, $role, $active = true) {
    $orgId = (int) $orgId;
    if ($orgId < 1) {
        return;
    }
    $key = studio_support_typing_key($orgId, $role);
    db_meta_set($key, $active ? (string) db_now() : '0');
}

function studio_support_peer_typing($orgId, $viewerRole) {
    $orgId = (int) $orgId;
    if ($orgId < 1) {
        return false;
    }
    $peerRole = $viewerRole === 'platform' ? 'institution' : 'platform';
    $raw = db_meta_get(studio_support_typing_key($orgId, $peerRole));
    $ts = (int) $raw;
    if ($ts <= 0) {
        return false;
    }
    return (db_now() - $ts) <= 6500;
}

function studio_support_thread($orgId) {
    studio_require_session();
    $viewerRole = studio_actor_role() === 'platform' ? 'platform' : 'institution';
    $orgId = (int) $orgId;
    if ($viewerRole !== 'platform') {
        $orgId = studio_org_id();
    }
    if ($orgId < 1) {
        return array('ok' => false, 'error' => 'Choose an institution first.');
    }
    $ticket = function_exists('studio_ticket_get') ? studio_ticket_get($orgId) : null;
    $access = function_exists('studio_access_current') ? studio_access_current($orgId) : null;
    return array(
        'ok' => true,
        'organizationId' => $orgId,
        'messages' => studio_support_rows($orgId),
        'peerTyping' => studio_support_peer_typing($orgId, $viewerRole),
        'ticket' => $ticket,
        'access' => $access
    );
}

function studio_support_send($item) {
    studio_require_session();
    $body = studio_text(isset($item['body']) ? $item['body'] : '', 2000);
    if ($body === '') {
        return array('ok' => false, 'error' => 'Write a message first.');
    }
    $orgId = studio_org_id();
    $role = 'institution';
    if (studio_actor_role() === 'platform') {
        $role = 'platform';
        $orgId = isset($item['organizationId']) ? (int) $item['organizationId'] : 0;
        if ($orgId < 1) {
            return array('ok' => false, 'error' => 'Choose an institution first.');
        }
    }
    $userId = studio_actor_id();
    $now = db_now();
    $stmt = db()->prepare(
        'INSERT INTO support_messages (organization_id, user_id, author_role, body, created_at) VALUES (?, ?, ?, ?, ?)'
    );
    $stmt->bind_param('iissi', $orgId, $userId, $role, $body, $now);
    $stmt->execute();
    if (function_exists('studio_ticket_ensure')) {
        studio_ticket_ensure($orgId);
        if ($role === 'institution') {
            $open = 'open';
            $nowTicket = db_now();
            $touch = db()->prepare("UPDATE support_tickets SET status = IF(status = 'closed', 'open', status), updated_at = ? WHERE organization_id = ?");
            $touch->bind_param('ii', $nowTicket, $orgId);
            $touch->execute();
        }
    }
    if ($role === 'platform' && function_exists('studio_notify')) {
        studio_notify($orgId, 0, 'support', 'Campaign Studio replied', substr($body, 0, 180), 'help#support');
    }
    if ($role === 'institution' && function_exists('studio_notify_platform')) {
        $named = studio_public_org($orgId);
        $who = $named && $named['name'] !== '' ? $named['name'] : 'An institution';
        studio_notify_platform('support', $who . ' sent a support message', substr($body, 0, 180), 'admin#support');
        if (function_exists('studio_platform_settings') && function_exists('brevo_send_platform_system_mail')) {
            try {
                $ps = studio_platform_settings();
                $adminEmail = !empty($ps['supportEmail']) ? (string) $ps['supportEmail'] : (!empty($ps['contactEmail']) ? (string) $ps['contactEmail'] : '');
                if (!empty($ps['notifySupport']) && $adminEmail !== '') {
                    $senderUser = studio_find_user_by_email_id($userId);
                    $userEmail = $senderUser ? (string) $senderUser['email'] : '';
                    $userName = $senderUser && !empty($senderUser['display_name']) ? (string) $senderUser['display_name'] : $who;
                    $html = '<div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;border-radius:14px;">'
                        . '<h2 style="margin:0 0 8px;color:#0f172a;">New Support Message</h2>'
                        . '<p style="margin:0 0 16px;color:#475569;font-size:14px;"><strong>' . htmlspecialchars($who, ENT_QUOTES, 'UTF-8') . '</strong> (' . htmlspecialchars($userEmail, ENT_QUOTES, 'UTF-8') . ') sent a message in Campaign Studio Support.</p>'
                        . '<div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;padding:16px;color:#1e293b;white-space:pre-wrap;font-size:14px;">' . htmlspecialchars($body, ENT_QUOTES, 'UTF-8') . '</div>'
                        . '</div>';
                    brevo_send_platform_system_mail($adminEmail, 'Platform Support', '[' . $who . '] New support message', $html, $who . ' (' . $userEmail . "):\n\n" . $body, $userEmail, $userName);
                }
            } catch (Throwable $ignore) {
                /* In-app support thread is already saved. */
            }
        }
    }
    studio_support_set_typing($orgId, $role, false);
    studio_live_touch('support', $orgId);
    $ticket = function_exists('studio_ticket_get') ? studio_ticket_get($orgId) : null;
    return array('ok' => true, 'organizationId' => $orgId, 'messages' => studio_support_rows($orgId), 'peerTyping' => studio_support_peer_typing($orgId, $role), 'ticket' => $ticket);
}

function studio_support_inbox() {
    studio_require_platform();
    $result = db()->query(
        'SELECT m.organization_id, m.author_role, m.body, m.created_at, o.name AS org_name
         FROM support_messages m
         LEFT JOIN organizations o ON o.id = m.organization_id
         ORDER BY m.id DESC
         LIMIT 300'
    );
    $threads = array();
    if ($result) {
        while ($row = $result->fetch_assoc()) {
            $orgId = (int) $row['organization_id'];
            if (isset($threads[$orgId])) {
                continue;
            }
            $ticket = function_exists('studio_ticket_get') ? studio_ticket_get($orgId) : null;
            $threads[$orgId] = array(
                'organizationId' => $orgId,
                'organization' => (string) $row['org_name'],
                'preview' => (string) $row['body'],
                'at' => (int) $row['created_at'],
                'from' => (string) $row['author_role'],
                'waiting' => (string) $row['author_role'] === 'institution' && (!$ticket || $ticket['status'] !== 'closed'),
                'ticket' => $ticket
            );
        }
    }
    return array('ok' => true, 'threads' => array_values($threads));
}

function studio_dispatch($kind, $action, $body) {
    if ($kind === 'nkabom') {
        require_once __DIR__ . '/nkabom.php';
        studio_nkabom_dispatch($action, $body);
        return true;
    }
    if ($kind === 'suite') {
        require_once __DIR__ . '/suite.php';
        studio_suite_dispatch($action, $body);
        return true;
    }
    if (function_exists('studio_ops_dispatch')) {
        studio_ops_dispatch($kind, $action, $body);
    }
    $known = array('contacts', 'segments', 'replies', 'reminders', 'retention', 'orgs', 'subscribe', 'billing', 'platform', 'team', 'institution', 'account', 'support', 'units');
    if ($kind === 'support' && $action === 'send') {
        $item = isset($body['item']) && is_array($body['item']) ? $body['item'] : $body;
        $result = studio_support_send($item);
        if (empty($result['ok'])) {
            library_deny(400, $result['error']);
        }
        studio_emit($result);
    }
    if ($kind === 'support' && $action === 'thread') {
        $orgId = isset($body['organizationId']) ? (int) $body['organizationId'] : studio_org_id();
        $result = studio_support_thread($orgId);
        if (empty($result['ok'])) {
            library_deny(400, $result['error']);
        }
        studio_emit($result);
    }
    if ($kind === 'support' && $action === 'typing') {
        studio_require_session();
        $role = studio_actor_role() === 'platform' ? 'platform' : 'institution';
        $orgId = $role === 'platform' ? (int) (isset($body['organizationId']) ? $body['organizationId'] : 0) : studio_org_id();
        $active = !isset($body['typing']) || !empty($body['typing']);
        if ($orgId > 0) {
            studio_support_set_typing($orgId, $role, $active);
        }
        studio_emit(array('ok' => true, 'peerTyping' => $orgId > 0 ? studio_support_peer_typing($orgId, $role) : false));
    }
    if ($kind === 'support' && $action === 'inbox') {
        studio_emit(studio_support_inbox());
    }
    if (!in_array($kind, $known, true)) {
        return false;
    }
    if ($kind === 'contacts' && $action === 'update') {
        $result = studio_update_contact(isset($body['item']) && is_array($body['item']) ? $body['item'] : array());
        if (empty($result['ok'])) {
            library_deny(400, $result['error']);
        }
        studio_emit($result);
    }
    if ($kind === 'segments' && $action === 'preview') {
        studio_emit(studio_segment_preview(isset($body['rules']) ? $body['rules'] : null));
    }
    if ($kind === 'contacts' && $action === 'upsert') {
        $items = isset($body['items']) && is_array($body['items']) ? $body['items'] : array();
        if (isset($body['item']) && is_array($body['item'])) {
            $items[] = $body['item'];
        }
        $saved = 0;
        foreach ($items as $item) {
            studio_save_contact($item);
            $saved += 1;
            if ($saved >= 5000) {
                break;
            }
        }
        studio_emit(array('saved' => $saved));
    }
    if ($kind === 'contacts' && $action === 'delete') {
        $mode = (isset($body['mode']) && $body['mode'] === 'archive') ? 'archive' : 'trash';
        studio_retire_row('contacts', isset($body['id']) ? $body['id'] : '', $mode);
        studio_emit(array('retired' => true, 'mode' => $mode));
    }
    if ($kind === 'contacts' && $action === 'unsuppress') {
        $item = isset($body['item']) && is_array($body['item']) ? $body['item'] : $body;
        $result = studio_unsuppress(isset($item['email']) ? $item['email'] : '');
        if (empty($result['ok'])) {
            library_deny(400, $result['error']);
        }
        studio_emit($result);
    }
    if ($kind === 'segments' && $action === 'upsert') {
        $result = studio_save_segment(isset($body['item']) && is_array($body['item']) ? $body['item'] : array());
        if (empty($result['ok'])) {
            library_deny(400, $result['error']);
        }
        studio_emit($result);
    }
    if ($kind === 'segments' && $action === 'delete') {
        $mode = (isset($body['mode']) && $body['mode'] === 'archive') ? 'archive' : 'trash';
        studio_retire_row('segments', isset($body['id']) ? $body['id'] : '', $mode);
        studio_emit(array('retired' => true));
    }
    if ($kind === 'replies' && $action === 'create') {
        $result = studio_save_reply(isset($body['item']) && is_array($body['item']) ? $body['item'] : array());
        if (empty($result['ok'])) {
            library_deny(400, $result['error']);
        }
        studio_emit($result);
    }
    if ($kind === 'reminders' && $action === 'run') {
        if (function_exists('studio_publish_track_async')) {
            studio_publish_track_async();
        }
        /* Process every institution's due reminders so they still fire when only one tab is open. */
        studio_emit(studio_run_due_reminders(true));
    }
    if ($kind === 'retention' && $action === 'restore') {
        $table = isset($body['table']) ? $body['table'] : '';
        $id = isset($body['id']) ? $body['id'] : '';
        $ok = studio_restore_row($table, $id);
        if (!$ok) {
            library_deny(404, 'That item is not in the recovery vault.');
        }
        if ($table === 'campaigns' && function_exists('db_forget_history_delete')) {
            db_forget_history_delete($id);
        }
        studio_emit(array('restored' => true, 'retention' => studio_retention_board()));
    }
    if ($kind === 'retention' && $action === 'purge') {
        $items = isset($body['items']) && is_array($body['items']) ? $body['items'] : null;
        if ($items !== null) {
            if (!count($items)) {
                library_deny(400, 'Select at least one item to delete forever.');
            }
            if (count($items) > 200) {
                library_deny(400, 'Too many items to delete at once.');
            }
            $purged = studio_purge_rows($items);
            if ($purged < 1) {
                library_deny(404, 'Only items in Trash, Archive, or the Recovery Vault can be deleted forever.');
            }
            studio_emit(array('purged' => true, 'purgedCount' => $purged, 'retention' => studio_retention_board()));
        }
        $table = isset($body['table']) ? $body['table'] : '';
        $id = isset($body['id']) ? $body['id'] : '';
        $ok = studio_purge_row($table, $id);
        if (!$ok) {
            library_deny(404, 'Only items in Trash, Archive, or the Recovery Vault can be deleted forever.');
        }
        studio_audit('retention.purge', $table . ':' . $id);
        studio_emit(array('purged' => true, 'purgedCount' => 1, 'retention' => studio_retention_board()));
    }
    if ($kind === 'orgs' && $action === 'create') {
        $result = studio_create_org(isset($body['item']) && is_array($body['item']) ? $body['item'] : $body);
        if (empty($result['ok'])) {
            library_deny(400, $result['error']);
        }
        studio_emit($result);
    }
    if ($kind === 'orgs' && $action === 'switch') {
        $result = studio_switch_org(isset($body['id']) ? $body['id'] : 0, !empty($body['newTab']));
        if (empty($result['ok'])) {
            library_deny(400, $result['error']);
        }
        studio_emit($result);
    }
    if ($kind === 'orgs' && $action === 'list') {
        studio_emit(array('organizations' => studio_list_orgs()));
    }
    if ($kind === 'orgs' && $action === 'status') {
        $result = studio_set_subscription_status(
            isset($body['id']) ? $body['id'] : 0,
            isset($body['status']) ? $body['status'] : '',
            isset($body['plan']) ? (string) $body['plan'] : ''
        );
        if (empty($result['ok'])) {
            library_deny(400, $result['error']);
        }
        studio_emit($result);
    }
    if ($kind === 'subscribe' && $action === 'create') {
        $result = studio_subscribe(isset($body['item']) && is_array($body['item']) ? $body['item'] : $body);
        if (empty($result['ok'])) {
            library_deny(400, $result['error']);
        }
        studio_emit($result);
    }
    if ($kind === 'subscribe' && $action === 'assign') {
        $result = studio_assign_plan(isset($body['item']) && is_array($body['item']) ? $body['item'] : $body);
        if (empty($result['ok'])) {
            library_deny(400, $result['error']);
        }
        studio_emit($result);
    }
    if ($kind === 'platform' && $action === 'google') {
        $result = studio_save_google_config(
            isset($body['clientId']) ? $body['clientId'] : '',
            isset($body['origins']) ? $body['origins'] : ''
        );
        if (empty($result['ok'])) {
            library_deny(400, $result['error']);
        }
        studio_emit($result);
    }
    if ($kind === 'platform' && $action === 'google_check') {
        $result = studio_google_check();
        if (empty($result['ok'])) {
            library_deny(400, isset($result['error']) ? $result['error'] : 'Could not check Google.');
        }
        studio_emit($result);
    }
    $item = isset($body['item']) && is_array($body['item']) ? $body['item'] : array();
    $targetId = isset($body['id']) ? (int) $body['id'] : (isset($item['id']) ? (int) $item['id'] : 0);
    $teamActions = array(
        'invite' => function () use ($item) { return studio_team_invite($item); },
        'update' => function () use ($item) { return studio_team_update($item); },
        'reset' => function () use ($targetId) { return studio_team_reset($targetId); },
        'signout' => function () use ($targetId) { return studio_team_signout($targetId); },
        'remove' => function () use ($targetId) { return studio_team_remove($targetId); }
    );
    if ($kind === 'team' && isset($teamActions[$action])) {
        studio_require_org_admin();
        $result = $teamActions[$action]();
        if (empty($result['ok'])) {
            library_deny(400, $result['error']);
        }
        studio_emit($result);
    }
    $platformUserActions = array('user_update' => 'update', 'user_reset' => 'reset', 'user_signout' => 'signout', 'user_delete' => 'remove');
    if ($kind === 'platform' && isset($platformUserActions[$action])) {
        studio_require_platform();
        $result = $teamActions[$platformUserActions[$action]]();
        if (empty($result['ok'])) {
            library_deny(400, $result['error']);
        }
        studio_emit($result);
    }
    if ($kind === 'platform' && $action === 'org_update') {
        studio_require_platform();
        $result = studio_update_org_profile($item, max(1, $targetId));
        if (empty($result['ok'])) {
            library_deny(400, $result['error']);
        }
        studio_emit($result);
    }
    $profileActions = array(
        'institution:update' => function () use ($item) { return studio_update_org_profile($item); },
        'institution:brand' => function () use ($item) { return studio_save_org_brand($item); },
        'institution:sender' => function () use ($item) { return studio_save_org_sender($item); },
        'institution:prefs' => function () use ($item) { return studio_save_org_prefs($item); },
        'account:update' => function () use ($item) { return studio_update_account($item); },
        'account:complete_reset' => function () use ($item) { return studio_complete_password_reset($item); },
        'platform:org_brand' => function () use ($item, $targetId) { return studio_save_org_brand($item, max(1, $targetId)); },
        'platform:org_sender' => function () use ($item, $targetId) { return studio_save_org_sender($item, max(1, $targetId)); },
        'platform:relay' => function () use ($item) { return studio_save_relay_sender($item); }
    );
    if (isset($profileActions[$kind . ':' . $action])) {
        if ($kind === 'platform') {
            studio_require_platform();
        }
        $result = $profileActions[$kind . ':' . $action]();
        if (empty($result['ok'])) {
            library_deny(400, $result['error']);
        }
        studio_emit($result);
    }
    if ($kind === 'orgs' && $action === 'exit') {
        $result = studio_switch_org(studio_home_org());
        if (empty($result['ok'])) {
            library_deny(400, $result['error']);
        }
        studio_emit($result);
    }
    if ($kind === 'billing' && $action === 'checkout') {
        $result = function_exists('studio_payment_start')
            ? studio_payment_start(
                isset($item['plan']) ? $item['plan'] : '',
                isset($item['provider']) ? $item['provider'] : '',
                isset($item['note']) ? $item['note'] : ''
            )
            : array('ok' => false, 'error' => 'Payments are not available.');
        if (empty($result['ok'])) {
            library_deny(400, isset($result['error']) ? $result['error'] : 'Could not open the payment page.');
        }
        studio_emit($result);
    }
    if ($kind === 'billing' && ($action === 'renew' || $action === 'request')) {
        $result = studio_request_plan(
            isset($item['plan']) ? $item['plan'] : '',
            isset($item['note']) ? $item['note'] : '',
            $item
        );
        if (empty($result['ok'])) {
            library_deny(400, $result['error']);
        }
        studio_emit($result);
    }
    if ($kind === 'billing' && $action === 'cancel_request') {
        studio_emit(studio_cancel_plan_request());
    }
    $platformActions = array(
        'plan_decide' => function () use ($targetId, $body) {
            return studio_decide_plan_request($targetId, isset($body['decision']) && $body['decision'] === 'approve' ? 'approve' : 'decline');
        },
        'org_term' => function () use ($targetId, $body) {
            return studio_admin_set_term($targetId, isset($body['plan']) ? (string) $body['plan'] : '', isset($body['term']) ? (string) $body['term'] : 'year');
        },
        'user_create' => function () use ($item) { return studio_platform_create_user($item); },
        'user_extend' => function () use ($targetId, $item) { return studio_platform_set_user_expiry($targetId, $item); },
        'notice' => function () use ($body) {
            return studio_set_notice(isset($body['message']) ? $body['message'] : '', isset($body['tone']) ? (string) $body['tone'] : 'info');
        },
        'gateways' => function () use ($item) {
            return function_exists('studio_payment_save')
                ? studio_payment_save($item)
                : array('ok' => false, 'error' => 'Payments are not available.');
        }
    );
    if ($kind === 'platform' && isset($platformActions[$action])) {
        studio_require_platform();
        $result = $platformActions[$action]();
        if (empty($result['ok'])) {
            library_deny(400, $result['error']);
        }
        studio_emit($result);
    }
    library_deny(400, 'Unknown save action.');
    return true;
}

function studio_click_destination($encoded) {
    $raw = (string) $encoded;
    $url = base64_decode(strtr($raw, '-_', '+/'), true);
    if (!is_string($url) || !preg_match('#^https?://#i', $url)) {
        return '';
    }
    return $url;
}

function studio_wrap_href($url, $token) {
    $token = preg_replace('/[^a-zA-Z0-9_-]/', '', (string) $token);
    $base = function_exists('studio_track_url') ? studio_track_url(true) : '';
    if ($base === '' || $token === '' || !preg_match('#^https?://#i', (string) $url)) {
        return $url;
    }
    $sep = strpos($base, '?') !== false ? '&' : '?';
    $packed = rtrim(strtr(base64_encode($url), '+/', '-_'), '=');
    return $base . $sep . 'go=1&t=' . rawurlencode($token) . '&u=' . rawurlencode($packed);
}

function studio_flyer_dir($orgId) {
    $dir = __DIR__ . '/assets/flyers/' . (int) $orgId;
    if (!is_dir($dir)) {
        mkdir($dir, 0755, true);
    }
    return $dir;
}

function studio_store_flyer($name, $mime, $binary) {
    $allowed = array(
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/gif' => 'gif',
        'image/webp' => 'webp'
    );
    $mime = strtolower(trim((string) $mime));
    if (!isset($allowed[$mime])) {
        $mime = 'image/jpeg';
    }
    if (!is_string($binary) || $binary === '' || strlen($binary) > 1500000) {
        throw new RuntimeException('Each flyer must be an image under 1.5 MB.');
    }
    $id = bin2hex(random_bytes(8));
    $ext = $allowed[$mime];
    $path = studio_flyer_dir(studio_org_id()) . '/' . $id . '.' . $ext;
    file_put_contents($path, $binary);
    return array('id' => $id, 'ext' => $ext, 'mime' => $mime, 'name' => studio_text($name, 180));
}

function studio_flyer_file($id) {
    $id = preg_replace('/[^a-zA-Z0-9]/', '', (string) $id);
    if ($id === '') {
        return '';
    }
    $dir = studio_flyer_dir(studio_org_id());
    foreach (array('jpg', 'png', 'gif', 'webp') as $ext) {
        $path = $dir . '/' . $id . '.' . $ext;
        if (is_file($path)) {
            return $path;
        }
    }
    return '';
}

/*
 * Institution profile: who mail comes from, how it is delivered, and the brand shown in it.
 * Stored server-side in organizations.profile_json so one institution's browser can never
 * write another institution's sender details.
 */

function studio_clean_email_or_blank($value) {
    $email = strtolower(trim((string) $value));
    return filter_var($email, FILTER_VALIDATE_EMAIL) ? $email : '';
}

/**
 * Free / consumer mailbox hosts (Gmail, Yahoo, Outlook.com, …).
 * Valid as Sent-from when the institution connects that mailbox over SMTP.
 * Not valid for Domain DNS auth — nobody can publish SPF/DKIM on these hosts.
 */
function studio_public_mailbox_domains() {
    return array(
        'gmail.com', 'googlemail.com',
        'yahoo.com', 'yahoo.co.uk', 'yahoo.fr', 'ymail.com',
        'outlook.com', 'hotmail.com', 'hotmail.co.uk', 'live.com', 'msn.com',
        'icloud.com', 'me.com', 'mac.com',
        'aol.com', 'proton.me', 'protonmail.com', 'pm.me',
        'mail.com', 'gmx.com', 'gmx.net', 'zoho.com',
        'yandex.com', 'yandex.ru', 'qq.com', '163.com', '126.com'
    );
}

function studio_email_domain($email) {
    $email = studio_clean_email_or_blank($email);
    if ($email === '' || strpos($email, '@') === false) {
        return '';
    }
    return strtolower(substr(strrchr($email, '@'), 1));
}

function studio_is_public_mailbox_domain($domain) {
    $domain = strtolower(trim((string) $domain));
    $domain = preg_replace('/^www\./', '', $domain);
    if ($domain === '') {
        return false;
    }
    $list = studio_public_mailbox_domains();
    if (in_array($domain, $list, true)) {
        return true;
    }
    foreach ($list as $blocked) {
        if (strlen($domain) > strlen($blocked) && substr($domain, -strlen($blocked) - 1) === '.' . $blocked) {
            return true;
        }
    }
    return false;
}

function studio_email_is_public_mailbox($email) {
    $domain = studio_email_domain($email);
    return $domain !== '' && studio_is_public_mailbox_domain($domain);
}

function studio_org_owner_email($orgId) {
    $id = (int) $orgId;
    $stmt = db()->prepare(
        "SELECT email FROM users WHERE organization_id = ? AND status = 'active' AND role IN ('owner', 'platform', 'admin')
         ORDER BY FIELD(role, 'owner', 'platform', 'admin'), id ASC LIMIT 1"
    );
    $stmt->bind_param('i', $id);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    return $row ? (string) $row['email'] : '';
}

/** The verified address the shared relay sends from on behalf of institutions. */
function studio_relay_sender() {
    $from = studio_clean_email_or_blank(db_meta_get('relay_from_email'));
    $fromName = trim((string) db_meta_get('relay_from_name'));
    if ($from === '') {
        $platform = studio_org_json_for(1, 'profile_json');
        $from = studio_clean_email_or_blank(isset($platform['fromEmail']) ? $platform['fromEmail'] : '');
        if ($fromName === '' && !empty($platform['fromName'])) {
            $fromName = trim((string) $platform['fromName']);
        }
    }
    if ($from === '') {
        $from = 'events@techhubafrica.org';
    }
    if ($fromName === '') {
        $ps = function_exists('studio_platform_settings') ? studio_platform_settings() : array();
        $fromName = !empty($ps['name']) ? (string) $ps['name'] : 'Tech Hub Africa';
    }
    $noreply = studio_clean_email_or_blank(db_meta_get('relay_noreply_email'));
    if ($noreply === '') {
        $noreply = 'noreply@' . substr(strrchr($from, '@'), 1);
    }
    return array('fromEmail' => $from, 'fromName' => $fromName, 'noreplyEmail' => $noreply);
}

function studio_platform_relay_ready() {
    static $ready = null;
    if ($ready !== null) {
        return $ready;
    }
    if (!function_exists('brevo_platform_config') && is_file(__DIR__ . '/mailer.php')) {
        require_once __DIR__ . '/mailer.php';
    }
    try {
        $ready = function_exists('brevo_platform_config') && brevo_smtp_ready(brevo_platform_config());
    } catch (Throwable $err) {
        $ready = false;
    }
    return $ready;
}

function studio_org_logo_display_path($orgId) {
    return studio_upload_dir('logos') . '/org-' . (int) $orgId . '.png';
}

function studio_org_logo_public($orgId, $raw) {
    $orgId = (int) $orgId;
    $file = studio_org_logo_display_path($orgId);
    if (is_file($file)) {
        $version = !empty($raw['logoVersion']) ? (int) $raw['logoVersion'] : (int) filemtime($file);
        return 'assets/logos/org-' . $orgId . '.png?v=' . $version;
    }
    if ($orgId <= 1 && empty($raw['logoRemoved']) && is_file(__DIR__ . '/assets/tha-logo.png')) {
        return 'assets/tha-logo.png';
    }
    return '';
}

function studio_org_profile($orgId = 0, $fresh = false) {
    static $cache = array();
    $orgId = (int) $orgId > 0 ? (int) $orgId : studio_org_id();
    if (!$fresh && isset($cache[$orgId])) {
        return $cache[$orgId];
    }
    $stmt = db()->prepare('SELECT name, profile_json, smtp_json FROM organizations WHERE id = ?');
    $stmt->bind_param('i', $orgId);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    $raw = $row && $row['profile_json'] ? json_decode((string) $row['profile_json'], true) : array();
    $raw = is_array($raw) ? $raw : array();
    $smtp = $row && $row['smtp_json'] ? json_decode((string) $row['smtp_json'], true) : array();
    $smtp = is_array($smtp) ? $smtp : array();
    $orgName = $row ? (string) $row['name'] : 'Campaign Studio';

    $ownReady = !empty($smtp['username']) && !empty($smtp['password']) && !empty($smtp['host']);
    if ($orgId <= 1) {
        $mode = 'platform';
        $relayAllowed = true;
    } else {
        /* Strict email isolation: user institutions never inherit or use the Platform Admin's SMTP. */
        $mode = 'own';
        $relayAllowed = false;
    }
    $relay = studio_relay_sender();
    $fromName = $orgId > 1
        ? $orgName
        : trim((string) (isset($raw['fromName']) ? $raw['fromName'] : ''));
    if ($fromName === '') {
        $fromName = $orgName;
    }
    $fromEmail = studio_clean_email_or_blank(isset($raw['fromEmail']) ? $raw['fromEmail'] : '');
    $replyTo = studio_clean_email_or_blank(isset($raw['replyTo']) ? $raw['replyTo'] : '');
    if ($replyTo === '') {
        $replyTo = $fromEmail !== '' ? $fromEmail : studio_org_owner_email($orgId);
    }
    $noreply = studio_clean_email_or_blank(isset($raw['noreplyEmail']) ? $raw['noreplyEmail'] : '');

    if ($mode === 'own') {
        $smtpLogin = studio_clean_email_or_blank(isset($smtp['username']) ? $smtp['username'] : '');
        $effectiveFrom = $fromEmail !== '' ? $fromEmail : $smtpLogin;
        $effectiveNoreply = $noreply !== '' ? $noreply : $effectiveFrom;
        $ready = $ownReady && $effectiveFrom !== '';
        $problem = !$ownReady
            ? 'Your institution mail server is not connected yet. Open Settings → Email & sending to configure your own SMTP server.'
            : ($effectiveFrom === '' ? 'Add your Sent-from email address in Settings → Email & sending.' : '');
    } else {
        $effectiveFrom = $fromEmail !== '' ? $fromEmail : $relay['fromEmail'];
        $effectiveNoreply = $noreply !== '' ? $noreply : $relay['noreplyEmail'];
        $ready = studio_platform_relay_ready();
        $problem = $ready ? '' : 'The platform mail relay is not configured. Add the SMTP login and key in Platform Settings → Email & Contact.';
    }

    $senderEmails = studio_clean_sender_emails(
        isset($raw['senderEmails']) ? $raw['senderEmails'] : array(),
        $effectiveFrom,
        $fromEmail
    );

    $profile = array(
        'organizationId' => $orgId,
        'organizationName' => $orgName,
        'fromName' => $fromName,
        'fromEmail' => $fromEmail,
        'senderEmails' => $senderEmails,
        'replyTo' => $replyTo,
        'noreplyEmail' => $noreply,
        'deliveryMode' => $mode,
        'relayAllowed' => $relayAllowed,
        'ownReady' => $ownReady,
        'effectiveFrom' => $effectiveFrom,
        'effectiveNoreply' => $effectiveNoreply,
        'ready' => $ready,
        'problem' => $problem,
        'website' => isset($raw['website']) ? (string) $raw['website'] : '',
        'contactEmail' => isset($raw['contactEmail']) ? (string) $raw['contactEmail'] : '',
        'phone' => isset($raw['phone']) ? (string) $raw['phone'] : '',
        'brandColor' => isset($raw['brandColor']) ? (string) $raw['brandColor'] : '',
        'tagline' => isset($raw['tagline']) ? (string) $raw['tagline'] : '',
        'logoUrl' => studio_org_logo_public($orgId, $raw)
    );
    $cache[$orgId] = $profile;
    return $profile;
}

function studio_clean_sender_emails($list, $primary = '', $secondary = '') {
    $out = array();
    $add = function ($val) use (&$out) {
        $email = studio_clean_email_or_blank($val);
        if ($email !== '' && !in_array($email, $out, true) && count($out) < 30) {
            $out[] = $email;
        }
    };
    $add($primary);
    $add($secondary);
    if (is_string($list)) {
        $list = preg_split('/[\s,;]+/', $list);
    }
    if (is_array($list)) {
        foreach ($list as $entry) {
            $add($entry);
        }
    }
    return $out;
}

function studio_public_sender($profile) {
    return array(
        'fromName' => $profile['fromName'],
        'fromEmail' => $profile['fromEmail'],
        'senderEmails' => isset($profile['senderEmails']) && is_array($profile['senderEmails']) ? $profile['senderEmails'] : array(),
        'replyTo' => $profile['replyTo'],
        'noreplyEmail' => $profile['noreplyEmail'],
        'deliveryMode' => $profile['deliveryMode'],
        'relayAllowed' => $profile['relayAllowed'],
        'ownReady' => $profile['ownReady'],
        'effectiveFrom' => $profile['effectiveFrom'],
        'effectiveNoreply' => $profile['effectiveNoreply'],
        'ready' => $profile['ready'],
        'problem' => $profile['problem']
    );
}

function studio_public_brand($profile) {
    return array(
        'logoUrl' => $profile['logoUrl'],
        'website' => $profile['website'],
        'contactEmail' => $profile['contactEmail'],
        'phone' => $profile['phone'],
        'brandColor' => $profile['brandColor'],
        'tagline' => $profile['tagline']
    );
}

function studio_org_prefs_schema() {
    return array(
        'signature' => array('type' => 'text', 'max' => 600, 'default' => ''),
        'brandSecondary' => array('type' => 'text', 'max' => 7, 'default' => '#028043'),
        'brandFont' => array('type' => 'enum', 'values' => array('Inter', 'Outfit', 'Georgia', 'system'), 'default' => 'Inter'),
        'footerText' => array('type' => 'text', 'max' => 240, 'default' => ''),
        'socialTwitter' => array('type' => 'text', 'max' => 120, 'default' => ''),
        'socialLinkedin' => array('type' => 'text', 'max' => 120, 'default' => ''),
        'openTracking' => array('type' => 'bool', 'default' => true),
        'clickTracking' => array('type' => 'bool', 'default' => true),
        'replyTracking' => array('type' => 'bool', 'default' => true),
        'deliveryTracking' => array('type' => 'bool', 'default' => true),
        'campaignApproval' => array('type' => 'bool', 'default' => false),
        'internalMail' => array('type' => 'bool', 'default' => true),
        'externalMail' => array('type' => 'bool', 'default' => true),
        'notifyCampaignDone' => array('type' => 'bool', 'default' => true),
        'notifyCampaignFail' => array('type' => 'bool', 'default' => true),
        'notifyBounces' => array('type' => 'bool', 'default' => true),
        'notifyReplies' => array('type' => 'bool', 'default' => true),
        'notifySupport' => array('type' => 'bool', 'default' => true),
        'notifyBilling' => array('type' => 'bool', 'default' => true),
        'notifySecurity' => array('type' => 'bool', 'default' => true),
        'notifyTeam' => array('type' => 'bool', 'default' => true),
        'reportPeriod' => array('type' => 'enum', 'values' => array('7d', '30d', '90d'), 'default' => '30d'),
        'scheduledReports' => array('type' => 'bool', 'default' => false),
        'reportEmail' => array('type' => 'email', 'default' => ''),
        'dataRetentionDays' => array('type' => 'int', 'min' => 30, 'max' => 2555, 'default' => 365),
        'duplicateHandling' => array('type' => 'enum', 'values' => array('skip', 'update'), 'default' => 'skip'),
        'employeeIdField' => array('type' => 'bool', 'default' => true)
    );
}

function studio_org_prefs_defaults() {
    $defaults = array();
    foreach (studio_org_prefs_schema() as $key => $spec) {
        $defaults[$key] = array_key_exists('default', $spec) ? $spec['default'] : '';
    }
    return $defaults;
}

function studio_org_prefs($orgId = 0) {
    $orgId = (int) $orgId > 0 ? (int) $orgId : studio_org_id();
    $raw = studio_org_json_for($orgId, 'profile_json');
    $prefs = isset($raw['prefs']) && is_array($raw['prefs']) ? $raw['prefs'] : array();
    return array_merge(studio_org_prefs_defaults(), $prefs);
}

function studio_save_org_prefs($item, $orgId = 0) {
    $target = studio_profile_target((int) $orgId);
    if (!empty($target['error'])) {
        return array('ok' => false, 'error' => $target['error']);
    }
    $orgId = $target['id'];
    $raw = studio_org_json_for($orgId, 'profile_json');
    $next = studio_org_prefs($orgId);
    if (!is_array($item)) {
        $item = array();
    }
    foreach (studio_org_prefs_schema() as $key => $spec) {
        if (!array_key_exists($key, $item)) {
            continue;
        }
        $type = isset($spec['type']) ? $spec['type'] : 'text';
        $value = $item[$key];
        if ($type === 'bool') {
            $next[$key] = !empty($value) && $value !== '0' && $value !== 'false';
        } elseif ($type === 'int') {
            $min = isset($spec['min']) ? (int) $spec['min'] : 0;
            $max = isset($spec['max']) ? (int) $spec['max'] : 100000;
            $next[$key] = max($min, min($max, (int) $value));
        } elseif ($type === 'enum') {
            $values = isset($spec['values']) ? $spec['values'] : array();
            if (in_array($value, $values, true)) {
                $next[$key] = $value;
            }
        } elseif ($type === 'email') {
            $email = strtolower(trim((string) $value));
            $next[$key] = filter_var($email, FILTER_VALIDATE_EMAIL) ? $email : '';
        } else {
            $next[$key] = studio_text($value, isset($spec['max']) ? (int) $spec['max'] : 200);
        }
    }
    $raw['prefs'] = $next;
    studio_save_org_json_for($orgId, 'profile_json', $raw);
    studio_audit('institution.prefs', 'Updated organization settings');
    return array('ok' => true, 'prefs' => $next);
}

function studio_profile_target($orgId) {
    $platform = studio_actor_role() === 'platform';
    if ($orgId > 0 && !$platform) {
        return array('error' => 'Only a platform admin can edit another institution.');
    }
    if ($orgId <= 0) {
        if (!studio_is_org_admin()) {
            return array('error' => 'Only an institution admin can change these details.');
        }
        $orgId = studio_org_id();
    }
    if ($orgId <= 1 && !$platform) {
        return array('error' => 'Only a platform admin can change the platform workspace.');
    }
    if (!studio_public_org($orgId)) {
        return array('error' => 'That institution was not found.');
    }
    return array('id' => (int) $orgId);
}

function studio_decode_image_data_url($value, $maxBytes) {
    $data = trim((string) $value);
    if (!preg_match('/^data:image\/(png|jpe?g|gif|webp);base64,(.+)$/is', $data, $match)) {
        return array('error' => 'Upload a PNG, JPG, GIF, or WebP image.');
    }
    $binary = base64_decode($match[2], true);
    if (!is_string($binary) || $binary === '') {
        return array('error' => 'That image could not be read.');
    }
    if (strlen($binary) > $maxBytes) {
        return array('error' => 'That image is larger than ' . round($maxBytes / 1048576, 1) . ' MB.');
    }
    $info = @getimagesizefromstring($binary);
    if (!$info || empty($info[0]) || empty($info[1])) {
        return array('error' => 'That file is not an image.');
    }
    return array('binary' => $binary);
}

/** Writes a resized PNG for the app and a flattened JPEG for email clients. */
function studio_write_image_variants($binary, $pngPath, $jpgPath, $maxSide) {
    if (!function_exists('imagecreatefromstring')) {
        return @file_put_contents($pngPath, $binary) !== false;
    }
    $image = @imagecreatefromstring($binary);
    if (!$image) {
        return false;
    }
    $width = imagesx($image);
    $height = imagesy($image);
    $scale = min(1, $maxSide / max($width, $height));
    $w = max(1, (int) round($width * $scale));
    $h = max(1, (int) round($height * $scale));
    $png = imagecreatetruecolor($w, $h);
    imagealphablending($png, false);
    imagesavealpha($png, true);
    imagefilledrectangle($png, 0, 0, $w, $h, imagecolorallocatealpha($png, 0, 0, 0, 127));
    imagecopyresampled($png, $image, 0, 0, 0, 0, $w, $h, $width, $height);
    $ok = @imagepng($png, $pngPath, 6);
    if ($ok && $jpgPath !== '') {
        $jpg = imagecreatetruecolor($w, $h);
        imagefilledrectangle($jpg, 0, 0, $w, $h, imagecolorallocate($jpg, 255, 255, 255));
        imagecopyresampled($jpg, $image, 0, 0, 0, 0, $w, $h, $width, $height);
        $ok = @imagejpeg($jpg, $jpgPath, 88);
        imagedestroy($jpg);
    }
    imagedestroy($png);
    imagedestroy($image);
    return (bool) $ok;
}

function studio_store_org_logo($orgId, $binary) {
    $png = studio_org_logo_display_path($orgId);
    $jpg = studio_org_logo_path($orgId);
    if (!is_writable(dirname($png))) {
        return array('error' => 'The server cannot save logos. Make the assets/logos folder writable.');
    }
    if (!studio_write_image_variants($binary, $png, $jpg, 480)) {
        return array('error' => 'That logo could not be processed. Try a PNG or JPG.');
    }
    return array('ok' => true);
}

function studio_remove_org_logo($orgId) {
    foreach (array(studio_org_logo_display_path($orgId), studio_org_logo_path($orgId)) as $path) {
        if (is_file($path)) {
            @unlink($path);
        }
    }
}

function studio_clean_website($value) {
    $url = trim((string) $value);
    if ($url === '') {
        return '';
    }
    if (!preg_match('#^https?://#i', $url)) {
        $url = 'https://' . $url;
    }
    return filter_var($url, FILTER_VALIDATE_URL) && strlen($url) <= 300 ? $url : null;
}

function studio_save_org_brand($item, $orgId = 0) {
    $target = studio_profile_target((int) $orgId);
    if (!empty($target['error'])) {
        return array('ok' => false, 'error' => $target['error']);
    }
    $orgId = $target['id'];
    $raw = studio_org_json_for($orgId, 'profile_json');
    if (array_key_exists('website', $item)) {
        $website = studio_clean_website($item['website']);
        if ($website === null) {
            return array('ok' => false, 'error' => 'Enter a website such as https://example.org.');
        }
        $raw['website'] = $website;
    }
    if (array_key_exists('contactEmail', $item)) {
        $contact = trim((string) $item['contactEmail']);
        if ($contact !== '' && studio_clean_email_or_blank($contact) === '') {
            return array('ok' => false, 'error' => 'Enter a valid contact email.');
        }
        $raw['contactEmail'] = studio_clean_email_or_blank($contact);
    }
    if (array_key_exists('phone', $item)) {
        $raw['phone'] = studio_text(preg_replace('/[^0-9+()\-.\s]/', '', (string) $item['phone']), 40);
    }
    if (array_key_exists('tagline', $item)) {
        $raw['tagline'] = studio_text($item['tagline'], 160);
    }
    if (array_key_exists('brandColor', $item)) {
        $color = trim((string) $item['brandColor']);
        $raw['brandColor'] = preg_match('/^#[0-9a-fA-F]{6}$/', $color) ? strtolower($color) : '';
    }
    if (!empty($item['removeLogo'])) {
        studio_remove_org_logo($orgId);
        unset($raw['logoVersion']);
        $raw['logoRemoved'] = true;
    } elseif (!empty($item['logoDataUrl'])) {
        $image = studio_decode_image_data_url($item['logoDataUrl'], 3 * 1048576);
        if (!empty($image['error'])) {
            return array('ok' => false, 'error' => $image['error']);
        }
        $stored = studio_store_org_logo($orgId, $image['binary']);
        if (!empty($stored['error'])) {
            return array('ok' => false, 'error' => $stored['error']);
        }
        $raw['logoVersion'] = db_now();
        unset($raw['logoRemoved']);
    }
    studio_save_org_json_for($orgId, 'profile_json', $raw);
    studio_audit('institution.brand', 'Updated brand details');
    return array('ok' => true, 'brand' => studio_public_brand(studio_org_profile($orgId, true)));
}

function studio_save_org_sender($item, $orgId = 0) {
    $target = studio_profile_target((int) $orgId);
    if (!empty($target['error'])) {
        return array('ok' => false, 'error' => $target['error']);
    }
    $orgId = $target['id'];
    $raw = studio_org_json_for($orgId, 'profile_json');
    if (array_key_exists('fromName', $item)) {
        $name = studio_text(str_replace(array('"', '<', '>'), '', (string) $item['fromName']), 120);
        if ($name === '') {
            return array('ok' => false, 'error' => 'Add the sender name people will see in their inbox.');
        }
        $raw['fromName'] = $name;
    }
    foreach (array('fromEmail' => 'From address', 'replyTo' => 'Reply-To address', 'noreplyEmail' => 'no-reply address') as $key => $label) {
        if (!array_key_exists($key, $item)) {
            continue;
        }
        $value = trim((string) $item[$key]);
        if ($value !== '' && studio_clean_email_or_blank($value) === '') {
            return array('ok' => false, 'error' => 'Enter a valid ' . $label . '.');
        }
        $raw[$key] = studio_clean_email_or_blank($value);
    }
    if (array_key_exists('primaryEmail', $item)) {
        $primary = studio_clean_email_or_blank($item['primaryEmail']);
        if ($primary === '') {
            return array('ok' => false, 'error' => 'Enter a valid primary sending email address.');
        }
        $raw['fromEmail'] = $primary;
    }
    if (array_key_exists('senderEmails', $item)) {
        $incoming = is_array($item['senderEmails']) ? $item['senderEmails'] : preg_split('/[\s,;]+/', (string) $item['senderEmails']);
        $cleanList = array();
        foreach ($incoming as $candidate) {
            $trimmed = trim((string) $candidate);
            if ($trimmed === '') {
                continue;
            }
            $valid = studio_clean_email_or_blank($trimmed);
            if ($valid === '') {
                return array('ok' => false, 'error' => 'Invalid email address: ' . $trimmed);
            }
            if (!in_array($valid, $cleanList, true) && count($cleanList) < 30) {
                $cleanList[] = $valid;
            }
        }
        if ($cleanList && empty($raw['fromEmail'])) {
            $raw['fromEmail'] = $cleanList[0];
        } elseif (!empty($raw['fromEmail']) && !in_array($raw['fromEmail'], $cleanList, true)) {
            if ($cleanList) {
                /* User removed old primary; promote first remaining configured email */
                $raw['fromEmail'] = $cleanList[0];
            } else {
                $cleanList[] = $raw['fromEmail'];
            }
        }
        $raw['senderEmails'] = $cleanList;
    } elseif (!empty($raw['fromEmail'])) {
        $existing = isset($raw['senderEmails']) && is_array($raw['senderEmails']) ? $raw['senderEmails'] : array();
        $raw['senderEmails'] = studio_clean_sender_emails($existing, $raw['fromEmail']);
    }
    if ($orgId > 1) {
        $smtp = studio_org_json_for($orgId, 'smtp_json');
        $ownFrom = !empty($raw['fromEmail'])
            ? $raw['fromEmail']
            : studio_clean_email_or_blank(isset($smtp['username']) ? $smtp['username'] : '');
        if ($ownFrom === '') {
            return array('ok' => false, 'error' => 'Add the Sent-from email address your mail server is allowed to send as — a Gmail address or one on your organization’s domain.');
        }
        $raw['fromEmail'] = $ownFrom;
        $raw['senderEmails'] = studio_clean_sender_emails(
            isset($raw['senderEmails']) && is_array($raw['senderEmails']) ? $raw['senderEmails'] : array(),
            $ownFrom
        );
        $raw['deliveryMode'] = 'own';
        $raw['relayAllowed'] = false;
    }
    studio_save_org_json_for($orgId, 'profile_json', $raw);
    studio_audit('institution.sender', 'Updated sender identity');
    return array('ok' => true, 'sender' => studio_public_sender(studio_org_profile($orgId, true)));
}

function studio_slugify_portal_part($value, $maxLen = 22) {
    $s = strtolower(trim((string) $value));
    $s = preg_replace('/[^a-z0-9]+/', '-', $s);
    $s = trim((string) $s, '-');
    if (strlen($s) > $maxLen) {
        $s = rtrim(substr($s, 0, $maxLen), '-');
    }
    return $s;
}

function studio_portal_code_for($email, $displayName = '', $orgName = '', $isPlatform = false) {
    $norm = strtolower(trim((string) $email));
    $tag = substr(hash('sha256', 'tha-crm:' . $norm), 0, 6);
    $personSlug = studio_slugify_portal_part($displayName, 20);
    $localPart = studio_slugify_portal_part(strstr($norm, '@', true) ?: $norm, 16);
    if ($isPlatform) {
        $base = $personSlug !== '' ? $personSlug : ($localPart !== '' ? $localPart : 'admin');
        return 'platform-' . $base . '-' . $tag;
    }
    $orgSlug = studio_slugify_portal_part($orgName, 20);
    if ($orgSlug !== '' && $personSlug !== '') {
        if (strpos($personSlug, $orgSlug) !== false) {
            return $personSlug . '-' . $tag;
        }
        return $orgSlug . '-' . $personSlug . '-' . $tag;
    }
    if ($orgSlug !== '') {
        return $orgSlug . '-' . ($localPart !== '' ? $localPart : 'member') . '-' . $tag;
    }
    $fallback = $personSlug !== '' ? $personSlug : ($localPart !== '' ? $localPart : 'user');
    return $fallback . '-' . $tag;
}

function studio_ensure_user_portal_code($user) {
    if (!is_array($user) || empty($user['id'])) {
        return '';
    }
    $existing = isset($user['portal_code']) ? trim((string) $user['portal_code']) : '';
    if ($existing !== '') {
        return $existing;
    }
    $uid = (int) $user['id'];
    $email = isset($user['email']) ? (string) $user['email'] : '';
    $name = isset($user['display_name']) ? (string) $user['display_name'] : '';
    $isPlatform = isset($user['role']) && (string) $user['role'] === 'platform';
    $orgName = '';
    if (!$isPlatform && !empty($user['organization_id'])) {
        $org = studio_public_org((int) $user['organization_id']);
        $orgName = $org ? (string) $org['name'] : '';
    }
    $code = studio_portal_code_for($email, $name, $orgName, $isPlatform);
    $candidate = $code;
    $n = 2;
    while (true) {
        $chk = db()->prepare('SELECT id FROM users WHERE portal_code = ? AND id <> ? LIMIT 1');
        $chk->bind_param('si', $candidate, $uid);
        $chk->execute();
        if (!$chk->get_result()->fetch_assoc()) {
            break;
        }
        $candidate = $code . '-' . $n;
        $n += 1;
    }
    $upd = db()->prepare('UPDATE users SET portal_code = ? WHERE id = ?');
    $upd->bind_param('si', $candidate, $uid);
    $upd->execute();
    return $candidate;
}

function studio_backfill_portal_codes() {
    try {
        $res = db()->query("SELECT id, email, display_name, role, organization_id, portal_code FROM users WHERE portal_code = '' OR portal_code IS NULL");
        while ($res && ($row = $res->fetch_assoc())) {
            studio_ensure_user_portal_code($row);
        }
    } catch (Throwable $e) {
        /* Ignore on first boot before users table exists. */
    }
}

function studio_find_portal_profile($rawCode) {
    $code = strtolower(trim(preg_replace('/[^A-Za-z0-9_-]/', '', (string) $rawCode)));
    if ($code === '') {
        return null;
    }
    studio_backfill_portal_codes();
    $stmt = db()->prepare(
        'SELECT u.id, u.email, u.display_name, u.role, u.organization_id, u.status, u.portal_code, u.avatar_url,
                u.is_test_account, u.expires_at,
                o.name AS org_name, o.slug AS org_slug, o.status AS org_status
         FROM users u
         LEFT JOIN organizations o ON o.id = u.organization_id
         WHERE LOWER(u.portal_code) = ?
         LIMIT 1'
    );
    $stmt->bind_param('s', $code);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if ($row) {
        $isPlatform = (string) $row['role'] === 'platform';
        $roleNames = array('platform' => 'Platform Administrator', 'owner' => 'Institution Owner', 'admin' => 'Institution Admin', 'member' => 'Team Member');
        $expired = studio_enforce_user_expiry($row);
        return array(
            'code' => (string) $row['portal_code'],
            'isPlatform' => $isPlatform,
            'isOrgPortal' => false,
            'boundUserId' => (int) $row['id'],
            'boundOrgId' => (int) $row['organization_id'],
            'displayName' => trim((string) $row['display_name']) !== '' ? (string) $row['display_name'] : (string) $row['email'],
            'emailHint' => (string) $row['email'],
            'roleLabel' => isset($roleNames[(string) $row['role']]) ? $roleNames[(string) $row['role']] : 'Member',
            'orgName' => $isPlatform ? 'Campaign Studio Platform' : (string) $row['org_name'],
            'isTestAccount' => !empty($row['is_test_account']),
            'expiresAt' => !empty($row['expires_at']) ? (int) $row['expires_at'] : null,
            'expired' => $expired,
            'blocked' => $expired || (string) $row['status'] === 'disabled' || (!$isPlatform && (string) $row['org_status'] === 'suspended')
        );
    }

    $orgStmt = db()->prepare('SELECT id, name, slug, status FROM organizations WHERE LOWER(slug) = ? AND id > 1 LIMIT 1');
    $orgStmt->bind_param('s', $code);
    $orgStmt->execute();
    $org = $orgStmt->get_result()->fetch_assoc();
    if ($org) {
        return array(
            'code' => (string) $org['slug'],
            'isPlatform' => false,
            'isOrgPortal' => true,
            'boundUserId' => 0,
            'boundOrgId' => (int) $org['id'],
            'displayName' => (string) $org['name'],
            'emailHint' => '',
            'roleLabel' => 'Institution Portal',
            'orgName' => (string) $org['name'],
            'blocked' => (string) $org['status'] === 'suspended'
        );
    }
    return null;
}

/**
 * Enforces strict unique portal link isolation (matching Succession policy):
 * - A personal unique link (/portal/<user-code>) can ONLY sign in that exact user account.
 * - An organisation unique link (/portal/<org-slug>) can ONLY sign in members of that exact organisation.
 * - Platform administrators must sign in via the Platform Admin portal or their own platform portal link.
 */
function studio_validate_portal_binding($rawPortalCode, $user) {
    $code = strtolower(trim(preg_replace('/[^A-Za-z0-9_-]/', '', (string) $rawPortalCode)));
    if ($code === '') {
        return array('ok' => true);
    }
    $profile = studio_find_portal_profile($code);
    if (!$profile) {
        return array(
            'ok' => false,
            'error' => 'This portal sign-in link is invalid or no longer active. Please use your own unique link or the main login page.'
        );
    }
    $uid = isset($user['id']) ? (int) $user['id'] : 0;
    $userOrg = isset($user['organization_id']) ? (int) $user['organization_id'] : 0;
    $isPlatformUser = isset($user['role']) && (string) $user['role'] === 'platform';

    if (!$profile['isOrgPortal']) {
        if ($profile['boundUserId'] !== $uid) {
            return array(
                'ok' => false,
                'error' => "This unique sign-in link belongs to another account. You cannot access your dashboard through someone else's link — please sign in using your own unique portal link or the main login page."
            );
        }
        return array('ok' => true);
    }

    if ($isPlatformUser) {
        return array(
            'ok' => false,
            'error' => 'This portal link belongs exclusively to ' . $profile['orgName'] . '. Platform administrators must sign in via the Platform Admin portal.'
        );
    }
    if ($userOrg !== (int) $profile['boundOrgId']) {
        return array(
            'ok' => false,
            'error' => 'This sign-in link belongs exclusively to ' . $profile['orgName'] . '. Your account is not linked to this institution — please use your own unique portal link.'
        );
    }
    return array('ok' => true);
}

function studio_save_relay_sender($item) {
    studio_require_platform();
    $from = trim((string) (isset($item['fromEmail']) ? $item['fromEmail'] : ''));
    $noreply = trim((string) (isset($item['noreplyEmail']) ? $item['noreplyEmail'] : ''));
    $fromName = isset($item['fromName']) ? studio_text($item['fromName'], 120) : '';
    if ($from !== '' && studio_clean_email_or_blank($from) === '') {
        return array('ok' => false, 'error' => 'Enter a valid relay From address.');
    }
    if ($noreply !== '' && studio_clean_email_or_blank($noreply) === '') {
        return array('ok' => false, 'error' => 'Enter a valid no-reply address.');
    }
    db_meta_set('relay_from_email', studio_clean_email_or_blank($from));
    db_meta_set('relay_noreply_email', studio_clean_email_or_blank($noreply));
    if (array_key_exists('fromName', $item)) {
        db_meta_set('relay_from_name', $fromName);
    }
    studio_audit('platform.relay', 'Relay sender ' . ($from !== '' ? $from : 'reset'));
    return array('ok' => true, 'relay' => studio_relay_sender());
}

function studio_builtin_portraits() {
    return array(
        'assets/portraits/selorm.jpg',
        'assets/portraits/ama.jpg',
        'assets/portraits/kwame.jpg',
        'assets/portraits/akosua.jpg',
        'assets/portraits/kofi.jpg',
        'assets/portraits/abena.jpg',
        'assets/portraits/yaw.jpg',
        'assets/portraits/efua.jpg',
        'assets/portraits/nana.jpg',
        'assets/portraits/adwoa.jpg',
        'assets/portraits/kojo.jpg',
        'assets/portraits/esi.jpg',
        'assets/portraits/yaa.jpg',
        'assets/portraits/james.jpg',
        'assets/portraits/amina.jpg',
        'assets/portraits/peter.jpg',
        'assets/portraits/fatuma.jpg'
    );
}

function studio_default_avatar_for($seed, $name = '') {
    $list = studio_builtin_portraits();
    $lowerName = strtolower(trim((string) $name));
    if ($lowerName !== '') {
        foreach ($list as $path) {
            $slug = basename($path, '.jpg');
            if (strpos($lowerName, $slug) !== false) {
                return $path;
            }
        }
    }
    $key = strtolower(trim((string) ($seed !== '' ? $seed : $name)));
    if ($key === '') {
        return $list[0];
    }
    $hash = sprintf('%u', crc32($key));
    return $list[((int) $hash) % count($list)];
}

function studio_update_account($item) {
    $uid = studio_actor_id();
    $me = $uid > 0 ? studio_find_user_by_email_id($uid) : null;
    if (!$me) {
        return array('ok' => false, 'error' => 'Sign in again to update your profile.');
    }
    $name = array_key_exists('name', $item) ? studio_text($item['name'], 160) : (string) $me['display_name'];
    $locale = isset($item['locale']) && in_array($item['locale'], array('en', 'fr', 'es', 'pt', 'ar'), true) ? $item['locale'] : (string) $me['locale'];
    $avatar = isset($me['avatar_url']) ? (string) $me['avatar_url'] : '';
    if (!empty($item['removeAvatar'])) {
        if ($avatar !== '' && strpos($avatar, 'assets/avatars/') === 0) {
            @unlink(__DIR__ . '/' . preg_replace('/\?.*$/', '', $avatar));
        }
        $avatar = '';
    } elseif (!empty($item['avatarPreset'])) {
        $preset = trim((string) $item['avatarPreset']);
        if (!in_array($preset, studio_builtin_portraits(), true)) {
            return array('ok' => false, 'error' => 'Choose one of the built-in AI portraits.');
        }
        if ($avatar !== '' && strpos($avatar, 'assets/avatars/') === 0) {
            @unlink(__DIR__ . '/' . preg_replace('/\?.*$/', '', $avatar));
        }
        $avatar = $preset;
    } elseif (!empty($item['avatarDataUrl'])) {
        $image = studio_decode_image_data_url($item['avatarDataUrl'], 2 * 1048576);
        if (!empty($image['error'])) {
            return array('ok' => false, 'error' => $image['error']);
        }
        $dir = studio_upload_dir('avatars');
        if (!is_writable($dir)) {
            return array('ok' => false, 'error' => 'The server cannot save pictures. Make the assets/avatars folder writable.');
        }
        $file = 'u-' . $uid . '.png';
        if (!studio_write_image_variants($image['binary'], $dir . '/' . $file, '', 256)) {
            return array('ok' => false, 'error' => 'That picture could not be processed. Try a PNG or JPG.');
        }
        $avatar = 'assets/avatars/' . $file . '?v=' . db_now();
    }
    $now = db_now();
    $stmt = db()->prepare('UPDATE users SET display_name = ?, locale = ?, avatar_url = ?, updated_at = ? WHERE id = ?');
    $stmt->bind_param('sssii', $name, $locale, $avatar, $now, $uid);
    $stmt->execute();
    studio_audit('account.update', 'Updated own profile');
    $resolvedAvatar = $avatar !== '' ? $avatar : studio_default_avatar_for((string) $me['email'], $name);
    return array('ok' => true, 'user' => array('name' => $name, 'email' => (string) $me['email'], 'avatarUrl' => $resolvedAvatar, 'hasCustomAvatar' => $avatar !== '', 'locale' => $locale));
}

/**
 * One-time cleanup: move sender details and logos out of browser-synced settings into the
 * server-owned profile, and drop values that leaked from the platform workspace into others.
 */
function studio_migrate_tenant_profiles() {
    if (db_meta_get('tenant_profiles_v1') === '1') {
        return;
    }
    $platform = studio_org_json_for(1, 'settings_json');
    $platformFrom = strtolower(trim((string) (isset($platform['fromEmail']) ? $platform['fromEmail'] : '')));
    $platformLogo = isset($platform['logoDataUrl']) ? (string) $platform['logoDataUrl'] : '';
    $result = db()->query('SELECT id FROM organizations ORDER BY id ASC');
    while ($result && ($row = $result->fetch_assoc())) {
        $id = (int) $row['id'];
        $settings = studio_org_json_for($id, 'settings_json');
        $profile = studio_org_json_for($id, 'profile_json');
        $from = strtolower(trim((string) (isset($settings['fromEmail']) ? $settings['fromEmail'] : '')));
        $leaked = $id > 1 && $platformFrom !== '' && $from === $platformFrom;
        if (!$leaked) {
            if (!empty($settings['fromName']) && empty($profile['fromName']) && ($id <= 1 || $settings['fromName'] !== 'Tech Hub Africa')) {
                $profile['fromName'] = studio_text($settings['fromName'], 120);
            }
            if ($from !== '' && empty($profile['fromEmail'])) {
                $profile['fromEmail'] = studio_clean_email_or_blank($from);
            }
            if (!empty($settings['senderEmail']) && empty($profile['replyTo'])) {
                $profile['replyTo'] = studio_clean_email_or_blank($settings['senderEmail']);
            }
            $logo = isset($settings['logoDataUrl']) ? (string) $settings['logoDataUrl'] : '';
            if ($logo !== '' && ($id <= 1 || $logo !== $platformLogo)) {
                $image = studio_decode_image_data_url($logo, 3 * 1048576);
                if (empty($image['error']) && empty(studio_store_org_logo($id, $image['binary'])['error'])) {
                    $profile['logoVersion'] = db_now();
                }
            }
        }
        if ($leaked) {
            studio_remove_org_logo($id);
            $legacy = __DIR__ . '/assets/org-logo-email-' . $id . '.jpg';
            if (is_file($legacy)) {
                @unlink($legacy);
            }
        }
        foreach (array('fromName', 'fromEmail', 'senderEmail', 'noreplyEmail', 'logoUrl', 'logoDataUrl') as $key) {
            unset($settings[$key]);
        }
        studio_save_org_json_for($id, 'settings_json', $settings);
        studio_save_org_json_for($id, 'profile_json', $profile);
    }
    $scope = db_read_scope('config');
    if ($scope) {
        foreach (array('fromName', 'fromEmail', 'senderEmail', 'noreplyEmail', 'logoUrl', 'logoDataUrl') as $key) {
            unset($scope[$key]);
        }
        db_save_scope('config', $scope);
    }
    db_meta_set('tenant_profiles_v1', '1');
}
