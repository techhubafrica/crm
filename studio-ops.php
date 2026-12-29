<?php
/**
 * Extra Campaign Studio operations: platform control, departments, security, mail monitoring.
 */
if (isset($_SERVER['SCRIPT_FILENAME']) && realpath((string) $_SERVER['SCRIPT_FILENAME']) === realpath(__FILE__)) {
    http_response_code(403);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Forbidden';
    exit;
}

function studio_ensure_ops_schema() {
    $conn = db();
    $statements = array(
        'CREATE TABLE IF NOT EXISTS studio_plans (
            id VARCHAR(40) NOT NULL,
            name VARCHAR(80) NOT NULL,
            sends INT UNSIGNED NOT NULL DEFAULT 2000,
            amount_cents INT UNSIGNED NOT NULL DEFAULT 0,
            seats INT UNSIGNED NOT NULL DEFAULT 10,
            contacts_limit INT UNSIGNED NOT NULL DEFAULT 0,
            blurb VARCHAR(300) NOT NULL DEFAULT \'\',
            sort_order INT UNSIGNED NOT NULL DEFAULT 0,
            active TINYINT(1) NOT NULL DEFAULT 1,
            PRIMARY KEY (id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
        'CREATE TABLE IF NOT EXISTS org_units (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            organization_id INT UNSIGNED NOT NULL,
            name VARCHAR(120) NOT NULL,
            kind VARCHAR(24) NOT NULL DEFAULT \'department\',
            parent_id INT UNSIGNED NOT NULL DEFAULT 0,
            created_at BIGINT NOT NULL,
            updated_at BIGINT NOT NULL,
            PRIMARY KEY (id),
            KEY idx_unit_org (organization_id, kind)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
        'CREATE TABLE IF NOT EXISTS login_events (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            user_id INT UNSIGNED NOT NULL DEFAULT 0,
            email VARCHAR(190) NOT NULL DEFAULT \'\',
            organization_id INT UNSIGNED NOT NULL DEFAULT 0,
            outcome VARCHAR(20) NOT NULL DEFAULT \'failed\',
            ip VARCHAR(64) NOT NULL DEFAULT \'\',
            user_agent VARCHAR(240) NOT NULL DEFAULT \'\',
            created_at BIGINT NOT NULL,
            PRIMARY KEY (id),
            KEY idx_login_time (created_at),
            KEY idx_login_email (email, created_at),
            KEY idx_login_org (organization_id, created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
        'CREATE TABLE IF NOT EXISTS support_tickets (
            organization_id INT UNSIGNED NOT NULL,
            subject VARCHAR(200) NOT NULL DEFAULT \'\',
            category VARCHAR(40) NOT NULL DEFAULT \'general\',
            priority VARCHAR(16) NOT NULL DEFAULT \'normal\',
            status VARCHAR(16) NOT NULL DEFAULT \'open\',
            assigned_to INT UNSIGNED NOT NULL DEFAULT 0,
            internal_notes MEDIUMTEXT NULL,
            updated_at BIGINT NOT NULL,
            PRIMARY KEY (organization_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
        'CREATE TABLE IF NOT EXISTS global_suppressions (
            email VARCHAR(190) NOT NULL,
            reason VARCHAR(80) NOT NULL DEFAULT \'\',
            created_at BIGINT NOT NULL,
            PRIMARY KEY (email)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
        'CREATE TABLE IF NOT EXISTS sending_domains (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            organization_id INT UNSIGNED NOT NULL DEFAULT 0,
            domain VARCHAR(190) NOT NULL,
            spf TINYINT(1) NOT NULL DEFAULT 0,
            dkim TINYINT(1) NOT NULL DEFAULT 0,
            dmarc TINYINT(1) NOT NULL DEFAULT 0,
            notes VARCHAR(300) NOT NULL DEFAULT \'\',
            checked_at BIGINT NULL,
            created_at BIGINT NOT NULL,
            PRIMARY KEY (id),
            UNIQUE KEY uq_domain_org (organization_id, domain)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
        'CREATE TABLE IF NOT EXISTS studio_2fa_pending (
            token VARCHAR(80) NOT NULL,
            user_id INT UNSIGNED NOT NULL,
            created_at BIGINT NOT NULL,
            expires_at BIGINT NOT NULL,
            PRIMARY KEY (token)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
        'CREATE TABLE IF NOT EXISTS contact_messages (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            name VARCHAR(120) NOT NULL DEFAULT \'\',
            email VARCHAR(190) NOT NULL DEFAULT \'\',
            organization VARCHAR(160) NOT NULL DEFAULT \'\',
            subject VARCHAR(200) NOT NULL DEFAULT \'\',
            message TEXT NOT NULL,
            source_page VARCHAR(60) NOT NULL DEFAULT \'home\',
            status VARCHAR(20) NOT NULL DEFAULT \'new\',
            delivered_to VARCHAR(190) NOT NULL DEFAULT \'\',
            email_sent TINYINT(1) NOT NULL DEFAULT 0,
            email_error VARCHAR(300) NOT NULL DEFAULT \'\',
            ip_address VARCHAR(64) NOT NULL DEFAULT \'\',
            created_at BIGINT NOT NULL,
            PRIMARY KEY (id),
            KEY idx_contact_msg_status (status, created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
        'CREATE TABLE IF NOT EXISTS support_access (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            organization_id INT UNSIGNED NOT NULL,
            requested_by INT UNSIGNED NOT NULL DEFAULT 0,
            decided_by INT UNSIGNED NOT NULL DEFAULT 0,
            reason VARCHAR(500) NOT NULL DEFAULT \'\',
            scopes VARCHAR(240) NOT NULL DEFAULT \'\',
            status VARCHAR(20) NOT NULL DEFAULT \'requested\',
            minutes INT UNSIGNED NOT NULL DEFAULT 30,
            started_at BIGINT NOT NULL DEFAULT 0,
            expires_at BIGINT NOT NULL DEFAULT 0,
            created_at BIGINT NOT NULL,
            updated_at BIGINT NOT NULL,
            PRIMARY KEY (id),
            KEY idx_access_org (organization_id, created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
        'CREATE TABLE IF NOT EXISTS studio_notifications (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            organization_id INT UNSIGNED NOT NULL,
            user_id INT UNSIGNED NOT NULL DEFAULT 0,
            kind VARCHAR(32) NOT NULL DEFAULT \'info\',
            title VARCHAR(160) NOT NULL,
            body VARCHAR(500) NOT NULL DEFAULT \'\',
            href VARCHAR(200) NOT NULL DEFAULT \'\',
            read_at BIGINT NULL,
            created_at BIGINT NOT NULL,
            PRIMARY KEY (id),
            KEY idx_note_org (organization_id, user_id, created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
        'CREATE TABLE IF NOT EXISTS product_releases (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            title VARCHAR(160) NOT NULL,
            summary VARCHAR(500) NOT NULL DEFAULT \'\',
            released_on VARCHAR(40) NOT NULL DEFAULT \'\',
            created_at BIGINT NOT NULL,
            PRIMARY KEY (id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
    );
    foreach ($statements as $sql) {
        $conn->query($sql);
    }

    studio_add_column('organizations', 'org_type', "VARCHAR(40) NOT NULL DEFAULT ''");
    studio_add_column('organizations', 'description', "VARCHAR(500) NOT NULL DEFAULT ''");
    studio_add_column('organizations', 'phone', "VARCHAR(40) NOT NULL DEFAULT ''");
    studio_add_column('organizations', 'website', "VARCHAR(300) NOT NULL DEFAULT ''");
    studio_add_column('users', 'department', "VARCHAR(120) NOT NULL DEFAULT ''");
    studio_add_column('users', 'job_title', "VARCHAR(120) NOT NULL DEFAULT ''");
    studio_add_column('users', 'totp_secret', "VARCHAR(64) NOT NULL DEFAULT ''");
    studio_add_column('users', 'totp_enabled', 'TINYINT(1) NOT NULL DEFAULT 0');
    studio_add_column('users', 'totp_enabled_at', 'BIGINT NULL');
    studio_add_column('users', 'totp_device', "VARCHAR(120) NOT NULL DEFAULT ''");
    studio_add_column('users', 'must_reset', 'TINYINT(1) NOT NULL DEFAULT 0');
    studio_add_column('users', 'is_test_account', 'TINYINT(1) NOT NULL DEFAULT 0');
    studio_add_column('users', 'expires_at', 'BIGINT NULL');
    studio_add_column('users', 'test_notes', "VARCHAR(300) NOT NULL DEFAULT ''");
    studio_add_column('studio_sessions', 'ip', "VARCHAR(64) NOT NULL DEFAULT ''");
    studio_add_column('studio_sessions', 'user_agent', "VARCHAR(240) NOT NULL DEFAULT ''");
    studio_add_column('studio_sessions', 'last_seen', 'BIGINT NULL');
    studio_add_column('platform_notices', 'title', "VARCHAR(120) NOT NULL DEFAULT ''");
    studio_add_column('platform_notices', 'kind', "VARCHAR(24) NOT NULL DEFAULT 'feature'");
    studio_add_column('platform_notices', 'target_plan', "VARCHAR(40) NOT NULL DEFAULT ''");
    studio_add_column('platform_notices', 'target_org_id', 'INT UNSIGNED NOT NULL DEFAULT 0');
    studio_add_column('platform_notices', 'scheduled_at', 'BIGINT NULL');
    studio_add_column('templates', 'category', "VARCHAR(40) NOT NULL DEFAULT 'announcement'");
    studio_add_column('templates', 'is_default', 'TINYINT(1) NOT NULL DEFAULT 0');
    studio_add_column('replies', 'starred', 'TINYINT(1) NOT NULL DEFAULT 0');
    studio_add_column('replies', 'archived', 'TINYINT(1) NOT NULL DEFAULT 0');
    studio_add_column('replies', 'labels', "VARCHAR(200) NOT NULL DEFAULT ''");
    studio_add_column('replies', 'assigned_to', 'INT UNSIGNED NOT NULL DEFAULT 0');
    studio_add_column('replies', 'notes', "VARCHAR(2000) NOT NULL DEFAULT ''");
    studio_add_column('replies', 'status', "VARCHAR(20) NOT NULL DEFAULT 'open'");
    studio_seed_plans();
    studio_seed_releases();
}

function studio_seed_plans() {
    $nowPlans = db()->query('SELECT COUNT(*) AS n FROM studio_plans');
    $row = $nowPlans ? $nowPlans->fetch_assoc() : null;
    if ($row && (int) $row['n'] > 0) {
        return;
    }
    $defaults = array(
        array('starter', 'Starter', 2000, 4900, 5, 2000, 'A single team finding its rhythm.', 1),
        array('institution', 'Institution', 8000, 12000, 15, 8000, 'Departments, events, and a shared audience.', 2),
        array('campus', 'Campus', 20000, 24000, 40, 20000, 'A whole campus or company sending through the year.', 3),
        array('global', 'Global', 100000, 96000, 100, 100000, 'Networks that write to people in many countries.', 4)
    );
    $stmt = db()->prepare(
        'INSERT INTO studio_plans (id, name, sends, amount_cents, seats, contacts_limit, blurb, sort_order, active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)'
    );
    foreach ($defaults as $plan) {
        $stmt->bind_param('ssiiiisi', $plan[0], $plan[1], $plan[2], $plan[3], $plan[4], $plan[5], $plan[6], $plan[7]);
        $stmt->execute();
    }
}

function studio_platform_settings_schema() {
    return array(
        'name' => array('type' => 'text', 'max' => 80, 'default' => 'Campaign Studio', 'empty' => 'Campaign Studio'),
        'description' => array('type' => 'text', 'max' => 400, 'default' => ''),
        'platformUrl' => array('type' => 'url', 'default' => ''),
        'logoUrl' => array('type' => 'url', 'default' => ''),
        'faviconUrl' => array('type' => 'url', 'default' => ''),
        'supportEmail' => array('type' => 'email', 'default' => 'events@techhubafrica.org', 'empty' => 'keep'),
        'contactEmail' => array('type' => 'email', 'default' => 'events@techhubafrica.org', 'empty' => 'keep'),
        'contactLocation' => array('type' => 'text', 'max' => 160, 'default' => 'Accra, Ghana'),
        'contactAutoReply' => array('type' => 'text', 'max' => 500, 'default' => ''),
        'publicContactEnabled' => array('type' => 'bool', 'default' => true),
        'supportPhone' => array('type' => 'text', 'max' => 40, 'default' => ''),
        'defaultLanguage' => array('type' => 'enum', 'values' => array('en', 'fr', 'es', 'pt', 'ar'), 'default' => 'en'),
        'defaultTimezone' => array('type' => 'text', 'max' => 64, 'default' => 'Africa/Accra', 'empty' => 'UTC'),
        'dateFormat' => array('type' => 'enum', 'values' => array('d M Y', 'Y-m-d', 'm/d/Y', 'd/m/Y'), 'default' => 'd M Y'),
        'timeFormat' => array('type' => 'enum', 'values' => array('H:i', 'h:i A'), 'default' => 'H:i'),
        'currency' => array('type' => 'enum', 'values' => array('USD', 'GHS', 'EUR', 'GBP', 'NGN', 'KES'), 'default' => 'USD'),
        'platformStatus' => array('type' => 'enum', 'values' => array('live', 'degraded', 'maintenance'), 'default' => 'live'),
        'maintenanceMode' => array('type' => 'bool', 'default' => false),
        'sessionDays' => array('type' => 'int', 'min' => 1, 'max' => 90, 'default' => 14),
        'lockoutAttempts' => array('type' => 'int', 'min' => 3, 'max' => 30, 'default' => 8),
        'lockoutMinutes' => array('type' => 'int', 'min' => 5, 'max' => 120, 'default' => 15),
        'passwordMinLength' => array('type' => 'int', 'min' => 8, 'max' => 64, 'default' => 8),
        'passwordRequireMixed' => array('type' => 'bool', 'default' => true),
        'passwordExpiryDays' => array('type' => 'int', 'min' => 0, 'max' => 365, 'default' => 0),
        'forceLogoutOnPasswordChange' => array('type' => 'bool', 'default' => true),
        'googleEnabled' => array('type' => 'bool', 'default' => true),
        'authPassword' => array('type' => 'bool', 'default' => true),
        'require2faPlatform' => array('type' => 'bool', 'default' => false),
        'require2faOrg' => array('type' => 'bool', 'default' => false),
        'securityNotifications' => array('type' => 'bool', 'default' => true),
        'suspiciousLoginDetection' => array('type' => 'bool', 'default' => true),
        'sessionDeviceTracking' => array('type' => 'bool', 'default' => true),
        'invitePlatformAdmins' => array('type' => 'bool', 'default' => true),
        'orgRegistration' => array('type' => 'enum', 'values' => array('invite', 'open', 'closed'), 'default' => 'invite'),
        'orgApproval' => array('type' => 'bool', 'default' => true),
        'orgVerification' => array('type' => 'bool', 'default' => false),
        'defaultOrgRole' => array('type' => 'enum', 'values' => array('member', 'admin', 'owner'), 'default' => 'member'),
        'orgTypes' => array('type' => 'text', 'max' => 240, 'default' => 'company, institution, campus, ngo, government, other'),
        'orgDeletion' => array('type' => 'enum', 'values' => array('soft', 'hard'), 'default' => 'soft'),
        'orgSuspension' => array('type' => 'enum', 'values' => array('immediate', 'grace'), 'default' => 'immediate'),
        'tenantIsolation' => array('type' => 'bool', 'default' => true),
        'trialDays' => array('type' => 'int', 'min' => 1, 'max' => 90, 'default' => 14),
        'trialSends' => array('type' => 'int', 'min' => 50, 'max' => 5000, 'default' => 500),
        'gracePeriodDays' => array('type' => 'int', 'min' => 0, 'max' => 60, 'default' => 7),
        'billingInterval' => array('type' => 'enum', 'values' => array('yearly', 'monthly'), 'default' => 'yearly'),
        'upgradeImmediate' => array('type' => 'bool', 'default' => true),
        'downgradeAtRenewal' => array('type' => 'bool', 'default' => true),
        'expireOnTermEnd' => array('type' => 'bool', 'default' => true),
        'sendingLimitPerMinute' => array('type' => 'int', 'min' => 0, 'max' => 10000, 'default' => 0),
        'maxRetries' => array('type' => 'int', 'min' => 0, 'max' => 10, 'default' => 3),
        'batchSize' => array('type' => 'int', 'min' => 1, 'max' => 500, 'default' => 50),
        'sendingIntervalMs' => array('type' => 'int', 'min' => 0, 'max' => 60000, 'default' => 0),
        'queueEnabled' => array('type' => 'bool', 'default' => true),
        'trackingEnabled' => array('type' => 'bool', 'default' => true),
        'openTracking' => array('type' => 'bool', 'default' => true),
        'clickTracking' => array('type' => 'bool', 'default' => true),
        'replyTracking' => array('type' => 'bool', 'default' => true),
        'bounceTracking' => array('type' => 'bool', 'default' => true),
        'unsubTracking' => array('type' => 'bool', 'default' => true),
        'sharedSendingDomain' => array('type' => 'text', 'max' => 120, 'default' => ''),
        'hardBounceSuppress' => array('type' => 'bool', 'default' => true),
        'softBounceThreshold' => array('type' => 'int', 'min' => 1, 'max' => 10, 'default' => 3),
        'spamComplaintSuppress' => array('type' => 'bool', 'default' => true),
        'unsubPolicy' => array('type' => 'enum', 'values' => array('one-click', 'link'), 'default' => 'one-click'),
        'notifyEmail' => array('type' => 'bool', 'default' => true),
        'notifyInApp' => array('type' => 'bool', 'default' => true),
        'notifySecurity' => array('type' => 'bool', 'default' => true),
        'notifySubscription' => array('type' => 'bool', 'default' => true),
        'notifyTrial' => array('type' => 'bool', 'default' => true),
        'notifyDelivery' => array('type' => 'bool', 'default' => true),
        'notifySupport' => array('type' => 'bool', 'default' => true),
        'supportChat' => array('type' => 'bool', 'default' => true),
        'supportHours' => array('type' => 'text', 'max' => 80, 'default' => '09:00–17:00 GMT'),
        'supportAutoReply' => array('type' => 'text', 'max' => 400, 'default' => ''),
        'analyticsEnabled' => array('type' => 'bool', 'default' => true),
        'conversionTracking' => array('type' => 'bool', 'default' => false),
        'dataRetentionDays' => array('type' => 'int', 'min' => 30, 'max' => 2555, 'default' => 365),
        'maxAttachmentMb' => array('type' => 'int', 'min' => 1, 'max' => 50, 'default' => 10),
        'maxStorageGb' => array('type' => 'int', 'min' => 1, 'max' => 500, 'default' => 5),
        'backupFrequency' => array('type' => 'enum', 'values' => array('daily', 'weekly', 'off'), 'default' => 'daily'),
        'deletedRetentionDays' => array('type' => 'int', 'min' => 1, 'max' => 365, 'default' => 30),
        'apiEnabled' => array('type' => 'bool', 'default' => false),
        'apiRateLimit' => array('type' => 'int', 'min' => 10, 'max' => 10000, 'default' => 60),
        'allowedOrigins' => array('type' => 'text', 'max' => 400, 'default' => ''),
        'errorMonitoring' => array('type' => 'bool', 'default' => true),
        'featureFlags' => array('type' => 'text', 'max' => 400, 'default' => '')
    );
}

function studio_platform_settings_defaults() {
    $defaults = array();
    foreach (studio_platform_settings_schema() as $key => $spec) {
        $defaults[$key] = array_key_exists('default', $spec) ? $spec['default'] : '';
    }
    return $defaults;
}

function studio_platform_settings() {
    $raw = function_exists('db_meta_get') ? db_meta_get('platform_settings') : '';
    $decoded = $raw !== '' ? json_decode($raw, true) : array();
    if (!is_array($decoded)) {
        $decoded = array();
    }
    return array_merge(studio_platform_settings_defaults(), $decoded);
}

function studio_save_platform_settings($item) {
    studio_require_platform();
    $current = studio_platform_settings();
    $next = $current;
    if (!is_array($item)) {
        $item = array();
    }
    foreach (studio_platform_settings_schema() as $key => $spec) {
        if (!array_key_exists($key, $item)) {
            continue;
        }
        $type = isset($spec['type']) ? $spec['type'] : 'text';
        $value = $item[$key];
        if ($type === 'bool') {
            $next[$key] = !empty($value) && $value !== '0' && $value !== 'false';
            continue;
        }
        if ($type === 'int') {
            $min = isset($spec['min']) ? (int) $spec['min'] : 0;
            $max = isset($spec['max']) ? (int) $spec['max'] : 100000;
            $next[$key] = max($min, min($max, (int) $value));
            continue;
        }
        if ($type === 'enum') {
            $values = isset($spec['values']) ? $spec['values'] : array();
            if (in_array($value, $values, true)) {
                $next[$key] = $value;
            }
            continue;
        }
        if ($type === 'email') {
            $email = strtolower(trim((string) $value));
            if (filter_var($email, FILTER_VALIDATE_EMAIL)) {
                $next[$key] = $email;
            } elseif (isset($spec['empty']) && $spec['empty'] === 'keep' && $email === '') {
                $next[$key] = $current[$key];
            }
            continue;
        }
        if ($type === 'url') {
            $url = trim((string) $value);
            if ($url === '') {
                $next[$key] = '';
            } elseif (filter_var($url, FILTER_VALIDATE_URL)) {
                $next[$key] = studio_text($url, 240);
            }
            continue;
        }
        $text = studio_text($value, isset($spec['max']) ? (int) $spec['max'] : 200);
        if ($text === '' && isset($spec['empty'])) {
            $text = $spec['empty'] === 'keep' ? $current[$key] : $spec['empty'];
        }
        $next[$key] = $text;
    }
    db_meta_set('platform_settings', json_encode($next));
    if (!empty($next['currency']) && function_exists('studio_payment_config') && function_exists('db_save_scope')) {
        $payCfg = studio_payment_config();
        if (($payCfg['currency'] ?? '') !== $next['currency']) {
            $payCfg['currency'] = $next['currency'];
            db_save_scope('payments', $payCfg);
        }
    }
    studio_audit('platform.settings', 'Platform settings updated');
    if (function_exists('studio_live_touch')) {
        studio_live_touch('admin', 0);
        studio_live_touch('notify', 0);
        studio_live_touch('workspace', 0);
    }
    return array('ok' => true, 'settings' => $next);
}

function studio_trial_days() {
    $settings = studio_platform_settings();
    return max(1, min(90, (int) $settings['trialDays']));
}

function studio_trial_sends() {
    $settings = studio_platform_settings();
    return max(50, min(5000, (int) $settings['trialSends']));
}

function studio_session_days() {
    $settings = studio_platform_settings();
    return max(1, min(90, (int) $settings['sessionDays']));
}

function studio_lockout_limit() {
    $settings = studio_platform_settings();
    return array(
        'attempts' => max(3, min(30, (int) $settings['lockoutAttempts'])),
        'minutes' => max(5, min(120, (int) $settings['lockoutMinutes']))
    );
}

function studio_plans_catalog() {
    studio_seed_plans();
    $result = db()->query('SELECT id, name, sends, amount_cents, seats, contacts_limit, blurb, sort_order, active FROM studio_plans ORDER BY sort_order ASC, name ASC');
    $list = array();
    while ($result && ($row = $result->fetch_assoc())) {
        if ((int) $row['active'] !== 1 && studio_actor_role() !== 'platform') {
            continue;
        }
        $list[] = array(
            'id' => (string) $row['id'],
            'name' => (string) $row['name'],
            'sends' => (int) $row['sends'],
            'amountCents' => (int) $row['amount_cents'],
            'seats' => (int) $row['seats'],
            'contactsLimit' => (int) $row['contacts_limit'],
            'blurb' => (string) $row['blurb'],
            'active' => (int) $row['active'] === 1
        );
    }
    return $list;
}

function studio_save_plan($item) {
    studio_require_platform();
    $id = strtolower(preg_replace('/[^a-z0-9-]/', '', (string) (isset($item['id']) ? $item['id'] : '')));
    if ($id === '') {
        $id = strtolower(preg_replace('/[^a-z0-9]+/', '-', studio_text(isset($item['name']) ? $item['name'] : '', 40)));
        $id = trim($id, '-');
    }
    if ($id === '') {
        return array('ok' => false, 'error' => 'The plan needs an id and a name.');
    }
    $name = studio_text(isset($item['name']) ? $item['name'] : '', 80);
    if ($name === '') {
        return array('ok' => false, 'error' => 'Name the plan.');
    }
    $sends = max(100, min(5000000, (int) (isset($item['sends']) ? $item['sends'] : 2000)));
    $amount = max(0, min(100000000, (int) (isset($item['amountCents']) ? $item['amountCents'] : 0)));
    $seats = max(1, min(100000, (int) (isset($item['seats']) ? $item['seats'] : 10)));
    $contacts = max(0, min(5000000, (int) (isset($item['contactsLimit']) ? $item['contactsLimit'] : 0)));
    $blurb = studio_text(isset($item['blurb']) ? $item['blurb'] : '', 300);
    $active = isset($item['active']) && $item['active'] === false ? 0 : 1;
    $sort = max(0, min(1000, (int) (isset($item['sortOrder']) ? $item['sortOrder'] : 10)));
    $stmt = db()->prepare(
        'INSERT INTO studio_plans (id, name, sends, amount_cents, seats, contacts_limit, blurb, sort_order, active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), sends = VALUES(sends), amount_cents = VALUES(amount_cents),
            seats = VALUES(seats), contacts_limit = VALUES(contacts_limit), blurb = VALUES(blurb),
            sort_order = VALUES(sort_order), active = VALUES(active)'
    );
    $stmt->bind_param('ssiiiisii', $id, $name, $sends, $amount, $seats, $contacts, $blurb, $sort, $active);
    $stmt->execute();
    studio_audit('plan.save', $name);
    return array('ok' => true, 'plans' => studio_plans_catalog());
}

function studio_collect_ids($item) {
    $raw = isset($item['ids']) && is_array($item['ids']) ? $item['ids'] : array();
    $ids = array();
    foreach ($raw as $id) {
        $n = (int) $id;
        if ($n > 0) {
            $ids[$n] = $n;
        }
    }
    return array_values($ids);
}

function studio_delete_batch($ids, $callback) {
    if (!$ids) {
        return array('ok' => false, 'error' => 'Choose at least one item.');
    }
    if (count($ids) > 50) {
        return array('ok' => false, 'error' => 'Delete up to 50 at a time.');
    }
    $deleted = 0;
    $failed = array();
    foreach ($ids as $id) {
        $result = call_user_func($callback, $id);
        if (empty($result['ok'])) {
            $failed[] = isset($result['error']) ? (string) $result['error'] : 'Could not delete.';
        } else {
            $deleted += 1;
        }
    }
    if ($deleted === 0) {
        return array('ok' => false, 'error' => $failed ? $failed[0] : 'Nothing was deleted.');
    }
    return array(
        'ok' => true,
        'deleted' => $deleted,
        'warning' => $failed ? implode(' ', array_unique($failed)) : ''
    );
}

function studio_plan_delete($id) {
    studio_require_platform();
    $id = strtolower(preg_replace('/[^a-z0-9-]/', '', (string) $id));
    if ($id === '' || in_array($id, array('starter', 'institution', 'campus', 'global', 'free'), true)) {
        return array('ok' => false, 'error' => 'Starter, Institution, Campus, Global, and Free stay on the platform.');
    }
    $stmt = db()->prepare('SELECT COUNT(*) AS n FROM organizations WHERE plan = ? OR requested_plan = ?');
    $stmt->bind_param('ss', $id, $id);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if ($row && (int) $row['n'] > 0) {
        return array('ok' => false, 'error' => 'Move institutions off this plan before deleting it.');
    }
    $del = db()->prepare('DELETE FROM studio_plans WHERE id = ?');
    $del->bind_param('s', $id);
    $del->execute();
    if ($del->affected_rows < 1) {
        return array('ok' => false, 'error' => 'That plan was not found.');
    }
    studio_audit('plan.delete', $id);
    return array('ok' => true);
}

function studio_plans_delete($ids) {
    $clean = array();
    foreach ((array) $ids as $id) {
        $id = strtolower(preg_replace('/[^a-z0-9-]/', '', (string) $id));
        if ($id !== '') {
            $clean[$id] = $id;
        }
    }
    $batch = studio_delete_batch(array_values($clean), 'studio_plan_delete');
    if (!empty($batch['ok'])) {
        $batch['plans'] = studio_plans_catalog();
    }
    return $batch;
}

function studio_client_ua() {
    $ua = isset($_SERVER['HTTP_USER_AGENT']) ? (string) $_SERVER['HTTP_USER_AGENT'] : '';
    $ua = preg_replace('/[\x00-\x1F\x7F]+/', '', $ua);
    return substr($ua, 0, 240);
}

function studio_record_login_event($email, $outcome, $userId = 0, $orgId = 0) {
    $email = strtolower(trim((string) $email));
    $outcome = substr(trim((string) $outcome), 0, 20);
    $ip = function_exists('studio_client_ip') ? studio_client_ip() : '';
    $ua = studio_client_ua();
    $now = db_now();
    $stmt = db()->prepare(
        'INSERT INTO login_events (user_id, email, organization_id, outcome, ip, user_agent, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->bind_param('isisssi', $userId, $email, $orgId, $outcome, $ip, $ua, $now);
    $stmt->execute();
    $cut = $now - (180 * 86400000);
    db()->query('DELETE FROM login_events WHERE created_at < ' . (int) $cut);
}

function studio_login_history($orgId = 0, $limit = 40) {
    $limit = max(1, min(200, (int) $limit));
    if (studio_actor_role() === 'platform' && $orgId <= 0) {
        $result = db()->query(
            'SELECT e.id, e.email, e.outcome, e.ip, e.created_at, o.name AS org_name
             FROM login_events e LEFT JOIN organizations o ON o.id = e.organization_id
             ORDER BY e.id DESC LIMIT ' . $limit
        );
    } else {
        $org = $orgId > 0 ? (int) $orgId : studio_org_id();
        $stmt = db()->prepare(
            'SELECT id, email, outcome, ip, created_at, \'\' AS org_name
             FROM login_events WHERE organization_id = ? ORDER BY id DESC LIMIT ' . $limit
        );
        $stmt->bind_param('i', $org);
        $stmt->execute();
        $result = $stmt->get_result();
    }
    $rows = array();
    while ($result && ($row = $result->fetch_assoc())) {
        $rows[] = array(
            'id' => (int) $row['id'],
            'email' => (string) $row['email'],
            'outcome' => (string) $row['outcome'],
            'ip' => (string) $row['ip'],
            'organization' => (string) $row['org_name'],
            'at' => (int) $row['created_at']
        );
    }
    return $rows;
}

function studio_suspicious_logins() {
    $since = db_now() - (24 * 60 * 60 * 1000);
    $result = db()->query(
        "SELECT email, ip, COUNT(*) AS n FROM login_events
         WHERE created_at >= {$since} AND outcome IN ('failed', 'blocked')
         GROUP BY email, ip HAVING n >= 4
         ORDER BY n DESC LIMIT 20"
    );
    $rows = array();
    while ($result && ($row = $result->fetch_assoc())) {
        $rows[] = array('email' => (string) $row['email'], 'ip' => (string) $row['ip'], 'count' => (int) $row['n']);
    }
    return $rows;
}

function studio_base32_decode($secret) {
    $alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    $secret = strtoupper(preg_replace('/[^A-Z2-7]/', '', (string) $secret));
    $bits = '';
    $len = strlen($secret);
    for ($i = 0; $i < $len; $i += 1) {
        $pos = strpos($alphabet, $secret[$i]);
        if ($pos === false) {
            continue;
        }
        $bits .= str_pad(decbin($pos), 5, '0', STR_PAD_LEFT);
    }
    $out = '';
    foreach (str_split($bits, 8) as $chunk) {
        if (strlen($chunk) === 8) {
            $out .= chr(bindec($chunk));
        }
    }
    return $out;
}

function studio_totp_secret() {
    $alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    $out = '';
    for ($i = 0; $i < 16; $i += 1) {
        $out .= $alphabet[random_int(0, 31)];
    }
    return $out;
}

function studio_totp_code($secret, $slice = null) {
    $slice = $slice === null ? (int) floor(time() / 30) : (int) $slice;
    $key = studio_base32_decode($secret);
    $bin = pack('N*', 0) . pack('N*', $slice);
    $hash = hash_hmac('sha1', $bin, $key, true);
    $offset = ord($hash[19]) & 0x0f;
    $value = ((ord($hash[$offset]) & 0x7f) << 24)
        | ((ord($hash[$offset + 1]) & 0xff) << 16)
        | ((ord($hash[$offset + 2]) & 0xff) << 8)
        | (ord($hash[$offset + 3]) & 0xff);
    return str_pad((string) ($value % 1000000), 6, '0', STR_PAD_LEFT);
}

function studio_totp_valid($secret, $code) {
    $code = preg_replace('/\s+/', '', (string) $code);
    if (!preg_match('/^\d{6}$/', $code) || $secret === '') {
        return false;
    }
    $now = (int) floor(time() / 30);
    for ($i = -1; $i <= 1; $i += 1) {
        if (hash_equals(studio_totp_code($secret, $now + $i), $code)) {
            return true;
        }
    }
    return false;
}

function studio_2fa_begin($userId) {
    studio_require_session();
    if ((int) $userId !== studio_actor_id() && studio_actor_role() !== 'platform') {
        return array('ok' => false, 'error' => 'You can only set up two-factor authentication for your own account.');
    }
    $secret = studio_totp_secret();
    $id = (int) $userId;
    $stmt = db()->prepare('UPDATE users SET totp_secret = ?, totp_enabled = 0 WHERE id = ?');
    $stmt->bind_param('si', $secret, $id);
    $stmt->execute();
    $user = studio_user_row($id);
    $email = $user ? (string) $user['email'] : 'user';
    $issuer = rawurlencode('Campaign Studio');
    $label = rawurlencode($email);
    return array(
        'ok' => true,
        'secret' => $secret,
        'otpauth' => "otpauth://totp/{$issuer}:{$label}?secret={$secret}&issuer={$issuer}&digits=6&period=30"
    );
}

function studio_device_label_from_ua($ua = '') {
    $ua = trim((string) $ua);
    if ($ua === '') {
        $ua = isset($_SERVER['HTTP_USER_AGENT']) ? (string) $_SERVER['HTTP_USER_AGENT'] : '';
    }
    if ($ua === '') {
        return 'Authenticator app';
    }

    $os = '';
    if (preg_match('/iPhone/i', $ua)) {
        $os = 'iPhone';
    } elseif (preg_match('/iPad/i', $ua)) {
        $os = 'iPad';
    } elseif (preg_match('/Android/i', $ua)) {
        if (preg_match('/Android[^;]*;\s*([^)]+)\)/', $ua, $match)) {
            $model = trim(preg_replace('/\s+Build.*$/i', '', $match[1]));
            $model = preg_replace('/^Linux\s+/i', '', $model);
            if ($model !== '' && !preg_match('/^(wv|Mobile|U)$/i', $model)) {
                $os = $model;
            }
        }
        if ($os === '') {
            $os = 'Android';
        }
    } elseif (preg_match('/Windows NT/i', $ua)) {
        $os = 'Windows';
    } elseif (preg_match('/Mac OS X/i', $ua)) {
        $os = 'Mac';
    } elseif (preg_match('/CrOS/i', $ua)) {
        $os = 'ChromeOS';
    } elseif (preg_match('/Linux/i', $ua)) {
        $os = 'Linux';
    }

    $browser = '';
    if (preg_match('/Edg\//i', $ua)) {
        $browser = 'Edge';
    } elseif (preg_match('/OPR\/|Opera/i', $ua)) {
        $browser = 'Opera';
    } elseif (preg_match('/Firefox\//i', $ua)) {
        $browser = 'Firefox';
    } elseif (preg_match('/Chrome\//i', $ua) && !preg_match('/Chromium/i', $ua)) {
        $browser = 'Chrome';
    } elseif (preg_match('/Safari\//i', $ua)) {
        $browser = 'Safari';
    }

    if ($os !== '' && preg_match('/^(iPhone|iPad|Android|.+)$/i', $os) && !preg_match('/^(Windows|Mac|Linux|ChromeOS)$/i', $os) && $os !== 'Android') {
        return studio_text($os, 80);
    }
    if ($browser !== '' && $os !== '') {
        return studio_text($browser . ' on ' . $os, 80);
    }
    if ($os !== '') {
        return studio_text($os, 80);
    }
    if ($browser !== '') {
        return studio_text($browser, 80);
    }
    return 'Authenticator app';
}

function studio_2fa_confirm($code, $deviceName = '') {
    studio_require_session();
    $id = studio_actor_id();
    $stmt = db()->prepare('SELECT totp_secret, totp_device FROM users WHERE id = ? LIMIT 1');
    $stmt->bind_param('i', $id);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if (!$row || !studio_totp_valid((string) $row['totp_secret'], $code)) {
        return array('ok' => false, 'error' => 'That authentication code is not valid.');
    }
    $on = 1;
    $now = db_now();
    $device = studio_text($deviceName, 80);
    if ($device === '') {
        $device = trim((string) $row['totp_device']);
    }
    if ($device === '') {
        $device = studio_device_label_from_ua();
    }
    $stmt = db()->prepare('UPDATE users SET totp_enabled = ?, totp_enabled_at = ?, totp_device = ? WHERE id = ?');
    $stmt->bind_param('iisi', $on, $now, $device, $id);
    $stmt->execute();
    studio_audit('security.2fa', 'Two-factor authentication enabled');
    return array(
        'ok' => true,
        'enabled' => true,
        'device' => $device,
        'enabledAt' => $now
    );
}

function studio_2fa_disable($code) {
    studio_require_session();
    $id = studio_actor_id();
    $stmt = db()->prepare('SELECT totp_secret, totp_enabled FROM users WHERE id = ? LIMIT 1');
    $stmt->bind_param('i', $id);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if ($row && (int) $row['totp_enabled'] === 1 && !studio_totp_valid((string) $row['totp_secret'], $code)) {
        return array('ok' => false, 'error' => 'Enter a valid authenticator code to turn 2FA off.');
    }
    $stmt = db()->prepare("UPDATE users SET totp_secret = '', totp_enabled = 0, totp_enabled_at = NULL, totp_device = '' WHERE id = ?");
    $stmt->bind_param('i', $id);
    $stmt->execute();
    studio_audit('security.2fa', 'Two-factor authentication turned off');
    return array('ok' => true, 'enabled' => false);
}

function studio_2fa_rename_device($name) {
    studio_require_session();
    $id = studio_actor_id();
    $stmt = db()->prepare('SELECT totp_enabled FROM users WHERE id = ? LIMIT 1');
    $stmt->bind_param('i', $id);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if (!$row || (int) $row['totp_enabled'] !== 1) {
        return array('ok' => false, 'error' => 'Turn on two-factor authentication before naming a device.');
    }
    $device = studio_text($name, 80);
    if ($device === '') {
        $device = 'Authenticator app';
    }
    $stmt = db()->prepare('UPDATE users SET totp_device = ? WHERE id = ?');
    $stmt->bind_param('si', $device, $id);
    $stmt->execute();
    return array('ok' => true, 'device' => $device);
}

function studio_2fa_issue($user) {
    $token = bin2hex(random_bytes(24));
    $now = db_now();
    $expires = $now + (5 * 60 * 1000);
    $userId = (int) $user['id'];
    $stmt = db()->prepare('INSERT INTO studio_2fa_pending (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)');
    $stmt->bind_param('siii', $token, $userId, $now, $expires);
    $stmt->execute();
    return $token;
}

function studio_2fa_consume($token, $code) {
    $token = preg_replace('/[^a-f0-9]/', '', (string) $token);
    if ($token === '') {
        return array('error' => 'The sign-in challenge expired. Sign in again.');
    }
    $now = db_now();
    $stmt = db()->prepare('SELECT user_id FROM studio_2fa_pending WHERE token = ? AND expires_at >= ? LIMIT 1');
    $stmt->bind_param('si', $token, $now);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    $drop = db()->prepare('DELETE FROM studio_2fa_pending WHERE token = ?');
    $drop->bind_param('s', $token);
    $drop->execute();
    if (!$row) {
        return array('error' => 'The sign-in challenge expired. Sign in again.');
    }
    $user = studio_user_row((int) $row['user_id']);
    if (!$user) {
        return array('error' => 'That account is no longer available.');
    }
    $full = studio_find_user_by_email((string) $user['email']);
    if (!$full) {
        return array('error' => 'That account is no longer available.');
    }
    $secretStmt = db()->prepare('SELECT totp_secret FROM users WHERE id = ? LIMIT 1');
    $uid = (int) $user['id'];
    $secretStmt->bind_param('i', $uid);
    $secretStmt->execute();
    $secretRow = $secretStmt->get_result()->fetch_assoc();
    if (!$secretRow || !studio_totp_valid((string) $secretRow['totp_secret'], $code)) {
        studio_record_login_event($user['email'], '2fa-failed', (int) $user['id'], (int) $user['organization_id']);
        return array('error' => 'That authentication code is not valid.');
    }
    return $full;
}

function studio_user_needs_2fa($user) {
    $settings = studio_platform_settings();
    $enabled = false;
    $stmt = db()->prepare('SELECT totp_enabled FROM users WHERE id = ? LIMIT 1');
    $id = (int) $user['id'];
    $stmt->bind_param('i', $id);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if ($row) {
        $enabled = (int) $row['totp_enabled'] === 1;
    }
    $role = (string) (isset($user['role']) ? $user['role'] : '');
    if ($enabled) {
        return true;
    }
    if ($role === 'platform' && !empty($settings['require2faPlatform'])) {
        return true;
    }
    if ($role !== 'platform' && !empty($settings['require2faOrg'])) {
        return true;
    }
    return false;
}

function studio_list_sessions($userId = 0) {
    studio_require_session();
    $userId = $userId > 0 && studio_actor_role() === 'platform' ? (int) $userId : studio_actor_id();
    $current = studio_request_token();
    $stmt = db()->prepare(
        'SELECT token, ip, user_agent, created_at, expires_at, last_seen FROM studio_sessions WHERE user_id = ? ORDER BY created_at DESC'
    );
    $stmt->bind_param('i', $userId);
    $stmt->execute();
    $result = $stmt->get_result();
    $rows = array();
    while ($row = $result->fetch_assoc()) {
        $rows[] = array(
            'id' => substr((string) $row['token'], 0, 8),
            'token' => (string) $row['token'],
            'ip' => (string) $row['ip'],
            'userAgent' => (string) $row['user_agent'],
            'createdAt' => (int) $row['created_at'],
            'expiresAt' => (int) $row['expires_at'],
            'lastSeen' => $row['last_seen'] !== null ? (int) $row['last_seen'] : (int) $row['created_at'],
            'current' => (string) $row['token'] === $current
        );
    }
    return $rows;
}

function studio_revoke_session($token, $all = false) {
    studio_require_session();
    $userId = studio_actor_id();
    if ($all) {
        $keep = studio_request_token();
        $stmt = db()->prepare('DELETE FROM studio_sessions WHERE user_id = ? AND token <> ?');
        $stmt->bind_param('is', $userId, $keep);
        $stmt->execute();
        studio_audit('security.sessions', 'Signed out other devices');
        return array('ok' => true);
    }
    $token = (string) $token;
    if ($token === studio_request_token()) {
        return array('ok' => false, 'error' => 'Use Sign out for this device.');
    }
    $stmt = db()->prepare('DELETE FROM studio_sessions WHERE token = ? AND user_id = ?');
    $stmt->bind_param('si', $token, $userId);
    $stmt->execute();
    studio_audit('security.sessions', 'Revoked a session');
    return array('ok' => true);
}

function studio_force_password_reset($userId) {
    studio_require_platform();
    $userId = (int) $userId;
    $user = studio_user_row($userId);
    if (!$user) {
        return array('ok' => false, 'error' => 'That user was not found.');
    }
    $on = 1;
    $stmt = db()->prepare('UPDATE users SET must_reset = ? WHERE id = ?');
    $stmt->bind_param('ii', $on, $userId);
    $stmt->execute();
    studio_end_user_sessions($userId, false);
    studio_audit('user.force_reset', (string) $user['email']);
    return array('ok' => true);
}

function studio_org_is_expired($org) {
    if (!is_array($org)) {
        return false;
    }
    if ((int) $org['id'] === 1) {
        return false;
    }
    $status = (string) $org['status'];
    if ($status !== 'active' && $status !== 'trialing') {
        return false;
    }
    if (empty($org['subscriptionEnds'])) {
        return false;
    }
    return (int) $org['subscriptionEnds'] < db_now();
}

function studio_ops_summary_extras($organizations) {
    $expired = 0;
    foreach ($organizations as $org) {
        if (studio_org_is_expired($org)) {
            $expired += 1;
        }
    }
    $complaints = 0;
    $result = db()->query("SELECT COUNT(*) AS n FROM contacts WHERE suppress_reason IN ('complaint', 'abuse', 'spam')");
    $row = $result ? $result->fetch_assoc() : null;
    if ($row) {
        $complaints = (int) $row['n'];
    }
    $pending = 0;
    $queue = db()->query("SELECT COUNT(*) AS n FROM campaign_recipients WHERE status = 'pending'");
    $qrow = $queue ? $queue->fetch_assoc() : null;
    if ($qrow) {
        $pending = (int) $qrow['n'];
    }
    $failed = 0;
    $fail = db()->query("SELECT COUNT(*) AS n FROM campaign_recipients WHERE status = 'failed'");
    $frow = $fail ? $fail->fetch_assoc() : null;
    if ($frow) {
        $failed = (int) $frow['n'];
    }
    $trials = 0;
    $converted = 0;
    $subs = db()->query('SELECT organization_id, status FROM subscriptions WHERE organization_id <> 1');
    $seen = array();
    while ($subs && ($row = $subs->fetch_assoc())) {
        $id = (int) $row['organization_id'];
        if (!isset($seen[$id])) {
            $seen[$id] = array('trial' => false, 'paid' => false);
        }
        if ($row['status'] === 'trialing') {
            $seen[$id]['trial'] = true;
        }
        if ($row['status'] === 'active') {
            $seen[$id]['paid'] = true;
        }
    }
    foreach ($seen as $flags) {
        if ($flags['trial']) {
            $trials += 1;
            if ($flags['paid']) {
                $converted += 1;
            }
        }
    }
    return array(
        'expired' => $expired,
        'complaints' => $complaints,
        'queuePending' => $pending,
        'failed' => $failed,
        'trialStarted' => $trials,
        'trialConverted' => $converted,
        'trialConversion' => $trials > 0 ? round(($converted / $trials) * 100, 1) : 0
    );
}

function studio_system_health() {
    $dbOk = true;
    try {
        db()->query('SELECT 1');
    } catch (Throwable $e) {
        $dbOk = false;
    }
    $relay = function_exists('studio_platform_relay_ready') ? studio_platform_relay_ready() : false;
    $settings = studio_platform_settings();
    $track = function_exists('studio_track_url') ? studio_track_url(true) : '';
    return array(
        'database' => $dbOk,
        'relay' => $relay,
        'tracking' => $track !== '',
        'maintenance' => !empty($settings['maintenanceMode']),
        'google' => function_exists('studio_google_client_id') && studio_google_client_id() !== '' && !empty($settings['googleEnabled'])
    );
}

function studio_queue_status() {
    $row = db()->query(
        "SELECT
            SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
            SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) AS failed,
            SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) AS sent
         FROM campaign_recipients"
    );
    $data = $row ? $row->fetch_assoc() : array();
    return array(
        'pending' => (int) (isset($data['pending']) ? $data['pending'] : 0),
        'failed' => (int) (isset($data['failed']) ? $data['failed'] : 0),
        'sent' => (int) (isset($data['sent']) ? $data['sent'] : 0)
    );
}

function studio_mail_monitor($limit = 40) {
    studio_require_platform();
    $limit = max(10, min(200, (int) $limit));
    $result = db()->query(
        "SELECT r.id, r.email, r.status, r.reason, r.bounce_type, r.bounce_reason, r.open_count, r.click_count,
                c.subject, c.organization_id, o.name AS org_name, c.created_at
         FROM campaign_recipients r
         INNER JOIN campaigns c ON c.id = r.campaign_id
         LEFT JOIN organizations o ON o.id = c.organization_id
         WHERE r.status IN ('failed', 'sent') OR r.bounce_type <> ''
         ORDER BY r.id DESC
         LIMIT {$limit}"
    );
    $rows = array();
    while ($result && ($row = $result->fetch_assoc())) {
        $rows[] = array(
            'id' => (int) $row['id'],
            'email' => (string) $row['email'],
            'status' => (string) $row['status'],
            'reason' => (string) $row['reason'],
            'bounceType' => (string) $row['bounce_type'],
            'bounceReason' => (string) $row['bounce_reason'],
            'opened' => (int) $row['open_count'] > 0,
            'clicked' => (int) $row['click_count'] > 0,
            'subject' => (string) $row['subject'],
            'organization' => (string) $row['org_name'],
            'at' => (int) $row['created_at']
        );
    }
    $failed = array();
    $bounced = array();
    foreach ($rows as $item) {
        if ($item['status'] === 'failed') {
            $failed[] = $item;
        }
        if ($item['bounceType'] !== '') {
            $bounced[] = $item;
        }
    }
    $volume = db()->query(
        "SELECT DATE_FORMAT(DATE_ADD('1970-01-01', INTERVAL FLOOR(c.created_at / 1000) SECOND), '%Y-%m-%d') AS d,
                COUNT(*) AS n
         FROM campaign_recipients r INNER JOIN campaigns c ON c.id = r.campaign_id
         WHERE r.status = 'sent' AND c.created_at >= " . (db_now() - (14 * 86400000)) . '
         GROUP BY d ORDER BY d ASC'
    );
    $days = array();
    while ($volume && ($row = $volume->fetch_assoc())) {
        $days[] = array('day' => (string) $row['d'], 'sent' => (int) $row['n']);
    }
    return array(
        'recent' => $rows,
        'failed' => $failed,
        'bounced' => $bounced,
        'volume' => $days,
        'queue' => studio_queue_status(),
        'health' => studio_system_health()
    );
}

function studio_retry_failed($recipientId) {
    studio_require_platform();
    $id = (int) $recipientId;
    $stmt = db()->prepare(
        'SELECT r.id, r.email, r.campaign_id, r.status, c.organization_id, c.subject, c.message, c.from_name, c.from_email, c.reply_to, c.payload
         FROM campaign_recipients r INNER JOIN campaigns c ON c.id = r.campaign_id
         WHERE r.id = ? LIMIT 1'
    );
    $stmt->bind_param('i', $id);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if (!$row) {
        return array('ok' => false, 'error' => 'That message was not found.');
    }
    if ((string) $row['status'] !== 'failed') {
        return array('ok' => false, 'error' => 'Only failed messages can be retried.');
    }
    if (!is_file(__DIR__ . '/mailer.php')) {
        return array('ok' => false, 'error' => 'The mailer is not available on this server.');
    }
    require_once __DIR__ . '/mailer.php';
    $old = studio_org_id();
    studio_set_org((int) $row['organization_id']);
    $payload = json_decode((string) $row['payload'], true);
    $mail = array(
        'to_email' => $row['email'],
        'to_name' => '',
        'from_email' => $row['from_email'],
        'from_name' => $row['from_name'],
        'reply_to' => $row['reply_to'],
        'subject' => $row['subject'],
        'message' => $row['message']
    );
    if (is_array($payload)) {
        foreach (array('message_html', 'openToken') as $key) {
            if (!empty($payload[$key])) {
                $mail[$key] = $payload[$key];
            }
        }
    }
    try {
        brevo_send_mail($mail);
        $now = db_now();
        $status = 'sent';
        $reason = '';
        $update = db()->prepare('UPDATE campaign_recipients SET status = ?, reason = ? WHERE id = ?');
        $update->bind_param('ssi', $status, $reason, $id);
        $update->execute();
        db()->query('UPDATE campaigns SET success_count = success_count + 1, failed_count = IF(failed_count > 0, failed_count - 1, 0), updated_at = ' . (int) $now . ' WHERE id = \'' . db()->real_escape_string($row['campaign_id']) . '\'');
        studio_audit('mail.retry', $row['email']);
        studio_set_org($old);
        return array('ok' => true);
    } catch (Throwable $err) {
        $reason = studio_text($err->getMessage(), 500);
        $update = db()->prepare('UPDATE campaign_recipients SET reason = ? WHERE id = ?');
        $update->bind_param('si', $reason, $id);
        $update->execute();
        studio_set_org($old);
        return array('ok' => false, 'error' => $reason);
    }
}

function studio_normalize_domain($domain) {
    $domain = strtolower(trim((string) $domain));
    $domain = preg_replace('/^https?:\/\//', '', $domain);
    $domain = preg_replace('/[\/:].*$/', '', $domain);
    $domain = preg_replace('/^www\./', '', $domain);
    return $domain;
}

function studio_dns_provider_catalog() {
    return array(
        'cloudflare' => array(
            'id' => 'cloudflare',
            'name' => 'Cloudflare',
            'color' => '#f6821f',
            'login' => 'https://dash.cloudflare.com/',
            'panel' => 'DNS → Records',
            'hostHint' => 'Use the short name only (@, _dmarc, mail._domainkey). Cloudflare already scopes the zone to your domain.',
            'openSteps' => array(
                'Sign in at dash.cloudflare.com and open the website for this domain.',
                'Go to DNS → Records.',
                'Use Add record for each row below. Proxy status can stay DNS only (grey cloud) for these TXT/CNAME auth records.'
            )
        ),
        'godaddy' => array(
            'id' => 'godaddy',
            'name' => 'GoDaddy',
            'color' => '#1bdbdb',
            'login' => 'https://dcc.godaddy.com/control/portfolio',
            'panel' => 'DNS Management',
            'hostHint' => 'For the root SPF record, leave Host as @. For DMARC use _dmarc. GoDaddy appends your domain automatically.',
            'openSteps' => array(
                'Sign in to GoDaddy and open My Products → Domains.',
                'Select the domain, then DNS or Manage DNS.',
                'Add each record with Add. Type TXT for SPF and DMARC; use the type your mail provider shows for DKIM.'
            )
        ),
        'namecheap' => array(
            'id' => 'namecheap',
            'name' => 'Namecheap',
            'color' => '#de3723',
            'login' => 'https://ap.www.namecheap.com/domains/list/',
            'panel' => 'Advanced DNS',
            'hostHint' => 'Host is @ for root SPF, _dmarc for DMARC, and mail._domainkey (or your mail provider’s host) for DKIM. Namecheap appends the domain.',
            'openSteps' => array(
                'Sign in to Namecheap → Domain List → Manage for this domain.',
                'Open the Advanced DNS tab.',
                'Under Host Records, add a new record for each row.'
            )
        ),
        'squarespace' => array(
            'id' => 'squarespace',
            'name' => 'Squarespace Domains',
            'color' => '#000000',
            'login' => 'https://account.squarespace.com/domains',
            'panel' => 'DNS Settings',
            'hostHint' => 'Use @ for the root, _dmarc for DMARC. Squarespace fills in the rest of the hostname.',
            'openSteps' => array(
                'Sign in to Squarespace and open Domains.',
                'Select the domain → DNS Settings.',
                'Add custom records matching each row below.'
            )
        ),
        'google' => array(
            'id' => 'google',
            'name' => 'Google Domains',
            'color' => '#4285f4',
            'login' => 'https://domains.google.com/',
            'panel' => 'DNS',
            'hostHint' => 'Host @ is the root. Use _dmarc and the DKIM selector host without repeating the domain.',
            'openSteps' => array(
                'Sign in to Google Domains (or the Squarespace Domains console if it migrated).',
                'Open the domain → DNS.',
                'Create custom records for SPF, DKIM, and DMARC.'
            )
        ),
        'aws' => array(
            'id' => 'aws',
            'name' => 'Amazon Route 53',
            'color' => '#ff9900',
            'login' => 'https://console.aws.amazon.com/route53/',
            'panel' => 'Hosted zones',
            'hostHint' => 'Record name can be blank for the apex SPF, _dmarc for DMARC, and the DKIM selector for DKIM.',
            'openSteps' => array(
                'Open the Route 53 console → Hosted zones.',
                'Select the hosted zone for this domain.',
                'Create record for each auth row (TXT / CNAME as shown).'
            )
        ),
        'azure' => array(
            'id' => 'azure',
            'name' => 'Azure DNS',
            'color' => '#0078d4',
            'login' => 'https://portal.azure.com/',
            'panel' => 'DNS zone → Recordsets',
            'hostHint' => 'Name @ is the zone apex. Use _dmarc and the DKIM host without the domain suffix.',
            'openSteps' => array(
                'Open Azure Portal → DNS zones → this domain.',
                'Add record set for each SPF, DKIM, and DMARC entry.'
            )
        ),
        'digitalocean' => array(
            'id' => 'digitalocean',
            'name' => 'DigitalOcean',
            'color' => '#0080ff',
            'login' => 'https://cloud.digitalocean.com/networking/domains',
            'panel' => 'Networking → Domains',
            'hostHint' => 'Hostname @ for root SPF, _dmarc for DMARC.',
            'openSteps' => array(
                'Open DigitalOcean → Networking → Domains.',
                'Select the domain and create each TXT/CNAME record.'
            )
        ),
        'hostinger' => array(
            'id' => 'hostinger',
            'name' => 'Hostinger',
            'color' => '#d76909',
            'login' => 'https://hpanel.hostinger.com/',
            'panel' => 'DNS / Name Servers',
            'hostHint' => 'Use @ for root SPF and _dmarc for DMARC in hPanel DNS.',
            'openSteps' => array(
                'Sign in to hPanel → Domains → the domain → DNS / Name Servers.',
                'Add DNS records matching each row below.'
            )
        ),
        'ovh' => array(
            'id' => 'ovh',
            'name' => 'OVHcloud',
            'color' => '#123f6d',
            'login' => 'https://www.ovh.com/manager/',
            'panel' => 'DNS zone',
            'hostHint' => 'Sub-domain field is blank for root SPF, _dmarc for DMARC.',
            'openSteps' => array(
                'Open the OVH manager → Web Cloud → Domain names.',
                'Select the domain → DNS zone, then add the records.'
            )
        ),
        'ionos' => array(
            'id' => 'ionos',
            'name' => 'IONOS',
            'color' => '#003d8f',
            'login' => 'https://my.ionos.com/',
            'panel' => 'DNS',
            'hostHint' => 'Host name @ for SPF, _dmarc for DMARC.',
            'openSteps' => array(
                'Sign in to IONOS → Domains & SSL → the domain → DNS.',
                'Add each TXT/CNAME record from the list.'
            )
        ),
        'bluehost' => array(
            'id' => 'bluehost',
            'name' => 'Bluehost',
            'color' => '#1c58c7',
            'login' => 'https://my.bluehost.com/',
            'panel' => 'Zone Editor / DNS',
            'hostHint' => 'Host @ for root SPF; _dmarc for DMARC.',
            'openSteps' => array(
                'Sign in to Bluehost → Domains → DNS or Zone Editor.',
                'Add the SPF, DKIM, and DMARC records.'
            )
        ),
        'siteground' => array(
            'id' => 'siteground',
            'name' => 'SiteGround',
            'color' => '#58ad46',
            'login' => 'https://my.siteground.com/',
            'panel' => 'Domain → DNS Zone Editor',
            'hostHint' => 'Name/host @ for SPF, _dmarc for DMARC.',
            'openSteps' => array(
                'Open Site Tools → Domain → DNS Zone Editor.',
                'Create each record from the list below.'
            )
        ),
        'porkbun' => array(
            'id' => 'porkbun',
            'name' => 'Porkbun',
            'color' => '#f53838',
            'login' => 'https://porkbun.com/account/domains',
            'panel' => 'DNS Records',
            'hostHint' => 'Leave host blank for apex SPF; use _dmarc for DMARC.',
            'openSteps' => array(
                'Sign in to Porkbun → Domain Management → Details → DNS.',
                'Add the records one by one.'
            )
        ),
        'namecom' => array(
            'id' => 'namecom',
            'name' => 'Name.com',
            'color' => '#1a73e8',
            'login' => 'https://www.name.com/account/domain',
            'panel' => 'DNS Records',
            'hostHint' => 'Host @ for SPF, _dmarc for DMARC.',
            'openSteps' => array(
                'Open Name.com → Domains → the domain → DNS Records.',
                'Add each SPF, DKIM, and DMARC entry.'
            )
        ),
        'networksolutions' => array(
            'id' => 'networksolutions',
            'name' => 'Network Solutions',
            'color' => '#0b5cab',
            'login' => 'https://www.networksolutions.com/manage-it/index.jsp',
            'panel' => 'Advanced Tools → Manage DNS',
            'hostHint' => 'Host @ for SPF; _dmarc for DMARC.',
            'openSteps' => array(
                'Sign in to Network Solutions and open DNS for the domain.',
                'Add the TXT/CNAME records from this page.'
            )
        ),
        'hover' => array(
            'id' => 'hover',
            'name' => 'Hover',
            'color' => '#3a86ff',
            'login' => 'https://www.hover.com/control_panel/domain',
            'panel' => 'DNS',
            'hostHint' => 'Hostname @ for SPF, _dmarc for DMARC.',
            'openSteps' => array(
                'Sign in to Hover → the domain → DNS.',
                'Add custom records for each row.'
            )
        ),
        'cpanel' => array(
            'id' => 'cpanel',
            'name' => 'cPanel / hosting DNS',
            'color' => '#ff6c2c',
            'login' => '',
            'panel' => 'Zone Editor',
            'hostHint' => 'Many cPanel Zone Editors want the short host (@, _dmarc, mail._domainkey).',
            'openSteps' => array(
                'Open your hosting control panel (cPanel, Plesk, or similar).',
                'Find Zone Editor, DNS Zone, or Advanced DNS.',
                'Add each record. If a full hostname is rejected, use the short host tip below.'
            )
        ),
        'unknown' => array(
            'id' => 'unknown',
            'name' => 'Your DNS host',
            'color' => '#d76909',
            'login' => '',
            'panel' => 'DNS management',
            'hostHint' => 'Most panels already scope records to your domain. Prefer short hosts (@, _dmarc, mail._domainkey) when the full name is rejected.',
            'openSteps' => array(
                'Sign in where this domain’s DNS is managed (registrar or host).',
                'Open the DNS zone or DNS management page.',
                'Add a record for each row below, then save the zone.'
            )
        )
    );
}

function studio_match_dns_provider($nameservers) {
    $joined = strtolower(implode(' ', $nameservers));
    $rules = array(
        'cloudflare' => array('cloudflare'),
        'godaddy' => array('domaincontrol.com', 'godaddy'),
        'namecheap' => array('registrar-servers.com', 'namecheap'),
        'squarespace' => array('squarespace'),
        'google' => array('googledomains.com', 'google.com'),
        'aws' => array('awsdns-', 'amazonaws.com'),
        'azure' => array('azure-dns', 'microsoftonline'),
        'digitalocean' => array('digitalocean'),
        'hostinger' => array('hostinger', 'dns-parking.com'),
        'ovh' => array('ovh.net', 'anycast.me'),
        'ionos' => array('ui-dns', '1and1', 'ionos'),
        'bluehost' => array('bluehost'),
        'siteground' => array('siteground'),
        'porkbun' => array('porkbun'),
        'namecom' => array('name.com'),
        'networksolutions' => array('worldnic.com'),
        'hover' => array('hover.com')
    );
    foreach ($rules as $id => $needles) {
        foreach ($needles as $needle) {
            if (strpos($joined, $needle) !== false) {
                return $id;
            }
        }
    }
    return 'unknown';
}

function studio_lookup_nameservers($domain) {
    $nameservers = array();
    if (!function_exists('dns_get_record')) {
        return $nameservers;
    }
    $parts = explode('.', $domain);
    $candidates = array();
    for ($i = 0; $i < count($parts) - 1; $i++) {
        $candidates[] = implode('.', array_slice($parts, $i));
    }
    foreach ($candidates as $candidate) {
        $rows = @dns_get_record($candidate, DNS_NS);
        if (!is_array($rows) || !count($rows)) {
            continue;
        }
        foreach ($rows as $row) {
            if (!empty($row['target'])) {
                $nameservers[] = strtolower(rtrim((string) $row['target'], '.'));
            }
        }
        if (count($nameservers)) {
            break;
        }
    }
    return array_values(array_unique($nameservers));
}

function studio_detect_dns_host($domain) {
    $domain = studio_normalize_domain($domain);
    if ($domain === '' || !preg_match('/^[a-z0-9.-]+\.[a-z]{2,}$/', $domain)) {
        return array('ok' => false, 'error' => 'Enter a domain such as example.org.');
    }
    $catalog = studio_dns_provider_catalog();
    $nameservers = studio_lookup_nameservers($domain);
    $providerId = 'unknown';
    $confidence = 'low';
    $warning = '';

    if (preg_match('/\.pages\.dev$/', $domain) || preg_match('/\.workers\.dev$/', $domain)) {
        $providerId = 'cloudflare';
        $confidence = 'high';
        $warning = 'This looks like a Cloudflare Pages/Workers hostname. You usually cannot publish custom SPF, DKIM, or DMARC on *.pages.dev. Use a domain you control, then point mail auth records there.';
    } elseif (preg_match('/\.github\.io$/', $domain)) {
        $providerId = 'unknown';
        $confidence = 'high';
        $warning = 'github.io hostnames are not meant for custom mail authentication. Use your own domain.';
    } elseif (count($nameservers)) {
        $providerId = studio_match_dns_provider($nameservers);
        $confidence = $providerId === 'unknown' ? 'medium' : 'high';
    } else {
        $warning = 'We could not read nameservers for this domain from this server. Follow the generic DNS steps, or pick your registrar if you know it.';
    }

    $provider = $catalog[$providerId];
    return array(
        'ok' => true,
        'domain' => $domain,
        'provider' => $provider,
        'providerId' => $providerId,
        'confidence' => $confidence,
        'nameservers' => $nameservers,
        'warning' => $warning
    );
}

function studio_domain_auth($domain) {
    $domain = studio_normalize_domain($domain);
    if ($domain === '' || !preg_match('/^[a-z0-9.-]+\.[a-z]{2,}$/', $domain)) {
        return array('ok' => false, 'error' => 'Enter a domain such as example.org.');
    }
    if (function_exists('studio_is_public_mailbox_domain') && studio_is_public_mailbox_domain($domain)) {
        return array(
            'ok' => false,
            'error' => 'You cannot publish DNS for ' . $domain . '. To send from a Gmail (or similar) address, connect that mailbox under Email & sending → Your own mail server. Domain auth is only for a domain your organization owns.'
        );
    }
    $spf = false;
    $dkim = false;
    $dmarc = false;
    $notes = array();
    if (function_exists('dns_get_record')) {
        $txt = @dns_get_record($domain, DNS_TXT);
        if (is_array($txt)) {
            foreach ($txt as $record) {
                $text = isset($record['txt']) ? (string) $record['txt'] : '';
                if (stripos($text, 'v=spf1') === 0) {
                    $spf = true;
                }
            }
        }
        $dmarcRows = @dns_get_record('_dmarc.' . $domain, DNS_TXT);
        if (is_array($dmarcRows)) {
            foreach ($dmarcRows as $record) {
                $text = isset($record['txt']) ? (string) $record['txt'] : '';
                if (stripos($text, 'v=DMARC1') === 0) {
                    $dmarc = true;
                }
            }
        }
        foreach (array('mail', 'default', 'google', 'selector1', 'selector2', 's1', 's2', 'k1', 'brevo1', 'brevo2') as $selector) {
            $dkimTxt = @dns_get_record($selector . '._domainkey.' . $domain, DNS_TXT);
            $dkimCname = @dns_get_record($selector . '._domainkey.' . $domain, DNS_CNAME);
            if ((is_array($dkimTxt) && count($dkimTxt)) || (is_array($dkimCname) && count($dkimCname))) {
                $dkim = true;
                break;
            }
        }
        if (!$dkim) {
            $anyKey = @dns_get_record('_domainkey.' . $domain, DNS_TXT);
            if (is_array($anyKey) && count($anyKey)) {
                $dkim = true;
            }
        }
    } else {
        $notes[] = 'DNS lookup is not available on this server.';
    }
    return array(
        'ok' => true,
        'domain' => $domain,
        'spf' => $spf,
        'dkim' => $dkim,
        'dmarc' => $dmarc,
        'notes' => implode(' ', $notes)
    );
}

function studio_save_domain($item) {
    studio_require_session();
    $domain = strtolower(trim((string) (isset($item['domain']) ? $item['domain'] : '')));
    $check = studio_domain_auth($domain);
    if (empty($check['ok'])) {
        return $check;
    }
    $orgId = studio_actor_role() === 'platform' && isset($item['organizationId'])
        ? (int) $item['organizationId']
        : studio_org_id();
    if (studio_actor_role() !== 'platform') {
        studio_require_org_admin();
        $orgId = studio_org_id();
    }
    $now = db_now();
    $spf = !empty($check['spf']) ? 1 : 0;
    $dkim = !empty($check['dkim']) ? 1 : 0;
    $dmarc = !empty($check['dmarc']) ? 1 : 0;
    $notes = $check['notes'];
    $stmt = db()->prepare(
        'INSERT INTO sending_domains (organization_id, domain, spf, dkim, dmarc, notes, checked_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE spf = VALUES(spf), dkim = VALUES(dkim), dmarc = VALUES(dmarc),
            notes = VALUES(notes), checked_at = VALUES(checked_at)'
    );
    $stmt->bind_param('isiiisii', $orgId, $check['domain'], $spf, $dkim, $dmarc, $notes, $now, $now);
    $stmt->execute();
    studio_audit('domain.check', $check['domain']);
    return array('ok' => true, 'domain' => $check);
}

function studio_list_domains() {
    if (studio_actor_role() === 'platform') {
        $result = db()->query(
            'SELECT d.id, d.organization_id, d.domain, d.spf, d.dkim, d.dmarc, d.notes, d.checked_at, o.name AS org_name
             FROM sending_domains d LEFT JOIN organizations o ON o.id = d.organization_id
             ORDER BY d.domain ASC'
        );
    } else {
        studio_require_org_admin();
        $org = studio_org_id();
        $stmt = db()->prepare(
            'SELECT id, organization_id, domain, spf, dkim, dmarc, notes, checked_at, \'\' AS org_name
             FROM sending_domains WHERE organization_id = ? ORDER BY domain ASC'
        );
        $stmt->bind_param('i', $org);
        $stmt->execute();
        $result = $stmt->get_result();
    }
    $rows = array();
    while ($result && ($row = $result->fetch_assoc())) {
        $rows[] = array(
            'id' => (int) $row['id'],
            'organizationId' => (int) $row['organization_id'],
            'organization' => (string) $row['org_name'],
            'domain' => (string) $row['domain'],
            'spf' => (int) $row['spf'] === 1,
            'dkim' => (int) $row['dkim'] === 1,
            'dmarc' => (int) $row['dmarc'] === 1,
            'notes' => (string) $row['notes'],
            'checkedAt' => $row['checked_at'] !== null ? (int) $row['checked_at'] : 0
        );
    }
    return $rows;
}

function studio_delete_domain($id) {
    studio_require_platform();
    $id = (int) $id;
    if ($id < 1) {
        return array('ok' => false, 'error' => 'Select a domain to delete.');
    }
    $stmt = db()->prepare('DELETE FROM sending_domains WHERE id = ?');
    $stmt->bind_param('i', $id);
    $stmt->execute();
    if ($stmt->affected_rows < 1) {
        return array('ok' => false, 'error' => 'That sending domain was not found.');
    }
    studio_audit('domain.delete', 'Domain #' . $id . ' removed');
    return array('ok' => true, 'domains' => studio_list_domains());
}

function studio_global_suppressed($email) {
    $email = strtolower(trim((string) $email));
    if ($email === '') {
        return false;
    }
    $stmt = db()->prepare('SELECT 1 FROM global_suppressions WHERE email = ? LIMIT 1');
    $stmt->bind_param('s', $email);
    $stmt->execute();
    return (bool) $stmt->get_result()->fetch_assoc();
}

function studio_global_suppress($email, $reason) {
    studio_require_platform();
    $email = strtolower(trim((string) $email));
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        return array('ok' => false, 'error' => 'Enter a valid email.');
    }
    $reason = studio_text($reason, 80);
    $now = db_now();
    $stmt = db()->prepare(
        'INSERT INTO global_suppressions (email, reason, created_at) VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE reason = VALUES(reason)'
    );
    $stmt->bind_param('ssi', $email, $reason, $now);
    $stmt->execute();
    studio_audit('suppression.add', $email);
    return array('ok' => true, 'suppressions' => studio_list_suppressions());
}

function studio_global_unsuppress($email) {
    studio_require_platform();
    $email = strtolower(trim((string) $email));
    $stmt = db()->prepare('DELETE FROM global_suppressions WHERE email = ?');
    $stmt->bind_param('s', $email);
    $stmt->execute();
    studio_audit('suppression.remove', $email);
    return array('ok' => true, 'suppressions' => studio_list_suppressions());
}

function studio_list_suppressions() {
    studio_require_platform();
    $result = db()->query('SELECT email, reason, created_at FROM global_suppressions ORDER BY created_at DESC LIMIT 500');
    $rows = array();
    while ($result && ($row = $result->fetch_assoc())) {
        $rows[] = array('email' => (string) $row['email'], 'reason' => (string) $row['reason'], 'at' => (int) $row['created_at']);
    }
    return $rows;
}

function studio_table_ready($name) {
    static $known = null;
    if ($known === null) {
        $known = array();
        $result = db()->query('SHOW TABLES');
        while ($result && ($row = $result->fetch_row())) {
            $known[(string) $row[0]] = true;
        }
    }
    return !empty($known[(string) $name]);
}

function studio_sql_tables_ready($sql) {
    if (!preg_match_all('/(?:FROM|JOIN|UPDATE|INTO) `?([a-z0-9_]+)`?/i', (string) $sql, $found)) {
        return false;
    }
    foreach ($found[1] as $table) {
        if (!studio_table_ready($table)) {
            return false;
        }
    }
    return true;
}

function studio_exec_if_ready($conn, $sql) {
    if (studio_sql_tables_ready($sql)) {
        $conn->query($sql);
    }
}

function studio_purge_org_files($orgId) {
    $orgId = (int) $orgId;
    $dir = __DIR__ . '/assets/flyers/' . $orgId;
    if (is_dir($dir)) {
        $files = glob($dir . '/*');
        if (is_array($files)) {
            foreach ($files as $file) {
                if (is_file($file)) {
                    @unlink($file);
                }
            }
        }
        @rmdir($dir);
    }
    $logo = __DIR__ . '/assets/logos/org-' . $orgId . '.png';
    if (is_file($logo)) {
        @unlink($logo);
    }
}

function studio_purge_org_rows($conn, $orgId, $name = '') {
    $orgId = (int) $orgId;
    $joins = array(
        'DELETE o FROM email_opens o INNER JOIN campaign_recipients cr ON cr.open_token = o.token INNER JOIN campaigns c ON c.id = cr.campaign_id WHERE c.organization_id = ' . $orgId,
        'DELETE o FROM email_clicks o INNER JOIN campaign_recipients cr ON cr.open_token = o.token INNER JOIN campaigns c ON c.id = cr.campaign_id WHERE c.organization_id = ' . $orgId,
        'DELETE o FROM click_events o INNER JOIN campaign_recipients cr ON cr.open_token = o.token INNER JOIN campaigns c ON c.id = cr.campaign_id WHERE c.organization_id = ' . $orgId,
        'DELETE o FROM delivery_tokens o INNER JOIN campaign_recipients cr ON cr.open_token = o.token INNER JOIN campaigns c ON c.id = cr.campaign_id WHERE c.organization_id = ' . $orgId,
        'DELETE cr FROM campaign_recipients cr INNER JOIN campaigns c ON c.id = cr.campaign_id WHERE c.organization_id = ' . $orgId,
        'DELETE ep FROM event_people ep INNER JOIN events e ON e.id = ep.event_id WHERE e.organization_id = ' . $orgId,
        'DELETE st FROM nk_stages st INNER JOIN nk_pipelines p ON p.id = st.pipeline_id WHERE p.organization_id = ' . $orgId,
        'DELETE a FROM sx_attendance a INNER JOIN sx_registrations r ON r.id = a.registration_id WHERE r.organization_id = ' . $orgId,
        'DELETE l FROM sx_webhook_log l INNER JOIN sx_webhooks w ON w.id = l.webhook_id WHERE w.organization_id = ' . $orgId
    );
    foreach ($joins as $sql) {
        studio_exec_if_ready($conn, $sql);
    }

    $home = function_exists('studio_home_org') ? (int) studio_home_org() : 1;
    if ($home < 1 || $home === $orgId) {
        $home = 1;
    }
    $token = function_exists('studio_request_token') ? studio_request_token() : '';
    if ($token !== '' && studio_table_ready('studio_sessions')) {
        $keep = $conn->prepare('UPDATE studio_sessions SET organization_id = ? WHERE token = ? AND organization_id = ?');
        $keep->bind_param('isi', $home, $token, $orgId);
        $keep->execute();
    }

    studio_exec_if_ready(
        $conn,
        'DELETE s FROM studio_sessions s INNER JOIN users u ON u.id = s.user_id WHERE u.organization_id = ' . $orgId . " AND u.role <> 'platform'"
    );
    studio_exec_if_ready(
        $conn,
        'DELETE p FROM studio_2fa_pending p INNER JOIN users u ON u.id = p.user_id WHERE u.organization_id = ' . $orgId . " AND u.role <> 'platform'"
    );
    studio_exec_if_ready(
        $conn,
        "UPDATE users SET organization_id = 1 WHERE organization_id = {$orgId} AND role = 'platform'"
    );
    studio_exec_if_ready(
        $conn,
        "DELETE FROM users WHERE organization_id = {$orgId} AND role <> 'platform'"
    );

    $tables = array(
        'campaigns', 'contacts', 'events', 'login_events', 'nk_answers', 'nk_deals', 'nk_invoices',
        'nk_journeys', 'nk_links', 'nk_outreach', 'nk_pages', 'nk_pipelines', 'nk_surveys', 'nk_tasks',
        'nk_timeline', 'org_units', 'reminders', 'replies', 'segments', 'sending_domains', 'studio_audit',
        'studio_checkouts', 'studio_live', 'studio_notifications', 'studio_sessions', 'subscriptions',
        'support_access', 'support_messages', 'support_tickets', 'sx_api_keys', 'sx_approvals', 'sx_brand',
        'sx_custom_fields', 'sx_custom_values', 'sx_documents', 'sx_flows', 'sx_flow_runs', 'sx_forms',
        'sx_memberships', 'sx_messages', 'sx_plans', 'sx_programs', 'sx_registrations', 'sx_roles',
        'sx_sessions', 'sx_signals', 'sx_submissions', 'sx_webhooks', 'templates'
    );
    foreach ($tables as $table) {
        studio_exec_if_ready($conn, 'DELETE FROM `' . $table . '` WHERE organization_id = ' . $orgId);
    }
    $name = trim((string) $name);
    if ($name !== '' && studio_table_ready('studio_notifications')) {
        $safe = str_replace(array('\\', '%', '_'), array('\\\\', '\\%', '\\_'), $name);
        $waiting = $name . ' is waiting for activation';
        $unassigned = $name . ' signed up with no plan';
        $joined = $safe . ' joined %';
        $upgraded = $safe . ' upgraded %';
        $started = $safe . ' started %';
        $notes = $conn->prepare(
            'DELETE FROM studio_notifications WHERE organization_id = 1 AND (title = ? OR title = ? OR title LIKE ? OR title LIKE ? OR title LIKE ?)'
        );
        $notes->bind_param('sssss', $waiting, $unassigned, $joined, $upgraded, $started);
        $notes->execute();
    }
    studio_exec_if_ready($conn, 'DELETE FROM organizations WHERE id = ' . $orgId);
}

function studio_org_delete($orgId) {
    studio_require_platform();
    $orgId = (int) $orgId;
    if ($orgId <= 1) {
        return array('ok' => false, 'error' => 'The platform workspace cannot be deleted.');
    }
    $org = studio_public_org($orgId);
    if (!$org) {
        return array('ok' => false, 'error' => 'That institution was not found.');
    }
    $conn = db();
    $conn->begin_transaction();
    try {
        studio_purge_org_rows($conn, $orgId, $org['name']);
        $conn->commit();
    } catch (Throwable $err) {
        $conn->rollback();
        return array('ok' => false, 'error' => 'Could not delete that institution.');
    }
    studio_purge_org_files($orgId);
    if (function_exists('studio_org_id') && studio_org_id() === $orgId && function_exists('studio_set_org')) {
        studio_set_org(1);
    }
    studio_audit('institution.delete', $org['name']);
    return array('ok' => true);
}

function studio_org_detail($orgId) {
    studio_require_platform();
    $orgId = (int) $orgId;
    $org = studio_public_org($orgId);
    if (!$org) {
        return array('ok' => false, 'error' => 'That institution was not found.');
    }
    $stmt = db()->prepare(
        'SELECT id, email, display_name, role, status, last_login_at FROM users WHERE organization_id = ? ORDER BY role, email'
    );
    $stmt->bind_param('i', $orgId);
    $stmt->execute();
    $users = array();
    $result = $stmt->get_result();
    while ($row = $result->fetch_assoc()) {
        $users[] = array(
            'id' => (int) $row['id'],
            'email' => (string) $row['email'],
            'name' => (string) $row['display_name'],
            'role' => (string) $row['role'],
            'status' => (string) $row['status'],
            'lastLoginAt' => $row['last_login_at'] !== null ? (int) $row['last_login_at'] : 0
        );
    }
    $contacts = db()->prepare("SELECT COUNT(*) AS n FROM contacts WHERE organization_id = ? AND lifecycle = 'active'");
    $contacts->bind_param('i', $orgId);
    $contacts->execute();
    $contactRow = $contacts->get_result()->fetch_assoc();
    $audit = db()->prepare(
        'SELECT action, detail, created_at FROM studio_audit WHERE organization_id = ? ORDER BY id DESC LIMIT 20'
    );
    $audit->bind_param('i', $orgId);
    $audit->execute();
    $activity = array();
    $auditRows = $audit->get_result();
    while ($row = $auditRows->fetch_assoc()) {
        $activity[] = array('action' => (string) $row['action'], 'detail' => (string) $row['detail'], 'at' => (int) $row['created_at']);
    }
    $subs = db()->prepare(
        'SELECT plan, status, amount_cents, note, started_at, ends_at FROM subscriptions WHERE organization_id = ? ORDER BY id DESC LIMIT 12'
    );
    $subs->bind_param('i', $orgId);
    $subs->execute();
    $history = array();
    $subRows = $subs->get_result();
    while ($row = $subRows->fetch_assoc()) {
        $history[] = array(
            'plan' => (string) $row['plan'],
            'status' => (string) $row['status'],
            'amountCents' => (int) $row['amount_cents'],
            'note' => (string) $row['note'],
            'startedAt' => (int) $row['started_at'],
            'endsAt' => $row['ends_at'] !== null ? (int) $row['ends_at'] : 0
        );
    }
    return array(
        'ok' => true,
        'organization' => $org,
        'users' => $users,
        'contacts' => $contactRow ? (int) $contactRow['n'] : 0,
        'activity' => $activity,
        'subscriptions' => $history
    );
}

function studio_units() {
    studio_require_session();
    $org = studio_org_id();
    $stmt = db()->prepare(
        'SELECT id, name, kind, parent_id, created_at FROM org_units WHERE organization_id = ? ORDER BY kind, name'
    );
    $stmt->bind_param('i', $org);
    $stmt->execute();
    $result = $stmt->get_result();
    $rows = array();
    $names = array();
    while ($row = $result->fetch_assoc()) {
        $names[(int) $row['id']] = (string) $row['name'];
        $rows[] = $row;
    }
    $counts = array();
    $people = db()->prepare(
        "SELECT department, COUNT(*) AS n FROM contacts WHERE organization_id = ? AND lifecycle = 'active' AND department <> '' GROUP BY department"
    );
    $people->bind_param('i', $org);
    $people->execute();
    $countRows = $people->get_result();
    while ($row = $countRows->fetch_assoc()) {
        $counts[strtolower((string) $row['department'])] = (int) $row['n'];
    }
    $list = array();
    foreach ($rows as $row) {
        $name = (string) $row['name'];
        $list[] = array(
            'id' => (int) $row['id'],
            'name' => $name,
            'kind' => (string) $row['kind'],
            'parentId' => (int) $row['parent_id'],
            'parent' => isset($names[(int) $row['parent_id']]) ? $names[(int) $row['parent_id']] : '',
            'people' => isset($counts[strtolower($name)]) ? $counts[strtolower($name)] : 0,
            'createdAt' => (int) $row['created_at']
        );
    }
    return $list;
}

function studio_save_unit($item, $returnList = true) {
    studio_require_org_admin();
    $org = studio_org_id();
    $name = studio_text(isset($item['name']) ? $item['name'] : '', 120);
    if ($name === '') {
        return array('ok' => false, 'error' => 'Name the department or unit.');
    }
    $kind = (string) (isset($item['kind']) ? $item['kind'] : 'department');
    if (!in_array($kind, array('department', 'team', 'branch', 'campus', 'division'), true)) {
        $kind = 'department';
    }
    $parent = max(0, (int) (isset($item['parentId']) ? $item['parentId'] : 0));
    $now = db_now();
    $id = (int) (isset($item['id']) ? $item['id'] : 0);

    // Match an existing unit by name when importing, so repeats update instead of duplicating.
    if ($id < 1) {
        $find = db()->prepare('SELECT id FROM org_units WHERE organization_id = ? AND LOWER(name) = LOWER(?) LIMIT 1');
        $find->bind_param('is', $org, $name);
        $find->execute();
        $existing = $find->get_result()->fetch_assoc();
        if ($existing) {
            $id = (int) $existing['id'];
        }
    }

    if ($id > 0) {
        $stmt = db()->prepare(
            'UPDATE org_units SET name = ?, kind = ?, parent_id = ?, updated_at = ? WHERE id = ? AND organization_id = ?'
        );
        $stmt->bind_param('ssiiii', $name, $kind, $parent, $now, $id, $org);
        $stmt->execute();
        studio_audit('unit.update', $name);
    } else {
        $stmt = db()->prepare(
            'INSERT INTO org_units (organization_id, name, kind, parent_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
        );
        $stmt->bind_param('issiii', $org, $name, $kind, $parent, $now, $now);
        $stmt->execute();
        $id = (int) db()->insert_id;
        studio_audit('unit.create', $name);
    }
    $out = array('ok' => true, 'id' => $id, 'name' => $name);
    if ($returnList) {
        $out['units'] = studio_units();
    }
    return $out;
}

/** Bulk upsert departments/teams/branches. Parent can be a name resolved after first pass. */
function studio_save_units_bulk($items) {
    studio_require_org_admin();
    if (!is_array($items) || !count($items)) {
        return array('ok' => false, 'error' => 'Add at least one unit to import.');
    }
    $saved = 0;
    $errors = array();
    $byName = array();

    // First pass: create/update units without parents so names exist for linking.
    foreach ($items as $index => $raw) {
        if (!is_array($raw)) {
            continue;
        }
        $name = studio_text(isset($raw['name']) ? $raw['name'] : '', 120);
        if ($name === '') {
            $errors[] = 'Row ' . ($index + 1) . ' needs a name.';
            continue;
        }
        $result = studio_save_unit(array(
            'name' => $name,
            'kind' => isset($raw['kind']) ? $raw['kind'] : 'department',
            'parentId' => 0,
            'id' => isset($raw['id']) ? $raw['id'] : 0
        ), false);
        if (empty($result['ok'])) {
            $errors[] = $result['error'];
            continue;
        }
        $byName[strtolower($name)] = (int) $result['id'];
        $saved += 1;
    }

    // Second pass: apply parent links by name or id.
    foreach ($items as $raw) {
        if (!is_array($raw)) {
            continue;
        }
        $name = studio_text(isset($raw['name']) ? $raw['name'] : '', 120);
        if ($name === '' || !isset($byName[strtolower($name)])) {
            continue;
        }
        $parentId = max(0, (int) (isset($raw['parentId']) ? $raw['parentId'] : 0));
        $parentName = studio_text(isset($raw['parent']) ? $raw['parent'] : '', 120);
        if ($parentId < 1 && $parentName !== '' && isset($byName[strtolower($parentName)])) {
            $parentId = (int) $byName[strtolower($parentName)];
        }
        if ($parentId < 1) {
            continue;
        }
        if ($parentId === (int) $byName[strtolower($name)]) {
            continue;
        }
        studio_save_unit(array(
            'id' => (int) $byName[strtolower($name)],
            'name' => $name,
            'kind' => isset($raw['kind']) ? $raw['kind'] : 'department',
            'parentId' => $parentId
        ), false);
    }

    return array(
        'ok' => true,
        'saved' => $saved,
        'errors' => $errors,
        'units' => studio_units()
    );
}

function studio_delete_unit($id) {
    studio_require_org_admin();
    $org = studio_org_id();
    $id = (int) $id;
    $stmt = db()->prepare('DELETE FROM org_units WHERE id = ? AND organization_id = ?');
    $stmt->bind_param('ii', $id, $org);
    $stmt->execute();
    $child = db()->prepare('UPDATE org_units SET parent_id = 0 WHERE parent_id = ? AND organization_id = ?');
    $child->bind_param('ii', $id, $org);
    $child->execute();
    studio_audit('unit.delete', 'Unit ' . $id);
    return array('ok' => true, 'units' => studio_units());
}

function studio_unit_people($id) {
    studio_require_session();
    $org = studio_org_id();
    $id = (int) $id;
    $stmt = db()->prepare('SELECT name FROM org_units WHERE id = ? AND organization_id = ? LIMIT 1');
    $stmt->bind_param('ii', $id, $org);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if (!$row) {
        return array();
    }
    $name = (string) $row['name'];
    $people = array();
    foreach (studio_contacts('active') as $contact) {
        if (strcasecmp((string) $contact['department'], $name) === 0) {
            $people[] = $contact;
        }
    }
    return $people;
}

function studio_ticket_ensure($orgId) {
    $orgId = (int) $orgId;
    $now = db_now();
    $stmt = db()->prepare(
        "INSERT IGNORE INTO support_tickets (organization_id, subject, category, priority, status, assigned_to, updated_at)
         VALUES (?, '', 'general', 'normal', 'open', 0, ?)"
    );
    $stmt->bind_param('ii', $orgId, $now);
    $stmt->execute();
}

function studio_ticket_get($orgId) {
    studio_ticket_ensure($orgId);
    $stmt = db()->prepare(
        'SELECT t.organization_id, t.subject, t.category, t.priority, t.status, t.assigned_to, t.internal_notes, t.updated_at,
                u.email AS assignee
         FROM support_tickets t LEFT JOIN users u ON u.id = t.assigned_to
         WHERE t.organization_id = ? LIMIT 1'
    );
    $stmt->bind_param('i', $orgId);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if (!$row) {
        return null;
    }
    return array(
        'organizationId' => (int) $row['organization_id'],
        'subject' => (string) $row['subject'],
        'category' => (string) $row['category'],
        'priority' => (string) $row['priority'],
        'status' => (string) $row['status'],
        'assignedTo' => (int) $row['assigned_to'],
        'assignee' => (string) $row['assignee'],
        'internalNotes' => (string) $row['internal_notes'],
        'updatedAt' => (int) $row['updated_at']
    );
}

function studio_ticket_update($item) {
    studio_require_platform();
    $orgId = (int) (isset($item['organizationId']) ? $item['organizationId'] : 0);
    if ($orgId < 1) {
        return array('ok' => false, 'error' => 'Choose an institution first.');
    }
    studio_ticket_ensure($orgId);
    $ticket = studio_ticket_get($orgId);
    $subject = studio_text(isset($item['subject']) ? $item['subject'] : $ticket['subject'], 200);
    $category = studio_text(isset($item['category']) ? $item['category'] : $ticket['category'], 40);
    if (!in_array($category, array('general', 'billing', 'delivery', 'access', 'feature', 'security'), true)) {
        $category = 'general';
    }
    $priority = (string) (isset($item['priority']) ? $item['priority'] : $ticket['priority']);
    if (!in_array($priority, array('low', 'normal', 'high', 'urgent'), true)) {
        $priority = 'normal';
    }
    $status = (string) (isset($item['status']) ? $item['status'] : $ticket['status']);
    if (!in_array($status, array('open', 'pending', 'closed'), true)) {
        $status = 'open';
    }
    $assigned = isset($item['assignedTo']) ? (int) $item['assignedTo'] : (int) $ticket['assignedTo'];
    $notes = isset($item['internalNotes']) ? studio_text($item['internalNotes'], 4000) : $ticket['internalNotes'];
    $now = db_now();
    $stmt = db()->prepare(
        'UPDATE support_tickets SET subject = ?, category = ?, priority = ?, status = ?, assigned_to = ?, internal_notes = ?, updated_at = ?
         WHERE organization_id = ?'
    );
    $stmt->bind_param('ssssisii', $subject, $category, $priority, $status, $assigned, $notes, $now, $orgId);
    $stmt->execute();
    studio_audit('support.ticket', $status . ' · org ' . $orgId);
    return array('ok' => true, 'ticket' => studio_ticket_get($orgId));
}

function studio_notice_save($item) {
    studio_require_platform();
    $message = studio_text(isset($item['message']) ? $item['message'] : '', 500);
    if ($message === '') {
        db()->query('UPDATE platform_notices SET active = 0 WHERE active = 1');
        studio_audit('platform.notice', 'Announcement cleared');
        return array('ok' => true, 'notice' => null);
    }
    $tone = isset($item['tone']) && in_array($item['tone'], array('info', 'success', 'warn'), true) ? $item['tone'] : 'info';
    $kind = isset($item['kind']) && in_array($item['kind'], array('feature', 'maintenance', 'security', 'policy'), true)
        ? $item['kind'] : 'feature';
    $title = studio_text(isset($item['title']) ? $item['title'] : '', 120);
    $plan = studio_text(isset($item['targetPlan']) ? $item['targetPlan'] : '', 40);
    $orgId = (int) (isset($item['targetOrgId']) ? $item['targetOrgId'] : 0);
    $scheduled = 0;
    if (!empty($item['scheduledAt'])) {
        $scheduled = (int) $item['scheduledAt'];
    }
    $publishNow = empty($item['scheduledAt']);
    db()->query('UPDATE platform_notices SET active = 0 WHERE active = 1');
    $by = studio_actor_id();
    $now = db_now();
    $active = $publishNow ? 1 : 0;
    $stmt = db()->prepare(
        'INSERT INTO platform_notices (message, tone, active, created_by, created_at, title, kind, target_plan, target_org_id, scheduled_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->bind_param('ssiiisssii', $message, $tone, $active, $by, $now, $title, $kind, $plan, $orgId, $scheduled);
    $stmt->execute();
    studio_audit('platform.notice', $kind . ': ' . substr($message, 0, 80));
    return array('ok' => true, 'notice' => studio_ops_active_notice());
}

function studio_ops_active_notice() {
    $now = db_now();
    db()->query('UPDATE platform_notices SET active = 1 WHERE active = 0 AND scheduled_at > 0 AND scheduled_at <= ' . (int) $now);
    $result = db()->query(
        'SELECT id, message, tone, title, kind, target_plan, target_org_id, created_at, scheduled_at
         FROM platform_notices WHERE active = 1 ORDER BY id DESC LIMIT 8'
    );
    $org = function_exists('studio_public_org') ? studio_public_org(studio_org_id()) : null;
    $orgId = $org ? (int) $org['id'] : 0;
    $plan = $org ? (string) $org['plan'] : '';
    while ($result && ($row = $result->fetch_assoc())) {
        $targetOrg = (int) $row['target_org_id'];
        $targetPlan = (string) $row['target_plan'];
        if ($targetOrg > 0 && $targetOrg !== $orgId) {
            continue;
        }
        if ($targetPlan !== '' && $targetPlan !== $plan) {
            continue;
        }
        return array(
            'id' => (int) $row['id'],
            'message' => (string) $row['message'],
            'tone' => (string) $row['tone'],
            'title' => (string) $row['title'],
            'kind' => (string) $row['kind'],
            'targetPlan' => $targetPlan,
            'targetOrgId' => $targetOrg,
            'at' => (int) $row['created_at']
        );
    }
    return null;
}

function studio_list_notices() {
    studio_require_platform();
    $result = db()->query(
        'SELECT id, message, tone, title, kind, target_plan, target_org_id, active, created_at, scheduled_at
         FROM platform_notices ORDER BY id DESC LIMIT 20'
    );
    $rows = array();
    while ($result && ($row = $result->fetch_assoc())) {
        $rows[] = array(
            'id' => (int) $row['id'],
            'message' => (string) $row['message'],
            'tone' => (string) $row['tone'],
            'title' => (string) $row['title'],
            'kind' => (string) $row['kind'],
            'targetPlan' => (string) $row['target_plan'],
            'targetOrgId' => (int) $row['target_org_id'],
            'active' => (int) $row['active'] === 1,
            'at' => (int) $row['created_at'],
            'scheduledAt' => $row['scheduled_at'] !== null ? (int) $row['scheduled_at'] : 0
        );
    }
    return $rows;
}

function studio_notice_delete_many($ids) {
    studio_require_platform();
    $clean = array();
    foreach ((array) $ids as $raw) {
        $id = (int) $raw;
        if ($id > 0) {
            $clean[$id] = $id;
        }
    }
    if (!$clean) {
        return array('ok' => false, 'error' => 'Choose an announcement to delete.');
    }
    $last = array('ok' => true);
    foreach ($clean as $id) {
        $last = studio_notice_delete($id);
        if (empty($last['ok']) && count($clean) === 1) {
            return $last;
        }
    }
    return array(
        'ok' => true,
        'notice' => studio_ops_active_notice(),
        'notices' => studio_list_notices(),
        'deleted' => count($clean)
    );
}

function studio_notice_delete($id) {
    studio_require_platform();
    $id = (int) $id;
    if ($id < 1) {
        return array('ok' => false, 'error' => 'Choose an announcement to delete.');
    }
    $stmt = db()->prepare('SELECT id, message, active FROM platform_notices WHERE id = ? LIMIT 1');
    $stmt->bind_param('i', $id);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if (!$row) {
        return array('ok' => false, 'error' => 'That announcement was not found.');
    }
    $delete = db()->prepare('DELETE FROM platform_notices WHERE id = ?');
    $delete->bind_param('i', $id);
    $delete->execute();
    studio_audit('platform.notice_delete', substr((string) $row['message'], 0, 80));
    return array(
        'ok' => true,
        'notice' => studio_ops_active_notice(),
        'notices' => studio_list_notices()
    );
}

function studio_contact_set_status($id, $active) {
    studio_require_org_admin();
    $org = studio_org_id();
    $id = (int) $id;
    $lifecycle = $active ? 'active' : 'inactive';
    $now = db_now();
    $stmt = db()->prepare('UPDATE contacts SET lifecycle = ?, updated_at = ? WHERE id = ? AND organization_id = ?');
    $stmt->bind_param('siii', $lifecycle, $now, $id, $org);
    $stmt->execute();
    if ($stmt->affected_rows < 1) {
        return array('ok' => false, 'error' => 'That person was not found.');
    }
    studio_audit($active ? 'contact.activate' : 'contact.deactivate', 'Contact ' . $id);
    return array('ok' => true);
}

function studio_reply_update($item) {
    studio_require_session();
    $org = studio_org_id();
    $id = (int) (isset($item['id']) ? $item['id'] : 0);
    if ($id < 1) {
        return array('ok' => false, 'error' => 'Choose a message.');
    }
    $starred = !empty($item['starred']) ? 1 : 0;
    $archived = !empty($item['archived']) ? 1 : 0;
    $labels = studio_text(isset($item['labels']) ? $item['labels'] : '', 200);
    $assigned = max(0, (int) (isset($item['assignedTo']) ? $item['assignedTo'] : 0));
    $notes = studio_text(isset($item['notes']) ? $item['notes'] : '', 2000);
    $status = isset($item['status']) ? (string) $item['status'] : 'open';
    if (!in_array($status, array('open', 'action', 'replied', 'resolved', 'spam'), true)) {
        $status = 'open';
    }
    $stmt = db()->prepare(
        'UPDATE replies SET starred = ?, archived = ?, labels = ?, assigned_to = ?, notes = ?, status = ?
         WHERE id = ? AND organization_id = ?'
    );
    $stmt->bind_param('iisissii', $starred, $archived, $labels, $assigned, $notes, $status, $id, $org);
    $stmt->execute();
    return array('ok' => true);
}

function studio_directory_counts() {
    $org = studio_org_id();
    $internal = 0;
    $external = 0;
    $unsub = 0;
    $stmt = db()->prepare(
        "SELECT tags, suppressed FROM contacts WHERE organization_id = ? AND lifecycle = 'active'"
    );
    $stmt->bind_param('i', $org);
    $stmt->execute();
    $result = $stmt->get_result();
    while ($row = $result->fetch_assoc()) {
        if ((int) $row['suppressed'] === 1) {
            $unsub += 1;
            continue;
        }
        if (stripos((string) $row['tags'], 'dir:internal') !== false) {
            $internal += 1;
        } else {
            $external += 1;
        }
    }
    $seats = 0;
    $used = 0;
    $orgRow = studio_public_org($org);
    if ($orgRow) {
        $seats = (int) $orgRow['seats'];
    }
    $users = db()->prepare("SELECT COUNT(*) AS n FROM users WHERE organization_id = ? AND status = 'active'");
    $users->bind_param('i', $org);
    $users->execute();
    $userRow = $users->get_result()->fetch_assoc();
    $used = $userRow ? (int) $userRow['n'] : 0;
    return array(
        'employees' => $internal,
        'external' => $external,
        'unsubscribed' => $unsub,
        'seats' => $seats,
        'seatUsed' => $used
    );
}

function studio_ops_board() {
    studio_require_platform();
    $staff = array();
    $result = db()->query("SELECT id, email, display_name FROM users WHERE role = 'platform' AND status = 'active' ORDER BY email");
    while ($result && ($row = $result->fetch_assoc())) {
        $staff[] = array('id' => (int) $row['id'], 'email' => (string) $row['email'], 'name' => (string) $row['display_name']);
    }
    return array(
        'ok' => true,
        'health' => studio_system_health(),
        'queue' => studio_queue_status(),
        'mail' => studio_mail_monitor(60),
        'settings' => studio_platform_settings(),
        'plans' => studio_plans_catalog(),
        'domains' => studio_list_domains(),
        'suppressions' => studio_list_suppressions(),
        'logins' => studio_login_history(0, 40),
        'suspicious' => studio_suspicious_logins(),
        'sessions' => studio_list_sessions(),
        'notices' => studio_list_notices(),
        'staff' => $staff,
        'trial' => array('days' => studio_trial_days(), 'sends' => studio_trial_sends())
    );
}

function studio_seed_releases() {
    $count = db()->query('SELECT COUNT(*) AS n FROM product_releases');
    $row = $count ? $count->fetch_assoc() : null;
    if ($row && (int) $row['n'] > 0) {
        return;
    }
    $now = db_now();
    $items = array(
        array('Help center and system status', 'Each organization can see whether Campaign Studio is operational and follow short guides without waiting on Tech Hub Africa.', 'October 2026'),
        array('Notification center', 'Quota, trial, domain, and support events show in the bell at the top of the workspace.', 'October 2026'),
        array('Temporary support access', 'Support asks before entering a workspace. The organization chooses the scopes, the time limit, and can revoke access.', 'October 2026'),
        array('Organization audit log', 'Owners and admins can see who changed the workspace. Passwords are never written to the log.', 'October 2026')
    );
    $stmt = db()->prepare('INSERT INTO product_releases (title, summary, released_on, created_at) VALUES (?, ?, ?, ?)');
    foreach ($items as $item) {
        $stmt->bind_param('sssi', $item[0], $item[1], $item[2], $now);
        $stmt->execute();
    }
}

function studio_service_state($ok, $maintenance = false) {
    if ($maintenance) {
        return 'maintenance';
    }
    return $ok ? 'operational' : 'degraded';
}

function studio_public_status() {
    $health = studio_system_health();
    $maintenance = !empty($health['maintenance']);
    $db = !empty($health['database']);
    $services = array(
        array('id' => 'platform', 'name' => 'Platform', 'state' => studio_service_state($db, $maintenance)),
        array('id' => 'auth', 'name' => 'Authentication', 'state' => studio_service_state($db, false)),
        array('id' => 'email', 'name' => 'Email sending', 'state' => studio_service_state(!empty($health['relay']), $maintenance)),
        array('id' => 'tracking', 'name' => 'Email tracking', 'state' => studio_service_state(!empty($health['tracking']), false)),
        array('id' => 'queue', 'name' => 'Campaign queue', 'state' => studio_service_state($db, $maintenance)),
        array('id' => 'inbox', 'name' => 'Inbox', 'state' => studio_service_state($db, false)),
        array('id' => 'domain', 'name' => 'Domain verification', 'state' => studio_service_state(function_exists('dns_get_record'), false)),
        array('id' => 'api', 'name' => 'API', 'state' => studio_service_state($db, false))
    );
    $overall = 'operational';
    foreach ($services as $service) {
        if ($service['state'] === 'maintenance') {
            $overall = 'maintenance';
            break;
        }
        if ($service['state'] === 'degraded') {
            $overall = 'degraded';
        }
    }
    return array(
        'overall' => $overall,
        'checkedAt' => db_now(),
        'services' => $services,
        'note' => $maintenance ? 'Campaign Studio is in maintenance. Sends may queue until it is live again.' : ''
    );
}

function studio_notice_org($item = null) {
    if (is_array($item) && isset($item['scope']) && (string) $item['scope'] !== '') {
        $GLOBALS['STUDIO_NOTICE_SCOPE'] = (string) $item['scope'];
    }
    $scope = isset($GLOBALS['STUDIO_NOTICE_SCOPE']) ? (string) $GLOBALS['STUDIO_NOTICE_SCOPE'] : '';
    if ($scope === '' && isset($_GET['scope'])) {
        $scope = (string) $_GET['scope'];
    }
    $platform = function_exists('studio_actor_role') && studio_actor_role() === 'platform';
    if ($platform && $scope === 'platform') {
        $home = function_exists('studio_home_org') ? (int) studio_home_org() : 1;
        return $home > 0 ? $home : 1;
    }
    return studio_org_id();
}

function studio_notify_platform($kind, $title, $body, $href) {
    $home = 1;
    if (function_exists('studio_actor_role') && studio_actor_role() === 'platform' && function_exists('studio_home_org')) {
        $home = (int) studio_home_org();
    }
    if ($home < 1) {
        $home = 1;
    }
    studio_notify($home, 0, $kind, $title, $body, $href);
}

function studio_notice_exists($orgId, $kind, $title) {
    $orgId = (int) $orgId;
    $kind = (string) $kind;
    $title = (string) $title;
    $stmt = db()->prepare(
        'SELECT id FROM studio_notifications WHERE organization_id = ? AND kind = ? AND title = ? LIMIT 1'
    );
    $stmt->bind_param('iss', $orgId, $kind, $title);
    $stmt->execute();
    return (bool) $stmt->get_result()->fetch_assoc();
}

function studio_sync_platform_notices() {
    if (!function_exists('studio_actor_role') || studio_actor_role() !== 'platform') {
        return;
    }
    $home = function_exists('studio_home_org') ? (int) studio_home_org() : 1;
    if ($home < 1) {
        $home = 1;
    }
    try {
        $result = db()->query(
            'SELECT id, name, requested_plan, request_note, status, plan FROM organizations WHERE id <> ' . $home
        );
        while ($result && ($row = $result->fetch_assoc())) {
            $name = (string) $row['name'];
            if ((string) $row['status'] === 'pending') {
                $title = $name . ' is waiting for activation';
                if (!studio_notice_exists($home, 'signup', $title)) {
                    studio_notify($home, 0, 'signup', $title, 'Open the institution and activate a plan.', 'admin#institutions');
                }
            } elseif ((string) $row['plan'] === 'unassigned') {
                $title = $name . ' signed up with no plan';
                if (!studio_notice_exists($home, 'signup', $title)) {
                    studio_notify($home, 0, 'signup', $title, 'They can start a trial, or you can assign a plan.', 'admin#institutions');
                }
            }
        }
        $tickets = db()->query(
            "SELECT t.subject, o.name FROM support_tickets t
             LEFT JOIN organizations o ON o.id = t.organization_id
             WHERE t.status = 'open' AND t.organization_id <> " . $home
        );
        while ($tickets && ($ticket = $tickets->fetch_assoc())) {
            $who = trim((string) $ticket['name']) !== '' ? (string) $ticket['name'] : 'An institution';
            $title = $who . ' opened a support request';
            if (!studio_notice_exists($home, 'support', $title)) {
                $subject = trim((string) $ticket['subject']);
                studio_notify($home, 0, 'support', $title, $subject !== '' ? $subject : 'A conversation is waiting in the support inbox.', 'admin#support');
            }
        }
    } catch (Throwable $e) {
        /* The bell still loads if a table is mid-migration. */
    }
}

function studio_notify($orgId, $userId, $kind, $title, $body, $href) {
    $orgId = (int) $orgId;
    $userId = (int) $userId;
    $kind = studio_text($kind, 32);
    $title = studio_text($title, 160);
    $body = studio_text($body, 500);
    $href = studio_text($href, 200);
    if ($orgId < 1 || $title === '') {
        return;
    }
    $now = db_now();
    $stmt = db()->prepare(
        'INSERT INTO studio_notifications (organization_id, user_id, kind, title, body, href, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->bind_param('iissssi', $orgId, $userId, $kind, $title, $body, $href, $now);
    $stmt->execute();
    if (function_exists('studio_live_touch')) {
        studio_live_touch('notify', $orgId);
    }
}

/** Platform admins can push a dashboard banner to everyone/one institution, or a personal bell notification to one user. */
function studio_notify_send($item) {
    studio_require_platform();
    $title = studio_text(isset($item['title']) ? $item['title'] : '', 160);
    $body = studio_text(isset($item['body']) ? $item['body'] : '', 500);
    $href = studio_text(isset($item['href']) ? $item['href'] : 'dashboard', 200);
    $kind = studio_text(isset($item['kind']) ? $item['kind'] : 'admin', 32);
    if ($kind === '') {
        $kind = 'admin';
    }
    if ($title === '' || $body === '') {
        return array('ok' => false, 'error' => 'Add a title and message for the notification.');
    }
    $userId = (int) (isset($item['userId']) ? $item['userId'] : 0);
    $orgId = (int) (isset($item['organizationId']) ? $item['organizationId'] : 0);

    if ($userId > 0) {
        $stmt = db()->prepare('SELECT id, organization_id, email, status FROM users WHERE id = ? LIMIT 1');
        $stmt->bind_param('i', $userId);
        $stmt->execute();
        $user = $stmt->get_result()->fetch_assoc();
        if (!$user) {
            return array('ok' => false, 'error' => 'That user was not found.');
        }
        if ((string) $user['status'] === 'disabled') {
            return array('ok' => false, 'error' => 'That account is turned off.');
        }
        studio_notify((int) $user['organization_id'], (int) $user['id'], $kind, $title, $body, $href);
        studio_audit('notify.user', $user['email']);
        return array('ok' => true, 'sent' => 1, 'target' => 'user', 'delivery' => 'notifications');
    }

    // Everyone / one institution → dashboard banner (not the personal notification bell).
    $message = $body;
    if ($href !== '' && $href !== 'dashboard') {
        $message = studio_text($body . ' Open: ' . $href, 500);
    }
    $tone = isset($item['tone']) && in_array($item['tone'], array('info', 'success', 'warn'), true)
        ? $item['tone']
        : 'info';
    $noticeKind = in_array($kind, array('feature', 'maintenance', 'security', 'policy'), true) ? $kind : 'feature';
    if ($orgId > 0) {
        $org = studio_public_org($orgId);
        if (!$org) {
            return array('ok' => false, 'error' => 'That institution was not found.');
        }
    }
    $result = studio_notice_save(array(
        'title' => $title,
        'message' => $message,
        'tone' => $tone,
        'kind' => $noticeKind,
        'targetPlan' => '',
        'targetOrgId' => $orgId > 0 ? $orgId : 0,
        'scheduledAt' => 0
    ));
    if (empty($result['ok'])) {
        return $result;
    }
    studio_audit($orgId > 0 ? 'notify.org' : 'notify.all', $title);
    return array(
        'ok' => true,
        'sent' => 1,
        'target' => $orgId > 0 ? 'organization' : 'all',
        'delivery' => 'banner',
        'notice' => isset($result['notice']) ? $result['notice'] : null
    );
}

function studio_sync_workspace_notices() {
    return;
}

function studio_notifications_list($limit = 30) {
    $org = studio_notice_org(null);
    if (function_exists('studio_actor_role') && studio_actor_role() === 'platform' && function_exists('studio_home_org') && $org === (int) studio_home_org()) {
        studio_sync_platform_notices();
    } else {
        studio_sync_workspace_notices();
    }
    $user = studio_actor_id();
    $isPlatform = function_exists('studio_actor_role') && studio_actor_role() === 'platform';
    $limit = max(1, min(80, (int) $limit));
    // Personal notifications for this user, plus org-wide operational alerts (access, etc.).
    // Platform administrators never see the "A platform administrator opened your workspace" notice meant for the institution's own team.
    $sql = $isPlatform
        ? 'SELECT id, kind, title, body, href, read_at, created_at
           FROM studio_notifications
           WHERE organization_id = ? AND (user_id = ? OR (user_id = 0 AND kind <> \'admin\'))
             AND NOT (kind = \'access\' AND title LIKE \'A platform administrator%\')
           ORDER BY id DESC LIMIT ' . $limit
        : 'SELECT id, kind, title, body, href, read_at, created_at
           FROM studio_notifications
           WHERE organization_id = ? AND (user_id = ? OR (user_id = 0 AND kind <> \'admin\'))
           ORDER BY id DESC LIMIT ' . $limit;
    $stmt = db()->prepare($sql);
    $stmt->bind_param('ii', $org, $user);
    $stmt->execute();
    $result = $stmt->get_result();
    $rows = array();
    $unread = 0;
    while ($row = $result->fetch_assoc()) {
        $read = $row['read_at'] !== null ? (int) $row['read_at'] : 0;
        if ($read === 0) {
            $unread += 1;
        }
        $rows[] = array(
            'id' => (int) $row['id'],
            'kind' => (string) $row['kind'],
            'title' => (string) $row['title'],
            'body' => (string) $row['body'],
            'href' => (string) $row['href'],
            'readAt' => $read,
            'at' => (int) $row['created_at']
        );
    }
    return array('items' => $rows, 'unread' => $unread);
}

function studio_notifications_read($item) {
    studio_require_session();
    $org = studio_notice_org($item);
    $user = studio_actor_id();
    $now = db_now();
    if (!empty($item['all'])) {
        $stmt = db()->prepare(
            'UPDATE studio_notifications SET read_at = ?
             WHERE organization_id = ? AND (user_id = 0 OR user_id = ?) AND read_at IS NULL'
        );
        $stmt->bind_param('iii', $now, $org, $user);
        $stmt->execute();
        if (function_exists('studio_live_touch')) {
            studio_live_touch('notify', $org);
        }
        return array('ok' => true);
    }
    $id = (int) (isset($item['id']) ? $item['id'] : 0);
    if ($id < 1) {
        return array('ok' => false, 'error' => 'Choose a notification.');
    }
    $stmt = db()->prepare(
        'UPDATE studio_notifications SET read_at = ?
         WHERE id = ? AND organization_id = ? AND (user_id = 0 OR user_id = ?) AND read_at IS NULL'
    );
    $stmt->bind_param('iiii', $now, $id, $org, $user);
    $stmt->execute();
    if (function_exists('studio_live_touch')) {
        studio_live_touch('notify', $org);
    }
    return array('ok' => true);
}

function studio_notifications_delete($item) {
    studio_require_session();
    $org = studio_notice_org($item);
    $user = studio_actor_id();
    $ids = array();
    if (!empty($item['ids']) && is_array($item['ids'])) {
        foreach ($item['ids'] as $raw) {
            $ids[] = (int) $raw;
        }
    }
    if (!empty($item['id'])) {
        $ids[] = (int) $item['id'];
    }
    $ids = array_values(array_unique(array_filter($ids, function ($id) {
        return $id > 0;
    })));
    if (!$ids) {
        return array('ok' => false, 'error' => 'Choose a notification.');
    }
    if (count($ids) > 80) {
        $ids = array_slice($ids, 0, 80);
    }
    $marks = implode(',', array_fill(0, count($ids), '?'));
    $sql = 'DELETE FROM studio_notifications
            WHERE organization_id = ? AND (user_id = ? OR (user_id = 0 AND kind <> \'admin\'))
            AND id IN (' . $marks . ')';
    $stmt = db()->prepare($sql);
    $types = 'ii' . str_repeat('i', count($ids));
    $params = array_merge(array($org, $user), $ids);
    $stmt->bind_param($types, ...$params);
    $stmt->execute();
    if (function_exists('studio_live_touch')) {
        studio_live_touch('notify', $org);
    }
    return array('ok' => true, 'deleted' => $stmt->affected_rows);
}

function studio_access_scopes() {
    return array(
        'settings' => 'Email settings',
        'domain' => 'Domain configuration',
        'errors' => 'Campaign errors',
        'contacts' => 'Contacts',
        'campaigns' => 'Campaigns',
        'send' => 'Send emails',
        'billing' => 'Billing'
    );
}

function studio_access_clean_scopes($raw) {
    $catalog = studio_access_scopes();
    $picked = array();
    if (is_string($raw)) {
        $raw = preg_split('/\s*,\s*/', $raw);
    }
    if (!is_array($raw)) {
        $raw = array();
    }
    foreach ($raw as $key) {
        $key = (string) $key;
        if (isset($catalog[$key])) {
            $picked[$key] = true;
        }
    }
    if (!$picked) {
        $picked = array('settings' => true, 'domain' => true, 'errors' => true);
    }
    return array_keys($picked);
}

function studio_access_minutes($value) {
    $minutes = (int) $value;
    return in_array($minutes, array(15, 30, 60, 120, 1440), true) ? $minutes : 30;
}

function studio_access_sweep($orgId) {
    $now = db_now();
    $orgId = (int) $orgId;
    $status = 'expired';
    $stmt = db()->prepare(
        "UPDATE support_access SET status = ?, updated_at = ?
         WHERE organization_id = ? AND status = 'active' AND expires_at > 0 AND expires_at < ?"
    );
    $stmt->bind_param('siii', $status, $now, $orgId, $now);
    $stmt->execute();
}

function studio_access_public($row) {
    if (!$row) {
        return null;
    }
    $scopes = studio_access_clean_scopes((string) $row['scopes']);
    $catalog = studio_access_scopes();
    $labels = array();
    foreach ($scopes as $key) {
        $labels[] = $catalog[$key];
    }
    $agent = 'Campaign Studio';
    $requestedBy = (int) $row['requested_by'];
    if ($requestedBy > 0 && function_exists('studio_find_user_by_email_id')) {
        $user = studio_find_user_by_email_id($requestedBy);
        if ($user) {
            $name = trim((string) $user['display_name']);
            $agent = $name !== '' ? $name : (string) $user['email'];
        }
    }
    return array(
        'id' => (int) $row['id'],
        'organizationId' => (int) $row['organization_id'],
        'reason' => (string) $row['reason'],
        'scopes' => $scopes,
        'scopeLabels' => $labels,
        'status' => (string) $row['status'],
        'minutes' => (int) $row['minutes'],
        'agent' => $agent,
        'startedAt' => (int) $row['started_at'],
        'expiresAt' => (int) $row['expires_at'],
        'at' => (int) $row['created_at']
    );
}

function studio_access_current($orgId) {
    $orgId = (int) $orgId;
    studio_access_sweep($orgId);
    $stmt = db()->prepare(
        "SELECT * FROM support_access
         WHERE organization_id = ? AND status IN ('requested', 'active')
         ORDER BY id DESC LIMIT 1"
    );
    $stmt->bind_param('i', $orgId);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    return studio_access_public($row);
}

function studio_access_log($orgId) {
    $orgId = (int) $orgId;
    studio_access_sweep($orgId);
    $stmt = db()->prepare('SELECT * FROM support_access WHERE organization_id = ? ORDER BY id DESC LIMIT 8');
    $stmt->bind_param('i', $orgId);
    $stmt->execute();
    $result = $stmt->get_result();
    $rows = array();
    while ($row = $result->fetch_assoc()) {
        $rows[] = studio_access_public($row);
    }
    return $rows;
}

function studio_access_audit($orgId, $action, $detail) {
    $old = studio_org_id();
    studio_set_org((int) $orgId);
    studio_audit($action, $detail);
    studio_set_org($old);
}

function studio_access_request($item) {
    studio_require_platform();
    $orgId = (int) (isset($item['organizationId']) ? $item['organizationId'] : 0);
    $org = studio_public_org($orgId);
    if (!$org) {
        return array('ok' => false, 'error' => 'Choose an institution first.');
    }
    $current = studio_access_current($orgId);
    if ($current && $current['status'] === 'active') {
        return array('ok' => false, 'error' => 'This institution already has an open support session.');
    }
    if ($current && $current['status'] === 'requested') {
        return array('ok' => false, 'error' => 'A request is already waiting for this institution.');
    }
    $reason = studio_text(isset($item['reason']) ? $item['reason'] : '', 500);
    if ($reason === '') {
        $reason = 'Investigate a support request.';
    }
    $scopes = implode(',', studio_access_clean_scopes(isset($item['scopes']) ? $item['scopes'] : array()));
    $minutes = studio_access_minutes(isset($item['minutes']) ? $item['minutes'] : 30);
    $by = studio_actor_id();
    $now = db_now();
    $status = 'requested';
    $stmt = db()->prepare(
        'INSERT INTO support_access (organization_id, requested_by, decided_by, reason, scopes, status, minutes, started_at, expires_at, created_at, updated_at)
         VALUES (?, ?, 0, ?, ?, ?, ?, 0, 0, ?, ?)'
    );
    $stmt->bind_param('iisssiii', $orgId, $by, $reason, $scopes, $status, $minutes, $now, $now);
    $stmt->execute();
    studio_notify($orgId, 0, 'access', 'Support is requesting access to your workspace', $reason, 'help#access');
    studio_access_audit($orgId, 'support.access.request', $reason);
    return array('ok' => true, 'access' => studio_access_current($orgId));
}

function studio_access_row($id, $orgId) {
    $id = (int) $id;
    $orgId = (int) $orgId;
    $stmt = db()->prepare('SELECT * FROM support_access WHERE id = ? AND organization_id = ? LIMIT 1');
    $stmt->bind_param('ii', $id, $orgId);
    $stmt->execute();
    return $stmt->get_result()->fetch_assoc();
}

function studio_access_decide($item) {
    if (studio_actor_role() === 'platform') {
        return array('ok' => false, 'error' => 'The institution owner or an admin approves workspace access.');
    }
    studio_require_org_admin();
    $orgId = studio_org_id();
    $id = (int) (isset($item['id']) ? $item['id'] : 0);
    $row = studio_access_row($id, $orgId);
    if (!$row || (string) $row['status'] !== 'requested') {
        return array('ok' => false, 'error' => 'There is no access request waiting.');
    }
    $decision = isset($item['decision']) ? (string) $item['decision'] : '';
    $now = db_now();
    $by = studio_actor_id();
    if ($decision === 'deny') {
        $status = 'denied';
        $stmt = db()->prepare('UPDATE support_access SET status = ?, decided_by = ?, updated_at = ? WHERE id = ? AND organization_id = ?');
        $stmt->bind_param('siiii', $status, $by, $now, $id, $orgId);
        $stmt->execute();
        studio_audit('support.access.deny', (string) $row['reason']);
        return array('ok' => true, 'access' => null);
    }
    if ($decision !== 'approve') {
        return array('ok' => false, 'error' => 'Approve or deny the request.');
    }
    $minutes = studio_access_minutes(isset($item['minutes']) ? $item['minutes'] : $row['minutes']);
    $expires = $now + ($minutes * 60000);
    $status = 'active';
    $stmt = db()->prepare(
        'UPDATE support_access SET status = ?, minutes = ?, started_at = ?, expires_at = ?, decided_by = ?, updated_at = ?
         WHERE id = ? AND organization_id = ?'
    );
    $stmt->bind_param('siiiiiii', $status, $minutes, $now, $expires, $by, $now, $id, $orgId);
    $stmt->execute();
    studio_audit('support.access.approve', $minutes . ' minutes');
    return array('ok' => true, 'access' => studio_access_current($orgId));
}

function studio_access_grant($item) {
    if (studio_actor_role() === 'platform') {
        return array('ok' => false, 'error' => 'Request access from Support. The institution approves it.');
    }
    studio_require_org_admin();
    $orgId = studio_org_id();
    $current = studio_access_current($orgId);
    if ($current && $current['status'] === 'active') {
        return array('ok' => false, 'error' => 'A support session is already open. Revoke it before starting another.');
    }
    if ($current && $current['status'] === 'requested') {
        $item['id'] = $current['id'];
        $item['decision'] = 'approve';
        return studio_access_decide($item);
    }
    $reason = studio_text(isset($item['reason']) ? $item['reason'] : '', 500);
    if ($reason === '') {
        $reason = 'Granted by the organization.';
    }
    $scopes = implode(',', studio_access_clean_scopes(isset($item['scopes']) ? $item['scopes'] : array()));
    $minutes = studio_access_minutes(isset($item['minutes']) ? $item['minutes'] : 30);
    $by = studio_actor_id();
    $now = db_now();
    $expires = $now + ($minutes * 60000);
    $status = 'active';
    $stmt = db()->prepare(
        'INSERT INTO support_access (organization_id, requested_by, decided_by, reason, scopes, status, minutes, started_at, expires_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->bind_param('iiisssiiiii', $orgId, $by, $by, $reason, $scopes, $status, $minutes, $now, $expires, $now, $now);
    $stmt->execute();
    studio_audit('support.access.grant', $minutes . ' minutes');
    return array('ok' => true, 'access' => studio_access_current($orgId));
}

function studio_access_revoke($item) {
    $orgId = studio_org_id();
    if (studio_actor_role() === 'platform' && !empty($item['organizationId'])) {
        $orgId = (int) $item['organizationId'];
    } else {
        studio_require_org_admin();
    }
    $id = (int) (isset($item['id']) ? $item['id'] : 0);
    if ($id < 1) {
        $current = studio_access_current($orgId);
        $id = $current ? (int) $current['id'] : 0;
    }
    $row = studio_access_row($id, $orgId);
    if (!$row || !in_array((string) $row['status'], array('requested', 'active'), true)) {
        return array('ok' => false, 'error' => 'There is no open support session.');
    }
    $now = db_now();
    $status = 'revoked';
    $by = studio_actor_id();
    $stmt = db()->prepare('UPDATE support_access SET status = ?, decided_by = ?, updated_at = ? WHERE id = ? AND organization_id = ?');
    $stmt->bind_param('siiii', $status, $by, $now, $id, $orgId);
    $stmt->execute();
    studio_access_audit($orgId, 'support.access.revoke', (string) $row['reason']);
    studio_notify($orgId, 0, 'access', 'Support access was revoked', 'The timed workspace session is closed.', 'help#access');
    return array('ok' => true, 'access' => studio_access_current($orgId));
}

function studio_org_domains($orgId) {
    $orgId = (int) $orgId;
    $stmt = db()->prepare('SELECT domain, spf, dkim, dmarc FROM sending_domains WHERE organization_id = ? ORDER BY id DESC LIMIT 5');
    $stmt->bind_param('i', $orgId);
    $stmt->execute();
    $result = $stmt->get_result();
    $rows = array();
    while ($row = $result->fetch_assoc()) {
        $rows[] = array(
            'domain' => (string) $row['domain'],
            'spf' => (int) $row['spf'] === 1,
            'dkim' => (int) $row['dkim'] === 1,
            'dmarc' => (int) $row['dmarc'] === 1
        );
    }
    return $rows;
}

function studio_live_alerts() {
    $org = function_exists('studio_public_org') ? studio_public_org(studio_org_id()) : null;
    $alerts = array();
    if (!$org) {
        return $alerts;
    }
    $quota = (int) $org['monthlyQuota'];
    $sent = (int) $org['sentThisMonth'];
    if ($quota > 0 && $sent >= (int) floor($quota * 0.8)) {
        $alerts[] = array(
            'kind' => 'billing',
            'title' => 'You have used ' . (int) round(($sent / $quota) * 100) . '% of this month’s sends',
            'body' => number_format($sent) . ' of ' . number_format($quota) . ' sends.',
            'href' => 'billing'
        );
    }
    $ends = isset($org['subscriptionEnds']) ? (int) $org['subscriptionEnds'] : 0;
    if ($ends > 0 && $ends > db_now() && $ends < db_now() + (7 * 86400000)) {
        $alerts[] = array(
            'kind' => 'billing',
            'title' => 'Your subscription ends soon',
            'body' => 'Review the plan before sending stops.',
            'href' => 'billing'
        );
    }
    if ((int) $org['id'] > 1) {
        $domains = studio_org_domains((int) $org['id']);
        $verified = false;
        foreach ($domains as $domain) {
            if ($domain['spf'] && $domain['dkim'] && $domain['dmarc']) {
                $verified = true;
            }
        }
        if (!$verified) {
            $alerts[] = array(
                'kind' => 'domain',
                'title' => $domains ? 'Your sending domain is not fully verified' : 'Add a sending domain',
                'body' => 'SPF, DKIM, and DMARC need to pass before external mail is reliable.',
                'href' => 'settings#domains'
            );
        }
    }
    $access = studio_access_current((int) $org['id']);
    if ($access && $access['status'] === 'requested') {
        $alerts[] = array(
            'kind' => 'access',
            'title' => 'Support is requesting access',
            'body' => $access['reason'],
            'href' => 'help#access'
        );
    }
    if ($access && $access['status'] === 'active') {
        $alerts[] = array(
            'kind' => 'access',
            'title' => 'Support is in your workspace',
            'body' => 'You can revoke this session at any time.',
            'href' => 'help#access'
        );
    }
    return $alerts;
}

function studio_help_articles() {
    return array(
        array(
            'id' => 'send',
            'title' => 'Send a campaign',
            'body' => 'Add people in Directory or Audiences, write the message in Compose or start from a template, then send a test to yourself before the full list. Personalization uses {{first_name}} and {{organization_name}}.'
        ),
        array(
            'id' => 'domain',
            'title' => 'Verify the sending domain',
            'body' => 'In Settings → Domain, enter the domain and generate DNS records. At your DNS host, add SPF (TXT on the root), DKIM (from your mail provider), and DMARC (TXT on _dmarc). If the panel already appends your domain, use the short host names (@, _dmarc, mail._domainkey). Save, wait for propagation, then press Check DNS. External mail stays unreliable until all three pass.'
        ),
        array(
            'id' => 'people',
            'title' => 'Contacts, departments, and audiences',
            'body' => 'Directory holds employees and external contacts. Departments let you write to a whole team. Audiences are the lists you send to, including saved filters.'
        ),
        array(
            'id' => 'billing',
            'title' => 'Plan and usage',
            'body' => 'Billing shows the current plan, the monthly send allowance, and how to request a change. Campaign Studio does not charge a card in this build. The platform activates the term.'
        ),
        array(
            'id' => 'access',
            'title' => 'When support needs to look inside',
            'body' => 'Support does not keep a permanent key to your workspace. They request scopes and a time limit. An owner or admin approves it, watches the session, and can revoke it. Every visit is on the audit log.'
        ),
        array(
            'id' => 'roles',
            'title' => 'Owner, admin, and member',
            'body' => 'The owner runs the institution, including billing and other admins. An admin runs the workspace. A member uses inbox, compose, and the directory. The owner cannot create a second owner.'
        )
    );
}

function studio_ticket_peek($orgId) {
    $orgId = (int) $orgId;
    $stmt = db()->prepare(
        'SELECT subject, category, priority, status, updated_at FROM support_tickets WHERE organization_id = ? LIMIT 1'
    );
    $stmt->bind_param('i', $orgId);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if (!$row) {
        return null;
    }
    return array(
        'subject' => (string) $row['subject'],
        'category' => (string) $row['category'],
        'priority' => (string) $row['priority'],
        'status' => (string) $row['status'],
        'updatedAt' => (int) $row['updated_at']
    );
}

function studio_releases() {
    $result = db()->query('SELECT id, title, summary, released_on, created_at FROM product_releases ORDER BY id DESC LIMIT 12');
    $rows = array();
    while ($result && ($row = $result->fetch_assoc())) {
        $rows[] = array(
            'id' => (int) $row['id'],
            'title' => (string) $row['title'],
            'summary' => (string) $row['summary'],
            'releasedOn' => (string) $row['released_on'],
            'at' => (int) $row['created_at']
        );
    }
    return $rows;
}

function studio_getting_started() {
    $dash = studio_institution_dashboard();
    $ready = isset($dash['ready']) && is_array($dash['ready']) ? $dash['ready'] : array();
    $verified = false;
    if (studio_org_id() > 1) {
        foreach (studio_org_domains(studio_org_id()) as $domain) {
            if ($domain['spf'] && $domain['dkim'] && $domain['dmarc']) {
                $verified = true;
            }
        }
    } else {
        $verified = true;
    }
    return array(
        array('id' => 'plan', 'label' => 'Subscription is active', 'done' => !empty($ready['subscription']), 'href' => 'billing'),
        array('id' => 'mail', 'label' => 'Sender is ready', 'done' => !empty($ready['mail']), 'href' => 'settings#sender'),
        array('id' => 'domain', 'label' => 'Sending domain is verified', 'done' => $verified, 'href' => 'settings#domains'),
        array('id' => 'people', 'label' => 'People or an audience exist', 'done' => !empty($ready['audience']), 'href' => 'people'),
        array('id' => 'template', 'label' => 'A template is saved', 'done' => !empty($ready['message']), 'href' => 'templates'),
        array('id' => 'sent', 'label' => 'A campaign has been sent', 'done' => !empty($ready['sent']), 'href' => 'compose')
    );
}

function studio_self_service($full) {
    studio_require_session();
    $notes = studio_notifications_list();
    $orgId = studio_org_id();
    $payload = array(
        'ok' => true,
        'notifications' => $notes['items'],
        'unread' => $notes['unread'],
        'notice' => function_exists('studio_ops_active_notice') ? studio_ops_active_notice() : null,
        'alerts' => studio_live_alerts(),
        'access' => studio_access_current($orgId),
        'status' => studio_public_status(),
        'canManage' => studio_actor_role() !== 'platform' && studio_is_org_admin(),
        'scopeCatalog' => studio_access_scopes()
    );
    if (!$full) {
        return $payload;
    }
    $messages = studio_support_rows($orgId);
    if (count($messages) > 8) {
        $messages = array_slice($messages, -8);
    }
    $payload['articles'] = studio_help_articles();
    $payload['releases'] = studio_releases();
    $payload['started'] = studio_getting_started();
    $payload['accessLog'] = studio_access_log($orgId);
    $payload['ticket'] = studio_ticket_peek($orgId);
    $payload['messages'] = $messages;
    $payload['audit'] = studio_is_org_admin() ? studio_org_audit(30) : array();
    return $payload;
}

function studio_ops_view($view) {
    if ($view === 'public_config') {
        studio_emit(studio_public_config());
        return true;
    }
    if ($view === 'status') {
        studio_emit(array('status' => studio_public_status()));
        return true;
    }
    if ($view === 'contact_messages') {
        studio_emit(studio_contact_messages_list());
        return true;
    }
    if ($view === 'platform_mail') {
        studio_emit(studio_platform_mail_config_view());
        return true;
    }
    if ($view === 'help') {
        studio_emit(studio_self_service(true));
        return true;
    }
    if ($view === 'help_feed') {
        studio_emit(studio_self_service(false));
        return true;
    }
    if ($view === 'notifications') {
        studio_require_session();
        $notes = studio_notifications_list(80);
        studio_emit(array(
            'ok' => true,
            'notifications' => $notes['items'],
            'unread' => $notes['unread']
        ));
        return true;
    }
    if ($view === 'platform_ops') {
        studio_emit(studio_ops_board());
        return true;
    }
    if ($view === 'units') {
        studio_emit(array('units' => studio_units()));
        return true;
    }
    if ($view === 'sessions') {
        studio_emit(array('sessions' => studio_list_sessions(), 'logins' => studio_login_history(studio_org_id(), 30)));
        return true;
    }
    if (strpos($view, 'unit_people') === 0) {
        $id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
        studio_emit(array('people' => studio_unit_people($id)));
        return true;
    }
    if ($view === 'org_detail') {
        $id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
        $result = studio_org_detail($id);
        if (empty($result['ok'])) {
            library_deny(404, $result['error']);
        }
        studio_emit($result);
        return true;
    }
    return false;
}

function studio_delete_ids($table, $ids, $orgColumn = '') {
    $allowed = array('studio_audit' => true, 'subscriptions' => true, 'login_events' => true, 'campaign_recipients' => true, 'replies' => true);
    if (empty($allowed[$table])) {
        return array('ok' => false, 'error' => 'That list cannot be deleted.');
    }
    $clean = array();
    foreach ((array) $ids as $id) {
        $n = (int) $id;
        if ($n > 0) {
            $clean[$n] = $n;
        }
    }
    $clean = array_values($clean);
    if (!$clean) {
        return array('ok' => false, 'error' => 'Choose at least one item.');
    }
    if (count($clean) > 50) {
        return array('ok' => false, 'error' => 'Delete up to 50 at a time.');
    }
    $deleted = 0;
    $org = studio_org_id();
    foreach ($clean as $id) {
        if ($orgColumn === 'organization_id') {
            $stmt = db()->prepare("DELETE FROM `{$table}` WHERE id = ? AND organization_id = ?");
            $stmt->bind_param('ii', $id, $org);
        } else {
            $stmt = db()->prepare("DELETE FROM `{$table}` WHERE id = ?");
            $stmt->bind_param('i', $id);
        }
        $stmt->execute();
        if ($stmt->affected_rows > 0) {
            $deleted += 1;
        }
    }
    if ($deleted === 0) {
        return array('ok' => false, 'error' => 'Those records were not deleted.');
    }
    return array('ok' => true, 'deleted' => $deleted);
}

function studio_audit_delete($item, $orgOnly) {
    if ($orgOnly) {
        studio_require_org_admin();
    } else {
        studio_require_platform();
    }
    $result = studio_delete_ids('studio_audit', studio_collect_ids($item), $orgOnly ? 'organization_id' : '');
    if (!empty($result['ok']) && $orgOnly) {
        $result['audit'] = studio_org_audit(40);
    }
    return $result;
}

function studio_subscription_delete($item) {
    studio_require_platform();
    $result = studio_delete_ids('subscriptions', studio_collect_ids($item));
    if (!empty($result['ok'])) {
        studio_audit('billing.record_delete', (string) $result['deleted']);
    }
    return $result;
}

function studio_login_delete($item) {
    studio_require_platform();
    $result = studio_delete_ids('login_events', studio_collect_ids($item));
    if (!empty($result['ok'])) {
        studio_audit('login.delete', (string) $result['deleted']);
    }
    return $result;
}

function studio_suspicious_clear($item) {
    studio_require_platform();
    $pairs = isset($item['pairs']) && is_array($item['pairs']) ? $item['pairs'] : array();
    if (count($pairs) > 50) {
        return array('ok' => false, 'error' => 'Clear up to 50 at a time.');
    }
    $deleted = 0;
    foreach ($pairs as $pair) {
        if (!is_array($pair)) {
            continue;
        }
        $email = strtolower(trim((string) (isset($pair['email']) ? $pair['email'] : '')));
        $ip = substr(preg_replace('/[^0-9a-fA-F:.]/', '', (string) (isset($pair['ip']) ? $pair['ip'] : '')), 0, 64);
        if ($email === '' && $ip === '') {
            continue;
        }
        $stmt = db()->prepare("DELETE FROM login_events WHERE email = ? AND ip = ? AND outcome IN ('failed', 'blocked')");
        $stmt->bind_param('ss', $email, $ip);
        $stmt->execute();
        $deleted += max(0, (int) $stmt->affected_rows);
    }
    if ($deleted === 0) {
        return array('ok' => false, 'error' => 'Those sign-in failures were already cleared.');
    }
    studio_audit('login.suspicious_clear', (string) $deleted);
    return array('ok' => true, 'deleted' => $deleted);
}

function studio_recipient_delete($item) {
    studio_require_platform();
    $result = studio_delete_ids('campaign_recipients', studio_collect_ids($item));
    if (!empty($result['ok'])) {
        studio_audit('mail.row_delete', (string) $result['deleted']);
    }
    return $result;
}

function studio_replies_delete($item) {
    studio_require_org_admin();
    $result = studio_delete_ids('replies', studio_collect_ids($item), 'organization_id');
    if (!empty($result['ok'])) {
        studio_audit('replies.delete', (string) $result['deleted']);
    }
    return $result;
}

function studio_activity_delete($item) {
    studio_require_platform();
    $refs = isset($item['refs']) && is_array($item['refs']) ? $item['refs'] : array();
    if (!$refs && isset($item['ref'])) {
        $refs = array($item['ref']);
    }
    if (count($refs) > 50) {
        return array('ok' => false, 'error' => 'Delete up to 50 at a time.');
    }
    $allowed = array(
        'sx_programs' => true, 'sx_registrations' => true, 'sx_flows' => true, 'sx_messages' => true,
        'sx_memberships' => true, 'sx_signals' => true, 'sx_approvals' => true, 'sx_submissions' => true,
        'nk_invoices' => true, 'nk_deals' => true, 'nk_surveys' => true, 'campaigns' => true
    );
    $seen = array();
    $deleted = 0;
    $failed = 0;
    foreach ($refs as $ref) {
        $ref = (string) $ref;
        if (!preg_match('/^(sx_[a-z]+|nk_[a-z]+|campaigns):([A-Za-z0-9_-]{1,80})$/', $ref, $match)) {
            $failed += 1;
            continue;
        }
        $table = $match[1];
        $rid = $match[2];
        if (empty($allowed[$table]) || isset($seen[$ref])) {
            continue;
        }
        $seen[$ref] = true;
        if ($table === 'campaigns') {
            if (studio_retire_row('campaigns', $rid, 'trash')) {
                $deleted += 1;
            } else {
                $failed += 1;
            }
            continue;
        }
        $stmt = db()->prepare("DELETE FROM `{$table}` WHERE id = ?");
        if (ctype_digit($rid)) {
            $n = (int) $rid;
            $stmt->bind_param('i', $n);
        } else {
            $stmt->bind_param('s', $rid);
        }
        $stmt->execute();
        if ($stmt->affected_rows > 0) {
            $deleted += 1;
        } else {
            $failed += 1;
        }
    }
    if ($deleted === 0) {
        return array('ok' => false, 'error' => 'Those records were not deleted.');
    }
    studio_audit('activity.delete', (string) $deleted);
    $warning = $failed ? ($deleted . ' deleted. ' . $failed . ' could not be removed.') : '';
    return array('ok' => true, 'deleted' => $deleted, 'warning' => $warning);
}

function studio_ops_dispatch($kind, $action, $body) {
    $item = isset($body['item']) && is_array($body['item']) ? $body['item'] : $body;
    $id = isset($body['id']) ? (int) $body['id'] : (isset($item['id']) ? (int) $item['id'] : 0);

    if ($kind === 'platform') {
        if ($action === 'settings') {
            studio_emit(studio_save_platform_settings($item));
        }
        if ($action === 'mail_save') {
            $result = studio_platform_mail_save($item);
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit($result);
        }
        if ($action === 'mail_test') {
            $result = studio_platform_mail_test($item);
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit($result);
        }
        if ($action === 'contact_status') {
            $result = studio_contact_message_status($id, isset($item['status']) ? (string) $item['status'] : 'replied');
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit($result);
        }
        if ($action === 'contact_delete') {
            $result = studio_contact_message_delete($id);
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit($result);
        }
        if ($action === 'contact_reply') {
            $result = studio_contact_message_reply($id, isset($item['message']) ? (string) $item['message'] : '');
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit($result);
        }
        if ($action === 'plan_save') {
            $result = studio_save_plan($item);
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit($result);
        }
        if ($action === 'org_delete') {
            $result = studio_org_delete($id);
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit($result);
        }
        if ($action === 'org_delete_many') {
            $result = studio_delete_batch(studio_collect_ids($item), 'studio_org_delete');
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit($result);
        }
        if ($action === 'user_delete_many') {
            $result = studio_delete_batch(studio_collect_ids($item), 'studio_team_remove');
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit($result);
        }
        if ($action === 'audit_delete') {
            $result = studio_audit_delete($item, !empty($item['orgOnly']));
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit($result);
        }
        if ($action === 'subscription_delete') {
            $result = studio_subscription_delete($item);
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit($result);
        }
        if ($action === 'login_delete') {
            $result = studio_login_delete($item);
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit($result);
        }
        if ($action === 'suspicious_clear') {
            $result = studio_suspicious_clear($item);
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit($result);
        }
        if ($action === 'recipient_delete') {
            $result = studio_recipient_delete($item);
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit($result);
        }
        if ($action === 'activity_delete') {
            $result = studio_activity_delete($item);
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit($result);
        }
        if ($action === 'plan_delete') {
            $ids = isset($item['ids']) && is_array($item['ids']) ? $item['ids'] : array(isset($item['id']) ? $item['id'] : '');
            $result = studio_plans_delete($ids);
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit($result);
        }
        if ($action === 'org_detail') {
            $result = studio_org_detail($id);
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit($result);
        }
        if ($action === 'retry') {
            $result = studio_retry_failed($id);
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit($result);
        }
        if ($action === 'suppress_add') {
            $result = studio_global_suppress(isset($item['email']) ? $item['email'] : '', isset($item['reason']) ? $item['reason'] : 'manual');
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit($result);
        }
        if ($action === 'suppress_remove') {
            $emails = array();
            if (!empty($item['emails']) && is_array($item['emails'])) {
                $emails = $item['emails'];
            } elseif (!empty($item['email'])) {
                $emails = array($item['email']);
            }
            if (!$emails) {
                library_deny(400, 'Choose an address.');
            }
            $last = array('ok' => true, 'suppressions' => studio_list_suppressions());
            foreach ($emails as $email) {
                $last = studio_global_unsuppress($email);
            }
            studio_emit($last);
        }
        if ($action === 'ticket') {
            $result = studio_ticket_update($item);
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit($result);
        }
        if ($action === 'notice_save') {
            studio_emit(studio_notice_save($item));
        }
        if ($action === 'notice_delete') {
            $ids = array();
            if (!empty($item['ids']) && is_array($item['ids'])) {
                $ids = $item['ids'];
            } else {
                $ids = array(isset($body['id']) ? $body['id'] : (isset($item['id']) ? $item['id'] : 0));
            }
            $result = studio_notice_delete_many($ids);
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit($result);
        }
        if ($action === 'notify_send') {
            $result = studio_notify_send($item);
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit($result);
        }
        if ($action === 'user_force_reset') {
            $result = studio_force_password_reset($id);
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit($result);
        }
        if ($action === 'domain') {
            $result = studio_save_domain($item);
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit($result);
        }
        if ($action === 'domain_delete') {
            $result = studio_delete_domain($id);
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit($result);
        }
    }

    if ($kind === 'units' && $action === 'upsert') {
        if (!empty($body['items']) && is_array($body['items'])) {
            $result = studio_save_units_bulk($body['items']);
        } else {
            $result = studio_save_unit($item);
        }
        if (empty($result['ok'])) {
            library_deny(400, $result['error']);
        }
        studio_emit($result);
    }
    if ($kind === 'units' && $action === 'delete') {
        studio_emit(studio_delete_unit($id));
    }
    if ($kind === 'account' && $action === '2fa_begin') {
        $result = studio_2fa_begin(studio_actor_id());
        if (empty($result['ok'])) {
            library_deny(400, $result['error']);
        }
        studio_emit($result);
    }
    if ($kind === 'account' && $action === '2fa_confirm') {
        $result = studio_2fa_confirm(
            isset($item['code']) ? $item['code'] : '',
            isset($item['device']) ? $item['device'] : ''
        );
        if (empty($result['ok'])) {
            library_deny(400, $result['error']);
        }
        studio_emit($result);
    }
    if ($kind === 'account' && $action === '2fa_disable') {
        $result = studio_2fa_disable(isset($item['code']) ? $item['code'] : '');
        if (empty($result['ok'])) {
            library_deny(400, $result['error']);
        }
        studio_emit($result);
    }
    if ($kind === 'account' && $action === '2fa_device') {
        $result = studio_2fa_rename_device(isset($item['name']) ? $item['name'] : '');
        if (empty($result['ok'])) {
            library_deny(400, $result['error']);
        }
        studio_emit($result);
    }
    if ($kind === 'account' && $action === 'sessions') {
        studio_emit(array('ok' => true, 'sessions' => studio_list_sessions()));
    }
    if ($kind === 'account' && $action === 'revoke') {
        $result = studio_revoke_session(isset($item['token']) ? $item['token'] : '', !empty($item['all']));
        if (empty($result['ok'])) {
            library_deny(400, $result['error']);
        }
        studio_emit($result);
    }
    if ($kind === 'institution' && $action === 'domain') {
        $result = studio_save_domain($item);
        if (empty($result['ok'])) {
            library_deny(400, $result['error']);
        }
        studio_emit($result);
    }
    if ($kind === 'institution' && $action === 'dns_host') {
        studio_require_session();
        if (studio_actor_role() !== 'platform') {
            studio_require_org_admin();
        }
        $result = studio_detect_dns_host(isset($item['domain']) ? $item['domain'] : '');
        if (empty($result['ok'])) {
            library_deny(400, $result['error']);
        }
        studio_emit($result);
    }
    if ($kind === 'contacts' && $action === 'status') {
        $result = studio_contact_set_status($id, empty($item['inactive']));
        if (empty($result['ok'])) {
            library_deny(400, $result['error']);
        }
        studio_emit($result);
    }
    if ($kind === 'replies' && $action === 'update') {
        $result = studio_reply_update($item);
        if (empty($result['ok'])) {
            library_deny(400, $result['error']);
        }
        studio_emit($result);
    }
    if ($kind === 'replies' && $action === 'delete') {
        $result = studio_replies_delete($item);
        if (empty($result['ok'])) {
            library_deny(400, $result['error']);
        }
        studio_emit($result);
    }
    if ($kind === 'help') {
        if ($action === 'read') {
            $result = studio_notifications_read($item);
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit(studio_self_service(false));
        }
        if ($action === 'delete') {
            $result = studio_notifications_delete($item);
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit(studio_self_service(false));
        }
        if ($action === 'audit_delete') {
            $result = studio_audit_delete($item, true);
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit($result);
        }
        if ($action === 'access_request') {
            $result = studio_access_request($item);
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit($result);
        }
        if ($action === 'access_decide') {
            $result = studio_access_decide($item);
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit($result);
        }
        if ($action === 'access_grant') {
            $result = studio_access_grant($item);
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit($result);
        }
        if ($action === 'access_revoke') {
            $result = studio_access_revoke($item);
            if (empty($result['ok'])) {
                library_deny(400, $result['error']);
            }
            studio_emit($result);
        }
        library_deny(400, 'That help action is not available.');
    }
    if ($kind === 'support' && $action === 'ticket') {
        if (studio_actor_role() !== 'platform') {
            library_deny(403, 'Only a platform admin can update tickets.');
        }
        $result = studio_ticket_update($item);
        if (empty($result['ok'])) {
            library_deny(400, $result['error']);
        }
        studio_emit($result);
    }
    return false;
}

function studio_public_config() {
    $settings = studio_platform_settings();
    $contactEmail = !empty($settings['contactEmail']) ? (string) $settings['contactEmail'] : (string) $settings['supportEmail'];
    $payments = function_exists('studio_payment_status') ? studio_payment_status() : array(
        'currency' => $settings['currency'],
        'paystack' => false,
        'stripe' => false,
        'momo' => false,
        'bank' => false
    );
    $plans = function_exists('studio_plans') ? studio_plans() : array();
    $geo = function_exists('studio_detect_request_geo') ? studio_detect_request_geo() : array();
    return array(
        'ok' => true,
        'geo' => $geo,
        'public' => array(
            'name' => (string) $settings['name'],
            'description' => (string) $settings['description'],
            'platformUrl' => (string) $settings['platformUrl'],
            'logoUrl' => (string) $settings['logoUrl'],
            'faviconUrl' => (string) $settings['faviconUrl'],
            'supportEmail' => (string) $settings['supportEmail'],
            'contactEmail' => $contactEmail,
            'supportPhone' => (string) $settings['supportPhone'],
            'supportHours' => (string) $settings['supportHours'],
            'contactLocation' => (string) $settings['contactLocation'],
            'publicContactEnabled' => !empty($settings['publicContactEnabled']),
            'platformStatus' => (string) $settings['platformStatus'],
            'maintenanceMode' => !empty($settings['maintenanceMode']),
            'orgRegistration' => (string) $settings['orgRegistration'],
            'googleEnabled' => !empty($settings['googleEnabled']),
            'authPassword' => !empty($settings['authPassword']),
            'currency' => isset($payments['currency']) && $payments['currency'] !== '' ? (string) $payments['currency'] : (string) $settings['currency'],
            'trialDays' => (int) $settings['trialDays'],
            'trialSends' => (int) $settings['trialSends'],
            'plans' => $plans,
            'paymentMethods' => array(
                'paystack' => !empty($payments['paystack']),
                'stripe' => !empty($payments['stripe']),
                'momo' => !empty($payments['momo']),
                'bank' => !empty($payments['bank'])
            )
        )
    );
}

function studio_submit_public_contact($item) {
    if (!is_array($item)) {
        return array('ok' => false, 'error' => 'Please fill out the contact form.');
    }
    $settings = studio_platform_settings();
    if (empty($settings['publicContactEnabled'])) {
        return array('ok' => false, 'error' => 'Public contact submissions are currently paused.');
    }
    $name = studio_text(isset($item['name']) ? $item['name'] : '', 120);
    $email = strtolower(trim((string) (isset($item['email']) ? $item['email'] : '')));
    $org = studio_text(isset($item['organization']) ? $item['organization'] : '', 160);
    $subject = studio_text(isset($item['subject']) ? $item['subject'] : '', 200);
    $message = trim(strip_tags((string) (isset($item['message']) ? $item['message'] : '')));
    $source = studio_text(isset($item['source']) ? $item['source'] : 'home', 60);

    if ($name === '' || strlen($name) < 2) {
        return array('ok' => false, 'error' => 'Please enter your name.');
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        return array('ok' => false, 'error' => 'Please enter a valid email address.');
    }
    if ($message === '' || strlen($message) < 6) {
        return array('ok' => false, 'error' => 'Please write a short message so we know how to help.');
    }
    if (strlen($message) > 4000) {
        $message = substr($message, 0, 4000);
    }
    if ($subject === '') {
        $subject = 'General inquiry';
    }

    $ip = isset($_SERVER['REMOTE_ADDR']) ? substr((string) $_SERVER['REMOTE_ADDR'], 0, 64) : '';
    $since = db_now() - 3600000;
    if ($ip !== '') {
        $rateStmt = db()->prepare('SELECT COUNT(*) AS n FROM contact_messages WHERE ip_address = ? AND created_at > ?');
        $rateStmt->bind_param('si', $ip, $since);
        $rateStmt->execute();
        $rateRow = $rateStmt->get_result()->fetch_assoc();
        if ($rateRow && (int) $rateRow['n'] >= 8) {
            return array('ok' => false, 'error' => 'Too many messages sent recently. Please try again in an hour.');
        }
    }

    $receiveEmail = !empty($settings['contactEmail']) ? (string) $settings['contactEmail'] : (string) $settings['supportEmail'];
    if ($receiveEmail === '' && function_exists('studio_relay_sender')) {
        $relay = studio_relay_sender();
        $receiveEmail = (string) $relay['fromEmail'];
    }
    $emailSent = 0;
    $emailError = '';
    if (!function_exists('brevo_send_platform_system_mail') && is_file(__DIR__ . '/mailer.php')) {
        require_once __DIR__ . '/mailer.php';
    }
    if ($receiveEmail !== '' && function_exists('brevo_send_platform_system_mail')) {
        $brand = !empty($settings['name']) ? (string) $settings['name'] : 'Campaign Studio';
        $html = '<div style="font-family:Inter,Arial,sans-serif;max-width:620px;margin:0 auto;padding:24px;background:#f8fafc;border-radius:16px;">'
            . '<div style="background:#0f172a;color:#ffffff;padding:18px 22px;border-radius:12px 12px 0 0;">'
            . '<p style="margin:0;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#86efac;">' . htmlspecialchars($brand, ENT_QUOTES, 'UTF-8') . ' · Contact Inquiry</p>'
            . '<h2 style="margin:6px 0 0;font-size:20px;">' . htmlspecialchars($subject, ENT_QUOTES, 'UTF-8') . '</h2>'
            . '</div>'
            . '<div style="background:#ffffff;border:1px solid #e2e8f0;border-top:none;padding:22px;border-radius:0 0 12px 12px;">'
            . '<p style="margin:0 0 6px;font-size:14px;color:#334155;"><strong>From:</strong> ' . htmlspecialchars($name, ENT_QUOTES, 'UTF-8') . ' &lt;' . htmlspecialchars($email, ENT_QUOTES, 'UTF-8') . '&gt;</p>'
            . ($org !== '' ? '<p style="margin:0 0 14px;font-size:14px;color:#334155;"><strong>Organization:</strong> ' . htmlspecialchars($org, ENT_QUOTES, 'UTF-8') . '</p>' : '')
            . '<div style="margin-top:14px;padding:16px;background:#f8fafc;border-radius:10px;border:1px solid #e2e8f0;color:#0f172a;font-size:14px;line-height:1.6;white-space:pre-wrap;">' . htmlspecialchars($message, ENT_QUOTES, 'UTF-8') . '</div>'
            . '<p style="margin:16px 0 0;font-size:12px;color:#64748b;">Reply directly to this email to respond to ' . htmlspecialchars($name, ENT_QUOTES, 'UTF-8') . '.</p>'
            . '</div></div>';
        $plain = "New contact form inquiry on {$brand}\nFrom: {$name} <{$email}>" . ($org !== '' ? "\nOrganization: {$org}" : '') . "\nSubject: {$subject}\n\n{$message}";
        $sent = brevo_send_platform_system_mail($receiveEmail, $brand . ' Team', '[Contact] ' . $subject . ' — ' . $name, $html, $plain, $email, $name);
        if (!empty($sent['ok'])) {
            $emailSent = 1;
        } else {
            $emailError = studio_text(isset($sent['error']) ? (string) $sent['error'] : 'SMTP not configured', 280);
        }
        $autoReply = trim((string) (isset($settings['contactAutoReply']) ? $settings['contactAutoReply'] : ''));
        if ($emailSent === 1 && $autoReply !== '') {
            $arHtml = '<div style="font-family:Inter,Arial,sans-serif;max-width:580px;margin:0 auto;padding:24px;color:#0f172a;">'
                . '<p>Hi ' . htmlspecialchars($name, ENT_QUOTES, 'UTF-8') . ',</p>'
                . '<p style="white-space:pre-wrap;line-height:1.6;">' . htmlspecialchars($autoReply, ENT_QUOTES, 'UTF-8') . '</p>'
                . '<p style="color:#64748b;font-size:13px;">— ' . htmlspecialchars($brand, ENT_QUOTES, 'UTF-8') . '</p></div>';
            brevo_send_platform_system_mail($email, $name, 'We received your message — ' . $brand, $arHtml, "Hi {$name},\n\n{$autoReply}\n\n— {$brand}", $receiveEmail, $brand);
        }
    }

    $now = db_now();
    $status = 'new';
    $stmt = db()->prepare(
        'INSERT INTO contact_messages (name, email, organization, subject, message, source_page, status, delivered_to, email_sent, email_error, ip_address, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->bind_param('ssssssssissi', $name, $email, $org, $subject, $message, $source, $status, $receiveEmail, $emailSent, $emailError, $ip, $now);
    $stmt->execute();
    $newId = (int) $stmt->insert_id;

    if (function_exists('studio_notify_platform')) {
        $preview = $name . ($org !== '' ? ' (' . $org . ')' : '') . ': ' . substr($message, 0, 140);
        studio_notify_platform('support', 'New contact message: ' . $subject, $preview, 'admin#support');
    }
    return array(
        'ok' => true,
        'id' => $newId,
        'emailSent' => $emailSent === 1,
        'message' => 'Thank you! Your message has been received and routed to our team.'
    );
}

function studio_contact_messages_list() {
    studio_require_platform();
    $res = db()->query(
        'SELECT id, name, email, organization, subject, message, source_page, status, delivered_to, email_sent, email_error, created_at
         FROM contact_messages
         ORDER BY id DESC
         LIMIT 120'
    );
    $items = array();
    $unread = 0;
    while ($res && ($row = $res->fetch_assoc())) {
        if ((string) $row['status'] === 'new') {
            $unread += 1;
        }
        $items[] = array(
            'id' => (int) $row['id'],
            'name' => (string) $row['name'],
            'email' => (string) $row['email'],
            'organization' => (string) $row['organization'],
            'subject' => (string) $row['subject'],
            'message' => (string) $row['message'],
            'sourcePage' => (string) $row['source_page'],
            'status' => (string) $row['status'],
            'deliveredTo' => (string) $row['delivered_to'],
            'emailSent' => !empty($row['email_sent']),
            'emailError' => (string) $row['email_error'],
            'createdAt' => (int) $row['created_at']
        );
    }
    return array('ok' => true, 'messages' => $items, 'unread' => $unread);
}

function studio_contact_message_status($id, $status) {
    studio_require_platform();
    $id = (int) $id;
    if ($id < 1) {
        return array('ok' => false, 'error' => 'Select a message first.');
    }
    if (!in_array($status, array('new', 'replied', 'archived'), true)) {
        $status = 'replied';
    }
    $stmt = db()->prepare('UPDATE contact_messages SET status = ? WHERE id = ?');
    $stmt->bind_param('si', $status, $id);
    $stmt->execute();
    return array('ok' => true, 'messages' => studio_contact_messages_list()['messages']);
}

function studio_contact_message_delete($id) {
    studio_require_platform();
    $id = (int) $id;
    if ($id < 1) {
        return array('ok' => false, 'error' => 'Select a message first.');
    }
    $stmt = db()->prepare('DELETE FROM contact_messages WHERE id = ?');
    $stmt->bind_param('i', $id);
    $stmt->execute();
    return array('ok' => true, 'messages' => studio_contact_messages_list()['messages']);
}

function studio_contact_message_reply($id, $replyText) {
    studio_require_platform();
    $id = (int) $id;
    $replyText = trim(strip_tags((string) $replyText));
    if ($id < 1 || $replyText === '') {
        return array('ok' => false, 'error' => 'Write a reply message first.');
    }
    $stmt = db()->prepare('SELECT * FROM contact_messages WHERE id = ? LIMIT 1');
    $stmt->bind_param('i', $id);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if (!$row) {
        return array('ok' => false, 'error' => 'Contact message not found.');
    }
    if (!function_exists('brevo_send_platform_system_mail') && is_file(__DIR__ . '/mailer.php')) {
        require_once __DIR__ . '/mailer.php';
    }
    $settings = studio_platform_settings();
    $brand = !empty($settings['name']) ? (string) $settings['name'] : 'Campaign Studio';
    $replyTo = !empty($settings['contactEmail']) ? (string) $settings['contactEmail'] : (string) $settings['supportEmail'];
    $html = '<div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#0f172a;line-height:1.6;">'
        . '<p>Hi ' . htmlspecialchars((string) $row['name'], ENT_QUOTES, 'UTF-8') . ',</p>'
        . '<div style="white-space:pre-wrap;">' . htmlspecialchars($replyText, ENT_QUOTES, 'UTF-8') . '</div>'
        . '<hr style="border:none;border-top:1px solid #e2e8f0;margin:20px 0;">'
        . '<p style="font-size:12px;color:#64748b;">— ' . htmlspecialchars($brand, ENT_QUOTES, 'UTF-8') . '</p></div>';
    $sent = brevo_send_platform_system_mail(
        (string) $row['email'],
        (string) $row['name'],
        'Re: ' . (string) $row['subject'],
        $html,
        $replyText,
        $replyTo,
        $brand
    );
    if (empty($sent['ok'])) {
        return array('ok' => false, 'error' => isset($sent['error']) ? (string) $sent['error'] : 'Could not send reply email.');
    }
    $done = 'replied';
    $upd = db()->prepare('UPDATE contact_messages SET status = ? WHERE id = ?');
    $upd->bind_param('si', $done, $id);
    $upd->execute();
    studio_audit('contact.reply', 'Replied to ' . (string) $row['email']);
    return array('ok' => true, 'messages' => studio_contact_messages_list()['messages']);
}

function studio_platform_mail_config_view() {
    studio_require_platform();
    if (!function_exists('brevo_platform_config') && is_file(__DIR__ . '/mailer.php')) {
        require_once __DIR__ . '/mailer.php';
    }
    $smtp = function_exists('brevo_platform_config') ? brevo_platform_config() : array();
    $relay = function_exists('studio_relay_sender') ? studio_relay_sender() : array('fromEmail' => '', 'fromName' => '', 'noreplyEmail' => '');
    $settings = studio_platform_settings();
    $ready = function_exists('brevo_smtp_ready') ? brevo_smtp_ready($smtp) : false;
    return array(
        'ok' => true,
        'mail' => array(
            'ready' => $ready,
            'provider' => isset($smtp['provider']) && $smtp['provider'] !== ''
                ? (string) $smtp['provider']
                : (function_exists('brevo_smtp_provider_from_host') ? brevo_smtp_provider_from_host(isset($smtp['host']) ? $smtp['host'] : '') : 'webmail'),
            'host' => isset($smtp['host']) ? (string) $smtp['host'] : '',
            'port' => isset($smtp['port']) ? (int) $smtp['port'] : 587,
            'encryption' => isset($smtp['encryption']) ? (string) $smtp['encryption'] : 'tls',
            'username' => isset($smtp['username']) ? (string) $smtp['username'] : '',
            'passwordSet' => !empty($smtp['password']),
            'fromName' => (string) $relay['fromName'],
            'fromEmail' => (string) $relay['fromEmail'],
            'noreplyEmail' => (string) $relay['noreplyEmail'],
            'contactEmail' => (string) $settings['contactEmail'],
            'supportEmail' => (string) $settings['supportEmail'],
            'supportPhone' => (string) $settings['supportPhone'],
            'supportHours' => (string) $settings['supportHours'],
            'contactLocation' => (string) $settings['contactLocation'],
            'contactAutoReply' => (string) $settings['contactAutoReply'],
            'publicContactEnabled' => !empty($settings['publicContactEnabled'])
        )
    );
}

function studio_platform_mail_save($item) {
    studio_require_platform();
    if (!is_array($item)) {
        return array('ok' => false, 'error' => 'Invalid mail configuration.');
    }
    if (!function_exists('brevo_platform_config') && is_file(__DIR__ . '/mailer.php')) {
        require_once __DIR__ . '/mailer.php';
    }
    // 1. Save sender & public contact receiving settings
    $relayPayload = array();
    if (array_key_exists('fromName', $item)) {
        $relayPayload['fromName'] = (string) $item['fromName'];
    }
    if (array_key_exists('fromEmail', $item)) {
        $relayPayload['fromEmail'] = (string) $item['fromEmail'];
    }
    if (array_key_exists('noreplyEmail', $item)) {
        $relayPayload['noreplyEmail'] = (string) $item['noreplyEmail'];
    }
    if (!empty($relayPayload)) {
        $r = studio_save_relay_sender($relayPayload);
        if (empty($r['ok'])) {
            return $r;
        }
    }
    $platPatch = array();
    foreach (array('contactEmail', 'supportEmail', 'supportPhone', 'supportHours', 'contactLocation', 'contactAutoReply', 'publicContactEnabled') as $k) {
        if (array_key_exists($k, $item)) {
            $platPatch[$k] = $item[$k];
        }
    }
    if (!empty($platPatch)) {
        studio_save_platform_settings($platPatch);
    }

    // 2. Save & verify platform SMTP if host/username/password supplied
    $wantsSmtp = !empty($item['saveSmtp']) || array_key_exists('host', $item) || array_key_exists('username', $item) || !empty($item['password']);
    if ($wantsSmtp) {
        $current = brevo_platform_config();
        $host = trim((string) (isset($item['host']) && $item['host'] !== '' ? $item['host'] : $current['host']));
        $port = isset($item['port']) && (int) $item['port'] > 0 ? (int) $item['port'] : (int) $current['port'];
        $enc = isset($item['encryption']) && $item['encryption'] !== '' ? strtolower(trim((string) $item['encryption'])) : (string) $current['encryption'];
        $user = array_key_exists('username', $item) ? trim((string) $item['username']) : (string) $current['username'];
        $pass = !empty($item['password']) ? brevo_clean_secret($item['password']) : (string) $current['password'];
        $provider = isset($item['provider']) && $item['provider'] !== '' ? strtolower(trim((string) $item['provider'])) : brevo_smtp_provider_from_host($host);
        if ($host === '' || $user === '' || $pass === '') {
            return array('ok' => false, 'error' => 'Enter your SMTP host, username, and password/app key.');
        }
        $candidate = brevo_normalize_config(array(
            'provider' => $provider,
            'host' => $host,
            'port' => $port,
            'encryption' => $enc,
            'username' => $user,
            'password' => $pass
        ));
        if (empty($item['skipVerify'])) {
            try {
                brevo_verify_smtp($candidate);
            } catch (Throwable $err) {
                return array('ok' => false, 'error' => $err->getMessage());
            }
        }
        studio_save_org_json_for(1, 'smtp_json', $candidate);
        db_save_scope('smtp', $candidate);
        studio_audit('platform.smtp', 'Platform SMTP updated (' . $host . ')');
        if (function_exists('studio_live_touch')) {
            studio_live_touch(0);
        }
    }
    return studio_platform_mail_config_view();
}

function studio_platform_mail_test($item) {
    studio_require_platform();
    if (!function_exists('brevo_send_platform_system_mail') && is_file(__DIR__ . '/mailer.php')) {
        require_once __DIR__ . '/mailer.php';
    }
    $settings = studio_platform_settings();
    $to = trim((string) (isset($item['to']) ? $item['to'] : ''));
    if ($to === '') {
        $to = !empty($settings['contactEmail']) ? (string) $settings['contactEmail'] : (string) $settings['supportEmail'];
    }
    if (!filter_var($to, FILTER_VALIDATE_EMAIL)) {
        return array('ok' => false, 'error' => 'Enter a valid destination email address for the test.');
    }
    $brand = !empty($settings['name']) ? (string) $settings['name'] : 'Campaign Studio';
    $html = '<div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#f8fafc;border-radius:14px;">'
        . '<h2 style="margin:0 0 8px;color:#0f172a;">Platform SMTP Test Successful</h2>'
        . '<p style="color:#334155;font-size:14px;line-height:1.6;">This test email confirms that your <strong>' . htmlspecialchars($brand, ENT_QUOTES, 'UTF-8') . '</strong> platform SMTP and sender identity are connected and working.</p>'
        . '<p style="color:#64748b;font-size:12px;">Contact form inquiries and support alerts will deliver to: <strong>' . htmlspecialchars((string) $settings['contactEmail'], ENT_QUOTES, 'UTF-8') . '</strong></p>'
        . '</div>';
    return brevo_send_platform_system_mail($to, $brand . ' Admin', $brand . ' — Platform SMTP Test', $html, "Platform SMTP test successful for {$brand}.");
}
