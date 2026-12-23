<?php
/**
 * Operating layer on top of Nkabom: programs, branching automation,
 * a shared inbox, memberships, field tools, records, signals, and connections.
 */
if (isset($_SERVER['SCRIPT_FILENAME']) && realpath((string) $_SERVER['SCRIPT_FILENAME']) === realpath(__FILE__)) {
    http_response_code(403);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Forbidden';
    exit;
}

require_once __DIR__ . '/nkabom.php';

function suite_migrate() {
    static $done = false;
    if ($done) {
        return;
    }
    $done = true;
    nkabom_migrate();
    $tables = array(
        "CREATE TABLE IF NOT EXISTS sx_programs (
            id int unsigned NOT NULL AUTO_INCREMENT,
            organization_id int unsigned NOT NULL,
            name varchar(200) NOT NULL,
            summary varchar(2000) NOT NULL DEFAULT '',
            venue varchar(200) NOT NULL DEFAULT '',
            starts_at bigint NOT NULL DEFAULT 0,
            ends_at bigint NOT NULL DEFAULT 0,
            capacity int unsigned NOT NULL DEFAULT 0,
            price_cents int unsigned NOT NULL DEFAULT 0,
            currency char(3) NOT NULL DEFAULT 'GHS',
            status varchar(20) NOT NULL DEFAULT 'draft',
            public_token varchar(40) NOT NULL,
            created_at bigint NOT NULL,
            updated_at bigint NOT NULL,
            PRIMARY KEY (id),
            UNIQUE KEY uq_sx_program_token (public_token),
            KEY idx_sx_program_org (organization_id, starts_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS sx_sessions (
            id int unsigned NOT NULL AUTO_INCREMENT,
            organization_id int unsigned NOT NULL,
            program_id int unsigned NOT NULL,
            name varchar(160) NOT NULL,
            room varchar(120) NOT NULL DEFAULT '',
            starts_at bigint NOT NULL DEFAULT 0,
            PRIMARY KEY (id),
            KEY idx_sx_session_program (program_id, starts_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS sx_registrations (
            id int unsigned NOT NULL AUTO_INCREMENT,
            organization_id int unsigned NOT NULL,
            program_id int unsigned NOT NULL,
            email varchar(190) NOT NULL,
            name varchar(200) NOT NULL DEFAULT '',
            phone varchar(40) NOT NULL DEFAULT '',
            status varchar(20) NOT NULL DEFAULT 'applied',
            ticket_code varchar(40) NOT NULL,
            paid tinyint(1) NOT NULL DEFAULT 0,
            amount_cents int unsigned NOT NULL DEFAULT 0,
            invoice_token varchar(40) NOT NULL DEFAULT '',
            checked_in_at bigint DEFAULT NULL,
            certificate_token varchar(40) NOT NULL DEFAULT '',
            note varchar(500) NOT NULL DEFAULT '',
            created_at bigint NOT NULL,
            PRIMARY KEY (id),
            UNIQUE KEY uq_sx_reg_ticket (ticket_code),
            UNIQUE KEY uq_sx_reg_person (program_id, email),
            KEY idx_sx_reg_org (organization_id, status)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS sx_attendance (
            id int unsigned NOT NULL AUTO_INCREMENT,
            registration_id int unsigned NOT NULL,
            session_id int unsigned NOT NULL,
            created_at bigint NOT NULL,
            PRIMARY KEY (id),
            UNIQUE KEY uq_sx_attend (registration_id, session_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS sx_flows (
            id int unsigned NOT NULL AUTO_INCREMENT,
            organization_id int unsigned NOT NULL,
            name varchar(160) NOT NULL,
            trigger_key varchar(40) NOT NULL,
            definition_json longtext NOT NULL,
            active tinyint(1) NOT NULL DEFAULT 1,
            created_at bigint NOT NULL,
            PRIMARY KEY (id),
            KEY idx_sx_flow_org (organization_id, trigger_key, active)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS sx_flow_runs (
            id int unsigned NOT NULL AUTO_INCREMENT,
            flow_id int unsigned NOT NULL,
            organization_id int unsigned NOT NULL,
            email varchar(190) NOT NULL,
            node_key varchar(40) NOT NULL,
            status varchar(20) NOT NULL DEFAULT 'active',
            next_at bigint NOT NULL DEFAULT 0,
            context_json longtext NOT NULL,
            created_at bigint NOT NULL,
            updated_at bigint NOT NULL,
            PRIMARY KEY (id),
            KEY idx_sx_run_due (organization_id, status, next_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS sx_messages (
            id int unsigned NOT NULL AUTO_INCREMENT,
            organization_id int unsigned NOT NULL,
            email varchar(190) NOT NULL,
            channel varchar(24) NOT NULL,
            direction varchar(8) NOT NULL DEFAULT 'out',
            subject varchar(300) NOT NULL DEFAULT '',
            body varchar(2000) NOT NULL DEFAULT '',
            status varchar(20) NOT NULL DEFAULT 'logged',
            assignee varchar(190) NOT NULL DEFAULT '',
            send_after bigint NOT NULL DEFAULT 0,
            created_at bigint NOT NULL,
            PRIMARY KEY (id),
            KEY idx_sx_msg_org (organization_id, created_at),
            KEY idx_sx_msg_hold (organization_id, status, send_after)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS sx_plans (
            id int unsigned NOT NULL AUTO_INCREMENT,
            organization_id int unsigned NOT NULL,
            name varchar(160) NOT NULL,
            benefits varchar(1000) NOT NULL DEFAULT '',
            amount_cents int unsigned NOT NULL DEFAULT 0,
            currency char(3) NOT NULL DEFAULT 'GHS',
            interval_days int unsigned NOT NULL DEFAULT 30,
            active tinyint(1) NOT NULL DEFAULT 1,
            created_at bigint NOT NULL,
            PRIMARY KEY (id),
            KEY idx_sx_plan_org (organization_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS sx_memberships (
            id int unsigned NOT NULL AUTO_INCREMENT,
            organization_id int unsigned NOT NULL,
            plan_id int unsigned NOT NULL,
            email varchar(190) NOT NULL,
            status varchar(20) NOT NULL DEFAULT 'active',
            public_token varchar(40) NOT NULL,
            started_at bigint NOT NULL,
            renews_at bigint NOT NULL DEFAULT 0,
            last_paid_at bigint DEFAULT NULL,
            PRIMARY KEY (id),
            UNIQUE KEY uq_sx_member_token (public_token),
            UNIQUE KEY uq_sx_member_plan (plan_id, email),
            KEY idx_sx_member_org (organization_id, status, renews_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS sx_forms (
            id int unsigned NOT NULL AUTO_INCREMENT,
            organization_id int unsigned NOT NULL,
            title varchar(200) NOT NULL,
            public_token varchar(40) NOT NULL,
            schema_json longtext NOT NULL,
            requires_approval tinyint(1) NOT NULL DEFAULT 0,
            active tinyint(1) NOT NULL DEFAULT 1,
            created_at bigint NOT NULL,
            PRIMARY KEY (id),
            UNIQUE KEY uq_sx_form_token (public_token),
            KEY idx_sx_form_org (organization_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS sx_submissions (
            id int unsigned NOT NULL AUTO_INCREMENT,
            organization_id int unsigned NOT NULL,
            form_id int unsigned NOT NULL,
            email varchar(190) NOT NULL DEFAULT '',
            answers_json longtext NOT NULL,
            status varchar(20) NOT NULL DEFAULT 'received',
            created_at bigint NOT NULL,
            PRIMARY KEY (id),
            KEY idx_sx_sub_org (organization_id, status, created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS sx_documents (
            id int unsigned NOT NULL AUTO_INCREMENT,
            organization_id int unsigned NOT NULL,
            email varchar(190) NOT NULL DEFAULT '',
            program_id int unsigned NOT NULL DEFAULT 0,
            title varchar(200) NOT NULL,
            body varchar(4000) NOT NULL DEFAULT '',
            status varchar(20) NOT NULL DEFAULT 'draft',
            created_at bigint NOT NULL,
            signed_at bigint DEFAULT NULL,
            PRIMARY KEY (id),
            KEY idx_sx_doc_org (organization_id, status)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS sx_approvals (
            id int unsigned NOT NULL AUTO_INCREMENT,
            organization_id int unsigned NOT NULL,
            kind varchar(40) NOT NULL,
            ref_id varchar(80) NOT NULL DEFAULT '',
            title varchar(200) NOT NULL,
            assignee_role varchar(40) NOT NULL DEFAULT '',
            status varchar(20) NOT NULL DEFAULT 'pending',
            note varchar(500) NOT NULL DEFAULT '',
            created_at bigint NOT NULL,
            decided_at bigint DEFAULT NULL,
            PRIMARY KEY (id),
            KEY idx_sx_appr_org (organization_id, status, created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS sx_custom_fields (
            id int unsigned NOT NULL AUTO_INCREMENT,
            organization_id int unsigned NOT NULL,
            label varchar(120) NOT NULL,
            key_name varchar(40) NOT NULL,
            field_type varchar(20) NOT NULL DEFAULT 'text',
            PRIMARY KEY (id),
            UNIQUE KEY uq_sx_field (organization_id, key_name)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS sx_custom_values (
            id int unsigned NOT NULL AUTO_INCREMENT,
            organization_id int unsigned NOT NULL,
            field_id int unsigned NOT NULL,
            email varchar(190) NOT NULL,
            value varchar(500) NOT NULL DEFAULT '',
            PRIMARY KEY (id),
            UNIQUE KEY uq_sx_value (field_id, email)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS sx_api_keys (
            id int unsigned NOT NULL AUTO_INCREMENT,
            organization_id int unsigned NOT NULL,
            label varchar(120) NOT NULL,
            token_prefix varchar(16) NOT NULL,
            token_hash char(64) NOT NULL,
            revoked tinyint(1) NOT NULL DEFAULT 0,
            created_at bigint NOT NULL,
            last_used_at bigint DEFAULT NULL,
            PRIMARY KEY (id),
            UNIQUE KEY uq_sx_key_hash (token_hash),
            KEY idx_sx_key_org (organization_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS sx_webhooks (
            id int unsigned NOT NULL AUTO_INCREMENT,
            organization_id int unsigned NOT NULL,
            url varchar(300) NOT NULL,
            events varchar(300) NOT NULL DEFAULT '',
            secret varchar(64) NOT NULL DEFAULT '',
            active tinyint(1) NOT NULL DEFAULT 1,
            created_at bigint NOT NULL,
            PRIMARY KEY (id),
            KEY idx_sx_hook_org (organization_id, active)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS sx_webhook_log (
            id int unsigned NOT NULL AUTO_INCREMENT,
            webhook_id int unsigned NOT NULL,
            event_key varchar(40) NOT NULL,
            status_code int NOT NULL DEFAULT 0,
            detail varchar(300) NOT NULL DEFAULT '',
            created_at bigint NOT NULL,
            PRIMARY KEY (id),
            KEY idx_sx_hook_log (webhook_id, created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS sx_signals (
            id int unsigned NOT NULL AUTO_INCREMENT,
            organization_id int unsigned NOT NULL,
            email varchar(190) NOT NULL DEFAULT '',
            kind varchar(40) NOT NULL,
            score int NOT NULL DEFAULT 0,
            title varchar(200) NOT NULL,
            detail varchar(500) NOT NULL DEFAULT '',
            status varchar(20) NOT NULL DEFAULT 'open',
            created_at bigint NOT NULL,
            PRIMARY KEY (id),
            KEY idx_sx_signal_org (organization_id, status, created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS sx_brand (
            organization_id int unsigned NOT NULL,
            public_name varchar(200) NOT NULL DEFAULT '',
            accent varchar(20) NOT NULL DEFAULT '#0f6b4c',
            sms_url varchar(300) NOT NULL DEFAULT '',
            whatsapp_url varchar(300) NOT NULL DEFAULT '',
            approval_cents int unsigned NOT NULL DEFAULT 0,
            quiet_start tinyint unsigned NOT NULL DEFAULT 0,
            quiet_end tinyint unsigned NOT NULL DEFAULT 0,
            updated_at bigint NOT NULL,
            PRIMARY KEY (organization_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS sx_roles (
            id int unsigned NOT NULL AUTO_INCREMENT,
            organization_id int unsigned NOT NULL,
            email varchar(190) NOT NULL,
            role_key varchar(40) NOT NULL,
            created_at bigint NOT NULL,
            PRIMARY KEY (id),
            UNIQUE KEY uq_sx_role (organization_id, email, role_key)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );
    foreach ($tables as $sql) {
        db()->query($sql);
    }
    nkabom_ensure_column('contacts', 'preferred_channel', "varchar(24) NOT NULL DEFAULT ''");
}

function suite_token() {
    return bin2hex(random_bytes(8));
}

function suite_url($path) {
    $path = ltrim((string) $path, '/');
    $host = isset($_SERVER['HTTP_HOST']) ? (string) $_SERVER['HTTP_HOST'] : '';
    if ($host === '') {
        return $path;
    }
    $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
    $prefix = rtrim(str_replace('\\', '/', dirname(isset($_SERVER['SCRIPT_NAME']) ? (string) $_SERVER['SCRIPT_NAME'] : '')), '/');
    return $scheme . '://' . $host . $prefix . '/' . $path;
}

function suite_org_name($org) {
    $stmt = db()->prepare('SELECT name FROM organizations WHERE id = ?');
    $stmt->bind_param('i', $org);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    return $row ? (string) $row['name'] : 'Organization';
}

function suite_brand($org) {
    $stmt = db()->prepare('SELECT * FROM sx_brand WHERE organization_id = ?');
    $stmt->bind_param('i', $org);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if (!$row) {
        return array(
            'publicName' => suite_org_name($org),
            'accent' => '#0f6b4c',
            'smsUrl' => '',
            'whatsappUrl' => '',
            'approvalCents' => 0,
            'quietStart' => 0,
            'quietEnd' => 0
        );
    }
    return array(
        'publicName' => $row['public_name'] !== '' ? (string) $row['public_name'] : suite_org_name($org),
        'accent' => (string) $row['accent'],
        'smsUrl' => (string) $row['sms_url'],
        'whatsappUrl' => (string) $row['whatsapp_url'],
        'approvalCents' => (int) $row['approval_cents'],
        'quietStart' => (int) $row['quiet_start'],
        'quietEnd' => (int) $row['quiet_end']
    );
}

function suite_is_quiet($brand) {
    $start = (int) $brand['quietStart'];
    $end = (int) $brand['quietEnd'];
    if ($start === $end) {
        return false;
    }
    $hour = (int) date('G');
    if ($start < $end) {
        return $hour >= $start && $hour < $end;
    }
    return $hour >= $start || $hour < $end;
}

function suite_touch_contact($org, $email, $name, $phone) {
    $email = nkabom_email($email);
    if ($email === '') {
        return '';
    }
    $name = nkabom_text($name, 200);
    $phone = nkabom_text($phone, 40);
    $now = db_now();
    $source = 'program';
    $stmt = db()->prepare(
        'INSERT INTO contacts (organization_id, email, name, phone, consent, source, lifecycle, created_at, updated_at)
         VALUES (?, ?, ?, ?, 1, ?, \'active\', ?, ?)
         ON DUPLICATE KEY UPDATE
            name = IF(name = \'\', VALUES(name), name),
            phone = IF(phone = \'\', VALUES(phone), phone),
            updated_at = VALUES(updated_at)'
    );
    $stmt->bind_param('issssii', $org, $email, $name, $phone, $source, $now, $now);
    $stmt->execute();
    return $email;
}

function suite_program_public($row, $taken) {
    return array(
        'id' => (int) $row['id'],
        'name' => (string) $row['name'],
        'summary' => (string) $row['summary'],
        'venue' => (string) $row['venue'],
        'startsAt' => (int) $row['starts_at'],
        'endsAt' => (int) $row['ends_at'],
        'capacity' => (int) $row['capacity'],
        'taken' => (int) $taken,
        'price' => ((int) $row['price_cents']) / 100,
        'priceCents' => (int) $row['price_cents'],
        'currency' => (string) $row['currency'],
        'status' => (string) $row['status'],
        'token' => (string) $row['public_token'],
        'registerUrl' => suite_url('register.php?t=' . $row['public_token']),
        'kioskUrl' => suite_url('attend.php?t=' . $row['public_token'])
    );
}

function suite_programs($org) {
    $stmt = db()->prepare('SELECT * FROM sx_programs WHERE organization_id = ? ORDER BY starts_at DESC, id DESC');
    $stmt->bind_param('i', $org);
    $stmt->execute();
    $result = $stmt->get_result();
    $programs = array();
    while ($row = $result->fetch_assoc()) {
        $count = db()->prepare("SELECT COUNT(*) AS n FROM sx_registrations WHERE program_id = ? AND status <> 'cancelled'");
        $pid = (int) $row['id'];
        $count->bind_param('i', $pid);
        $count->execute();
        $n = $count->get_result()->fetch_assoc();
        $programs[] = suite_program_public($row, $n ? $n['n'] : 0);
    }
    $sessions = array();
    $sess = db()->prepare('SELECT * FROM sx_sessions WHERE organization_id = ? ORDER BY starts_at, id');
    $sess->bind_param('i', $org);
    $sess->execute();
    $sres = $sess->get_result();
    while ($row = $sres->fetch_assoc()) {
        $sessions[] = array(
            'id' => (int) $row['id'],
            'programId' => (int) $row['program_id'],
            'name' => (string) $row['name'],
            'room' => (string) $row['room'],
            'startsAt' => (int) $row['starts_at']
        );
    }
    $regs = array();
    $rst = db()->prepare('SELECT * FROM sx_registrations WHERE organization_id = ? ORDER BY created_at DESC LIMIT 500');
    $rst->bind_param('i', $org);
    $rst->execute();
    $rres = $rst->get_result();
    while ($row = $rres->fetch_assoc()) {
        $regs[] = suite_registration_public($row);
    }
    return array('programs' => $programs, 'sessions' => $sessions, 'registrations' => $regs);
}

function suite_registration_public($row) {
    return array(
        'id' => (int) $row['id'],
        'programId' => (int) $row['program_id'],
        'email' => (string) $row['email'],
        'name' => (string) $row['name'],
        'phone' => (string) $row['phone'],
        'status' => (string) $row['status'],
        'ticket' => (string) $row['ticket_code'],
        'paid' => (int) $row['paid'] === 1,
        'amount' => ((int) $row['amount_cents']) / 100,
        'currency' => '',
        'checkedInAt' => $row['checked_in_at'] !== null ? (int) $row['checked_in_at'] : 0,
        'certificateUrl' => $row['certificate_token'] !== '' ? suite_url('cert.php?t=' . $row['certificate_token']) : '',
        'payUrl' => $row['invoice_token'] !== '' ? suite_url('pay.php?t=' . $row['invoice_token']) : '',
        'note' => (string) $row['note'],
        'createdAt' => (int) $row['created_at']
    );
}

function suite_find_program($org, $id) {
    $stmt = db()->prepare('SELECT * FROM sx_programs WHERE id = ? AND organization_id = ?');
    $stmt->bind_param('ii', $id, $org);
    $stmt->execute();
    return $stmt->get_result()->fetch_assoc();
}

function suite_save_program($org, $item) {
    $name = nkabom_text(isset($item['name']) ? $item['name'] : '', 200);
    if ($name === '') {
        nkabom_fail('A program needs a name.');
    }
    $summary = nkabom_body(isset($item['summary']) ? $item['summary'] : '', 2000);
    $venue = nkabom_text(isset($item['venue']) ? $item['venue'] : '', 200);
    $starts = isset($item['startsAt']) ? (int) $item['startsAt'] : 0;
    $ends = isset($item['endsAt']) ? (int) $item['endsAt'] : 0;
    $capacity = max(0, (int) (isset($item['capacity']) ? $item['capacity'] : 0));
    $cents = nkabom_cents(isset($item['price']) ? $item['price'] : 0);
    $currency = strtoupper(substr(preg_replace('/[^A-Za-z]/', '', isset($item['currency']) ? (string) $item['currency'] : 'GHS'), 0, 3));
    if ($currency === '') {
        $currency = 'GHS';
    }
    $status = isset($item['status']) ? (string) $item['status'] : 'draft';
    if (!in_array($status, array('draft', 'open', 'closed'), true)) {
        $status = 'draft';
    }
    $now = db_now();
    $id = (int) (isset($item['id']) ? $item['id'] : 0);
    if ($id > 0 && suite_find_program($org, $id)) {
        $stmt = db()->prepare('UPDATE sx_programs SET name=?, summary=?, venue=?, starts_at=?, ends_at=?, capacity=?, price_cents=?, currency=?, status=?, updated_at=? WHERE id=? AND organization_id=?');
        $stmt->bind_param('sssiiiissiii', $name, $summary, $venue, $starts, $ends, $capacity, $cents, $currency, $status, $now, $id, $org);
        $stmt->execute();
    } else {
        $token = suite_token();
        $stmt = db()->prepare('INSERT INTO sx_programs (organization_id, name, summary, venue, starts_at, ends_at, capacity, price_cents, currency, status, public_token, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
        $stmt->bind_param('isssiiiisssii', $org, $name, $summary, $venue, $starts, $ends, $capacity, $cents, $currency, $status, $token, $now, $now);
        $stmt->execute();
    }
    suite_ensure_defaults($org);
    return suite_programs($org);
}

function suite_delete_program($org, $id) {
    if (!suite_find_program($org, $id)) {
        nkabom_fail('That program is not in this workspace.');
    }
    $regs = db()->prepare('SELECT id FROM sx_registrations WHERE program_id = ? AND organization_id = ?');
    $regs->bind_param('ii', $id, $org);
    $regs->execute();
    $result = $regs->get_result();
    while ($row = $result->fetch_assoc()) {
        $regId = (int) $row['id'];
        $att = db()->prepare('DELETE FROM sx_attendance WHERE registration_id = ?');
        $att->bind_param('i', $regId);
        $att->execute();
    }
    $delRegs = db()->prepare('DELETE FROM sx_registrations WHERE program_id = ? AND organization_id = ?');
    $delRegs->bind_param('ii', $id, $org);
    $delRegs->execute();
    $delSessions = db()->prepare('DELETE FROM sx_sessions WHERE program_id = ? AND organization_id = ?');
    $delSessions->bind_param('ii', $id, $org);
    $delSessions->execute();
    $del = db()->prepare('DELETE FROM sx_programs WHERE id = ? AND organization_id = ?');
    $del->bind_param('ii', $id, $org);
    $del->execute();
    return suite_programs($org);
}

function suite_save_session($org, $item) {
    $programId = (int) (isset($item['programId']) ? $item['programId'] : 0);
    $name = nkabom_text(isset($item['name']) ? $item['name'] : '', 160);
    if (!$programId || $name === '' || !suite_find_program($org, $programId)) {
        nkabom_fail('Choose a program and name the session.');
    }
    $room = nkabom_text(isset($item['room']) ? $item['room'] : '', 120);
    $starts = isset($item['startsAt']) ? (int) $item['startsAt'] : 0;
    $stmt = db()->prepare('INSERT INTO sx_sessions (organization_id, program_id, name, room, starts_at) VALUES (?, ?, ?, ?, ?)');
    $stmt->bind_param('iissi', $org, $programId, $name, $room, $starts);
    $stmt->execute();
    return suite_programs($org);
}

function suite_open_invoice($org, $email, $title, $cents, $currency, $note) {
    if ($cents < 1) {
        return '';
    }
    $token = suite_token();
    $now = db_now();
    $number = '';
    $stmt = db()->prepare("INSERT INTO nk_invoices (organization_id, email, number, title, amount_cents, currency, method, status, public_token, campaign_id, note, created_at) VALUES (?, ?, ?, ?, ?, ?, '', 'open', ?, '', ?, ?)");
    $stmt->bind_param('isssisssi', $org, $email, $number, $title, $cents, $currency, $token, $note, $now);
    $stmt->execute();
    $id = (int) db()->insert_id;
    $number = 'NK-' . date('ymd') . '-' . $id;
    $upd = db()->prepare('UPDATE nk_invoices SET number = ? WHERE id = ?');
    $upd->bind_param('si', $number, $id);
    $upd->execute();
    nkabom_note($org, $email, 'payment', 'invoice', $title, nkabom_money($cents, $currency) . ' · ' . $number, (string) $id);
    return $token;
}

function suite_register_person($org, $program, $email, $name, $phone, $note) {
    $email = suite_touch_contact($org, $email, $name, $phone);
    if ($email === '' || !$program) {
        return array('ok' => false, 'error' => 'Add a valid email address.');
    }
    $programId = (int) $program['id'];
    $exists = db()->prepare('SELECT id FROM sx_registrations WHERE program_id = ? AND email = ?');
    $exists->bind_param('is', $programId, $email);
    $exists->execute();
    if ($exists->get_result()->fetch_assoc()) {
        return array('ok' => false, 'error' => 'This person is already registered.');
    }
    $takenStmt = db()->prepare("SELECT COUNT(*) AS n FROM sx_registrations WHERE program_id = ? AND status <> 'cancelled'");
    $takenStmt->bind_param('i', $programId);
    $takenStmt->execute();
    $taken = (int) $takenStmt->get_result()->fetch_assoc()['n'];
    $capacity = (int) $program['capacity'];
    $status = ($capacity > 0 && $taken >= $capacity) ? 'waitlist' : 'applied';
    $cents = (int) $program['price_cents'];
    $paid = $cents < 1 && $status !== 'waitlist' ? 1 : 0;
    if ($paid === 1) {
        $status = 'accepted';
    }
    $invoice = '';
    if ($cents > 0 && $status !== 'waitlist') {
        $invoice = suite_open_invoice($org, $email, (string) $program['name'], $cents, (string) $program['currency'], 'Program registration');
    }
    $brand = suite_brand($org);
    $ticket = strtoupper(substr(suite_token(), 0, 8));
    $now = db_now();
    $note = nkabom_text($note, 500);
    $name = nkabom_text($name, 200);
    $phone = nkabom_text($phone, 40);
    $stmt = db()->prepare('INSERT INTO sx_registrations (organization_id, program_id, email, name, phone, status, ticket_code, paid, amount_cents, invoice_token, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    $stmt->bind_param('iisssssiissi', $org, $programId, $email, $name, $phone, $status, $ticket, $paid, $cents, $invoice, $note, $now);
    $stmt->execute();
    $regId = (int) db()->insert_id;
    if ($brand['approvalCents'] > 0 && $cents >= $brand['approvalCents']) {
        suite_queue_approval($org, 'registration', (string) $regId, 'Approve ' . $program['name'] . ' for ' . $name, 'finance');
    }
    $ctx = array(
        'name' => $name,
        'program' => (string) $program['name'],
        'programId' => $programId,
        'registrationId' => $regId,
        'ticket' => $ticket,
        'paid' => $paid
    );
    nkabom_note($org, $email, 'visit', 'registration', 'Registered: ' . $program['name'], 'Ticket ' . $ticket . ' · ' . $status, (string) $regId);
    suite_emit_event($org, 'registration.created', $ctx + array('email' => $email));
    suite_run_trigger($org, 'registered', $email, $ctx);
    if ($paid !== 1 && $status !== 'waitlist') {
        suite_run_trigger($org, 'registered_unpaid', $email, $ctx);
    }
    return array('ok' => true, 'ticket' => $ticket, 'status' => $status, 'payUrl' => $invoice !== '' ? suite_url('pay.php?t=' . $invoice) : '');
}

function suite_move_registration($org, $id, $status) {
    $allowed = array('applied', 'accepted', 'waitlist', 'active', 'graduated', 'cancelled');
    if (!in_array($status, $allowed, true)) {
        nkabom_fail('That stage is not available.');
    }
    $stmt = db()->prepare('UPDATE sx_registrations SET status = ? WHERE id = ? AND organization_id = ?');
    $stmt->bind_param('sii', $status, $id, $org);
    $stmt->execute();
    if ($status === 'graduated') {
        suite_issue_certificate($org, $id);
    }
    return suite_programs($org);
}

function suite_mark_paid($org, $id, $method) {
    $stmt = db()->prepare('SELECT * FROM sx_registrations WHERE id = ? AND organization_id = ?');
    $stmt->bind_param('ii', $id, $org);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if (!$row) {
        nkabom_fail('That registration is not in this workspace.');
    }
    $now = db_now();
    $upd = db()->prepare("UPDATE sx_registrations SET paid = 1, status = IF(status IN ('applied','waitlist'), 'active', status) WHERE id = ?");
    $upd->bind_param('i', $id);
    $upd->execute();
    if ($row['invoice_token'] !== '') {
        $token = (string) $row['invoice_token'];
        $method = nkabom_text($method !== '' ? $method : 'cash', 24);
        $pay = db()->prepare("UPDATE nk_invoices SET status = 'paid', method = ?, paid_at = ? WHERE public_token = ? AND organization_id = ? AND status <> 'paid'");
        $pay->bind_param('sisi', $method, $now, $token, $org);
        $pay->execute();
    }
    $program = suite_find_program($org, (int) $row['program_id']);
    $ctx = array(
        'name' => (string) $row['name'],
        'program' => $program ? (string) $program['name'] : '',
        'programId' => (int) $row['program_id'],
        'registrationId' => (int) $row['id'],
        'ticket' => (string) $row['ticket_code'],
        'paid' => 1
    );
    nkabom_note($org, (string) $row['email'], 'payment', 'paid', 'Registration paid', $ctx['program'], (string) $row['id']);
    suite_emit_event($org, 'payment.recorded', $ctx + array('email' => $row['email']));
    suite_run_trigger($org, 'paid', (string) $row['email'], $ctx);
    return suite_programs($org);
}

function suite_invoice_paid($org, $invoiceId) {
    suite_migrate();
    $stmt = db()->prepare('SELECT public_token, email FROM nk_invoices WHERE id = ? AND organization_id = ?');
    $stmt->bind_param('ii', $invoiceId, $org);
    $stmt->execute();
    $invoice = $stmt->get_result()->fetch_assoc();
    if (!$invoice) {
        return;
    }
    $token = (string) $invoice['public_token'];
    $find = db()->prepare('SELECT id FROM sx_registrations WHERE organization_id = ? AND invoice_token = ? AND paid = 0');
    $find->bind_param('is', $org, $token);
    $find->execute();
    $reg = $find->get_result()->fetch_assoc();
    if ($reg) {
        suite_mark_paid($org, (int) $reg['id'], 'gateway');
    }
}

function suite_attend($org, $programId, $identity) {
    $identity = trim((string) $identity);
    $program = suite_find_program($org, $programId);
    if (!$program) {
        return array('ok' => false, 'error' => 'That program is not open for check-in.');
    }
    $stmt = db()->prepare('SELECT * FROM sx_registrations WHERE program_id = ? AND (ticket_code = ? OR email = ?) LIMIT 1');
    $email = nkabom_email($identity);
    $ticket = strtoupper($identity);
    $lookup = $email !== '' ? $email : $ticket;
    $stmt->bind_param('iss', $programId, $ticket, $lookup);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if (!$row) {
        return array('ok' => false, 'error' => 'No registration matched that ticket or email.');
    }
    if ((string) $row['status'] === 'cancelled') {
        return array('ok' => false, 'error' => 'This registration was cancelled.');
    }
    $now = db_now();
    $id = (int) $row['id'];
    $upd = db()->prepare("UPDATE sx_registrations SET checked_in_at = ?, status = IF(status IN ('applied','accepted','waitlist'), 'active', status) WHERE id = ?");
    $upd->bind_param('ii', $now, $id);
    $upd->execute();
    $ctx = array(
        'name' => (string) $row['name'],
        'program' => (string) $program['name'],
        'programId' => $programId,
        'registrationId' => $id,
        'ticket' => (string) $row['ticket_code'],
        'paid' => (int) $row['paid']
    );
    nkabom_note($org, (string) $row['email'], 'visit', 'checkin', 'Checked in: ' . $program['name'], 'Ticket ' . $row['ticket_code'], (string) $id);
    suite_emit_event($org, 'checkin', $ctx + array('email' => $row['email']));
    suite_run_trigger($org, 'checked_in', (string) $row['email'], $ctx);
    return array('ok' => true, 'name' => (string) $row['name'], 'program' => (string) $program['name'], 'ticket' => (string) $row['ticket_code']);
}

function suite_session_attend($org, $sessionId, $registrationId) {
    $sess = db()->prepare('SELECT id, name FROM sx_sessions WHERE id = ? AND organization_id = ?');
    $sess->bind_param('ii', $sessionId, $org);
    $sess->execute();
    $session = $sess->get_result()->fetch_assoc();
    $reg = db()->prepare('SELECT email, name FROM sx_registrations WHERE id = ? AND organization_id = ?');
    $reg->bind_param('ii', $registrationId, $org);
    $reg->execute();
    $person = $reg->get_result()->fetch_assoc();
    if (!$session || !$person) {
        nkabom_fail('Choose a session and a registered person.');
    }
    $now = db_now();
    $stmt = db()->prepare('INSERT IGNORE INTO sx_attendance (registration_id, session_id, created_at) VALUES (?, ?, ?)');
    $stmt->bind_param('iii', $registrationId, $sessionId, $now);
    $stmt->execute();
    nkabom_note($org, (string) $person['email'], 'visit', 'attendance', 'Attended ' . $session['name'], (string) $person['name'], (string) $sessionId);
    return suite_programs($org);
}

function suite_issue_certificate($org, $id) {
    $stmt = db()->prepare('SELECT * FROM sx_registrations WHERE id = ? AND organization_id = ?');
    $stmt->bind_param('ii', $id, $org);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if (!$row) {
        nkabom_fail('That registration is not in this workspace.');
    }
    $token = (string) $row['certificate_token'];
    if ($token === '') {
        $token = suite_token();
        $upd = db()->prepare('UPDATE sx_registrations SET certificate_token = ? WHERE id = ?');
        $upd->bind_param('si', $token, $id);
        $upd->execute();
    }
    $program = suite_find_program($org, (int) $row['program_id']);
    nkabom_note($org, (string) $row['email'], 'email', 'certificate', 'Certificate ready', $program ? (string) $program['name'] : '', $token);
    return suite_url('cert.php?t=' . $token);
}

function suite_default_flows() {
    return array(
        array(
            'name' => 'Unpaid registration follow-up',
            'trigger' => 'registered_unpaid',
            'nodes' => array(
                array('key' => 'start', 'type' => 'trigger', 'trigger' => 'registered_unpaid', 'next' => 'wait'),
                array('key' => 'wait', 'type' => 'wait', 'hours' => 72, 'next' => 'check'),
                array('key' => 'check', 'type' => 'branch', 'if' => 'unpaid', 'yes' => 'remind', 'no' => 'thanks'),
                array('key' => 'remind', 'type' => 'message', 'channel' => 'email', 'subject' => 'Your seat for {{program}} is still open', 'body' => 'Hello {{name}}, your ticket {{ticket}} is waiting on payment. Reply if you need a different time.', 'next' => 'task'),
                array('key' => 'task', 'type' => 'task', 'title' => 'Call {{name}} about {{program}}', 'next' => 'stop'),
                array('key' => 'thanks', 'type' => 'message', 'channel' => 'email', 'subject' => 'You are confirmed for {{program}}', 'body' => 'Hello {{name}}, payment is in. Your ticket is {{ticket}}.', 'next' => 'stop'),
                array('key' => 'stop', 'type' => 'stop')
            )
        ),
        array(
            'name' => 'Check-in welcome',
            'trigger' => 'checked_in',
            'nodes' => array(
                array('key' => 'start', 'type' => 'trigger', 'trigger' => 'checked_in', 'next' => 'hello'),
                array('key' => 'hello', 'type' => 'message', 'channel' => 'email', 'subject' => 'Welcome to {{program}}', 'body' => 'Hello {{name}}, you are checked in. Keep ticket {{ticket}} for your certificate.', 'next' => 'stop'),
                array('key' => 'stop', 'type' => 'stop')
            )
        ),
        array(
            'name' => 'Membership renewal',
            'trigger' => 'membership_expiring',
            'nodes' => array(
                array('key' => 'start', 'type' => 'trigger', 'trigger' => 'membership_expiring', 'next' => 'note'),
                array('key' => 'note', 'type' => 'message', 'channel' => 'email', 'subject' => 'Your membership renews soon', 'body' => 'Hello {{name}}, your {{program}} membership is due. The office can take MTN MoMo, Telecel Cash, AirtelTigo Money, card, or bank transfer.', 'next' => 'task'),
                array('key' => 'task', 'type' => 'task', 'title' => 'Renew membership for {{name}}', 'next' => 'stop'),
                array('key' => 'stop', 'type' => 'stop')
            )
        )
    );
}

function suite_ensure_defaults($org) {
    $stmt = db()->prepare('SELECT COUNT(*) AS n FROM sx_flows WHERE organization_id = ?');
    $stmt->bind_param('i', $org);
    $stmt->execute();
    $n = (int) $stmt->get_result()->fetch_assoc()['n'];
    if ($n > 0) {
        return;
    }
    $now = db_now();
    foreach (suite_default_flows() as $flow) {
        $json = json_encode($flow['nodes']);
        $ins = db()->prepare('INSERT INTO sx_flows (organization_id, name, trigger_key, definition_json, active, created_at) VALUES (?, ?, ?, ?, 1, ?)');
        $ins->bind_param('isssi', $org, $flow['name'], $flow['trigger'], $json, $now);
        $ins->execute();
    }
}

function suite_clean_nodes($nodes) {
    if (!is_array($nodes)) {
        return array();
    }
    $allowed = array('trigger', 'wait', 'branch', 'message', 'task', 'stop');
    $clean = array();
    foreach ($nodes as $node) {
        if (!is_array($node)) {
            continue;
        }
        $type = isset($node['type']) ? (string) $node['type'] : '';
        if (!in_array($type, $allowed, true)) {
            continue;
        }
        $key = substr(preg_replace('/[^a-z0-9_]/', '', strtolower(isset($node['key']) ? (string) $node['key'] : '')), 0, 40);
        if ($key === '') {
            continue;
        }
        $clean[] = array(
            'key' => $key,
            'type' => $type,
            'next' => substr(preg_replace('/[^a-z0-9_]/', '', strtolower(isset($node['next']) ? (string) $node['next'] : '')), 0, 40),
            'yes' => substr(preg_replace('/[^a-z0-9_]/', '', strtolower(isset($node['yes']) ? (string) $node['yes'] : '')), 0, 40),
            'no' => substr(preg_replace('/[^a-z0-9_]/', '', strtolower(isset($node['no']) ? (string) $node['no'] : '')), 0, 40),
            'trigger' => nkabom_text(isset($node['trigger']) ? $node['trigger'] : '', 40),
            'hours' => max(0, (int) (isset($node['hours']) ? $node['hours'] : 0)),
            'if' => nkabom_text(isset($node['if']) ? $node['if'] : '', 40),
            'channel' => nkabom_text(isset($node['channel']) ? $node['channel'] : 'email', 24),
            'subject' => nkabom_text(isset($node['subject']) ? $node['subject'] : '', 300),
            'body' => nkabom_body(isset($node['body']) ? $node['body'] : '', 2000),
            'title' => nkabom_text(isset($node['title']) ? $node['title'] : '', 200)
        );
    }
    return $clean;
}

function suite_flows($org) {
    suite_ensure_defaults($org);
    $stmt = db()->prepare('SELECT * FROM sx_flows WHERE organization_id = ? ORDER BY id');
    $stmt->bind_param('i', $org);
    $stmt->execute();
    $flows = array();
    $result = $stmt->get_result();
    while ($row = $result->fetch_assoc()) {
        $nodes = json_decode((string) $row['definition_json'], true);
        $flows[] = array(
            'id' => (int) $row['id'],
            'name' => (string) $row['name'],
            'trigger' => (string) $row['trigger_key'],
            'active' => (int) $row['active'] === 1,
            'nodes' => is_array($nodes) ? $nodes : array()
        );
    }
    $runs = array();
    $rst = db()->prepare('SELECT id, flow_id, email, node_key, status, next_at, updated_at FROM sx_flow_runs WHERE organization_id = ? ORDER BY id DESC LIMIT 40');
    $rst->bind_param('i', $org);
    $rst->execute();
    $rres = $rst->get_result();
    while ($row = $rres->fetch_assoc()) {
        $runs[] = array(
            'id' => (int) $row['id'],
            'flowId' => (int) $row['flow_id'],
            'email' => (string) $row['email'],
            'node' => (string) $row['node_key'],
            'status' => (string) $row['status'],
            'nextAt' => (int) $row['next_at'],
            'updatedAt' => (int) $row['updated_at']
        );
    }
    return array('flows' => $flows, 'runs' => $runs);
}

function suite_save_flow($org, $item) {
    $name = nkabom_text(isset($item['name']) ? $item['name'] : '', 160);
    $nodes = suite_clean_nodes(isset($item['nodes']) ? $item['nodes'] : array());
    if ($name === '' || !$nodes) {
        nkabom_fail('A flow needs a name and at least one step.');
    }
    $trigger = nkabom_text(isset($item['trigger']) ? $item['trigger'] : '', 40);
    if ($trigger === '') {
        $trigger = isset($nodes[0]['trigger']) ? (string) $nodes[0]['trigger'] : 'manual';
    }
    $active = !empty($item['active']) ? 1 : 0;
    $json = json_encode($nodes);
    $id = (int) (isset($item['id']) ? $item['id'] : 0);
    if ($id > 0) {
        $stmt = db()->prepare('UPDATE sx_flows SET name=?, trigger_key=?, definition_json=?, active=? WHERE id=? AND organization_id=?');
        $stmt->bind_param('sssiii', $name, $trigger, $json, $active, $id, $org);
        $stmt->execute();
    } else {
        $now = db_now();
        $stmt = db()->prepare('INSERT INTO sx_flows (organization_id, name, trigger_key, definition_json, active, created_at) VALUES (?, ?, ?, ?, ?, ?)');
        $stmt->bind_param('isssii', $org, $name, $trigger, $json, $active, $now);
        $stmt->execute();
    }
    return suite_flows($org);
}

function suite_fill($text, $ctx) {
    $map = array(
        '{{name}}' => isset($ctx['name']) ? (string) $ctx['name'] : '',
        '{{program}}' => isset($ctx['program']) ? (string) $ctx['program'] : '',
        '{{ticket}}' => isset($ctx['ticket']) ? (string) $ctx['ticket'] : ''
    );
    return strtr((string) $text, $map);
}

function suite_run_row($id) {
    $stmt = db()->prepare('SELECT * FROM sx_flow_runs WHERE id = ?');
    $stmt->bind_param('i', $id);
    $stmt->execute();
    return $stmt->get_result()->fetch_assoc();
}

function suite_run_trigger($org, $trigger, $email, $ctx) {
    suite_migrate();
    $email = nkabom_email($email);
    if ($email === '') {
        return;
    }
    suite_ensure_defaults($org);
    $stmt = db()->prepare('SELECT * FROM sx_flows WHERE organization_id = ? AND trigger_key = ? AND active = 1');
    $stmt->bind_param('is', $org, $trigger);
    $stmt->execute();
    $result = $stmt->get_result();
    $now = db_now();
    $context = json_encode($ctx);
    while ($flow = $result->fetch_assoc()) {
        $flowId = (int) $flow['id'];
        $open = db()->prepare("SELECT id FROM sx_flow_runs WHERE flow_id = ? AND email = ? AND status IN ('active','waiting') LIMIT 1");
        $open->bind_param('is', $flowId, $email);
        $open->execute();
        if ($open->get_result()->fetch_assoc()) {
            continue;
        }
        $nodes = json_decode((string) $flow['definition_json'], true);
        $key = (is_array($nodes) && isset($nodes[0]['key'])) ? (string) $nodes[0]['key'] : 'start';
        $ins = db()->prepare("INSERT INTO sx_flow_runs (flow_id, organization_id, email, node_key, status, next_at, context_json, created_at, updated_at) VALUES (?, ?, ?, ?, 'active', 0, ?, ?, ?)");
        $ins->bind_param('iisssii', $flowId, $org, $email, $key, $context, $now, $now);
        $ins->execute();
        suite_advance((int) db()->insert_id);
    }
}

function suite_goto($run, $key, $status) {
    $now = db_now();
    $id = (int) $run['id'];
    $nextAt = 0;
    $stmt = db()->prepare('UPDATE sx_flow_runs SET node_key=?, status=?, next_at=?, updated_at=? WHERE id=?');
    $stmt->bind_param('ssiii', $key, $status, $nextAt, $now, $id);
    $stmt->execute();
    $run['node_key'] = $key;
    $run['status'] = $status;
    $run['next_at'] = 0;
    return $run;
}

function suite_branch_yes($run, $condition) {
    $ctx = json_decode((string) $run['context_json'], true);
    if (!is_array($ctx)) {
        $ctx = array();
    }
    if (!empty($ctx['registrationId'])) {
        $id = (int) $ctx['registrationId'];
        $stmt = db()->prepare('SELECT paid, checked_in_at, status FROM sx_registrations WHERE id = ?');
        $stmt->bind_param('i', $id);
        $stmt->execute();
        $row = $stmt->get_result()->fetch_assoc();
        if ($row) {
            $ctx['paid'] = (int) $row['paid'];
            $ctx['checkedIn'] = $row['checked_in_at'] !== null;
        }
    }
    if ($condition === 'paid') {
        return !empty($ctx['paid']);
    }
    if ($condition === 'unpaid') {
        return empty($ctx['paid']);
    }
    if ($condition === 'checked_in') {
        return !empty($ctx['checkedIn']);
    }
    return true;
}

function suite_advance($runId) {
    $guard = 0;
    while ($guard < 12) {
        $guard++;
        $run = suite_run_row($runId);
        if (!$run || $run['status'] === 'done') {
            return;
        }
        $flowStmt = db()->prepare('SELECT definition_json FROM sx_flows WHERE id = ?');
        $flowId = (int) $run['flow_id'];
        $flowStmt->bind_param('i', $flowId);
        $flowStmt->execute();
        $flow = $flowStmt->get_result()->fetch_assoc();
        $nodes = $flow ? json_decode((string) $flow['definition_json'], true) : array();
        $indexed = array();
        if (is_array($nodes)) {
            foreach ($nodes as $node) {
                if (isset($node['key'])) {
                    $indexed[$node['key']] = $node;
                }
            }
        }
        $node = isset($indexed[$run['node_key']]) ? $indexed[$run['node_key']] : null;
        if (!$node) {
            suite_goto($run, $run['node_key'], 'done');
            return;
        }
        $type = isset($node['type']) ? (string) $node['type'] : 'stop';
        $ctx = json_decode((string) $run['context_json'], true);
        if (!is_array($ctx)) {
            $ctx = array();
        }
        if ($type === 'trigger') {
            suite_goto($run, isset($node['next']) ? $node['next'] : '', 'active');
            continue;
        }
        if ($type === 'wait') {
            if ($run['status'] !== 'waiting') {
                $hours = max(0, (int) (isset($node['hours']) ? $node['hours'] : 0));
                $when = db_now() + ($hours * 3600000);
                $now = db_now();
                $id = (int) $run['id'];
                $status = 'waiting';
                $key = (string) $run['node_key'];
                $stmt = db()->prepare('UPDATE sx_flow_runs SET status=?, next_at=?, updated_at=? WHERE id=?');
                $stmt->bind_param('siii', $status, $when, $now, $id);
                $stmt->execute();
                return;
            }
            suite_goto($run, isset($node['next']) ? $node['next'] : '', 'active');
            continue;
        }
        if ($type === 'branch') {
            $yes = suite_branch_yes($run, isset($node['if']) ? (string) $node['if'] : '');
            $target = $yes ? (isset($node['yes']) ? $node['yes'] : '') : (isset($node['no']) ? $node['no'] : '');
            suite_goto($run, $target, 'active');
            continue;
        }
        if ($type === 'message') {
            $channel = isset($node['channel']) ? (string) $node['channel'] : 'email';
            suite_send_message((int) $run['organization_id'], (string) $run['email'], $channel, suite_fill(isset($node['subject']) ? $node['subject'] : '', $ctx), suite_fill(isset($node['body']) ? $node['body'] : '', $ctx), 'out', '');
            suite_goto($run, isset($node['next']) ? $node['next'] : '', 'active');
            continue;
        }
        if ($type === 'task') {
            $title = suite_fill(isset($node['title']) ? $node['title'] : 'Follow up', $ctx);
            nkabom_task((int) $run['organization_id'], (string) $run['email'], $title, 'Opened by an automation.', 'automation', true);
            suite_goto($run, isset($node['next']) ? $node['next'] : '', 'active');
            continue;
        }
        suite_goto($run, $run['node_key'], 'done');
        return;
    }
}

function suite_tick($org) {
    $now = db_now();
    $stmt = db()->prepare("SELECT id FROM sx_flow_runs WHERE organization_id = ? AND status = 'waiting' AND next_at > 0 AND next_at <= ?");
    $stmt->bind_param('ii', $org, $now);
    $stmt->execute();
    $result = $stmt->get_result();
    $ids = array();
    while ($row = $result->fetch_assoc()) {
        $ids[] = (int) $row['id'];
    }
    foreach ($ids as $id) {
        suite_advance($id);
    }
    $held = db()->prepare("SELECT * FROM sx_messages WHERE organization_id = ? AND status = 'held' AND send_after <= ?");
    $held->bind_param('ii', $org, $now);
    $held->execute();
    $hres = $held->get_result();
    while ($message = $hres->fetch_assoc()) {
        suite_release_message($message);
    }
}

function suite_gateway_post($url, $payload) {
    $url = trim((string) $url);
    if ($url === '' || !preg_match('#^https?://#i', $url)) {
        return 0;
    }
    $body = json_encode($payload);
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
        curl_setopt($ch, CURLOPT_HTTPHEADER, array('Content-Type: application/json'));
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_TIMEOUT, 6);
        curl_exec($ch);
        $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        return $code;
    }
    return 0;
}

function suite_insert_message($org, $email, $channel, $direction, $subject, $body, $status, $assignee, $sendAfter) {
    $now = db_now();
    $stmt = db()->prepare('INSERT INTO sx_messages (organization_id, email, channel, direction, subject, body, status, assignee, send_after, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    $stmt->bind_param('isssssssii', $org, $email, $channel, $direction, $subject, $body, $status, $assignee, $sendAfter, $now);
    $stmt->execute();
    return (int) db()->insert_id;
}

function suite_send_message($org, $email, $channel, $subject, $body, $direction, $assignee) {
    $email = nkabom_email($email);
    $channel = nkabom_text($channel, 24);
    $allowed = array('email', 'sms', 'whatsapp', 'voice');
    if (!in_array($channel, $allowed, true)) {
        $channel = 'email';
    }
    $subject = nkabom_text($subject, 300);
    $body = nkabom_body($body, 2000);
    $assignee = nkabom_email($assignee);
    if ($email === '' || $body === '') {
        return array('ok' => false, 'error' => 'Choose a person and write the message.');
    }
    if ($direction !== 'in') {
        $direction = 'out';
    }
    if ($direction === 'in') {
        suite_insert_message($org, $email, $channel, 'in', $subject, $body, 'received', $assignee, 0);
        nkabom_note($org, $email, $channel, 'inbound', $subject !== '' ? $subject : 'Inbound ' . $channel, $body, '');
        suite_emit_event($org, 'message.inbound', array('email' => $email, 'channel' => $channel, 'body' => $body));
        return array('ok' => true, 'status' => 'received');
    }
    $brand = suite_brand($org);
    $quietChannel = in_array($channel, array('sms', 'whatsapp', 'voice'), true);
    if ($quietChannel && suite_is_quiet($brand)) {
        $later = db_now() + 3600000;
        suite_insert_message($org, $email, $channel, 'out', $subject, $body, 'held', $assignee, $later);
        return array('ok' => true, 'status' => 'held');
    }
    $gateway = $channel === 'sms' ? $brand['smsUrl'] : ($channel === 'whatsapp' ? $brand['whatsappUrl'] : '');
    if ($gateway !== '') {
        $contact = nkabom_contact_row($org, $email);
        $phone = $contact ? (string) $contact['phone'] : '';
        $code = suite_gateway_post($gateway, array('to' => $phone !== '' ? $phone : $email, 'email' => $email, 'channel' => $channel, 'subject' => $subject, 'body' => $body));
        $status = ($code >= 200 && $code < 300) ? 'sent' : 'failed';
        suite_insert_message($org, $email, $channel, 'out', $subject, $body, $status, $assignee, 0);
        nkabom_note($org, $email, $channel, $status, $subject !== '' ? $subject : ucfirst($channel), $body, '');
        return array('ok' => $status === 'sent', 'status' => $status);
    }
    $result = nkabom_deliver($org, $email, $channel, $subject, $body, '');
    $status = isset($result['status']) ? (string) $result['status'] : 'failed';
    suite_insert_message($org, $email, $channel, 'out', $subject, $body, $status, $assignee, 0);
    return array('ok' => $status === 'sent', 'status' => $status, 'error' => isset($result['error']) ? $result['error'] : '');
}

function suite_release_message($message) {
    $id = (int) $message['id'];
    $org = (int) $message['organization_id'];
    $result = nkabom_deliver($org, (string) $message['email'], (string) $message['channel'], (string) $message['subject'], (string) $message['body'], '');
    $status = isset($result['status']) ? (string) $result['status'] : 'failed';
    $stmt = db()->prepare('UPDATE sx_messages SET status = ?, send_after = 0 WHERE id = ?');
    $stmt->bind_param('si', $status, $id);
    $stmt->execute();
}

function suite_inbox($org) {
    $stmt = db()->prepare('SELECT * FROM sx_messages WHERE organization_id = ? ORDER BY created_at DESC LIMIT 300');
    $stmt->bind_param('i', $org);
    $stmt->execute();
    $messages = array();
    $result = $stmt->get_result();
    while ($row = $result->fetch_assoc()) {
        $messages[] = array(
            'id' => (int) $row['id'],
            'email' => (string) $row['email'],
            'channel' => (string) $row['channel'],
            'direction' => (string) $row['direction'],
            'subject' => (string) $row['subject'],
            'body' => (string) $row['body'],
            'status' => (string) $row['status'],
            'assignee' => (string) $row['assignee'],
            'at' => (int) $row['created_at']
        );
    }
    return array('messages' => $messages, 'brand' => suite_brand($org));
}

function suite_assign_message($org, $id, $assignee) {
    $assignee = nkabom_email($assignee);
    $stmt = db()->prepare('UPDATE sx_messages SET assignee = ? WHERE id = ? AND organization_id = ?');
    $stmt->bind_param('sii', $assignee, $id, $org);
    $stmt->execute();
    return suite_inbox($org);
}

function suite_set_preference($org, $email, $channel) {
    $email = nkabom_email($email);
    $allowed = array('email', 'sms', 'whatsapp', 'voice', '');
    if (!in_array($channel, $allowed, true) || $email === '') {
        nkabom_fail('Choose a person and a channel.');
    }
    suite_touch_contact($org, $email, '', '');
    $stmt = db()->prepare('UPDATE contacts SET preferred_channel = ? WHERE organization_id = ? AND email = ?');
    $stmt->bind_param('sis', $channel, $org, $email);
    $stmt->execute();
    return array('ok' => true);
}

function suite_memberships($org) {
    $plans = array();
    $pst = db()->prepare('SELECT * FROM sx_plans WHERE organization_id = ? ORDER BY id');
    $pst->bind_param('i', $org);
    $pst->execute();
    $pres = $pst->get_result();
    while ($row = $pres->fetch_assoc()) {
        $plans[] = array(
            'id' => (int) $row['id'],
            'name' => (string) $row['name'],
            'benefits' => (string) $row['benefits'],
            'amount' => ((int) $row['amount_cents']) / 100,
            'currency' => (string) $row['currency'],
            'intervalDays' => (int) $row['interval_days'],
            'active' => (int) $row['active'] === 1
        );
    }
    $members = array();
    $mst = db()->prepare('SELECT m.*, p.name AS plan_name, p.currency FROM sx_memberships m JOIN sx_plans p ON p.id = m.plan_id WHERE m.organization_id = ? ORDER BY m.renews_at');
    $mst->bind_param('i', $org);
    $mst->execute();
    $mres = $mst->get_result();
    while ($row = $mres->fetch_assoc()) {
        $members[] = array(
            'id' => (int) $row['id'],
            'planId' => (int) $row['plan_id'],
            'plan' => (string) $row['plan_name'],
            'email' => (string) $row['email'],
            'status' => (string) $row['status'],
            'renewsAt' => (int) $row['renews_at'],
            'lastPaidAt' => $row['last_paid_at'] !== null ? (int) $row['last_paid_at'] : 0,
            'portalUrl' => suite_url('portal.php?t=' . $row['public_token']),
            'currency' => (string) $row['currency']
        );
    }
    return array('plans' => $plans, 'memberships' => $members);
}

function suite_save_plan($org, $item) {
    $name = nkabom_text(isset($item['name']) ? $item['name'] : '', 160);
    if ($name === '') {
        nkabom_fail('Name the membership plan.');
    }
    $benefits = nkabom_body(isset($item['benefits']) ? $item['benefits'] : '', 1000);
    $cents = nkabom_cents(isset($item['amount']) ? $item['amount'] : 0);
    $currency = strtoupper(substr(preg_replace('/[^A-Za-z]/', '', isset($item['currency']) ? (string) $item['currency'] : 'GHS'), 0, 3));
    if ($currency === '') {
        $currency = 'GHS';
    }
    $days = max(1, (int) (isset($item['intervalDays']) ? $item['intervalDays'] : 30));
    $now = db_now();
    $stmt = db()->prepare('INSERT INTO sx_plans (organization_id, name, benefits, amount_cents, currency, interval_days, active, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?)');
    $stmt->bind_param('issisii', $org, $name, $benefits, $cents, $currency, $days, $now);
    $stmt->execute();
    return suite_memberships($org);
}

function suite_save_member($org, $item) {
    $email = suite_touch_contact($org, isset($item['email']) ? $item['email'] : '', isset($item['name']) ? $item['name'] : '', '');
    $planId = (int) (isset($item['planId']) ? $item['planId'] : 0);
    $plan = db()->prepare('SELECT * FROM sx_plans WHERE id = ? AND organization_id = ?');
    $plan->bind_param('ii', $planId, $org);
    $plan->execute();
    $prow = $plan->get_result()->fetch_assoc();
    if ($email === '' || !$prow) {
        nkabom_fail('Choose a person and a plan.');
    }
    $now = db_now();
    $renews = $now + ((int) $prow['interval_days'] * 86400000);
    $token = suite_token();
    $stmt = db()->prepare("INSERT INTO sx_memberships (organization_id, plan_id, email, status, public_token, started_at, renews_at) VALUES (?, ?, ?, 'active', ?, ?, ?) ON DUPLICATE KEY UPDATE status='active', renews_at=VALUES(renews_at)");
    $stmt->bind_param('iissii', $org, $planId, $email, $token, $now, $renews);
    $stmt->execute();
    nkabom_note($org, $email, 'note', 'membership', 'Membership: ' . $prow['name'], 'Renews on the portal link.', '');
    return suite_memberships($org);
}

function suite_member_invoice($org, $id) {
    $stmt = db()->prepare('SELECT m.email, p.name, p.amount_cents, p.currency, p.interval_days FROM sx_memberships m JOIN sx_plans p ON p.id = m.plan_id WHERE m.id = ? AND m.organization_id = ?');
    $stmt->bind_param('ii', $id, $org);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if (!$row) {
        nkabom_fail('That membership is not in this workspace.');
    }
    $token = suite_open_invoice($org, (string) $row['email'], 'Membership: ' . $row['name'], (int) $row['amount_cents'], (string) $row['currency'], 'Membership renewal');
    $now = db_now();
    $renews = $now + ((int) $row['interval_days'] * 86400000);
    $upd = db()->prepare('UPDATE sx_memberships SET last_paid_at = ?, renews_at = ?, status = \'active\' WHERE id = ?');
    $upd->bind_param('iii', $now, $renews, $id);
    $upd->execute();
    return array('payUrl' => $token !== '' ? suite_url('pay.php?t=' . $token) : '', 'memberships' => suite_memberships($org));
}

function suite_queue_approval($org, $kind, $ref, $title, $role) {
    $now = db_now();
    $title = nkabom_text($title, 200);
    $stmt = db()->prepare("INSERT INTO sx_approvals (organization_id, kind, ref_id, title, assignee_role, status, created_at) VALUES (?, ?, ?, ?, ?, 'pending', ?)");
    $stmt->bind_param('issssi', $org, $kind, $ref, $title, $role, $now);
    $stmt->execute();
    if (function_exists('studio_notify')) {
        studio_notify($org, 0, 'approval', $title, 'Waiting in Records.', 'records.html');
    }
}

function suite_clean_questions($questions) {
    if (!is_array($questions)) {
        return array();
    }
    $clean = array();
    foreach ($questions as $question) {
        if (!is_array($question)) {
            continue;
        }
        $label = nkabom_text(isset($question['label']) ? $question['label'] : '', 160);
        $key = substr(preg_replace('/[^a-z0-9_]/', '', strtolower(isset($question['key']) ? (string) $question['key'] : $label)), 0, 40);
        if ($label === '' || $key === '') {
            continue;
        }
        $type = isset($question['type']) ? (string) $question['type'] : 'text';
        if (!in_array($type, array('text', 'email', 'number', 'textarea'), true)) {
            $type = 'text';
        }
        $clean[] = array('key' => $key, 'label' => $label, 'type' => $type);
    }
    return $clean;
}

function suite_records($org) {
    $forms = array();
    $fst = db()->prepare('SELECT * FROM sx_forms WHERE organization_id = ? ORDER BY id DESC');
    $fst->bind_param('i', $org);
    $fst->execute();
    $fres = $fst->get_result();
    while ($row = $fres->fetch_assoc()) {
        $questions = json_decode((string) $row['schema_json'], true);
        $forms[] = array(
            'id' => (int) $row['id'],
            'title' => (string) $row['title'],
            'token' => (string) $row['public_token'],
            'url' => suite_url('apply.php?t=' . $row['public_token']),
            'requiresApproval' => (int) $row['requires_approval'] === 1,
            'active' => (int) $row['active'] === 1,
            'questions' => is_array($questions) ? $questions : array()
        );
    }
    $submissions = array();
    $sst = db()->prepare('SELECT s.*, f.title FROM sx_submissions s JOIN sx_forms f ON f.id = s.form_id WHERE s.organization_id = ? ORDER BY s.id DESC LIMIT 100');
    $sst->bind_param('i', $org);
    $sst->execute();
    $sres = $sst->get_result();
    while ($row = $sres->fetch_assoc()) {
        $answers = json_decode((string) $row['answers_json'], true);
        $submissions[] = array(
            'id' => (int) $row['id'],
            'form' => (string) $row['title'],
            'email' => (string) $row['email'],
            'status' => (string) $row['status'],
            'answers' => is_array($answers) ? $answers : array(),
            'at' => (int) $row['created_at']
        );
    }
    $documents = array();
    $dst = db()->prepare('SELECT * FROM sx_documents WHERE organization_id = ? ORDER BY id DESC LIMIT 100');
    $dst->bind_param('i', $org);
    $dst->execute();
    $dres = $dst->get_result();
    while ($row = $dres->fetch_assoc()) {
        $documents[] = array(
            'id' => (int) $row['id'],
            'email' => (string) $row['email'],
            'programId' => (int) $row['program_id'],
            'title' => (string) $row['title'],
            'body' => (string) $row['body'],
            'status' => (string) $row['status'],
            'signedAt' => $row['signed_at'] !== null ? (int) $row['signed_at'] : 0
        );
    }
    $approvals = array();
    $ast = db()->prepare('SELECT * FROM sx_approvals WHERE organization_id = ? ORDER BY id DESC LIMIT 100');
    $ast->bind_param('i', $org);
    $ast->execute();
    $ares = $ast->get_result();
    while ($row = $ares->fetch_assoc()) {
        $approvals[] = array(
            'id' => (int) $row['id'],
            'kind' => (string) $row['kind'],
            'refId' => (string) $row['ref_id'],
            'title' => (string) $row['title'],
            'role' => (string) $row['assignee_role'],
            'status' => (string) $row['status'],
            'note' => (string) $row['note'],
            'at' => (int) $row['created_at']
        );
    }
    return array('forms' => $forms, 'submissions' => $submissions, 'documents' => $documents, 'approvals' => $approvals);
}

function suite_save_form($org, $item) {
    $title = nkabom_text(isset($item['title']) ? $item['title'] : '', 200);
    $questions = suite_clean_questions(isset($item['questions']) ? $item['questions'] : array());
    if ($title === '' || !$questions) {
        nkabom_fail('A form needs a title and at least one question.');
    }
    $token = suite_token();
    $json = json_encode($questions);
    $approval = !empty($item['requiresApproval']) ? 1 : 0;
    $now = db_now();
    $stmt = db()->prepare('INSERT INTO sx_forms (organization_id, title, public_token, schema_json, requires_approval, active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)');
    $stmt->bind_param('isssii', $org, $title, $token, $json, $approval, $now);
    $stmt->execute();
    return suite_records($org);
}

function suite_apply($org, $form, $email, $name, $answers) {
    $email = nkabom_email($email);
    if ($email === '') {
        return array('ok' => false, 'error' => 'Add an email address.');
    }
    suite_touch_contact($org, $email, $name, '');
    $clean = array();
    $questions = json_decode((string) $form['schema_json'], true);
    if (!is_array($questions)) {
        $questions = array();
    }
    foreach ($questions as $question) {
        $key = (string) $question['key'];
        $clean[$key] = nkabom_text(isset($answers[$key]) ? $answers[$key] : '', 500);
    }
    $status = (int) $form['requires_approval'] === 1 ? 'pending' : 'received';
    $now = db_now();
    $json = json_encode($clean);
    $formId = (int) $form['id'];
    $stmt = db()->prepare('INSERT INTO sx_submissions (organization_id, form_id, email, answers_json, status, created_at) VALUES (?, ?, ?, ?, ?, ?)');
    $stmt->bind_param('iisssi', $org, $formId, $email, $json, $status, $now);
    $stmt->execute();
    $id = (int) db()->insert_id;
    nkabom_note($org, $email, 'note', 'form', 'Form: ' . $form['title'], $status, (string) $id);
    if ($status === 'pending') {
        suite_queue_approval($org, 'submission', (string) $id, 'Review ' . $form['title'] . ' from ' . $email, 'communicator');
    }
    suite_emit_event($org, 'form.submitted', array('email' => $email, 'form' => (string) $form['title'], 'id' => $id));
    suite_run_trigger($org, 'form_submitted', $email, array('name' => nkabom_text($name, 200), 'program' => (string) $form['title']));
    return array('ok' => true, 'status' => $status);
}

function suite_decide_submission($org, $id, $status) {
    if (!in_array($status, array('approved', 'rejected', 'received'), true)) {
        nkabom_fail('Choose approve or reject.');
    }
    $stmt = db()->prepare('UPDATE sx_submissions SET status = ? WHERE id = ? AND organization_id = ?');
    $stmt->bind_param('sii', $status, $id, $org);
    $stmt->execute();
    return suite_records($org);
}

function suite_save_document($org, $item) {
    $title = nkabom_text(isset($item['title']) ? $item['title'] : '', 200);
    $body = nkabom_body(isset($item['body']) ? $item['body'] : '', 4000);
    $email = nkabom_email(isset($item['email']) ? $item['email'] : '');
    if ($title === '' || $body === '') {
        nkabom_fail('A document needs a title and a body.');
    }
    if ($email !== '') {
        suite_touch_contact($org, $email, '', '');
    }
    $programId = (int) (isset($item['programId']) ? $item['programId'] : 0);
    $now = db_now();
    $stmt = db()->prepare("INSERT INTO sx_documents (organization_id, email, program_id, title, body, status, created_at) VALUES (?, ?, ?, ?, ?, 'draft', ?)");
    $stmt->bind_param('isissi', $org, $email, $programId, $title, $body, $now);
    $stmt->execute();
    $id = (int) db()->insert_id;
    suite_queue_approval($org, 'document', (string) $id, 'Sign ' . $title, 'finance');
    return suite_records($org);
}

function suite_sign_document($org, $id) {
    $now = db_now();
    $stmt = db()->prepare("UPDATE sx_documents SET status = 'signed', signed_at = ? WHERE id = ? AND organization_id = ?");
    $stmt->bind_param('iii', $now, $id, $org);
    $stmt->execute();
    $look = db()->prepare('SELECT email, title FROM sx_documents WHERE id = ? AND organization_id = ?');
    $look->bind_param('ii', $id, $org);
    $look->execute();
    $row = $look->get_result()->fetch_assoc();
    if ($row && $row['email'] !== '') {
        nkabom_note($org, (string) $row['email'], 'note', 'signed', 'Signed: ' . $row['title'], 'Recorded in Records.', (string) $id);
    }
    return suite_records($org);
}

function suite_decide_approval($org, $id, $status, $note) {
    if (!in_array($status, array('approved', 'rejected'), true)) {
        nkabom_fail('Approve or reject the request.');
    }
    $note = nkabom_text($note, 500);
    $now = db_now();
    $stmt = db()->prepare('UPDATE sx_approvals SET status=?, note=?, decided_at=? WHERE id=? AND organization_id=? AND status=\'pending\'');
    $stmt->bind_param('ssiii', $status, $note, $now, $id, $org);
    $stmt->execute();
    $look = db()->prepare('SELECT kind, ref_id FROM sx_approvals WHERE id = ? AND organization_id = ?');
    $look->bind_param('ii', $id, $org);
    $look->execute();
    $row = $look->get_result()->fetch_assoc();
    if ($row && $row['kind'] === 'registration') {
        $regId = (int) $row['ref_id'];
        $next = $status === 'approved' ? 'accepted' : 'cancelled';
        suite_move_registration($org, $regId, $next);
    }
    if ($row && $row['kind'] === 'submission') {
        suite_decide_submission($org, (int) $row['ref_id'], $status === 'approved' ? 'approved' : 'rejected');
    }
    if ($row && $row['kind'] === 'document' && $status === 'approved') {
        suite_sign_document($org, (int) $row['ref_id']);
    }
    return suite_records($org);
}

function suite_signal_open($org, $email, $kind) {
    $since = db_now() - (7 * 86400000);
    $stmt = db()->prepare("SELECT id FROM sx_signals WHERE organization_id = ? AND email = ? AND kind = ? AND status = 'open' AND created_at >= ? LIMIT 1");
    $stmt->bind_param('issi', $org, $email, $kind, $since);
    $stmt->execute();
    return (bool) $stmt->get_result()->fetch_assoc();
}

function suite_add_signal($org, $email, $kind, $score, $title, $detail) {
    if (suite_signal_open($org, $email, $kind)) {
        return;
    }
    $now = db_now();
    $stmt = db()->prepare("INSERT INTO sx_signals (organization_id, email, kind, score, title, detail, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'open', ?)");
    $stmt->bind_param('ississi', $org, $email, $kind, $score, $title, $detail, $now);
    $stmt->execute();
    suite_emit_event($org, 'signal.opened', array('email' => $email, 'kind' => $kind, 'title' => $title));
}

function suite_scan($org) {
    $regs = db()->prepare("SELECT r.email, r.name, r.created_at, p.name AS program_name FROM sx_registrations r JOIN sx_programs p ON p.id = r.program_id WHERE r.organization_id = ? AND r.paid = 0 AND r.status NOT IN ('cancelled','waitlist')");
    $regs->bind_param('i', $org);
    $regs->execute();
    $rres = $regs->get_result();
    $cutoff = db_now() - (3 * 86400000);
    while ($row = $rres->fetch_assoc()) {
        if ((int) $row['created_at'] > $cutoff) {
            continue;
        }
        suite_add_signal($org, (string) $row['email'], 'unpaid', 70, 'Unpaid: ' . $row['program_name'], (string) $row['name']);
    }
    $soon = db_now() + (7 * 86400000);
    $members = db()->prepare("SELECT m.email, p.name FROM sx_memberships m JOIN sx_plans p ON p.id = m.plan_id WHERE m.organization_id = ? AND m.status = 'active' AND m.renews_at > 0 AND m.renews_at <= ?");
    $members->bind_param('ii', $org, $soon);
    $members->execute();
    $mres = $members->get_result();
    while ($row = $mres->fetch_assoc()) {
        suite_add_signal($org, (string) $row['email'], 'renewal', 60, 'Membership due: ' . $row['name'], 'Renew within seven days.');
        suite_run_trigger($org, 'membership_expiring', (string) $row['email'], array('name' => (string) $row['email'], 'program' => (string) $row['name']));
    }
    $approvals = db()->prepare("SELECT title FROM sx_approvals WHERE organization_id = ? AND status = 'pending'");
    $approvals->bind_param('i', $org);
    $approvals->execute();
    $ares = $approvals->get_result();
    while ($row = $ares->fetch_assoc()) {
        suite_add_signal($org, '', 'approval', 40, (string) $row['title'], 'Waiting in Records.');
    }
    if (function_exists('nkabom_board')) {
        $board = nkabom_board($org);
        foreach ($board['cooling'] as $person) {
            suite_add_signal($org, (string) $person['email'], 'cooling', (int) $person['score'], 'Cooling: ' . $person['name'], (string) $person['action']);
        }
    }
    return suite_signals($org);
}

function suite_signals($org) {
    $stmt = db()->prepare('SELECT * FROM sx_signals WHERE organization_id = ? ORDER BY status, score DESC, id DESC LIMIT 200');
    $stmt->bind_param('i', $org);
    $stmt->execute();
    $list = array();
    $result = $stmt->get_result();
    while ($row = $result->fetch_assoc()) {
        $list[] = array(
            'id' => (int) $row['id'],
            'email' => (string) $row['email'],
            'kind' => (string) $row['kind'],
            'score' => (int) $row['score'],
            'title' => (string) $row['title'],
            'detail' => (string) $row['detail'],
            'status' => (string) $row['status'],
            'at' => (int) $row['created_at']
        );
    }
    return array('signals' => $list);
}

function suite_signal_act($org, $id, $done) {
    $stmt = db()->prepare('SELECT * FROM sx_signals WHERE id = ? AND organization_id = ?');
    $stmt->bind_param('ii', $id, $org);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if (!$row) {
        nkabom_fail('That signal is not in this workspace.');
    }
    if (!$done && $row['email'] !== '') {
        nkabom_task($org, (string) $row['email'], (string) $row['title'], (string) $row['detail'], 'signal', true);
    }
    $status = 'done';
    $upd = db()->prepare('UPDATE sx_signals SET status = ? WHERE id = ?');
    $upd->bind_param('si', $status, $id);
    $upd->execute();
    return suite_signals($org);
}

function suite_ask($org, $query) {
    $lower = strtolower(trim((string) $query));
    if ($lower === '') {
        return array('title' => 'Signals', 'answer' => 'Ask who has not paid, which memberships are due, or what is waiting for approval.');
    }
    $lines = array();
    if (strpos($lower, 'pay') !== false || strpos($lower, 'paid') !== false || strpos($lower, 'owe') !== false) {
        $stmt = db()->prepare("SELECT r.name, r.email, p.name AS program_name FROM sx_registrations r JOIN sx_programs p ON p.id = r.program_id WHERE r.organization_id = ? AND r.paid = 0 AND r.status <> 'cancelled' LIMIT 12");
        $stmt->bind_param('i', $org);
        $stmt->execute();
        $result = $stmt->get_result();
        while ($row = $result->fetch_assoc()) {
            $lines[] = ($row['name'] !== '' ? $row['name'] : $row['email']) . ' — ' . $row['program_name'];
        }
        return array('title' => 'Who has not paid', 'answer' => $lines ? implode("\n", $lines) : 'Nobody has an unpaid registration.');
    }
    if (strpos($lower, 'member') !== false || strpos($lower, 'renew') !== false) {
        $pack = suite_memberships($org);
        foreach ($pack['memberships'] as $member) {
            $lines[] = $member['email'] . ' — ' . $member['plan'] . ' · ' . $member['status'];
        }
        return array('title' => 'Memberships', 'answer' => $lines ? implode("\n", $lines) : 'No memberships yet.');
    }
    if (strpos($lower, 'approv') !== false || strpos($lower, 'waiting') !== false) {
        $pack = suite_records($org);
        foreach ($pack['approvals'] as $approval) {
            if ($approval['status'] === 'pending') {
                $lines[] = $approval['title'];
            }
        }
        return array('title' => 'Waiting for approval', 'answer' => $lines ? implode("\n", $lines) : 'The approval queue is clear.');
    }
    $pack = suite_signals($org);
    foreach ($pack['signals'] as $signal) {
        if ($signal['status'] === 'open') {
            $lines[] = $signal['title'];
        }
        if (count($lines) >= 8) {
            break;
        }
    }
    return array('title' => 'Open signals', 'answer' => $lines ? implode("\n", $lines) : 'Nothing is open. Run a scan after new registrations and payments.');
}

function suite_field($org) {
    $tasks = function_exists('nkabom_tasks') ? nkabom_tasks($org, false) : array();
    $open = array();
    foreach ($tasks as $task) {
        if ($task['status'] === 'open') {
            $open[] = $task;
        }
    }
    $signals = suite_signals($org);
    $todayStart = strtotime('today') * 1000;
    $todayEnd = $todayStart + 86400000;
    $programs = array();
    foreach (suite_programs($org)['programs'] as $program) {
        if ($program['startsAt'] >= $todayStart && $program['startsAt'] < $todayEnd) {
            $programs[] = $program;
        }
    }
    $held = db()->prepare("SELECT COUNT(*) AS n FROM sx_messages WHERE organization_id = ? AND status = 'held'");
    $held->bind_param('i', $org);
    $held->execute();
    $n = (int) $held->get_result()->fetch_assoc()['n'];
    return array(
        'tasks' => array_slice($open, 0, 30),
        'signals' => array_values(array_filter($signals['signals'], function ($signal) {
            return $signal['status'] === 'open';
        })),
        'today' => $programs,
        'held' => $n,
        'brand' => suite_brand($org)
    );
}

function suite_connect($org) {
    $fields = array();
    $fst = db()->prepare('SELECT * FROM sx_custom_fields WHERE organization_id = ? ORDER BY label');
    $fst->bind_param('i', $org);
    $fst->execute();
    $fres = $fst->get_result();
    while ($row = $fres->fetch_assoc()) {
        $fields[] = array('id' => (int) $row['id'], 'label' => (string) $row['label'], 'key' => (string) $row['key_name'], 'type' => (string) $row['field_type']);
    }
    $keys = array();
    $kst = db()->prepare('SELECT id, label, token_prefix, revoked, created_at, last_used_at FROM sx_api_keys WHERE organization_id = ? ORDER BY id DESC');
    $kst->bind_param('i', $org);
    $kst->execute();
    $kres = $kst->get_result();
    while ($row = $kres->fetch_assoc()) {
        $keys[] = array(
            'id' => (int) $row['id'],
            'label' => (string) $row['label'],
            'prefix' => (string) $row['token_prefix'],
            'revoked' => (int) $row['revoked'] === 1,
            'createdAt' => (int) $row['created_at'],
            'lastUsedAt' => $row['last_used_at'] !== null ? (int) $row['last_used_at'] : 0
        );
    }
    $hooks = array();
    $hst = db()->prepare('SELECT * FROM sx_webhooks WHERE organization_id = ? ORDER BY id DESC');
    $hst->bind_param('i', $org);
    $hst->execute();
    $hres = $hst->get_result();
    while ($row = $hres->fetch_assoc()) {
        $hooks[] = array(
            'id' => (int) $row['id'],
            'url' => (string) $row['url'],
            'events' => (string) $row['events'],
            'active' => (int) $row['active'] === 1
        );
    }
    $logs = array();
    $lst = db()->prepare('SELECT l.event_key, l.status_code, l.detail, l.created_at FROM sx_webhook_log l JOIN sx_webhooks w ON w.id = l.webhook_id WHERE w.organization_id = ? ORDER BY l.id DESC LIMIT 20');
    $lst->bind_param('i', $org);
    $lst->execute();
    $lres = $lst->get_result();
    while ($row = $lres->fetch_assoc()) {
        $logs[] = array('event' => (string) $row['event_key'], 'code' => (int) $row['status_code'], 'detail' => (string) $row['detail'], 'at' => (int) $row['created_at']);
    }
    $roles = array();
    $rst = db()->prepare('SELECT email, role_key FROM sx_roles WHERE organization_id = ? ORDER BY email');
    $rst->bind_param('i', $org);
    $rst->execute();
    $rres = $rst->get_result();
    while ($row = $rres->fetch_assoc()) {
        $roles[] = array('email' => (string) $row['email'], 'role' => (string) $row['role_key']);
    }
    return array(
        'brand' => suite_brand($org),
        'fields' => $fields,
        'keys' => $keys,
        'webhooks' => $hooks,
        'logs' => $logs,
        'roles' => $roles,
        'apiUrl' => suite_url('api.php')
    );
}

function suite_save_brand($org, $item) {
    $name = nkabom_text(isset($item['publicName']) ? $item['publicName'] : '', 200);
    $accent = nkabom_text(isset($item['accent']) ? $item['accent'] : '#0f6b4c', 20);
    if (!preg_match('/^#[0-9a-fA-F]{6}$/', $accent)) {
        $accent = '#0f6b4c';
    }
    $sms = nkabom_text(isset($item['smsUrl']) ? $item['smsUrl'] : '', 300);
    $whatsapp = nkabom_text(isset($item['whatsappUrl']) ? $item['whatsappUrl'] : '', 300);
    $approval = nkabom_cents(isset($item['approvalAmount']) ? $item['approvalAmount'] : 0);
    $quietStart = max(0, min(23, (int) (isset($item['quietStart']) ? $item['quietStart'] : 0)));
    $quietEnd = max(0, min(23, (int) (isset($item['quietEnd']) ? $item['quietEnd'] : 0)));
    $now = db_now();
    $stmt = db()->prepare('INSERT INTO sx_brand (organization_id, public_name, accent, sms_url, whatsapp_url, approval_cents, quiet_start, quiet_end, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE public_name=VALUES(public_name), accent=VALUES(accent), sms_url=VALUES(sms_url), whatsapp_url=VALUES(whatsapp_url), approval_cents=VALUES(approval_cents), quiet_start=VALUES(quiet_start), quiet_end=VALUES(quiet_end), updated_at=VALUES(updated_at)');
    $stmt->bind_param('issssiiii', $org, $name, $accent, $sms, $whatsapp, $approval, $quietStart, $quietEnd, $now);
    $stmt->execute();
    return suite_connect($org);
}

function suite_save_custom_field($org, $item) {
    $label = nkabom_text(isset($item['label']) ? $item['label'] : '', 120);
    $key = substr(preg_replace('/[^a-z0-9_]/', '', strtolower(isset($item['key']) ? (string) $item['key'] : $label)), 0, 40);
    $type = isset($item['type']) ? (string) $item['type'] : 'text';
    if (!in_array($type, array('text', 'number', 'date'), true)) {
        $type = 'text';
    }
    if ($label === '' || $key === '') {
        nkabom_fail('A custom field needs a label.');
    }
    $stmt = db()->prepare('INSERT INTO sx_custom_fields (organization_id, label, key_name, field_type) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE label=VALUES(label), field_type=VALUES(field_type)');
    $stmt->bind_param('isss', $org, $label, $key, $type);
    $stmt->execute();
    return suite_connect($org);
}

function suite_save_custom_value($org, $item) {
    $email = nkabom_email(isset($item['email']) ? $item['email'] : '');
    $fieldId = (int) (isset($item['fieldId']) ? $item['fieldId'] : 0);
    $value = nkabom_text(isset($item['value']) ? $item['value'] : '', 500);
    if ($email === '' || $fieldId < 1) {
        nkabom_fail('Choose a person and a field.');
    }
    $check = db()->prepare('SELECT id FROM sx_custom_fields WHERE id = ? AND organization_id = ?');
    $check->bind_param('ii', $fieldId, $org);
    $check->execute();
    if (!$check->get_result()->fetch_assoc()) {
        nkabom_fail('That field is not in this workspace.');
    }
    suite_touch_contact($org, $email, '', '');
    $stmt = db()->prepare('INSERT INTO sx_custom_values (organization_id, field_id, email, value) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE value=VALUES(value)');
    $stmt->bind_param('iiss', $org, $fieldId, $email, $value);
    $stmt->execute();
    return array('ok' => true);
}

function suite_create_key($org, $label) {
    $label = nkabom_text($label, 120);
    if ($label === '') {
        $label = 'Workspace key';
    }
    $secret = 'sx_' . bin2hex(random_bytes(16));
    $hash = hash('sha256', $secret);
    $prefix = substr($secret, 0, 10);
    $now = db_now();
    $stmt = db()->prepare('INSERT INTO sx_api_keys (organization_id, label, token_prefix, token_hash, created_at) VALUES (?, ?, ?, ?, ?)');
    $stmt->bind_param('isssi', $org, $label, $prefix, $hash, $now);
    $stmt->execute();
    $pack = suite_connect($org);
    $pack['token'] = $secret;
    return $pack;
}

function suite_revoke_key($org, $id) {
    $stmt = db()->prepare('UPDATE sx_api_keys SET revoked = 1 WHERE id = ? AND organization_id = ?');
    $stmt->bind_param('ii', $id, $org);
    $stmt->execute();
    return suite_connect($org);
}

function suite_save_webhook($org, $item) {
    $url = nkabom_text(isset($item['url']) ? $item['url'] : '', 300);
    if (!preg_match('#^https?://#i', $url)) {
        nkabom_fail('A webhook needs an http or https address.');
    }
    $events = nkabom_text(isset($item['events']) ? $item['events'] : 'registration.created,payment.recorded,checkin,form.submitted,signal.opened,message.inbound', 300);
    $secret = bin2hex(random_bytes(8));
    $now = db_now();
    $stmt = db()->prepare('INSERT INTO sx_webhooks (organization_id, url, events, secret, active, created_at) VALUES (?, ?, ?, ?, 1, ?)');
    $stmt->bind_param('isssi', $org, $url, $events, $secret, $now);
    $stmt->execute();
    $pack = suite_connect($org);
    $pack['secret'] = $secret;
    return $pack;
}

function suite_emit_event($org, $event, $payload) {
    $stmt = db()->prepare('SELECT * FROM sx_webhooks WHERE organization_id = ? AND active = 1');
    $stmt->bind_param('i', $org);
    $stmt->execute();
    $result = $stmt->get_result();
    $body = json_encode(array('event' => $event, 'organizationId' => $org, 'data' => $payload));
    while ($hook = $result->fetch_assoc()) {
        $events = array_map('trim', explode(',', (string) $hook['events']));
        if ($hook['events'] !== '' && !in_array($event, $events, true) && !in_array('*', $events, true)) {
            continue;
        }
        $code = 0;
        $detail = '';
        if (function_exists('curl_init')) {
            $ch = curl_init((string) $hook['url']);
            curl_setopt($ch, CURLOPT_POST, true);
            curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
            curl_setopt($ch, CURLOPT_HTTPHEADER, array('Content-Type: application/json', 'X-Studio-Event: ' . $event, 'X-Studio-Signature: ' . hash_hmac('sha256', $body, (string) $hook['secret'])));
            curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
            curl_setopt($ch, CURLOPT_TIMEOUT, 5);
            curl_exec($ch);
            $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
            if ($code === 0) {
                $detail = substr((string) curl_error($ch), 0, 300);
            }
            curl_close($ch);
        } else {
            $detail = 'HTTP client unavailable';
        }
        $now = db_now();
        $hookId = (int) $hook['id'];
        $log = db()->prepare('INSERT INTO sx_webhook_log (webhook_id, event_key, status_code, detail, created_at) VALUES (?, ?, ?, ?, ?)');
        $log->bind_param('isisi', $hookId, $event, $code, $detail, $now);
        $log->execute();
    }
}

function suite_save_role($org, $email, $role) {
    $email = nkabom_email($email);
    $allowed = array('communicator', 'finance', 'front_desk', 'auditor');
    if ($email === '' || !in_array($role, $allowed, true)) {
        nkabom_fail('Choose a teammate and a role.');
    }
    $now = db_now();
    $stmt = db()->prepare('INSERT IGNORE INTO sx_roles (organization_id, email, role_key, created_at) VALUES (?, ?, ?, ?)');
    $stmt->bind_param('issi', $org, $email, $role, $now);
    $stmt->execute();
    return suite_connect($org);
}

function suite_export($org) {
    $contacts = nkabom_contacts($org);
    $values = array();
    $vst = db()->prepare('SELECT v.email, f.key_name, v.value FROM sx_custom_values v JOIN sx_custom_fields f ON f.id = v.field_id WHERE v.organization_id = ?');
    $vst->bind_param('i', $org);
    $vst->execute();
    $vres = $vst->get_result();
    while ($row = $vres->fetch_assoc()) {
        $values[] = array('email' => (string) $row['email'], 'key' => (string) $row['key_name'], 'value' => (string) $row['value']);
    }
    return array(
        'exportedAt' => db_now(),
        'contacts' => $contacts,
        'customValues' => $values,
        'programs' => suite_programs($org),
        'memberships' => suite_memberships($org),
        'forms' => suite_records($org)['forms']
    );
}

function suite_find_program_token($token) {
    $token = nkabom_text($token, 40);
    $stmt = db()->prepare('SELECT * FROM sx_programs WHERE public_token = ?');
    $stmt->bind_param('s', $token);
    $stmt->execute();
    return $stmt->get_result()->fetch_assoc();
}

function suite_public_register($token, $email, $name, $phone) {
    suite_migrate();
    $program = suite_find_program_token($token);
    if (!$program || (string) $program['status'] !== 'open') {
        return array('ok' => false, 'error' => 'Registration is not open for this program.');
    }
    return suite_register_person((int) $program['organization_id'], $program, $email, $name, $phone, 'Public registration');
}

function suite_public_attend($token, $identity) {
    suite_migrate();
    $program = suite_find_program_token($token);
    if (!$program) {
        return array('ok' => false, 'error' => 'This check-in desk is not active.');
    }
    return suite_attend((int) $program['organization_id'], (int) $program['id'], $identity);
}

function suite_public_certificate($token) {
    suite_migrate();
    $token = nkabom_text($token, 40);
    $stmt = db()->prepare('SELECT r.name, r.email, p.name AS program_name, p.organization_id, r.checked_in_at FROM sx_registrations r JOIN sx_programs p ON p.id = r.program_id WHERE r.certificate_token = ?');
    $stmt->bind_param('s', $token);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if (!$row) {
        return null;
    }
    $brand = suite_brand((int) $row['organization_id']);
    return array(
        'name' => (string) $row['name'],
        'email' => (string) $row['email'],
        'program' => (string) $row['program_name'],
        'org' => $brand['publicName'],
        'accent' => $brand['accent']
    );
}

function suite_public_form($token) {
    suite_migrate();
    $token = nkabom_text($token, 40);
    $stmt = db()->prepare('SELECT * FROM sx_forms WHERE public_token = ? AND active = 1');
    $stmt->bind_param('s', $token);
    $stmt->execute();
    return $stmt->get_result()->fetch_assoc();
}

function suite_public_portal($token) {
    suite_migrate();
    $token = nkabom_text($token, 40);
    $stmt = db()->prepare('SELECT m.email, m.status, m.renews_at, m.last_paid_at, p.name, p.benefits, p.amount_cents, p.currency, m.organization_id FROM sx_memberships m JOIN sx_plans p ON p.id = m.plan_id WHERE m.public_token = ?');
    $stmt->bind_param('s', $token);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if (!$row) {
        return null;
    }
    $brand = suite_brand((int) $row['organization_id']);
    $org = (int) $row['organization_id'];
    $email = (string) $row['email'];
    $regs = db()->prepare('SELECT r.ticket_code, r.status, p.name FROM sx_registrations r JOIN sx_programs p ON p.id = r.program_id WHERE r.organization_id = ? AND r.email = ? ORDER BY r.id DESC LIMIT 8');
    $regs->bind_param('is', $org, $email);
    $regs->execute();
    $programs = array();
    $rres = $regs->get_result();
    while ($reg = $rres->fetch_assoc()) {
        $programs[] = array('program' => (string) $reg['name'], 'ticket' => (string) $reg['ticket_code'], 'status' => (string) $reg['status']);
    }
    return array(
        'email' => $email,
        'plan' => (string) $row['name'],
        'benefits' => (string) $row['benefits'],
        'amount' => nkabom_money((int) $row['amount_cents'], (string) $row['currency']),
        'status' => (string) $row['status'],
        'renewsAt' => (int) $row['renews_at'],
        'org' => $brand['publicName'],
        'accent' => $brand['accent'],
        'programs' => $programs
    );
}

function suite_api_org($secret) {
    suite_migrate();
    $secret = trim((string) $secret);
    if (strpos($secret, 'sx_') !== 0) {
        return 0;
    }
    $hash = hash('sha256', $secret);
    $stmt = db()->prepare('SELECT id, organization_id FROM sx_api_keys WHERE token_hash = ? AND revoked = 0');
    $stmt->bind_param('s', $hash);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if (!$row) {
        return 0;
    }
    $now = db_now();
    $id = (int) $row['id'];
    $upd = db()->prepare('UPDATE sx_api_keys SET last_used_at = ? WHERE id = ?');
    $upd->bind_param('ii', $now, $id);
    $upd->execute();
    return (int) $row['organization_id'];
}

function suite_api($org, $method, $resource, $body) {
    suite_tick($org);
    if ($method === 'GET' && $resource === 'contacts') {
        return array('ok' => true, 'contacts' => nkabom_contacts($org));
    }
    if ($method === 'GET' && $resource === 'programs') {
        return array('ok' => true) + suite_programs($org);
    }
    if ($method === 'GET' && $resource === 'memberships') {
        return array('ok' => true) + suite_memberships($org);
    }
    if ($method === 'GET' && $resource === 'signals') {
        return array('ok' => true) + suite_signals($org);
    }
    if ($method === 'GET' && $resource === 'inbox') {
        return array('ok' => true) + suite_inbox($org);
    }
    if ($method === 'POST' && $resource === 'inbox') {
        $sent = suite_send_message($org, isset($body['email']) ? $body['email'] : '', isset($body['channel']) ? $body['channel'] : 'sms', isset($body['subject']) ? $body['subject'] : '', isset($body['body']) ? $body['body'] : '', 'in', '');
        return $sent + array('ok' => !empty($sent['ok']));
    }
    if ($method === 'POST' && $resource === 'registrations') {
        $program = suite_find_program($org, (int) (isset($body['programId']) ? $body['programId'] : 0));
        return suite_register_person($org, $program, isset($body['email']) ? $body['email'] : '', isset($body['name']) ? $body['name'] : '', isset($body['phone']) ? $body['phone'] : '', 'API registration');
    }
    return array('ok' => false, 'error' => 'Unknown resource. Use contacts, programs, memberships, signals, inbox, or registrations.');
}

function suite_ussd_lines($orgId, $email, $choice) {
    suite_migrate();
    if ($choice === '' || $choice === '0') {
        return array('4 Next program', '5 Confirm attendance');
    }
    if ($choice === '4') {
        $now = db_now();
        $stmt = db()->prepare("SELECT p.name, r.ticket_code, r.status FROM sx_registrations r JOIN sx_programs p ON p.id = r.program_id WHERE r.organization_id = ? AND r.email = ? AND p.starts_at >= ? AND r.status <> 'cancelled' ORDER BY p.starts_at LIMIT 1");
        $stmt->bind_param('isi', $orgId, $email, $now);
        $stmt->execute();
        $row = $stmt->get_result()->fetch_assoc();
        if (!$row) {
            $any = db()->prepare("SELECT name, venue FROM sx_programs WHERE organization_id = ? AND status = 'open' ORDER BY starts_at LIMIT 1");
            $any->bind_param('i', $orgId);
            $any->execute();
            $open = $any->get_result()->fetch_assoc();
            if (!$open) {
                return array('No upcoming program.');
            }
            return array($open['name'], $open['venue'] !== '' ? $open['venue'] : 'Ask the office for the venue.');
        }
        return array($row['name'], 'Ticket ' . $row['ticket_code'], 'Status ' . $row['status']);
    }
    if (strpos($choice, '5') === 0) {
        $ticket = strtoupper(trim(substr($choice, 1)));
        if ($ticket === '') {
            return array('Reply as: 5 YOURTICKET');
        }
        $find = db()->prepare('SELECT program_id FROM sx_registrations WHERE organization_id = ? AND email = ? AND ticket_code = ?');
        $find->bind_param('iss', $orgId, $email, $ticket);
        $find->execute();
        $row = $find->get_result()->fetch_assoc();
        if (!$row) {
            return array('That ticket is not on your record.');
        }
        $result = suite_attend($orgId, (int) $row['program_id'], $ticket);
        return array(!empty($result['ok']) ? 'Attendance confirmed.' : (isset($result['error']) ? $result['error'] : 'Could not confirm.'));
    }
    return null;
}

function studio_activity_count($sql) {
    try {
        $result = db()->query($sql);
        $row = $result ? $result->fetch_assoc() : null;
        return $row ? (int) reset($row) : 0;
    } catch (Throwable $e) {
        return 0;
    }
}

function studio_activity_rows($sql) {
    $list = array();
    try {
        $result = db()->query($sql);
        while ($result && ($row = $result->fetch_assoc())) {
            $list[] = $row;
        }
    } catch (Throwable $e) {
        return array();
    }
    return $list;
}

function studio_platform_activity() {
    suite_migrate();
    $names = array();
    foreach (studio_activity_rows('SELECT id, name FROM organizations') as $row) {
        $names[(int) $row['id']] = (string) $row['name'];
    }
    $areas = array(
        array('id' => 'programs', 'group' => 'Operate', 'label' => 'Programs', 'hint' => 'Cohorts and events', 'sql' => 'SELECT COUNT(*) AS n FROM sx_programs'),
        array('id' => 'registrations', 'group' => 'Operate', 'label' => 'Registrations', 'hint' => 'Applied, enrolled, or graduated', 'sql' => 'SELECT COUNT(*) AS n FROM sx_registrations'),
        array('id' => 'flows', 'group' => 'Operate', 'label' => 'Automations', 'hint' => 'Branching flows', 'sql' => 'SELECT COUNT(*) AS n FROM sx_flows'),
        array('id' => 'runs', 'group' => 'Operate', 'label' => 'Flow runs', 'hint' => 'People moving through a flow', 'sql' => 'SELECT COUNT(*) AS n FROM sx_flow_runs'),
        array('id' => 'messages', 'group' => 'Operate', 'label' => 'Channel messages', 'hint' => 'Email, SMS, and WhatsApp', 'sql' => 'SELECT COUNT(*) AS n FROM sx_messages'),
        array('id' => 'members', 'group' => 'Operate', 'label' => 'Memberships', 'hint' => 'People on a member plan', 'sql' => 'SELECT COUNT(*) AS n FROM sx_memberships'),
        array('id' => 'forms', 'group' => 'Operate', 'label' => 'Field forms', 'hint' => 'Forms out in the field', 'sql' => 'SELECT COUNT(*) AS n FROM sx_forms'),
        array('id' => 'submissions', 'group' => 'Operate', 'label' => 'Submissions', 'hint' => 'Answers sent in', 'sql' => 'SELECT COUNT(*) AS n FROM sx_submissions'),
        array('id' => 'records', 'group' => 'Operate', 'label' => 'Records', 'hint' => 'Documents and agreements', 'sql' => 'SELECT COUNT(*) AS n FROM sx_documents'),
        array('id' => 'approvals', 'group' => 'Operate', 'label' => 'Approvals', 'hint' => 'Decisions in progress', 'sql' => "SELECT COUNT(*) AS n FROM sx_approvals WHERE status = 'pending'"),
        array('id' => 'signals', 'group' => 'Operate', 'label' => 'Open signals', 'hint' => 'Scores that still need a person', 'sql' => "SELECT COUNT(*) AS n FROM sx_signals WHERE status = 'open'"),
        array('id' => 'pipelines', 'group' => 'Know', 'label' => 'Pipelines', 'hint' => 'Relationship boards', 'sql' => 'SELECT COUNT(*) AS n FROM nk_pipelines'),
        array('id' => 'deals', 'group' => 'Know', 'label' => 'Deals', 'hint' => 'Opportunities on those boards', 'sql' => 'SELECT COUNT(*) AS n FROM nk_deals'),
        array('id' => 'tasks', 'group' => 'Know', 'label' => 'Tasks', 'hint' => 'Follow-ups still on the books', 'sql' => "SELECT COUNT(*) AS n FROM nk_tasks WHERE status <> 'done'"),
        array('id' => 'outreach', 'group' => 'Reach', 'label' => 'Outreach', 'hint' => 'Sends logged beyond a campaign', 'sql' => 'SELECT COUNT(*) AS n FROM nk_outreach'),
        array('id' => 'pages', 'group' => 'Reach', 'label' => 'Public pages', 'hint' => 'Pages institutions published', 'sql' => 'SELECT COUNT(*) AS n FROM nk_pages'),
        array('id' => 'surveys', 'group' => 'Listen', 'label' => 'Surveys', 'hint' => 'Listening tools', 'sql' => 'SELECT COUNT(*) AS n FROM nk_surveys'),
        array('id' => 'answers', 'group' => 'Listen', 'label' => 'Survey answers', 'hint' => 'Responses collected', 'sql' => 'SELECT COUNT(*) AS n FROM nk_answers'),
        array('id' => 'invoices', 'group' => 'Get paid', 'label' => 'Open invoices', 'hint' => 'Payments still outstanding', 'sql' => "SELECT COUNT(*) AS n FROM nk_invoices WHERE status = 'open'"),
        array('id' => 'journeys', 'group' => 'Grow', 'label' => 'Journeys', 'hint' => 'Re-engagement paths', 'sql' => 'SELECT COUNT(*) AS n FROM nk_journeys'),
        array('id' => 'keys', 'group' => 'Connect', 'label' => 'API keys', 'hint' => 'Keys that are still live', 'sql' => 'SELECT COUNT(*) AS n FROM sx_api_keys WHERE revoked = 0'),
        array('id' => 'hooks', 'group' => 'Connect', 'label' => 'Webhooks', 'hint' => 'Outbound connections', 'sql' => 'SELECT COUNT(*) AS n FROM sx_webhooks WHERE active = 1')
    );
    foreach ($areas as &$area) {
        $area['count'] = studio_activity_count($area['sql']);
        unset($area['sql']);
    }
    unset($area);

    $watchSpecs = array(
        array('area' => 'Signals', 'sql' => "SELECT CAST(id AS CHAR) AS row_id, 'sx_signals' AS source, created_at AS at_ms, organization_id AS org_id, title, CONCAT(kind, ' · ', email) AS detail FROM sx_signals WHERE status = 'open' ORDER BY created_at DESC LIMIT 6"),
        array('area' => 'Approvals', 'sql' => "SELECT CAST(id AS CHAR) AS row_id, 'sx_approvals' AS source, created_at AS at_ms, organization_id AS org_id, title, kind AS detail FROM sx_approvals WHERE status = 'pending' ORDER BY created_at DESC LIMIT 6"),
        array('area' => 'Invoices', 'sql' => "SELECT CAST(id AS CHAR) AS row_id, 'nk_invoices' AS source, created_at AS at_ms, organization_id AS org_id, title, CONCAT(email, ' · open') AS detail FROM nk_invoices WHERE status = 'open' ORDER BY created_at DESC LIMIT 6"),
        array('area' => 'Field', 'sql' => "SELECT CAST(s.id AS CHAR) AS row_id, 'sx_submissions' AS source, s.created_at AS at_ms, s.organization_id AS org_id, COALESCE(f.title, 'Submission') AS title, CONCAT(s.email, ' · ', s.status) AS detail FROM sx_submissions s LEFT JOIN sx_forms f ON f.id = s.form_id WHERE s.status IN ('received', 'pending') ORDER BY s.created_at DESC LIMIT 6")
    );
    $watch = array();
    foreach ($watchSpecs as $spec) {
        foreach (studio_activity_rows($spec['sql']) as $row) {
            $orgId = (int) $row['org_id'];
            $watch[] = array(
                'at' => (int) $row['at_ms'],
                'orgId' => $orgId,
                'org' => isset($names[$orgId]) ? $names[$orgId] : 'Institution',
                'area' => $spec['area'],
                'title' => (string) $row['title'],
                'detail' => (string) $row['detail'],
                'source' => (string) $row['source'],
                'rowId' => (string) $row['row_id']
            );
        }
    }
    usort($watch, function ($a, $b) {
        return (int) $b['at'] - (int) $a['at'];
    });
    $watch = array_slice($watch, 0, 12);

    $feedSql = "(SELECT CAST(id AS CHAR) COLLATE utf8mb4_unicode_ci AS row_id, 'sx_programs' COLLATE utf8mb4_unicode_ci AS source, created_at AS at_ms, organization_id AS org_id, 'Programs' COLLATE utf8mb4_unicode_ci AS area, name COLLATE utf8mb4_unicode_ci AS title, status COLLATE utf8mb4_unicode_ci AS detail FROM sx_programs ORDER BY created_at DESC LIMIT 6)
        UNION ALL (SELECT CAST(id AS CHAR) COLLATE utf8mb4_unicode_ci, 'sx_registrations' COLLATE utf8mb4_unicode_ci, created_at, organization_id, 'Registrations' COLLATE utf8mb4_unicode_ci, CONCAT(name, ' · ', email) COLLATE utf8mb4_unicode_ci, status COLLATE utf8mb4_unicode_ci FROM sx_registrations ORDER BY created_at DESC LIMIT 6)
        UNION ALL (SELECT CAST(id AS CHAR) COLLATE utf8mb4_unicode_ci, 'sx_flows' COLLATE utf8mb4_unicode_ci, created_at, organization_id, 'Automations' COLLATE utf8mb4_unicode_ci, name COLLATE utf8mb4_unicode_ci, trigger_key COLLATE utf8mb4_unicode_ci FROM sx_flows ORDER BY created_at DESC LIMIT 6)
        UNION ALL (SELECT CAST(id AS CHAR) COLLATE utf8mb4_unicode_ci, 'sx_messages' COLLATE utf8mb4_unicode_ci, created_at, organization_id, 'Channels' COLLATE utf8mb4_unicode_ci, (CASE WHEN subject <> '' THEN subject ELSE CONCAT(channel, ' · ', email) END) COLLATE utf8mb4_unicode_ci, CONCAT(channel, ' · ', direction, ' · ', status) COLLATE utf8mb4_unicode_ci FROM sx_messages ORDER BY created_at DESC LIMIT 6)
        UNION ALL (SELECT CAST(id AS CHAR) COLLATE utf8mb4_unicode_ci, 'sx_memberships' COLLATE utf8mb4_unicode_ci, started_at, organization_id, 'Members' COLLATE utf8mb4_unicode_ci, email COLLATE utf8mb4_unicode_ci, status COLLATE utf8mb4_unicode_ci FROM sx_memberships ORDER BY started_at DESC LIMIT 6)
        UNION ALL (SELECT CAST(id AS CHAR) COLLATE utf8mb4_unicode_ci, 'sx_signals' COLLATE utf8mb4_unicode_ci, created_at, organization_id, 'Signals' COLLATE utf8mb4_unicode_ci, title COLLATE utf8mb4_unicode_ci, CONCAT(kind, ' · ', status) COLLATE utf8mb4_unicode_ci FROM sx_signals ORDER BY created_at DESC LIMIT 6)
        UNION ALL (SELECT CAST(id AS CHAR) COLLATE utf8mb4_unicode_ci, 'nk_invoices' COLLATE utf8mb4_unicode_ci, created_at, organization_id, 'Get paid' COLLATE utf8mb4_unicode_ci, title COLLATE utf8mb4_unicode_ci, CONCAT(email, ' · ', status) COLLATE utf8mb4_unicode_ci FROM nk_invoices ORDER BY created_at DESC LIMIT 6)
        UNION ALL (SELECT CAST(id AS CHAR) COLLATE utf8mb4_unicode_ci, 'nk_deals' COLLATE utf8mb4_unicode_ci, created_at, organization_id, 'Know' COLLATE utf8mb4_unicode_ci, title COLLATE utf8mb4_unicode_ci, email COLLATE utf8mb4_unicode_ci FROM nk_deals ORDER BY created_at DESC LIMIT 6)
        UNION ALL (SELECT CAST(id AS CHAR) COLLATE utf8mb4_unicode_ci, 'nk_surveys' COLLATE utf8mb4_unicode_ci, created_at, organization_id, 'Listen' COLLATE utf8mb4_unicode_ci, title COLLATE utf8mb4_unicode_ci, channel COLLATE utf8mb4_unicode_ci FROM nk_surveys ORDER BY created_at DESC LIMIT 6)
        UNION ALL (SELECT id COLLATE utf8mb4_unicode_ci, 'campaigns' COLLATE utf8mb4_unicode_ci, created_at, organization_id, 'Mail' COLLATE utf8mb4_unicode_ci, subject COLLATE utf8mb4_unicode_ci, event_name COLLATE utf8mb4_unicode_ci FROM campaigns WHERE lifecycle = 'active' ORDER BY created_at DESC LIMIT 6)
        ORDER BY at_ms DESC LIMIT 28";
    $feed = array();
    foreach (studio_activity_rows($feedSql) as $row) {
        $orgId = (int) $row['org_id'];
        $feed[] = array(
            'at' => (int) $row['at_ms'],
            'orgId' => $orgId,
            'org' => isset($names[$orgId]) ? $names[$orgId] : 'Institution',
            'area' => (string) $row['area'],
            'title' => (string) $row['title'],
            'detail' => (string) $row['detail'],
            'source' => (string) $row['source'],
            'rowId' => (string) $row['row_id']
        );
    }

    $orgs = array();
    foreach ($names as $id => $name) {
        if ((int) $id === 1) {
            continue;
        }
        $orgs[$id] = array(
            'id' => (int) $id,
            'name' => $name,
            'programs' => 0,
            'registrations' => 0,
            'flows' => 0,
            'messages' => 0,
            'members' => 0,
            'signals' => 0,
            'invoices' => 0,
            'deals' => 0
        );
    }
    $rollups = array(
        'programs' => 'SELECT organization_id AS org_id, COUNT(*) AS n FROM sx_programs GROUP BY organization_id',
        'registrations' => 'SELECT organization_id AS org_id, COUNT(*) AS n FROM sx_registrations GROUP BY organization_id',
        'flows' => 'SELECT organization_id AS org_id, COUNT(*) AS n FROM sx_flows GROUP BY organization_id',
        'messages' => 'SELECT organization_id AS org_id, COUNT(*) AS n FROM sx_messages GROUP BY organization_id',
        'members' => 'SELECT organization_id AS org_id, COUNT(*) AS n FROM sx_memberships GROUP BY organization_id',
        'signals' => "SELECT organization_id AS org_id, COUNT(*) AS n FROM sx_signals WHERE status = 'open' GROUP BY organization_id",
        'invoices' => "SELECT organization_id AS org_id, COUNT(*) AS n FROM nk_invoices WHERE status = 'open' GROUP BY organization_id",
        'deals' => 'SELECT organization_id AS org_id, COUNT(*) AS n FROM nk_deals GROUP BY organization_id'
    );
    foreach ($rollups as $key => $sql) {
        foreach (studio_activity_rows($sql) as $row) {
            $id = (int) $row['org_id'];
            if (!isset($orgs[$id])) {
                continue;
            }
            $orgs[$id][$key] = (int) $row['n'];
        }
    }
    $orgList = array_values($orgs);
    usort($orgList, function ($a, $b) {
        $score = function ($org) {
            return (int) $org['programs'] + (int) $org['registrations'] + (int) $org['flows'] + (int) $org['messages'] + (int) $org['members'] + (int) $org['signals'] + (int) $org['invoices'] + (int) $org['deals'];
        };
        $diff = $score($b) - $score($a);
        return $diff !== 0 ? $diff : strcasecmp($a['name'], $b['name']);
    });

    return array(
        'areas' => $areas,
        'watch' => $watch,
        'feed' => $feed,
        'orgs' => $orgList
    );
}

function studio_suite_dispatch($action, $body) {
    suite_migrate();
    $org = nkabom_org();
    suite_tick($org);
    $item = isset($body['item']) && is_array($body['item']) ? $body['item'] : $body;
    if ($action === 'programs') {
        studio_emit(suite_programs($org));
    }
    if ($action === 'program_save') {
        studio_emit(suite_save_program($org, $item));
    }
    if ($action === 'program_delete') {
        studio_emit(suite_delete_program($org, (int) (isset($item['id']) ? $item['id'] : 0)));
    }
    if ($action === 'session_save') {
        studio_emit(suite_save_session($org, $item));
    }
    if ($action === 'register') {
        $program = suite_find_program($org, (int) (isset($item['programId']) ? $item['programId'] : 0));
        if (!$program) {
            nkabom_fail('Choose a program.');
        }
        $saved = suite_register_person($org, $program, isset($item['email']) ? $item['email'] : '', isset($item['name']) ? $item['name'] : '', isset($item['phone']) ? $item['phone'] : '', isset($item['note']) ? $item['note'] : '');
        if (empty($saved['ok'])) {
            nkabom_fail($saved['error']);
        }
        studio_emit($saved + suite_programs($org));
    }
    if ($action === 'registration_move') {
        studio_emit(suite_move_registration($org, (int) (isset($item['id']) ? $item['id'] : 0), isset($item['status']) ? (string) $item['status'] : ''));
    }
    if ($action === 'registration_pay') {
        studio_emit(suite_mark_paid($org, (int) (isset($item['id']) ? $item['id'] : 0), isset($item['method']) ? (string) $item['method'] : 'cash'));
    }
    if ($action === 'registration_attend') {
        $result = suite_attend($org, (int) (isset($item['programId']) ? $item['programId'] : 0), isset($item['identity']) ? $item['identity'] : '');
        if (empty($result['ok'])) {
            nkabom_fail($result['error']);
        }
        studio_emit($result + suite_programs($org));
    }
    if ($action === 'session_attend') {
        studio_emit(suite_session_attend($org, (int) (isset($item['sessionId']) ? $item['sessionId'] : 0), (int) (isset($item['registrationId']) ? $item['registrationId'] : 0)));
    }
    if ($action === 'certificate') {
        $url = suite_issue_certificate($org, (int) (isset($item['id']) ? $item['id'] : 0));
        studio_emit(array('url' => $url) + suite_programs($org));
    }
    if ($action === 'flows') {
        studio_emit(suite_flows($org));
    }
    if ($action === 'flow_save') {
        studio_emit(suite_save_flow($org, $item));
    }
    if ($action === 'flow_run') {
        suite_run_trigger($org, nkabom_text(isset($item['trigger']) ? $item['trigger'] : 'manual', 40), isset($item['email']) ? $item['email'] : '', array(
            'name' => nkabom_text(isset($item['name']) ? $item['name'] : '', 200),
            'program' => nkabom_text(isset($item['program']) ? $item['program'] : '', 200),
            'ticket' => ''
        ));
        studio_emit(suite_flows($org));
    }
    if ($action === 'inbox') {
        studio_emit(suite_inbox($org));
    }
    if ($action === 'message_send') {
        $sent = suite_send_message($org, isset($item['email']) ? $item['email'] : '', isset($item['channel']) ? $item['channel'] : 'email', isset($item['subject']) ? $item['subject'] : '', isset($item['body']) ? $item['body'] : '', isset($item['direction']) ? $item['direction'] : 'out', isset($item['assignee']) ? $item['assignee'] : '');
        if (empty($sent['ok']) && isset($sent['error']) && $sent['error'] !== '') {
            nkabom_fail($sent['error']);
        }
        studio_emit($sent + suite_inbox($org));
    }
    if ($action === 'message_assign') {
        studio_emit(suite_assign_message($org, (int) (isset($item['id']) ? $item['id'] : 0), isset($item['assignee']) ? $item['assignee'] : ''));
    }
    if ($action === 'preference') {
        studio_emit(suite_set_preference($org, isset($item['email']) ? $item['email'] : '', isset($item['channel']) ? (string) $item['channel'] : ''));
    }
    if ($action === 'memberships') {
        studio_emit(suite_memberships($org));
    }
    if ($action === 'plan_save') {
        studio_emit(suite_save_plan($org, $item));
    }
    if ($action === 'member_save') {
        studio_emit(suite_save_member($org, $item));
    }
    if ($action === 'member_invoice') {
        studio_emit(suite_member_invoice($org, (int) (isset($item['id']) ? $item['id'] : 0)));
    }
    if ($action === 'field') {
        studio_emit(suite_field($org));
    }
    if ($action === 'records') {
        studio_emit(suite_records($org));
    }
    if ($action === 'form_save') {
        studio_emit(suite_save_form($org, $item));
    }
    if ($action === 'submission_decide') {
        studio_emit(suite_decide_submission($org, (int) (isset($item['id']) ? $item['id'] : 0), isset($item['status']) ? (string) $item['status'] : ''));
    }
    if ($action === 'document_save') {
        studio_emit(suite_save_document($org, $item));
    }
    if ($action === 'document_sign') {
        studio_emit(suite_sign_document($org, (int) (isset($item['id']) ? $item['id'] : 0)));
    }
    if ($action === 'approval_decide') {
        studio_emit(suite_decide_approval($org, (int) (isset($item['id']) ? $item['id'] : 0), isset($item['status']) ? (string) $item['status'] : '', isset($item['note']) ? $item['note'] : ''));
    }
    if ($action === 'signals') {
        studio_emit(suite_signals($org));
    }
    if ($action === 'signal_scan') {
        studio_emit(suite_scan($org));
    }
    if ($action === 'signal_act') {
        studio_emit(suite_signal_act($org, (int) (isset($item['id']) ? $item['id'] : 0), !empty($item['done'])));
    }
    if ($action === 'ask') {
        $answer = suite_ask($org, isset($item['query']) ? $item['query'] : '');
        studio_emit($answer);
    }
    if ($action === 'connect') {
        studio_emit(suite_connect($org));
    }
    if ($action === 'brand_save') {
        studio_emit(suite_save_brand($org, $item));
    }
    if ($action === 'custom_field_save') {
        studio_emit(suite_save_custom_field($org, $item));
    }
    if ($action === 'custom_value_save') {
        studio_emit(suite_save_custom_value($org, $item));
    }
    if ($action === 'key_create') {
        studio_emit(suite_create_key($org, isset($item['label']) ? $item['label'] : ''));
    }
    if ($action === 'key_revoke') {
        studio_emit(suite_revoke_key($org, (int) (isset($item['id']) ? $item['id'] : 0)));
    }
    if ($action === 'webhook_save') {
        studio_emit(suite_save_webhook($org, $item));
    }
    if ($action === 'role_save') {
        studio_emit(suite_save_role($org, isset($item['email']) ? $item['email'] : '', isset($item['role']) ? (string) $item['role'] : ''));
    }
    if ($action === 'export') {
        studio_emit(suite_export($org));
    }
    nkabom_fail('That action is not available.');
}
