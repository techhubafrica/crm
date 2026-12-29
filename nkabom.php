<?php
/**
 * Nkabom relationship layer: one timeline, pipelines, journeys,
 * surveys that create tasks, and payments attached to the contact.
 */
if (isset($_SERVER['SCRIPT_FILENAME']) && realpath((string) $_SERVER['SCRIPT_FILENAME']) === realpath(__FILE__)) {
    http_response_code(403);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Forbidden';
    exit;
}

function nkabom_migrate() {
    static $done = false;
    if ($done) {
        return;
    }
    $done = true;
    if (function_exists('db_meta_get') && db_meta_get('nkabom_migrated_v1') === '1') {
        return;
    }
    $tables = array(
        "CREATE TABLE IF NOT EXISTS nk_timeline (
            id int unsigned NOT NULL AUTO_INCREMENT,
            organization_id int unsigned NOT NULL,
            email varchar(190) NOT NULL,
            channel varchar(24) NOT NULL DEFAULT 'note',
            kind varchar(40) NOT NULL DEFAULT 'note',
            title varchar(200) NOT NULL DEFAULT '',
            body varchar(2000) NOT NULL DEFAULT '',
            ref_id varchar(80) NOT NULL DEFAULT '',
            created_at bigint NOT NULL,
            PRIMARY KEY (id),
            KEY idx_nk_time_email (organization_id, email, created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS nk_links (
            id int unsigned NOT NULL AUTO_INCREMENT,
            organization_id int unsigned NOT NULL,
            email varchar(190) NOT NULL,
            related_email varchar(190) NOT NULL,
            relation varchar(40) NOT NULL DEFAULT 'partner',
            note varchar(300) NOT NULL DEFAULT '',
            created_at bigint NOT NULL,
            PRIMARY KEY (id),
            KEY idx_nk_link_email (organization_id, email)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS nk_pipelines (
            id int unsigned NOT NULL AUTO_INCREMENT,
            organization_id int unsigned NOT NULL,
            name varchar(120) NOT NULL,
            kind varchar(40) NOT NULL DEFAULT 'sales',
            created_at bigint NOT NULL,
            PRIMARY KEY (id),
            KEY idx_nk_pipe_org (organization_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS nk_stages (
            id int unsigned NOT NULL AUTO_INCREMENT,
            pipeline_id int unsigned NOT NULL,
            name varchar(80) NOT NULL,
            sort_order int unsigned NOT NULL DEFAULT 0,
            PRIMARY KEY (id),
            KEY idx_nk_stage_pipe (pipeline_id, sort_order)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS nk_deals (
            id int unsigned NOT NULL AUTO_INCREMENT,
            organization_id int unsigned NOT NULL,
            pipeline_id int unsigned NOT NULL,
            stage_id int unsigned NOT NULL,
            email varchar(190) NOT NULL,
            title varchar(200) NOT NULL,
            value_cents int unsigned NOT NULL DEFAULT 0,
            currency char(3) NOT NULL DEFAULT 'GHS',
            note varchar(500) NOT NULL DEFAULT '',
            created_at bigint NOT NULL,
            updated_at bigint NOT NULL,
            PRIMARY KEY (id),
            KEY idx_nk_deal_pipe (pipeline_id, stage_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS nk_tasks (
            id int unsigned NOT NULL AUTO_INCREMENT,
            organization_id int unsigned NOT NULL,
            email varchar(190) NOT NULL DEFAULT '',
            title varchar(200) NOT NULL,
            detail varchar(1000) NOT NULL DEFAULT '',
            status varchar(20) NOT NULL DEFAULT 'open',
            source varchar(40) NOT NULL DEFAULT 'manual',
            due_at bigint DEFAULT NULL,
            created_at bigint NOT NULL,
            PRIMARY KEY (id),
            KEY idx_nk_task_org (organization_id, status, created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS nk_journeys (
            id int unsigned NOT NULL AUTO_INCREMENT,
            organization_id int unsigned NOT NULL,
            name varchar(160) NOT NULL,
            trigger_key varchar(40) NOT NULL DEFAULT 'reengage',
            channel varchar(24) NOT NULL DEFAULT 'email',
            delay_hours int unsigned NOT NULL DEFAULT 24,
            subject varchar(300) NOT NULL DEFAULT '',
            message varchar(2000) NOT NULL DEFAULT '',
            active tinyint(1) NOT NULL DEFAULT 1,
            created_at bigint NOT NULL,
            PRIMARY KEY (id),
            KEY idx_nk_journey_org (organization_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS nk_surveys (
            id int unsigned NOT NULL AUTO_INCREMENT,
            organization_id int unsigned NOT NULL,
            title varchar(200) NOT NULL,
            language varchar(12) NOT NULL DEFAULT 'en',
            channel varchar(24) NOT NULL DEFAULT 'link',
            questions_json longtext NOT NULL,
            active tinyint(1) NOT NULL DEFAULT 1,
            created_at bigint NOT NULL,
            PRIMARY KEY (id),
            KEY idx_nk_survey_org (organization_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS nk_answers (
            id int unsigned NOT NULL AUTO_INCREMENT,
            survey_id int unsigned NOT NULL,
            organization_id int unsigned NOT NULL,
            email varchar(190) NOT NULL DEFAULT '',
            score int NOT NULL DEFAULT 0,
            answers_json longtext NOT NULL,
            created_at bigint NOT NULL,
            PRIMARY KEY (id),
            KEY idx_nk_answer_survey (survey_id, created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS nk_invoices (
            id int unsigned NOT NULL AUTO_INCREMENT,
            organization_id int unsigned NOT NULL,
            email varchar(190) NOT NULL,
            number varchar(40) NOT NULL DEFAULT '',
            title varchar(200) NOT NULL,
            amount_cents int unsigned NOT NULL DEFAULT 0,
            currency char(3) NOT NULL DEFAULT 'GHS',
            method varchar(24) NOT NULL DEFAULT '',
            status varchar(20) NOT NULL DEFAULT 'open',
            public_token varchar(40) NOT NULL DEFAULT '',
            due_at bigint DEFAULT NULL,
            paid_at bigint DEFAULT NULL,
            campaign_id varchar(80) NOT NULL DEFAULT '',
            reference varchar(80) NOT NULL DEFAULT '',
            note varchar(500) NOT NULL DEFAULT '',
            created_at bigint NOT NULL,
            PRIMARY KEY (id),
            UNIQUE KEY uq_nk_invoice_token (public_token),
            KEY idx_nk_invoice_org (organization_id, status)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS nk_pages (
            id int unsigned NOT NULL AUTO_INCREMENT,
            organization_id int unsigned NOT NULL,
            slug varchar(80) NOT NULL,
            title varchar(200) NOT NULL,
            body varchar(4000) NOT NULL DEFAULT '',
            created_at bigint NOT NULL,
            PRIMARY KEY (id),
            UNIQUE KEY uq_nk_page_slug (organization_id, slug)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",
        "CREATE TABLE IF NOT EXISTS nk_outreach (
            id int unsigned NOT NULL AUTO_INCREMENT,
            organization_id int unsigned NOT NULL,
            email varchar(190) NOT NULL,
            channel varchar(24) NOT NULL,
            subject varchar(300) NOT NULL DEFAULT '',
            body varchar(2000) NOT NULL DEFAULT '',
            status varchar(20) NOT NULL DEFAULT 'logged',
            created_at bigint NOT NULL,
            PRIMARY KEY (id),
            KEY idx_nk_out_org (organization_id, created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );
    foreach ($tables as $sql) {
        db()->query($sql);
    }
    nkabom_ensure_column('contacts', 'phone', "varchar(40) NOT NULL DEFAULT ''");
    nkabom_ensure_column('contacts', 'company', "varchar(160) NOT NULL DEFAULT ''");
    nkabom_align_plans();
}

function nkabom_ensure_column($table, $column, $definition) {
    $table = preg_replace('/[^a-z_]/', '', (string) $table);
    $column = preg_replace('/[^a-z_]/', '', (string) $column);
    $exists = db()->query("SHOW COLUMNS FROM `$table` LIKE '" . db()->real_escape_string($column) . "'");
    if ($exists && $exists->num_rows > 0) {
        return;
    }
    db()->query("ALTER TABLE `$table` ADD COLUMN `$column` $definition");
}

function nkabom_align_plans() {
    $named = array(
        'starter' => array('Nkabom Starter', 'Contacts, pipelines, WhatsApp and SMS logging, surveys, and basic reporting.', array('Starter')),
        'institution' => array('Nkabom Growth', 'Automation, events, payments, the assistant, and live dashboards. The plan most teams should use.', array('Institution')),
        'campus' => array('Nkabom Enterprise', 'Multi-branch workflows, advanced security, API access, and onboarding for institutions.', array('Campus')),
        'global' => array('Government', 'Enterprise workspace for government, universities, and large networks.', array('Global'))
    );
    foreach ($named as $id => $spec) {
        $stmt = db()->prepare('SELECT name FROM studio_plans WHERE id = ?');
        $stmt->bind_param('s', $id);
        $stmt->execute();
        $row = $stmt->get_result()->fetch_assoc();
        if (!$row) {
            continue;
        }
        if (!in_array((string) $row['name'], $spec[2], true)) {
            continue;
        }
        $upd = db()->prepare('UPDATE studio_plans SET name = ?, blurb = ? WHERE id = ?');
        $upd->bind_param('sss', $spec[0], $spec[1], $id);
        $upd->execute();
    }
    $freeId = 'free';
    $check = db()->prepare('SELECT id FROM studio_plans WHERE id = ?');
    $check->bind_param('s', $freeId);
    $check->execute();
    if (!$check->get_result()->fetch_assoc()) {
        $name = 'Free';
        $blurb = 'A 14-day workspace to organize contacts and see the relationship timeline.';
        $sends = 500;
        $amount = 0;
        $seats = 3;
        $contacts = 500;
        $sort = 0;
        $ins = db()->prepare('INSERT INTO studio_plans (id, name, sends, amount_cents, seats, contacts_limit, blurb, sort_order, active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)');
        $ins->bind_param('ssiiiisi', $freeId, $name, $sends, $amount, $seats, $contacts, $blurb, $sort);
        $ins->execute();
    }
    if (function_exists('db_meta_set')) {
        db_meta_set('nkabom_migrated_v1', '1');
    }
}

function nkabom_text($value, $max) {
    $text = trim(preg_replace('/\s+/', ' ', (string) $value));
    return function_exists('mb_substr') ? mb_substr($text, 0, $max) : substr($text, 0, $max);
}

function nkabom_body($value, $max) {
    $text = str_replace("\0", '', trim((string) $value));
    return function_exists('mb_substr') ? mb_substr($text, 0, $max) : substr($text, 0, $max);
}

function nkabom_email($value) {
    $email = strtolower(trim((string) $value));
    return filter_var($email, FILTER_VALIDATE_EMAIL) ? $email : '';
}

function nkabom_cents($value) {
    $raw = str_replace(array(',', ' '), '', trim((string) $value));
    if ($raw === '' || !is_numeric($raw)) {
        return 0;
    }
    return max(0, (int) round(((float) $raw) * 100));
}

function nkabom_money($cents, $currency) {
    $currency = strtoupper(substr(preg_replace('/[^A-Za-z]/', '', (string) $currency), 0, 3));
    if ($currency === '') {
        $currency = 'GHS';
    }
    return $currency . ' ' . number_format(((int) $cents) / 100, 2);
}

function nkabom_fail($message) {
    if (function_exists('library_deny')) {
        library_deny(400, $message);
    }
    throw new RuntimeException($message);
}

function nkabom_org() {
    return function_exists('studio_org_id') ? studio_org_id() : 1;
}

function nkabom_contacts($org) {
    $stmt = db()->prepare(
        'SELECT id, email, name, phone, company, department, tags, country, city, language, consent, suppressed, created_at, updated_at
         FROM contacts WHERE organization_id = ? AND lifecycle = \'active\' ORDER BY name, email LIMIT 2000'
    );
    $stmt->bind_param('i', $org);
    $stmt->execute();
    $list = array();
    $result = $stmt->get_result();
    while ($row = $result->fetch_assoc()) {
        $list[] = array(
            'id' => (int) $row['id'],
            'email' => (string) $row['email'],
            'name' => (string) $row['name'],
            'phone' => (string) $row['phone'],
            'company' => (string) $row['company'],
            'department' => (string) $row['department'],
            'tags' => (string) $row['tags'],
            'country' => (string) $row['country'],
            'city' => (string) $row['city'],
            'language' => (string) $row['language'],
            'consent' => (int) $row['consent'] === 1,
            'suppressed' => (int) $row['suppressed'] === 1,
            'createdAt' => (int) $row['created_at']
        );
    }
    return $list;
}

function nkabom_contact_map($contacts) {
    $map = array();
    foreach ($contacts as $contact) {
        $map[$contact['email']] = $contact;
    }
    return $map;
}

function nkabom_engagement($org) {
    $map = array();
    $stmt = db()->prepare(
        'SELECT r.email, MAX(r.opened_at) AS opened_at, MAX(r.replied_at) AS replied_at,
                MAX(r.last_clicked_at) AS clicked_at, SUM(r.open_count) AS opens
         FROM campaign_recipients r
         INNER JOIN campaigns c ON c.id = r.campaign_id
         WHERE c.organization_id = ?
         GROUP BY r.email'
    );
    $stmt->bind_param('i', $org);
    $stmt->execute();
    $result = $stmt->get_result();
    while ($row = $result->fetch_assoc()) {
        $map[strtolower((string) $row['email'])] = array(
            'openedAt' => $row['opened_at'] !== null ? (int) $row['opened_at'] : 0,
            'repliedAt' => $row['replied_at'] !== null ? (int) $row['replied_at'] : 0,
            'clickedAt' => $row['clicked_at'] !== null ? (int) $row['clicked_at'] : 0,
            'opens' => (int) $row['opens']
        );
    }
    return $map;
}

function nkabom_invoice_rows($org) {
    $now = db_now();
    $touch = db()->prepare(
        "UPDATE nk_invoices SET status = 'overdue' WHERE organization_id = ? AND status = 'open' AND due_at IS NOT NULL AND due_at < ?"
    );
    $touch->bind_param('ii', $org, $now);
    $touch->execute();
    $stmt = db()->prepare(
        'SELECT id, email, number, title, amount_cents, currency, method, status, public_token, due_at, paid_at, campaign_id, reference, note, created_at
         FROM nk_invoices WHERE organization_id = ? ORDER BY created_at DESC LIMIT 300'
    );
    $stmt->bind_param('i', $org);
    $stmt->execute();
    $list = array();
    $result = $stmt->get_result();
    while ($row = $result->fetch_assoc()) {
        $list[] = nkabom_invoice_public($row);
    }
    return $list;
}

function nkabom_invoice_public($row) {
    return array(
        'id' => (int) $row['id'],
        'email' => (string) $row['email'],
        'number' => (string) $row['number'],
        'title' => (string) $row['title'],
        'amountCents' => (int) $row['amount_cents'],
        'amount' => nkabom_money((int) $row['amount_cents'], $row['currency']),
        'currency' => (string) $row['currency'],
        'method' => (string) $row['method'],
        'status' => (string) $row['status'],
        'token' => (string) $row['public_token'],
        'dueAt' => $row['due_at'] !== null ? (int) $row['due_at'] : null,
        'paidAt' => $row['paid_at'] !== null ? (int) $row['paid_at'] : null,
        'campaignId' => (string) $row['campaign_id'],
        'reference' => (string) $row['reference'],
        'note' => (string) $row['note'],
        'createdAt' => (int) $row['created_at']
    );
}

function nkabom_score_people($org) {
    $contacts = nkabom_contacts($org);
    $engage = nkabom_engagement($org);
    $invoices = nkabom_invoice_rows($org);
    $now = db_now();
    $day = 86400000;
    $owed = array();
    $paidAt = array();
    foreach ($invoices as $invoice) {
        $email = $invoice['email'];
        if ($invoice['status'] === 'open' || $invoice['status'] === 'overdue') {
            if (!isset($owed[$email])) {
                $owed[$email] = 0;
            }
            $owed[$email] += $invoice['amountCents'];
        }
        if ($invoice['status'] === 'paid' && $invoice['paidAt']) {
            $paidAt[$email] = max(isset($paidAt[$email]) ? $paidAt[$email] : 0, $invoice['paidAt']);
        }
    }
    $low = array();
    $stmt = db()->prepare('SELECT email, MIN(score) AS score, MAX(created_at) AS at FROM nk_answers WHERE organization_id = ? AND email <> \'\' GROUP BY email');
    $stmt->bind_param('i', $org);
    $stmt->execute();
    $result = $stmt->get_result();
    while ($row = $result->fetch_assoc()) {
        $low[strtolower((string) $row['email'])] = array('score' => (int) $row['score'], 'at' => (int) $row['at']);
    }
    $people = array();
    foreach ($contacts as $contact) {
        $email = $contact['email'];
        $hit = isset($engage[$email]) ? $engage[$email] : array('openedAt' => 0, 'repliedAt' => 0, 'clickedAt' => 0, 'opens' => 0);
        $score = 40;
        $reasons = array();
        if ($hit['openedAt'] && $now - $hit['openedAt'] <= 14 * $day) {
            $score += 25;
            $reasons[] = 'Opened a message in the last 14 days';
        }
        if ($hit['repliedAt'] && $now - $hit['repliedAt'] <= 30 * $day) {
            $score += 20;
            $reasons[] = 'Replied in the last 30 days';
        }
        if (!empty($paidAt[$email]) && $now - $paidAt[$email] <= 60 * $day) {
            $score += 15;
            $reasons[] = 'Paid in the last 60 days';
        }
        if ($contact['suppressed']) {
            $score -= 20;
            $reasons[] = 'Unsubscribed';
        }
        if (!empty($owed[$email])) {
            $score -= 25;
            $reasons[] = 'Has an open balance';
        }
        if (isset($low[$email]) && $low[$email]['score'] <= 6) {
            $score -= 15;
            $reasons[] = 'Latest feedback score is ' . $low[$email]['score'];
        }
        $last = max($hit['openedAt'], $hit['repliedAt'], $hit['clickedAt'], isset($paidAt[$email]) ? $paidAt[$email] : 0);
        if ($last === 0 || $now - $last > 45 * $day) {
            $score -= 10;
            $reasons[] = 'No recent message, reply, or payment';
        }
        $score = max(0, min(100, $score));
        $band = $score >= 60 ? 'hot' : ($score >= 35 ? 'warm' : 'cooling');
        $action = 'Send a short thank-you so the relationship stays warm.';
        if (!empty($owed[$email])) {
            $action = 'Send a polite payment reminder and attach it to this contact.';
            $band = 'attention';
        } elseif (isset($low[$email]) && $low[$email]['score'] <= 6) {
            $action = 'Call them today. A low score should become a task, not a spreadsheet row.';
            $band = 'attention';
        } elseif ($band === 'cooling') {
            $action = 'Re-engage on WhatsApp or email before they drift away.';
        } elseif ($band === 'hot') {
            $action = 'They are ready for a conversation. Move them on a pipeline.';
        }
        $people[] = array(
            'email' => $email,
            'name' => $contact['name'] !== '' ? $contact['name'] : $email,
            'phone' => $contact['phone'],
            'company' => $contact['company'],
            'score' => $score,
            'band' => $band,
            'action' => $action,
            'reasons' => $reasons,
            'owedCents' => isset($owed[$email]) ? $owed[$email] : 0,
            'lastAt' => $last
        );
    }
    usort($people, function ($a, $b) {
        return $b['score'] <=> $a['score'];
    });
    return $people;
}

function nkabom_find_person($people, $query) {
    $query = strtolower(trim((string) $query));
    if ($query === '') {
        return null;
    }
    foreach ($people as $person) {
        if ($person['email'] === $query || strtolower($person['name']) === $query) {
            return $person;
        }
    }
    foreach ($people as $person) {
        if (strpos(strtolower($person['name']), $query) !== false || strpos($person['email'], $query) !== false) {
            return $person;
        }
    }
    return null;
}

function nkabom_note($org, $email, $channel, $kind, $title, $body, $ref) {
    $now = db_now();
    $stmt = db()->prepare(
        'INSERT INTO nk_timeline (organization_id, email, channel, kind, title, body, ref_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->bind_param('issssssi', $org, $email, $channel, $kind, $title, $body, $ref, $now);
    $stmt->execute();
    return (int) db()->insert_id;
}

function nkabom_task($org, $email, $title, $detail, $source, $notify = true) {
    $now = db_now();
    $due = $now + 86400000;
    $stmt = db()->prepare(
        'INSERT INTO nk_tasks (organization_id, email, title, detail, status, source, due_at, created_at) VALUES (?, ?, ?, ?, \'open\', ?, ?, ?)'
    );
    $stmt->bind_param('issssii', $org, $email, $title, $detail, $source, $due, $now);
    $stmt->execute();
    if ($notify && function_exists('studio_notify')) {
        studio_notify($org, 0, 'nkabom', $title, $detail, 'know');
    }
    return (int) db()->insert_id;
}

function nkabom_ensure_contact($email, $name) {
    $email = nkabom_email($email);
    if ($email === '' || !function_exists('studio_save_contact')) {
        return;
    }
    studio_save_contact(array(
        'email' => $email,
        'name' => nkabom_text($name, 200),
        'source' => 'nkabom'
    ));
}

function nkabom_contact_row($org, $email) {
    $stmt = db()->prepare('SELECT email, name, phone, consent, suppressed FROM contacts WHERE organization_id = ? AND email = ? LIMIT 1');
    $stmt->bind_param('is', $org, $email);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    return $row ? $row : null;
}

function nkabom_record_campaign($email, $subject, $message, $token, $status) {
    if (!function_exists('db_upsert_campaign')) {
        return '';
    }
    $now = db_now();
    $id = 'nk' . bin2hex(random_bytes(6));
    $success = $status === 'sent' ? 1 : 0;
    $failed = $status === 'sent' ? 0 : 1;
    $item = array(
        'id' => $id,
        'createdAt' => $now,
        'updatedAt' => $now,
        'eventName' => 'Nkabom',
        'subject' => $subject,
        'message' => $message,
        'fromName' => '',
        'fromEmail' => '',
        'replyTo' => '',
        'sendMode' => 'immediate',
        'success' => $success,
        'failed' => $failed,
        'recipients' => array($email),
        'succeededEmails' => $status === 'sent' ? array($email) : array(),
        'failedEmails' => $status === 'sent' ? array() : array($email),
        'recipientOpens' => array($email => array('token' => $token))
    );
    db_upsert_campaign($item);
    return $id;
}

function nkabom_deliver($org, $email, $channel, $subject, $message, $name = '', $fromEmail = '') {
    $email = nkabom_email($email);
    $channel = nkabom_text($channel, 24);
    $subject = nkabom_text($subject, 300);
    $message = nkabom_body($message, 2000);
    if ($email === '' || $message === '') {
        return array('email' => $email, 'status' => 'failed', 'error' => 'A person and a message are required.');
    }
    if ($subject === '') {
        $subject = ucfirst($channel) . ' from Nkabom';
    }
    nkabom_ensure_contact($email, $name);
    $contact = nkabom_contact_row($org, $email);
    $status = 'failed';
    $error = '';
    $ref = '';
    if ($channel === 'email') {
        if ($contact && (int) $contact['suppressed'] === 1) {
            $error = 'This address is unsubscribed, so it was not mailed.';
        } elseif ($contact && (int) $contact['consent'] !== 1) {
            $error = 'Consent is off for this person, so the email was not sent.';
        } else {
            $token = bin2hex(random_bytes(8));
            try {
                if (empty($GLOBALS['NKABOM_SUPPRESS_SMTP'])) {
                    if (!function_exists('brevo_send_mail')) {
                        require_once __DIR__ . '/mailer.php';
                    }
                    if (function_exists('studio_assert_can_send')) {
                        studio_assert_can_send($email);
                    }
                    $mailPayload = array(
                        'to_email' => $email,
                        'to_name' => $contact && $contact['name'] !== '' ? (string) $contact['name'] : $name,
                        'subject' => $subject,
                        'message' => $message,
                        'open_token' => $token
                    );
                    if ($fromEmail !== '') {
                        $mailPayload['from_email'] = $fromEmail;
                    }
                    brevo_send_mail($mailPayload);
                    if (function_exists('studio_charge_send')) {
                        studio_charge_send(1);
                    }
                }
                $ref = nkabom_record_campaign($email, $subject, $message, $token, 'sent');
                $status = 'sent';
            } catch (Throwable $err) {
                $error = $err->getMessage();
                $ref = nkabom_record_campaign($email, $subject, $message, $token, 'failed');
            }
        }
    } else {
        $phone = $contact ? trim((string) $contact['phone']) : '';
        if ($phone === '') {
            $error = 'Add a mobile number on this person before sending ' . $channel . '.';
        } else {
            $status = 'sent';
            $message = $message . "\n\n" . strtoupper($channel) . ' to ' . $phone;
        }
    }
    $now = db_now();
    $stmt = db()->prepare('INSERT INTO nk_outreach (organization_id, email, channel, subject, body, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)');
    $stmt->bind_param('isssssi', $org, $email, $channel, $subject, $message, $status, $now);
    $stmt->execute();
    $body = $status === 'sent' ? $message : $error;
    nkabom_note($org, $email, $channel, $status === 'sent' ? 'sent' : 'failed', $subject, $body, $ref);
    return array('email' => $email, 'status' => $status, 'error' => $error, 'channel' => $channel);
}

function nkabom_timeline($org, $email) {
    $email = nkabom_email($email);
    $items = array();
    if ($email === '') {
        return $items;
    }
    $stmt = db()->prepare(
        'SELECT channel, kind, title, body, created_at FROM nk_timeline WHERE organization_id = ? AND email = ? ORDER BY created_at DESC LIMIT 40'
    );
    $stmt->bind_param('is', $org, $email);
    $stmt->execute();
    $result = $stmt->get_result();
    while ($row = $result->fetch_assoc()) {
        $items[] = array(
            'channel' => (string) $row['channel'],
            'kind' => (string) $row['kind'],
            'title' => (string) $row['title'],
            'body' => (string) $row['body'],
            'at' => (int) $row['created_at']
        );
    }
    $mail = db()->prepare(
        'SELECT c.subject, c.created_at, r.status, r.opened_at, r.replied_at
         FROM campaign_recipients r
         INNER JOIN campaigns c ON c.id = r.campaign_id
         WHERE c.organization_id = ? AND r.email = ?
         ORDER BY c.created_at DESC LIMIT 12'
    );
    $mail->bind_param('is', $org, $email);
    $mail->execute();
    $sent = $mail->get_result();
    while ($row = $sent->fetch_assoc()) {
        $items[] = array(
            'channel' => 'email',
            'kind' => 'campaign',
            'title' => (string) $row['subject'],
            'body' => 'Send status: ' . (string) $row['status'],
            'at' => (int) $row['created_at']
        );
        if ($row['opened_at']) {
            $items[] = array('channel' => 'email', 'kind' => 'open', 'title' => 'Opened ' . (string) $row['subject'], 'body' => '', 'at' => (int) $row['opened_at']);
        }
        if ($row['replied_at']) {
            $items[] = array('channel' => 'email', 'kind' => 'reply', 'title' => 'Replied to ' . (string) $row['subject'], 'body' => '', 'at' => (int) $row['replied_at']);
        }
    }
    $pay = db()->prepare('SELECT title, amount_cents, currency, status, created_at, paid_at FROM nk_invoices WHERE organization_id = ? AND email = ? ORDER BY created_at DESC LIMIT 8');
    $pay->bind_param('is', $org, $email);
    $pay->execute();
    $bills = $pay->get_result();
    while ($row = $bills->fetch_assoc()) {
        $items[] = array(
            'channel' => 'payment',
            'kind' => (string) $row['status'],
            'title' => (string) $row['title'],
            'body' => nkabom_money((int) $row['amount_cents'], $row['currency']) . ' · ' . (string) $row['status'],
            'at' => $row['paid_at'] ? (int) $row['paid_at'] : (int) $row['created_at']
        );
    }
    usort($items, function ($a, $b) {
        return $b['at'] <=> $a['at'];
    });
    return array_slice($items, 0, 40);
}

function nkabom_links($org, $email) {
    $stmt = db()->prepare(
        'SELECT id, email, related_email, relation, note FROM nk_links
         WHERE organization_id = ? AND (email = ? OR related_email = ?) ORDER BY id DESC LIMIT 40'
    );
    $stmt->bind_param('iss', $org, $email, $email);
    $stmt->execute();
    $list = array();
    $result = $stmt->get_result();
    while ($row = $result->fetch_assoc()) {
        $list[] = array(
            'id' => (int) $row['id'],
            'email' => (string) $row['email'],
            'relatedEmail' => (string) $row['related_email'],
            'relation' => (string) $row['relation'],
            'note' => (string) $row['note']
        );
    }
    return $list;
}

function nkabom_tasks($org, $openOnly) {
    $sql = 'SELECT id, email, title, detail, status, source, due_at, created_at FROM nk_tasks WHERE organization_id = ?';
    if ($openOnly) {
        $sql .= " AND status = 'open'";
    }
    $sql .= ' ORDER BY created_at DESC LIMIT 80';
    $stmt = db()->prepare($sql);
    $stmt->bind_param('i', $org);
    $stmt->execute();
    $list = array();
    $result = $stmt->get_result();
    while ($row = $result->fetch_assoc()) {
        $list[] = array(
            'id' => (int) $row['id'],
            'email' => (string) $row['email'],
            'title' => (string) $row['title'],
            'detail' => (string) $row['detail'],
            'status' => (string) $row['status'],
            'source' => (string) $row['source'],
            'dueAt' => $row['due_at'] !== null ? (int) $row['due_at'] : null,
            'createdAt' => (int) $row['created_at']
        );
    }
    return $list;
}

function nkabom_send_hours($org) {
    $stmt = db()->prepare(
        'SELECT r.opened_at FROM campaign_recipients r
         INNER JOIN campaigns c ON c.id = r.campaign_id
         WHERE c.organization_id = ? AND r.opened_at IS NOT NULL
         ORDER BY r.opened_at DESC LIMIT 500'
    );
    $stmt->bind_param('i', $org);
    $stmt->execute();
    $hours = array_fill(0, 24, 0);
    $result = $stmt->get_result();
    $count = 0;
    while ($row = $result->fetch_assoc()) {
        $hours[(int) date('G', ((int) $row['opened_at']) / 1000)] += 1;
        $count += 1;
    }
    if ($count < 5) {
        return array(
            'source' => 'Accra default, until this workspace has more opens',
            'hours' => array(array('hour' => 9, 'label' => '09:00'), array('hour' => 12, 'label' => '12:00'), array('hour' => 18, 'label' => '18:00'))
        );
    }
    arsort($hours);
    $top = array();
    foreach ($hours as $hour => $n) {
        if ($n < 1) {
            continue;
        }
        $top[] = array('hour' => (int) $hour, 'label' => sprintf('%02d:00', $hour), 'opens' => $n);
        if (count($top) >= 3) {
            break;
        }
    }
    return array('source' => 'When people in this workspace actually open mail', 'hours' => $top);
}

function nkabom_board($org) {
    $people = nkabom_score_people($org);
    $hot = array();
    $cooling = array();
    $attention = array();
    foreach ($people as $person) {
        if ($person['band'] === 'attention' && count($attention) < 6) {
            $attention[] = $person;
        } elseif ($person['band'] === 'hot' && count($hot) < 6) {
            $hot[] = $person;
        } elseif ($person['band'] === 'cooling' && count($cooling) < 6) {
            $cooling[] = $person;
        }
    }
    $invoices = nkabom_invoice_rows($org);
    $owed = 0;
    $collected = 0;
    foreach ($invoices as $invoice) {
        if ($invoice['status'] === 'paid') {
            $collected += $invoice['amountCents'];
        } else {
            $owed += $invoice['amountCents'];
        }
    }
    $tasks = nkabom_tasks($org, true);
    return array(
        'people' => count($people),
        'hot' => $hot,
        'cooling' => $cooling,
        'attention' => $attention,
        'tasks' => array_slice($tasks, 0, 6),
        'openTasks' => count($tasks),
        'owed' => nkabom_money($owed, 'GHS'),
        'owedCents' => $owed,
        'collected' => nkabom_money($collected, 'GHS'),
        'sendTimes' => nkabom_send_hours($org),
        'next' => array_slice(array_merge($attention, $cooling, $hot), 0, 3)
    );
}

function nkabom_pipelines($org) {
    $stmt = db()->prepare('SELECT id, name, kind FROM nk_pipelines WHERE organization_id = ? ORDER BY id DESC');
    $stmt->bind_param('i', $org);
    $stmt->execute();
    $pipes = array();
    $result = $stmt->get_result();
    while ($row = $result->fetch_assoc()) {
        $id = (int) $row['id'];
        $stages = array();
        $stageStmt = db()->prepare('SELECT id, name, sort_order FROM nk_stages WHERE pipeline_id = ? ORDER BY sort_order, id');
        $stageStmt->bind_param('i', $id);
        $stageStmt->execute();
        $stageRows = $stageStmt->get_result();
        while ($stage = $stageRows->fetch_assoc()) {
            $stages[] = array('id' => (int) $stage['id'], 'name' => (string) $stage['name'], 'sort' => (int) $stage['sort_order']);
        }
        $deals = array();
        $dealStmt = db()->prepare('SELECT id, stage_id, email, title, value_cents, currency, note FROM nk_deals WHERE pipeline_id = ? AND organization_id = ? ORDER BY updated_at DESC');
        $dealStmt->bind_param('ii', $id, $org);
        $dealStmt->execute();
        $dealRows = $dealStmt->get_result();
        while ($deal = $dealRows->fetch_assoc()) {
            $deals[] = array(
                'id' => (int) $deal['id'],
                'stageId' => (int) $deal['stage_id'],
                'email' => (string) $deal['email'],
                'title' => (string) $deal['title'],
                'amount' => nkabom_money((int) $deal['value_cents'], $deal['currency']),
                'note' => (string) $deal['note']
            );
        }
        $pipes[] = array('id' => $id, 'name' => (string) $row['name'], 'kind' => (string) $row['kind'], 'stages' => $stages, 'deals' => $deals);
    }
    return $pipes;
}

function nkabom_journeys($org) {
    $stmt = db()->prepare('SELECT id, name, trigger_key, channel, delay_hours, subject, message, active FROM nk_journeys WHERE organization_id = ? ORDER BY id DESC');
    $stmt->bind_param('i', $org);
    $stmt->execute();
    $list = array();
    $result = $stmt->get_result();
    while ($row = $result->fetch_assoc()) {
        $list[] = array(
            'id' => (int) $row['id'],
            'name' => (string) $row['name'],
            'trigger' => (string) $row['trigger_key'],
            'channel' => (string) $row['channel'],
            'delayHours' => (int) $row['delay_hours'],
            'subject' => (string) $row['subject'],
            'message' => (string) $row['message'],
            'active' => (int) $row['active'] === 1
        );
    }
    return $list;
}

function nkabom_survey_rows($org) {
    $stmt = db()->prepare('SELECT id, title, language, channel, questions_json, active, created_at FROM nk_surveys WHERE organization_id = ? ORDER BY id DESC');
    $stmt->bind_param('i', $org);
    $stmt->execute();
    $list = array();
    $result = $stmt->get_result();
    while ($row = $result->fetch_assoc()) {
        $id = (int) $row['id'];
        $countStmt = db()->prepare('SELECT COUNT(*) AS n, AVG(score) AS avg_score FROM nk_answers WHERE survey_id = ?');
        $countStmt->bind_param('i', $id);
        $countStmt->execute();
        $count = $countStmt->get_result()->fetch_assoc();
        $questions = json_decode((string) $row['questions_json'], true);
        $list[] = array(
            'id' => $id,
            'title' => (string) $row['title'],
            'language' => (string) $row['language'],
            'channel' => (string) $row['channel'],
            'questions' => is_array($questions) ? $questions : array(),
            'active' => (int) $row['active'] === 1,
            'responses' => $count ? (int) $count['n'] : 0,
            'average' => $count && $count['avg_score'] !== null ? round((float) $count['avg_score'], 1) : null,
            'createdAt' => (int) $row['created_at']
        );
    }
    return $list;
}

function nkabom_insights($org) {
    $stmt = db()->prepare('SELECT score, answers_json FROM nk_answers WHERE organization_id = ? ORDER BY created_at DESC LIMIT 1000');
    $stmt->bind_param('i', $org);
    $stmt->execute();
    $loved = array();
    $breaking = array();
    $result = $stmt->get_result();
    $n = 0;
    $low = 0;
    while ($row = $result->fetch_assoc()) {
        $n += 1;
        $score = (int) $row['score'];
        $answers = json_decode((string) $row['answers_json'], true);
        $text = '';
        if (is_array($answers)) {
            foreach ($answers as $answer) {
                if (is_string($answer) && trim($answer) !== '' && !is_numeric($answer)) {
                    $text = nkabom_text($answer, 140);
                    break;
                }
                if (is_array($answer) && isset($answer['value']) && !is_numeric($answer['value'])) {
                    $text = nkabom_text($answer['value'], 140);
                    break;
                }
            }
        }
        if ($score >= 9 && $text !== '' && count($loved) < 3) {
            $loved[] = $text;
        }
        if ($score <= 6) {
            $low += 1;
            if ($text !== '' && count($breaking) < 3) {
                $breaking[] = $text;
            }
        }
    }
    $tasks = nkabom_tasks($org, true);
    $fix = $low > 0
        ? $low . ' low score' . ($low === 1 ? '' : 's') . ' already opened a follow-up task.'
        : 'No low scores this period. Keep the weekly pulse running.';
    return array(
        'responses' => $n,
        'loving' => $loved ? $loved : array('Not enough warm comments yet. Ask one open question in the next survey.'),
        'breaking' => $breaking ? $breaking : array($low ? 'Scores are low, but people did not leave a comment.' : 'Nothing is flagged as breaking.'),
        'fix' => $fix,
        'openTasks' => count($tasks)
    );
}

function nkabom_revenue($org) {
    $invoices = nkabom_invoice_rows($org);
    $byCampaign = array();
    foreach ($invoices as $invoice) {
        if ($invoice['status'] !== 'paid' || $invoice['campaignId'] === '') {
            continue;
        }
        if (!isset($byCampaign[$invoice['campaignId']])) {
            $byCampaign[$invoice['campaignId']] = 0;
        }
        $byCampaign[$invoice['campaignId']] += $invoice['amountCents'];
    }
    $campaigns = array();
    foreach ($byCampaign as $id => $cents) {
        $stmt = db()->prepare('SELECT subject FROM campaigns WHERE id = ? AND organization_id = ?');
        $stmt->bind_param('si', $id, $org);
        $stmt->execute();
        $row = $stmt->get_result()->fetch_assoc();
        $campaigns[] = array(
            'id' => $id,
            'subject' => $row ? (string) $row['subject'] : $id,
            'amount' => nkabom_money($cents, 'GHS')
        );
    }
    return array('invoices' => $invoices, 'campaigns' => $campaigns);
}

function nkabom_questions($raw) {
    $decoded = is_array($raw) ? $raw : json_decode((string) $raw, true);
    if (!is_array($decoded)) {
        return array();
    }
    $clean = array();
    foreach ($decoded as $question) {
        if (!is_array($question)) {
            continue;
        }
        $prompt = nkabom_text(isset($question['prompt']) ? $question['prompt'] : '', 300);
        if ($prompt === '') {
            continue;
        }
        $type = isset($question['type']) ? (string) $question['type'] : 'text';
        if (!in_array($type, array('text', 'score', 'choice'), true)) {
            $type = 'text';
        }
        $item = array(
            'id' => nkabom_text(isset($question['id']) ? $question['id'] : ('q' . (count($clean) + 1)), 20),
            'prompt' => $prompt,
            'type' => $type
        );
        if (!empty($question['showIf']) && is_array($question['showIf'])) {
            $item['showIf'] = array(
                'id' => nkabom_text($question['showIf']['id'], 20),
                'lte' => isset($question['showIf']['lte']) ? (int) $question['showIf']['lte'] : null
            );
        }
        $clean[] = $item;
        if (count($clean) >= 12) {
            break;
        }
    }
    return $clean;
}

function nkabom_run_journey($org, $journey, $onlyEmail = '') {
    $now = db_now();
    $queued = 0;
    $sent = 0;
    $failed = 0;
    $people = nkabom_score_people($org);
    $targets = array();
    if ($journey['trigger'] === 'payment_reminder') {
        foreach (nkabom_invoice_rows($org) as $invoice) {
            if ($invoice['status'] === 'open' || $invoice['status'] === 'overdue') {
                $targets[$invoice['email']] = $invoice['title'];
            }
        }
    } elseif ($journey['trigger'] === 'welcome') {
        foreach (nkabom_contacts($org) as $contact) {
            if ($now - $contact['createdAt'] <= 14 * 86400000) {
                $targets[$contact['email']] = $contact['name'];
            }
        }
    } elseif ($journey['trigger'] === 'stewardship') {
        foreach (nkabom_invoice_rows($org) as $invoice) {
            if ($invoice['status'] === 'paid' && $invoice['paidAt'] && $now - $invoice['paidAt'] <= 90 * 86400000) {
                $targets[$invoice['email']] = $invoice['title'];
            }
        }
    } elseif ($journey['trigger'] === 'renewal') {
        foreach (nkabom_invoice_rows($org) as $invoice) {
            if ($invoice['status'] !== 'paid' && $invoice['dueAt'] && $invoice['dueAt'] - $now <= 14 * 86400000) {
                $targets[$invoice['email']] = $invoice['title'];
            }
        }
    } else {
        foreach ($people as $person) {
            if ($person['band'] === 'cooling' || $person['band'] === 'attention') {
                $targets[$person['email']] = $person['name'];
            }
        }
    }
    foreach ($targets as $email => $label) {
        if ($queued >= 40) {
            break;
        }
        $email = nkabom_email($email);
        if ($email === '') {
            continue;
        }
        if ($onlyEmail !== '' && $email !== nkabom_email($onlyEmail)) {
            continue;
        }
        $title = $journey['subject'] !== '' ? $journey['subject'] : $journey['name'];
        $text = $journey['message'] !== '' ? $journey['message'] : $title;
        $result = nkabom_deliver($org, $email, $journey['channel'], $title, $text, is_string($label) ? $label : '');
        if ($result['status'] === 'sent') {
            $sent += 1;
        } else {
            $failed += 1;
        }
        nkabom_task($org, $email, $title, $result['status'] === 'sent' ? 'Journey step delivered on ' . $journey['channel'] . '.' : $result['error'], 'journey', false);
        $queued += 1;
    }
    if ($queued > 0 && function_exists('studio_notify')) {
        studio_notify($org, 0, 'nkabom', $journey['name'], $sent . ' delivered, ' . $failed . ' not delivered.', 'reach');
    }
    return array('queued' => $queued, 'sent' => $sent, 'failed' => $failed);
}

function nkabom_ask($org, $query) {
    $query = trim((string) $query);
    $lower = strtolower($query);
    $people = nkabom_score_people($org);
    $lines = array();
    if (preg_match('/not paid|unpaid|owe|haven\'t paid|have not paid/', $lower)) {
        $drafts = array();
        foreach (nkabom_invoice_rows($org) as $invoice) {
            if ($invoice['status'] === 'paid') {
                continue;
            }
            $person = nkabom_find_person($people, $invoice['email']);
            $name = $person ? $person['name'] : $invoice['email'];
            $drafts[] = $name . ' owes ' . $invoice['amount'] . ' on ' . $invoice['title'] . '.';
            if (count($drafts) >= 8) {
                break;
            }
        }
        $sample = $drafts ? $drafts[0] : 'Nobody has an open balance.';
        $lines[] = $drafts ? implode("\n", $drafts) : 'Nobody has an open balance right now.';
        $lines[] = '';
        $lines[] = 'Draft reminder: Hello, this is a reminder that a balance is still open. You can pay with MTN MoMo, Telecel Cash, AirtelTigo Money, card, or bank transfer. Reply if it is already on the way.';
        $lines[] = $sample;
        return array('title' => 'Who has not paid', 'answer' => implode("\n", $lines));
    }
    if (preg_match('/churn|leaving|cooling|drift/', $lower)) {
        foreach ($people as $person) {
            if ($person['band'] === 'cooling' || $person['band'] === 'attention') {
                $lines[] = $person['name'] . ' (' . $person['score'] . ') — ' . $person['action'];
            }
            if (count($lines) >= 8) {
                break;
            }
        }
        return array('title' => 'Who may leave', 'answer' => $lines ? implode("\n", $lines) : 'Nobody is cooling off right now.');
    }
    if (preg_match('/opportunit|ready to|donate|renew|refer/', $lower)) {
        foreach ($people as $person) {
            if ($person['band'] === 'hot') {
                $lines[] = $person['name'] . ' looks ready. ' . $person['action'];
            }
            if (count($lines) >= 8) {
                break;
            }
        }
        return array('title' => 'Who is ready', 'answer' => $lines ? implode("\n", $lines) : 'No hot relationships yet. Send something people can open, then ask again.');
    }
    if (preg_match('/campaign/', $lower) && preg_match('/money|revenue|paid|earn/', $lower)) {
        $revenue = nkabom_revenue($org);
        if (!$revenue['campaigns']) {
            return array('title' => 'Campaign revenue', 'answer' => 'No payment is tied to a campaign yet. Record a payment and choose the campaign it came from.');
        }
        foreach ($revenue['campaigns'] as $campaign) {
            $lines[] = $campaign['subject'] . ' — ' . $campaign['amount'];
        }
        return array('title' => 'Which campaign made money', 'answer' => implode("\n", $lines));
    }
    if (preg_match('/who|call|today|attention/', $lower)) {
        foreach ($people as $person) {
            if ($person['band'] === 'attention' || $person['band'] === 'hot') {
                $lines[] = $person['name'] . ' — ' . $person['action'];
            }
            if (count($lines) >= 6) {
                break;
            }
        }
        return array('title' => 'Who needs you today', 'answer' => $lines ? implode("\n", $lines) : 'The board is quiet. Open Know and add the people you are responsible for.');
    }
    $person = nkabom_find_person($people, preg_replace('/^(summarize|summary|draft|write|follow[- ]?up|thank)\s*/i', '', $query));
    if ($person && preg_match('/summar/', $lower)) {
        $timeline = nkabom_timeline($org, $person['email']);
        $recent = array();
        foreach (array_slice($timeline, 0, 4) as $item) {
            $recent[] = $item['title'];
        }
        $answer = $person['name'] . ' is ' . $person['band'] . ' with a score of ' . $person['score'] . '. '
            . $person['action'] . ' '
            . ($person['company'] !== '' ? 'Organization: ' . $person['company'] . '. ' : '')
            . ($recent ? 'Recent story: ' . implode('; ', $recent) . '.' : 'No timeline yet.');
        return array('title' => 'Summary of ' . $person['name'], 'answer' => $answer);
    }
    if ($person && preg_match('/draft|follow|thank|write|reminder/', $lower)) {
        $tone = preg_match('/thank/', $lower) ? 'thank-you' : 'follow-up';
        $draft = $tone === 'thank-you'
            ? 'Hello ' . $person['name'] . ', thank you for staying with us. If there is anything you want us to take care of this week, reply to this note and it will sit on your timeline.'
            : 'Hello ' . $person['name'] . ', I am following up so this does not go quiet. ' . $person['action'] . ' Tell me a time that works, or reply with what you need.';
        return array('title' => 'Draft for ' . $person['name'], 'answer' => $draft);
    }
    $board = nkabom_board($org);
    $lines[] = 'Ask in plain language. For example: Show me clients who have not paid. Summarize Ama. Draft a follow-up for Kojo. Who is leaving? Which campaign made money?';
    $lines[] = '';
    $lines[] = 'Today:';
    foreach ($board['next'] as $person) {
        $lines[] = $person['name'] . ' — ' . $person['action'];
    }
    if (!$board['next']) {
        $lines[] = 'Add contacts, then the board can tell you who needs a call.';
    }
    return array('title' => 'Nkabom', 'answer' => implode("\n", $lines));
}

function studio_nkabom_dispatch($action, $body) {
    nkabom_migrate();
    $org = nkabom_org();
    $item = isset($body['item']) && is_array($body['item']) ? $body['item'] : $body;

    if ($action === 'people') {
        studio_emit(array('people' => nkabom_contacts($org)));
    }
    if ($action === 'board') {
        studio_emit(array('board' => nkabom_board($org)));
    }
    if ($action === 'brief') {
        $email = nkabom_email(isset($item['email']) ? $item['email'] : '');
        if ($email === '') {
            nkabom_fail('Choose a person with an email address.');
        }
        $people = nkabom_score_people($org);
        $person = nkabom_find_person($people, $email);
        if (!$person) {
            nkabom_fail('That person is not in this workspace.');
        }
        studio_emit(array(
            'person' => $person,
            'timeline' => nkabom_timeline($org, $email),
            'links' => nkabom_links($org, $email),
            'tasks' => array_values(array_filter(nkabom_tasks($org, false), function ($task) use ($email) {
                return $task['email'] === $email;
            }))
        ));
    }
    if ($action === 'timeline') {
        $email = nkabom_email(isset($item['email']) ? $item['email'] : '');
        $title = nkabom_text(isset($item['title']) ? $item['title'] : '', 200);
        if ($email === '' || $title === '') {
            nkabom_fail('Add the person and what happened.');
        }
        $channel = nkabom_text(isset($item['channel']) ? $item['channel'] : 'note', 24);
        $allowed = array('note', 'email', 'whatsapp', 'sms', 'call', 'visit', 'ussd', 'voice', 'ticket', 'payment', 'survey');
        if (!in_array($channel, $allowed, true)) {
            $channel = 'note';
        }
        nkabom_note($org, $email, $channel, 'note', $title, nkabom_body(isset($item['body']) ? $item['body'] : '', 2000), '');
        if (function_exists('studio_audit')) {
            studio_audit('nkabom.timeline', $email);
        }
        studio_emit(array('timeline' => nkabom_timeline($org, $email)));
    }
    if ($action === 'link') {
        $email = nkabom_email(isset($item['email']) ? $item['email'] : '');
        $related = nkabom_email(isset($item['relatedEmail']) ? $item['relatedEmail'] : '');
        if ($email === '' || $related === '' || $email === $related) {
            nkabom_fail('Link two different people.');
        }
        $relation = nkabom_text(isset($item['relation']) ? $item['relation'] : 'partner', 40);
        $note = nkabom_text(isset($item['note']) ? $item['note'] : '', 300);
        $now = db_now();
        $stmt = db()->prepare('INSERT INTO nk_links (organization_id, email, related_email, relation, note, created_at) VALUES (?, ?, ?, ?, ?, ?)');
        $stmt->bind_param('issssi', $org, $email, $related, $relation, $note, $now);
        $stmt->execute();
        studio_emit(array('links' => nkabom_links($org, $email)));
    }
    if ($action === 'contact') {
        $email = nkabom_email(isset($item['email']) ? $item['email'] : '');
        if ($email === '') {
            nkabom_fail('Choose a person.');
        }
        $name = nkabom_text(isset($item['name']) ? $item['name'] : '', 200);
        nkabom_ensure_contact($email, $name);
        $now = db_now();
        $phone = array_key_exists('phone', $item) ? nkabom_text($item['phone'], 40) : null;
        $company = array_key_exists('company', $item) ? nkabom_text($item['company'], 160) : null;
        $consent = array_key_exists('consent', $item) ? (!empty($item['consent']) ? 1 : 0) : null;
        if ($name !== '') {
            $rename = db()->prepare('UPDATE contacts SET name = ?, updated_at = ? WHERE organization_id = ? AND email = ?');
            $rename->bind_param('siis', $name, $now, $org, $email);
            $rename->execute();
        }
        if ($phone !== null || $company !== null || $consent !== null) {
            $current = nkabom_contact_row($org, $email);
            $phoneValue = $phone !== null ? $phone : ($current ? (string) $current['phone'] : '');
            $companyValue = $company !== null ? $company : '';
            if ($company === null) {
                $companyLookup = db()->prepare('SELECT company FROM contacts WHERE organization_id = ? AND email = ?');
                $companyLookup->bind_param('is', $org, $email);
                $companyLookup->execute();
                $companyRow = $companyLookup->get_result()->fetch_assoc();
                $companyValue = $companyRow ? (string) $companyRow['company'] : '';
            }
            $consentValue = $consent !== null ? $consent : ($current && (int) $current['consent'] === 1 ? 1 : 0);
            $stmt = db()->prepare('UPDATE contacts SET phone = ?, company = ?, consent = ?, updated_at = ? WHERE organization_id = ? AND email = ?');
            $stmt->bind_param('ssiiis', $phoneValue, $companyValue, $consentValue, $now, $org, $email);
            $stmt->execute();
        }
        studio_emit(array('person' => nkabom_find_person(nkabom_score_people($org), $email)));
    }
    if ($action === 'pipeline') {
        $name = nkabom_text(isset($item['name']) ? $item['name'] : '', 120);
        if ($name === '') {
            nkabom_fail('Name the pipeline.');
        }
        $kind = nkabom_text(isset($item['kind']) ? $item['kind'] : 'sales', 40);
        $now = db_now();
        $stmt = db()->prepare('INSERT INTO nk_pipelines (organization_id, name, kind, created_at) VALUES (?, ?, ?, ?)');
        $stmt->bind_param('issi', $org, $name, $kind, $now);
        $stmt->execute();
        $pipe = (int) db()->insert_id;
        $stageStmt = db()->prepare('INSERT INTO nk_stages (pipeline_id, name, sort_order) VALUES (?, ?, ?)');
        $order = 1;
        foreach (array('New', 'In conversation', 'Proposal', 'Won', 'Lost') as $stage) {
            $stageStmt->bind_param('isi', $pipe, $stage, $order);
            $stageStmt->execute();
            $order += 1;
        }
        studio_emit(array('pipelines' => nkabom_pipelines($org)));
    }
    if ($action === 'pipelines') {
        studio_emit(array('pipelines' => nkabom_pipelines($org)));
    }
    if ($action === 'deal') {
        $email = nkabom_email(isset($item['email']) ? $item['email'] : '');
        $title = nkabom_text(isset($item['title']) ? $item['title'] : '', 200);
        $pipe = (int) (isset($item['pipelineId']) ? $item['pipelineId'] : 0);
        $stage = (int) (isset($item['stageId']) ? $item['stageId'] : 0);
        if ($email === '' || $title === '' || $pipe < 1) {
            nkabom_fail('A deal needs a person, a title, and a pipeline.');
        }
        if ($stage < 1) {
            $first = db()->prepare('SELECT id FROM nk_stages WHERE pipeline_id = ? ORDER BY sort_order LIMIT 1');
            $first->bind_param('i', $pipe);
            $first->execute();
            $row = $first->get_result()->fetch_assoc();
            $stage = $row ? (int) $row['id'] : 0;
        }
        if ($stage < 1) {
            nkabom_fail('That pipeline has no stages.');
        }
        $cents = nkabom_cents(isset($item['amount']) ? $item['amount'] : 0);
        $currency = strtoupper(substr(preg_replace('/[^A-Za-z]/', '', isset($item['currency']) ? (string) $item['currency'] : 'GHS'), 0, 3));
        if ($currency === '') {
            $currency = 'GHS';
        }
        $note = nkabom_text(isset($item['note']) ? $item['note'] : '', 500);
        $now = db_now();
        $stmt = db()->prepare('INSERT INTO nk_deals (organization_id, pipeline_id, stage_id, email, title, value_cents, currency, note, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
        $stmt->bind_param('iiississii', $org, $pipe, $stage, $email, $title, $cents, $currency, $note, $now, $now);
        $stmt->execute();
        nkabom_note($org, $email, 'pipeline', 'deal', $title, nkabom_money($cents, $currency), (string) db()->insert_id);
        studio_emit(array('pipelines' => nkabom_pipelines($org)));
    }
    if ($action === 'move') {
        $deal = (int) (isset($item['dealId']) ? $item['dealId'] : 0);
        $stage = (int) (isset($item['stageId']) ? $item['stageId'] : 0);
        if ($deal < 1 || $stage < 1) {
            nkabom_fail('Choose a deal and a stage.');
        }
        $now = db_now();
        $stmt = db()->prepare('UPDATE nk_deals SET stage_id = ?, updated_at = ? WHERE id = ? AND organization_id = ?');
        $stmt->bind_param('iiii', $stage, $now, $deal, $org);
        $stmt->execute();
        studio_emit(array('pipelines' => nkabom_pipelines($org)));
    }
    if ($action === 'task') {
        $title = nkabom_text(isset($item['title']) ? $item['title'] : '', 200);
        if ($title === '') {
            nkabom_fail('Name the task.');
        }
        $email = nkabom_email(isset($item['email']) ? $item['email'] : '');
        nkabom_task($org, $email, $title, nkabom_body(isset($item['detail']) ? $item['detail'] : '', 1000), 'manual');
        studio_emit(array('tasks' => nkabom_tasks($org, true)));
    }
    if ($action === 'task_done') {
        $id = (int) (isset($item['id']) ? $item['id'] : 0);
        $stmt = db()->prepare("UPDATE nk_tasks SET status = 'done' WHERE id = ? AND organization_id = ?");
        $stmt->bind_param('ii', $id, $org);
        $stmt->execute();
        studio_emit(array('tasks' => nkabom_tasks($org, true)));
    }
    if ($action === 'journeys') {
        studio_emit(array('journeys' => nkabom_journeys($org), 'sendTimes' => nkabom_send_hours($org)));
    }
    if ($action === 'journey') {
        $name = nkabom_text(isset($item['name']) ? $item['name'] : '', 160);
        if ($name === '') {
            nkabom_fail('Name the journey.');
        }
        $trigger = nkabom_text(isset($item['trigger']) ? $item['trigger'] : 'reengage', 40);
        $allowed = array('welcome', 'payment_reminder', 'renewal', 'stewardship', 'reengage');
        if (!in_array($trigger, $allowed, true)) {
            $trigger = 'reengage';
        }
        $channel = nkabom_text(isset($item['channel']) ? $item['channel'] : 'whatsapp', 24);
        $delay = max(0, min(24 * 60, (int) (isset($item['delayHours']) ? $item['delayHours'] : 24)));
        $subject = nkabom_text(isset($item['subject']) ? $item['subject'] : '', 300);
        $message = nkabom_body(isset($item['message']) ? $item['message'] : '', 2000);
        $now = db_now();
        $stmt = db()->prepare('INSERT INTO nk_journeys (organization_id, name, trigger_key, channel, delay_hours, subject, message, active, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)');
        $stmt->bind_param('isssissi', $org, $name, $trigger, $channel, $delay, $subject, $message, $now);
        $stmt->execute();
        studio_emit(array('journeys' => nkabom_journeys($org)));
    }
    if ($action === 'journey_run') {
        $id = (int) (isset($item['id']) ? $item['id'] : 0);
        $journeys = nkabom_journeys($org);
        $found = null;
        foreach ($journeys as $journey) {
            if ($journey['id'] === $id) {
                $found = $journey;
            }
        }
        if (!$found) {
            nkabom_fail('That journey is not in this workspace.');
        }
        $ran = nkabom_run_journey($org, $found);
        $ran['journeys'] = nkabom_journeys($org);
        studio_emit($ran);
    }
    if ($action === 'outreach') {
        $channel = nkabom_text(isset($item['channel']) ? $item['channel'] : 'whatsapp', 24);
        $allowed = array('email', 'sms', 'whatsapp', 'voice');
        if (!in_array($channel, $allowed, true)) {
            nkabom_fail('Choose email, SMS, WhatsApp, or voice.');
        }
        $subject = nkabom_text(isset($item['subject']) ? $item['subject'] : '', 300);
        $message = nkabom_body(isset($item['message']) ? $item['message'] : '', 2000);
        if ($message === '') {
            nkabom_fail('Write the message first.');
        }
        $emails = isset($item['emails']) && is_array($item['emails']) ? $item['emails'] : array();
        $fromEmail = nkabom_email(isset($item['fromEmail']) ? $item['fromEmail'] : (isset($item['from_email']) ? $item['from_email'] : ''));
        $results = array();
        $sent = 0;
        $failed = 0;
        foreach ($emails as $raw) {
            $email = nkabom_email($raw);
            if ($email === '') {
                continue;
            }
            $result = nkabom_deliver($org, $email, $channel, $subject, $message, '', $fromEmail);
            $results[] = $result;
            if ($result['status'] === 'sent') {
                $sent += 1;
            } else {
                $failed += 1;
            }
            if (count($results) >= 50) {
                break;
            }
        }
        if (!$results) {
            nkabom_fail('Add at least one email address.');
        }
        studio_emit(array('sent' => $sent, 'failed' => $failed, 'channel' => $channel, 'results' => $results));
    }
    if ($action === 'surveys') {
        studio_emit(array('surveys' => nkabom_survey_rows($org), 'insight' => nkabom_insights($org)));
    }
    if ($action === 'survey') {
        $title = nkabom_text(isset($item['title']) ? $item['title'] : '', 200);
        $questions = nkabom_questions(isset($item['questions']) ? $item['questions'] : array());
        if ($title === '' || !$questions) {
            nkabom_fail('A survey needs a title and at least one question.');
        }
        $language = nkabom_text(isset($item['language']) ? $item['language'] : 'en', 12);
        $allowed = array('en', 'tw', 'ga', 'ee', 'fr');
        if (!in_array($language, $allowed, true)) {
            $language = 'en';
        }
        $channel = nkabom_text(isset($item['channel']) ? $item['channel'] : 'link', 24);
        $json = json_encode($questions);
        $now = db_now();
        $stmt = db()->prepare('INSERT INTO nk_surveys (organization_id, title, language, channel, questions_json, active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)');
        $stmt->bind_param('issssi', $org, $title, $language, $channel, $json, $now);
        $stmt->execute();
        studio_emit(array('surveys' => nkabom_survey_rows($org), 'id' => (int) db()->insert_id));
    }
    if ($action === 'revenue') {
        studio_emit(nkabom_revenue($org));
    }
    if ($action === 'invoice') {
        $email = nkabom_email(isset($item['email']) ? $item['email'] : '');
        $title = nkabom_text(isset($item['title']) ? $item['title'] : '', 200);
        $cents = nkabom_cents(isset($item['amount']) ? $item['amount'] : 0);
        if ($email === '' || $title === '' || $cents < 1) {
            nkabom_fail('An invoice needs a person, a title, and an amount.');
        }
        $currency = strtoupper(substr(preg_replace('/[^A-Za-z]/', '', isset($item['currency']) ? (string) $item['currency'] : 'GHS'), 0, 3));
        if ($currency === '') {
            $currency = 'GHS';
        }
        $campaign = nkabom_text(isset($item['campaignId']) ? $item['campaignId'] : '', 80);
        $note = nkabom_text(isset($item['note']) ? $item['note'] : '', 500);
        $due = null;
        if (!empty($item['dueOn'])) {
            $stamp = strtotime((string) $item['dueOn'] . ' 23:59:00');
            if ($stamp) {
                $due = $stamp * 1000;
            }
        }
        $token = bin2hex(random_bytes(8));
        $now = db_now();
        $number = '';
        $dueSql = $due ? (string) (int) $due : 'NULL';
        $stmt = db()->prepare('INSERT INTO nk_invoices (organization_id, email, number, title, amount_cents, currency, method, status, public_token, due_at, campaign_id, note, created_at) VALUES (?, ?, ?, ?, ?, ?, \'\', \'open\', ?, ' . $dueSql . ', ?, ?, ?)');
        $stmt->bind_param('isssissssi', $org, $email, $number, $title, $cents, $currency, $token, $campaign, $note, $now);
        $stmt->execute();
        $id = (int) db()->insert_id;
        $number = 'NK-' . date('ymd') . '-' . $id;
        $upd = db()->prepare('UPDATE nk_invoices SET number = ? WHERE id = ?');
        $upd->bind_param('si', $number, $id);
        $upd->execute();
        nkabom_note($org, $email, 'payment', 'invoice', $title, nkabom_money($cents, $currency) . ' · ' . $number, (string) $id);
        $link = 'pay.php?t=' . $token;
        $host = isset($_SERVER['HTTP_HOST']) ? (string) $_SERVER['HTTP_HOST'] : '';
        if ($host !== '') {
            $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
            $prefix = rtrim(str_replace('\\', '/', dirname(isset($_SERVER['SCRIPT_NAME']) ? (string) $_SERVER['SCRIPT_NAME'] : '')), '/');
            $link = $scheme . '://' . $host . $prefix . '/' . $link;
        }
        $mailed = nkabom_deliver($org, $email, 'email', $title, "Amount due: " . nkabom_money($cents, $currency) . "\nPay with MTN MoMo, Telecel Cash, AirtelTigo Money, card, or bank transfer.\nReference: " . $number . "\n" . $link);
        studio_emit(array('invoices' => nkabom_invoice_rows($org), 'token' => $token, 'number' => $number, 'delivery' => $mailed));
    }
    if ($action === 'pay') {
        $id = (int) (isset($item['id']) ? $item['id'] : 0);
        $method = nkabom_text(isset($item['method']) ? $item['method'] : '', 24);
        $allowed = array('mtn_momo', 'telecel', 'airteltigo', 'visa', 'mastercard', 'bank', 'paystack', 'stripe', 'cash');
        if (!in_array($method, $allowed, true)) {
            nkabom_fail('Choose how the money arrived.');
        }
        $reference = nkabom_text(isset($item['reference']) ? $item['reference'] : '', 80);
        $now = db_now();
        $stmt = db()->prepare("UPDATE nk_invoices SET status = 'paid', method = ?, reference = ?, paid_at = ? WHERE id = ? AND organization_id = ? AND status <> 'paid'");
        $stmt->bind_param('ssiii', $method, $reference, $now, $id, $org);
        $stmt->execute();
        $look = db()->prepare('SELECT email, title, amount_cents, currency, campaign_id FROM nk_invoices WHERE id = ? AND organization_id = ?');
        $look->bind_param('ii', $id, $org);
        $look->execute();
        $row = $look->get_result()->fetch_assoc();
        if ($row) {
            $body = nkabom_money((int) $row['amount_cents'], $row['currency']) . ' via ' . str_replace('_', ' ', $method);
            if ($reference !== '') {
                $body .= ' · ' . $reference;
            }
            nkabom_note($org, (string) $row['email'], 'payment', 'paid', (string) $row['title'], $body, (string) $row['campaign_id']);
            if (is_file(__DIR__ . '/suite.php')) {
                require_once __DIR__ . '/suite.php';
                suite_invoice_paid($org, $id);
            }
        }
        studio_emit(array('invoices' => nkabom_invoice_rows($org)));
    }
    if ($action === 'pages') {
        studio_emit(array('pages' => nkabom_pages($org)));
    }
    if ($action === 'page') {
        $saved = nkabom_save_page($org, isset($item['title']) ? $item['title'] : '', isset($item['body']) ? $item['body'] : '');
        if (empty($saved['ok'])) {
            nkabom_fail($saved['error']);
        }
        $saved['organizationSlug'] = '';
        $slugStmt = db()->prepare('SELECT slug FROM organizations WHERE id = ?');
        $slugStmt->bind_param('i', $org);
        $slugStmt->execute();
        $slugRow = $slugStmt->get_result()->fetch_assoc();
        if ($slugRow) {
            $saved['organizationSlug'] = (string) $slugRow['slug'];
        }
        studio_emit($saved);
    }
    if ($action === 'ticket') {
        $email = nkabom_email(isset($item['email']) ? $item['email'] : '');
        $title = nkabom_text(isset($item['title']) ? $item['title'] : '', 200);
        $detail = nkabom_body(isset($item['detail']) ? $item['detail'] : '', 1000);
        if ($email === '' || $title === '') {
            nkabom_fail('A ticket needs a person and a subject.');
        }
        nkabom_ensure_contact($email, isset($item['name']) ? $item['name'] : '');
        nkabom_note($org, $email, 'ticket', 'ticket', $title, $detail, '');
        nkabom_task($org, $email, $title, $detail !== '' ? $detail : 'Open ticket', 'ticket');
        studio_emit(array('timeline' => nkabom_timeline($org, $email), 'tasks' => nkabom_tasks($org, true)));
    }
    if ($action === 'import') {
        $rows = isset($item['rows']) && is_array($item['rows']) ? $item['rows'] : array();
        $saved = 0;
        $skipped = 0;
        foreach ($rows as $row) {
            if (!is_array($row)) {
                $skipped += 1;
                continue;
            }
            $email = nkabom_email(isset($row['email']) ? $row['email'] : '');
            if ($email === '') {
                $skipped += 1;
                continue;
            }
            nkabom_ensure_contact($email, isset($row['name']) ? $row['name'] : '');
            $patch = array('email' => $email);
            if (isset($row['phone']) && trim((string) $row['phone']) !== '') {
                $patch['phone'] = $row['phone'];
            }
            if (isset($row['company']) && trim((string) $row['company']) !== '') {
                $patch['company'] = $row['company'];
            }
            if (isset($row['tags']) && trim((string) $row['tags']) !== '') {
                $patch['tags'] = $row['tags'];
            }
            if (count($patch) > 1) {
                $phone = isset($patch['phone']) ? nkabom_text($patch['phone'], 40) : null;
                $company = isset($patch['company']) ? nkabom_text($patch['company'], 160) : null;
                $newTags = isset($patch['tags']) ? nkabom_text($patch['tags'], 300) : null;
                $current = nkabom_contact_row($org, $email);
                $phoneValue = $phone !== null ? $phone : ($current ? (string) $current['phone'] : '');
                $companyValue = $company !== null ? $company : '';
                $curLookup = db()->prepare('SELECT company, tags FROM contacts WHERE organization_id = ? AND email = ?');
                $curLookup->bind_param('is', $org, $email);
                $curLookup->execute();
                $curRow = $curLookup->get_result()->fetch_assoc();
                if ($company === null) {
                    $companyValue = $curRow ? (string) $curRow['company'] : '';
                }
                $tagsValue = $curRow ? (string) $curRow['tags'] : '';
                if ($newTags !== null) {
                    $existing = array_filter(array_map('trim', explode(',', $tagsValue)));
                    $incoming = array_filter(array_map('trim', explode(',', $newTags)));
                    $hasDir = false;
                    foreach ($incoming as $t) {
                        if (stripos($t, 'dir:') === 0) {
                            $hasDir = true;
                            break;
                        }
                    }
                    $merged = array();
                    foreach ($existing as $t) {
                        if ($hasDir && stripos($t, 'dir:') === 0) {
                            continue;
                        }
                        $merged[strtolower($t)] = $t;
                    }
                    foreach ($incoming as $t) {
                        $merged[strtolower($t)] = $t;
                    }
                    $tagsValue = implode(', ', array_values($merged));
                }
                $consentValue = $current && (int) $current['consent'] === 1 ? 1 : 1;
                $now = db_now();
                $upd = db()->prepare('UPDATE contacts SET phone = ?, company = ?, tags = ?, consent = ?, updated_at = ? WHERE organization_id = ? AND email = ?');
                $upd->bind_param('sssiiis', $phoneValue, $companyValue, $tagsValue, $consentValue, $now, $org, $email);
                $upd->execute();
            }
            $saved += 1;
            if ($saved >= 500) {
                break;
            }
        }
        if ($saved < 1) {
            nkabom_fail('No usable rows. Each row needs an email address.');
        }
        studio_emit(array('saved' => $saved, 'skipped' => $skipped, 'people' => nkabom_contacts($org)));
    }
    if ($action === 'ask') {
        $query = nkabom_body(isset($item['query']) ? $item['query'] : '', 500);
        if ($query === '') {
            nkabom_fail('Ask a question first.');
        }
        studio_emit(nkabom_ask($org, $query));
    }
    nkabom_fail('Unknown Nkabom action.');
}

function nkabom_slug($value) {
    $slug = strtolower(trim((string) $value));
    $slug = preg_replace('/[^a-z0-9]+/', '-', $slug);
    $slug = trim((string) $slug, '-');
    if ($slug === '') {
        $slug = 'page';
    }
    return substr($slug, 0, 60);
}

function nkabom_pages($org) {
    $stmt = db()->prepare('SELECT id, slug, title, body, created_at FROM nk_pages WHERE organization_id = ? ORDER BY id DESC');
    $stmt->bind_param('i', $org);
    $stmt->execute();
    $list = array();
    $result = $stmt->get_result();
    while ($row = $result->fetch_assoc()) {
        $list[] = array(
            'id' => (int) $row['id'],
            'slug' => (string) $row['slug'],
            'title' => (string) $row['title'],
            'body' => (string) $row['body'],
            'createdAt' => (int) $row['created_at']
        );
    }
    return $list;
}

function nkabom_save_page($org, $title, $body) {
    $title = nkabom_text($title, 200);
    $body = nkabom_body($body, 4000);
    if ($title === '' || $body === '') {
        return array('ok' => false, 'error' => 'A landing page needs a title and the words people will read.');
    }
    $slug = nkabom_slug($title);
    $now = db_now();
    $stmt = db()->prepare('INSERT INTO nk_pages (organization_id, slug, title, body, created_at) VALUES (?, ?, ?, ?, ?)');
    $stmt->bind_param('isssi', $org, $slug, $title, $body, $now);
    try {
        $stmt->execute();
    } catch (Throwable $err) {
        $slug = substr($slug, 0, 48) . '-' . substr((string) $now, -6);
        $retry = db()->prepare('INSERT INTO nk_pages (organization_id, slug, title, body, created_at) VALUES (?, ?, ?, ?, ?)');
        $retry->bind_param('isssi', $org, $slug, $title, $body, $now);
        $retry->execute();
    }
    return array('ok' => true, 'slug' => $slug, 'pages' => nkabom_pages($org));
}

function nkabom_public_page($orgSlug, $pageSlug) {
    nkabom_migrate();
    $orgSlug = nkabom_text($orgSlug, 80);
    $pageSlug = nkabom_slug($pageSlug);
    $stmt = db()->prepare(
        'SELECT p.title, p.body, o.name FROM nk_pages p
         INNER JOIN organizations o ON o.id = p.organization_id
         WHERE o.slug = ? AND p.slug = ? LIMIT 1'
    );
    $stmt->bind_param('ss', $orgSlug, $pageSlug);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if (!$row) {
        return null;
    }
    return array('title' => (string) $row['title'], 'body' => (string) $row['body'], 'organization' => (string) $row['name']);
}

function nkabom_public_survey($id) {
    nkabom_migrate();
    $id = (int) $id;
    $stmt = db()->prepare('SELECT id, organization_id, title, language, channel, questions_json, active FROM nk_surveys WHERE id = ?');
    $stmt->bind_param('i', $id);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if (!$row || (int) $row['active'] !== 1) {
        return null;
    }
    $questions = json_decode((string) $row['questions_json'], true);
    return array(
        'id' => (int) $row['id'],
        'organizationId' => (int) $row['organization_id'],
        'title' => (string) $row['title'],
        'language' => (string) $row['language'],
        'channel' => (string) $row['channel'],
        'questions' => is_array($questions) ? $questions : array()
    );
}

function nkabom_public_answer($id, $email, $answers) {
    $survey = nkabom_public_survey($id);
    if (!$survey) {
        return array('ok' => false, 'error' => 'That survey is closed.');
    }
    $email = nkabom_email($email);
    $clean = array();
    $score = null;
    foreach ($survey['questions'] as $question) {
        $key = $question['id'];
        $value = isset($answers[$key]) ? nkabom_text($answers[$key], 1000) : '';
        $clean[$key] = $value;
        if ($question['type'] === 'score' && $value !== '' && is_numeric($value)) {
            $score = (int) $value;
        }
    }
    if ($score === null) {
        $score = 8;
    }
    $score = max(0, min(10, $score));
    $org = (int) $survey['organizationId'];
    $json = json_encode($clean);
    $now = db_now();
    $stmt = db()->prepare('INSERT INTO nk_answers (survey_id, organization_id, email, score, answers_json, created_at) VALUES (?, ?, ?, ?, ?, ?)');
    $stmt->bind_param('iisisi', $id, $org, $email, $score, $json, $now);
    $stmt->execute();
    if ($email !== '') {
        nkabom_note($org, $email, $survey['channel'], 'survey', $survey['title'], 'Score ' . $score, (string) $id);
    }
    if ($score <= 6) {
        $who = $email !== '' ? $email : 'Someone';
        nkabom_task($org, $email, 'Low score on ' . $survey['title'], $who . ' scored ' . $score . '. Call them and update the contact.', 'survey');
    }
    return array('ok' => true, 'score' => $score);
}

function nkabom_public_invoice($token) {
    nkabom_migrate();
    $token = preg_replace('/[^a-f0-9]/', '', strtolower((string) $token));
    if (strlen($token) < 8) {
        return null;
    }
    $stmt = db()->prepare(
        'SELECT i.*, o.name AS org_name, o.phone AS org_phone FROM nk_invoices i
         LEFT JOIN organizations o ON o.id = i.organization_id WHERE i.public_token = ?'
    );
    $stmt->bind_param('s', $token);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    if (!$row) {
        return null;
    }
    $invoice = nkabom_invoice_public($row);
    $invoice['organization'] = (string) $row['org_name'];
    $invoice['phone'] = (string) $row['org_phone'];
    return $invoice;
}

function nkabom_checkin($org, $eventId, $email, $name) {
    nkabom_migrate();
    $email = nkabom_email($email);
    $eventId = nkabom_text($eventId, 80);
    if ($email === '' || $eventId === '') {
        return array('ok' => false, 'error' => 'Add the event and an email address.');
    }
    if ((int) $org < 1) {
        $lookup = db()->prepare('SELECT organization_id, name FROM events WHERE id = ?');
        $lookup->bind_param('s', $eventId);
        $lookup->execute();
        $event = $lookup->get_result()->fetch_assoc();
    } else {
        $stmt = db()->prepare('SELECT organization_id, name FROM events WHERE id = ? AND organization_id = ?');
        $stmt->bind_param('si', $eventId, $org);
        $stmt->execute();
        $event = $stmt->get_result()->fetch_assoc();
    }
    if (!$event) {
        return array('ok' => false, 'error' => 'That event is not in this workspace.');
    }
    $org = (int) $event['organization_id'];
    nkabom_note($org, $email, 'visit', 'checkin', 'Checked in: ' . (string) $event['name'], nkabom_text($name, 200), $eventId);
    return array('ok' => true, 'event' => (string) $event['name']);
}

function nkabom_ussd($slug, $identity, $choice) {
    nkabom_migrate();
    $slug = nkabom_text($slug, 80);
    $stmt = db()->prepare('SELECT id, name, phone FROM organizations WHERE slug = ? LIMIT 1');
    $stmt->bind_param('s', $slug);
    $stmt->execute();
    $org = $stmt->get_result()->fetch_assoc();
    if (!$org) {
        return array('screen' => 'Nkabom', 'lines' => array('Unknown organization code.'));
    }
    $orgId = (int) $org['id'];
    $identity = trim((string) $identity);
    $email = nkabom_email($identity);
    $contact = null;
    if ($email !== '') {
        $find = db()->prepare('SELECT email, name FROM contacts WHERE organization_id = ? AND email = ? LIMIT 1');
        $find->bind_param('is', $orgId, $email);
        $find->execute();
        $contact = $find->get_result()->fetch_assoc();
    } else {
        $phone = preg_replace('/[^0-9+]/', '', $identity);
        if ($phone !== '') {
            $find = db()->prepare('SELECT email, name FROM contacts WHERE organization_id = ? AND phone = ? LIMIT 1');
            $find->bind_param('is', $orgId, $phone);
            $find->execute();
            $contact = $find->get_result()->fetch_assoc();
        }
    }
    if (!$contact) {
        return array('screen' => (string) $org['name'], 'lines' => array('We could not match that email or phone.', 'Ask the organization to add you first.'));
    }
    $email = (string) $contact['email'];
    $choice = trim((string) $choice);
    if ($choice === '' || $choice === '0') {
        $lines = array('Hello ' . (string) $contact['name'], '1 Balance', '2 Leave a note', '3 Latest story');
        if (is_file(__DIR__ . '/suite.php')) {
            require_once __DIR__ . '/suite.php';
            $extra = suite_ussd_lines($orgId, $email, '0');
            if (is_array($extra)) {
                $lines = array_merge($lines, $extra);
            }
        }
        return array('screen' => (string) $org['name'], 'lines' => $lines);
    }
    if ($choice === '1') {
        $owed = 0;
        $currency = 'GHS';
        foreach (nkabom_invoice_rows($orgId) as $invoice) {
            if ($invoice['email'] === $email && $invoice['status'] !== 'paid') {
                $owed += $invoice['amountCents'];
                $currency = $invoice['currency'];
            }
        }
        $line = $owed > 0 ? 'Open balance: ' . nkabom_money($owed, $currency) : 'You have no open balance.';
        return array('screen' => 'Balance', 'lines' => array($line, 'Pay with MTN MoMo, Telecel Cash, or AirtelTigo Money.', $org['phone'] !== '' ? 'Till: ' . $org['phone'] : 'Ask the office for the till number.'));
    }
    if ($choice === '3') {
        $timeline = nkabom_timeline($orgId, $email);
        $lines = array();
        foreach (array_slice($timeline, 0, 3) as $item) {
            $lines[] = $item['title'];
        }
        if (!$lines) {
            $lines[] = 'Nothing on your story yet.';
        }
        return array('screen' => 'Your story', 'lines' => $lines);
    }
    if (strpos($choice, '2 ') === 0 || $choice === '2') {
        $note = trim(substr($choice, 1));
        if ($note === '' || $note === '2') {
            return array('screen' => 'Leave a note', 'lines' => array('Reply as: 2 your message'));
        }
        nkabom_note($orgId, $email, 'ussd', 'note', 'USSD note', nkabom_text($note, 500), '');
        return array('screen' => 'Saved', 'lines' => array('Your note is on the timeline.', 'The team can see it in Nkabom.'));
    }
    if (is_file(__DIR__ . '/suite.php') && ($choice === '4' || strpos($choice, '5') === 0)) {
        require_once __DIR__ . '/suite.php';
        $extra = suite_ussd_lines($orgId, $email, $choice);
        if (is_array($extra)) {
            return array('screen' => (string) $org['name'], 'lines' => $extra);
        }
    }
    return array('screen' => (string) $org['name'], 'lines' => array('Choose 1, 2, 3, 4, or 5.'));
}
