<?php
/**
 * Paystack and Stripe checkout for subscription plans.
 * Card numbers stay with the processor. This file only stores keys and references.
 */
if (isset($_SERVER['SCRIPT_FILENAME']) && realpath((string) $_SERVER['SCRIPT_FILENAME']) === realpath(__FILE__)) {
    http_response_code(403);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Forbidden';
    exit;
}

function studio_ensure_checkout_schema() {
    db()->query(
        'CREATE TABLE IF NOT EXISTS studio_checkouts (
            id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            organization_id INT UNSIGNED NOT NULL,
            user_id INT UNSIGNED NOT NULL DEFAULT 0,
            plan VARCHAR(40) NOT NULL,
            provider VARCHAR(20) NOT NULL,
            reference VARCHAR(80) NOT NULL,
            provider_ref VARCHAR(180) NOT NULL DEFAULT \'\',
            amount_cents INT UNSIGNED NOT NULL DEFAULT 0,
            currency CHAR(3) NOT NULL DEFAULT \'USD\',
            status VARCHAR(20) NOT NULL DEFAULT \'pending\',
            note VARCHAR(300) NOT NULL DEFAULT \'\',
            created_at BIGINT NOT NULL,
            paid_at BIGINT NULL,
            PRIMARY KEY (id),
            UNIQUE KEY uq_checkout_ref (reference),
            KEY idx_checkout_org (organization_id, created_at),
            KEY idx_checkout_provider_ref (provider_ref)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci'
    );
}

function studio_payment_config() {
    $raw = function_exists('db_read_scope') ? db_read_scope('payments') : array();
    $defaults = array(
        'currency' => 'USD',
        'paystackEnabled' => true,
        'paystackPublicKey' => '',
        'paystackSecretKey' => '',
        'stripeEnabled' => true,
        'stripePublishableKey' => '',
        'stripeSecretKey' => '',
        'stripeWebhookSecret' => '',
        'momoEnabled' => false,
        'momoProvider' => 'MTN MoMo / Telecel Cash / AirtelTigo Money',
        'momoAccountName' => '',
        'momoNumber' => '',
        'momoInstructions' => 'Send your plan amount with your institution name as reference, then share the transaction ID in Billing or Support.',
        'bankEnabled' => false,
        'bankName' => '',
        'bankAccountName' => '',
        'bankAccountNumber' => '',
        'bankBranch' => '',
        'bankInstructions' => 'Include your institution name on the transfer reference and send the receipt to confirm activation.',
        'manualNote' => ''
    );
    if (!is_array($raw)) {
        $raw = array();
    }
    $config = $defaults;
    $boolKeys = array('paystackEnabled', 'stripeEnabled', 'momoEnabled', 'bankEnabled');
    foreach ($defaults as $key => $value) {
        if (in_array($key, $boolKeys, true)) {
            if (array_key_exists($key, $raw)) {
                $config[$key] = !empty($raw[$key]) && $raw[$key] !== '0' && $raw[$key] !== 'false';
            }
        } elseif (isset($raw[$key]) && is_string($raw[$key])) {
            $config[$key] = $raw[$key];
        }
    }
    $currency = strtoupper(substr(preg_replace('/[^A-Za-z]/', '', $config['currency']), 0, 3));
    $config['currency'] = in_array($currency, array('USD', 'GHS', 'NGN', 'KES', 'EUR', 'GBP'), true) ? $currency : 'USD';
    return $config;
}

function studio_payment_ready($provider, $config = null) {
    $config = is_array($config) ? $config : studio_payment_config();
    if ($provider === 'paystack') {
        return !empty($config['paystackEnabled']) && $config['paystackSecretKey'] !== '' && $config['paystackPublicKey'] !== '';
    }
    if ($provider === 'stripe') {
        return !empty($config['stripeEnabled']) && $config['stripeSecretKey'] !== '' && $config['stripePublishableKey'] !== '';
    }
    if ($provider === 'momo') {
        return !empty($config['momoEnabled']) && trim((string) $config['momoNumber']) !== '';
    }
    if ($provider === 'bank') {
        return !empty($config['bankEnabled']) && trim((string) $config['bankAccountNumber']) !== '';
    }
    return false;
}

function studio_app_base_url() {
    if (empty($_SERVER['HTTP_HOST'])) {
        return '';
    }
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (isset($_SERVER['SERVER_PORT']) && (int) $_SERVER['SERVER_PORT'] === 443)
        || (isset($_SERVER['HTTP_X_FORWARDED_PROTO']) && strtolower((string) $_SERVER['HTTP_X_FORWARDED_PROTO']) === 'https');
    $script = isset($_SERVER['SCRIPT_NAME']) ? str_replace('\\', '/', (string) $_SERVER['SCRIPT_NAME']) : '';
    $dir = dirname($script);
    if ($dir === '/' || $dir === '.' || $dir === '\\') {
        $dir = '';
    }
    return ($https ? 'https' : 'http') . '://' . $_SERVER['HTTP_HOST'] . $dir;
}

function studio_payment_status() {
    $config = studio_payment_config();
    $status = array(
        'currency' => $config['currency'],
        'paystack' => studio_payment_ready('paystack', $config),
        'stripe' => studio_payment_ready('stripe', $config),
        'momo' => studio_payment_ready('momo', $config),
        'bank' => studio_payment_ready('bank', $config),
        'momoDetails' => studio_payment_ready('momo', $config) ? array(
            'provider' => $config['momoProvider'],
            'accountName' => $config['momoAccountName'],
            'number' => $config['momoNumber'],
            'instructions' => $config['momoInstructions']
        ) : null,
        'bankDetails' => studio_payment_ready('bank', $config) ? array(
            'bankName' => $config['bankName'],
            'accountName' => $config['bankAccountName'],
            'accountNumber' => $config['bankAccountNumber'],
            'branch' => $config['bankBranch'],
            'instructions' => $config['bankInstructions']
        ) : null,
        'manualNote' => $config['manualNote']
    );
    if (function_exists('studio_actor_role') && studio_actor_role() === 'platform') {
        $base = studio_app_base_url();
        $status['paystackEnabled'] = (bool) $config['paystackEnabled'];
        $status['stripeEnabled'] = (bool) $config['stripeEnabled'];
        $status['paystackPublicKey'] = $config['paystackPublicKey'];
        $status['paystackSecretSet'] = $config['paystackSecretKey'] !== '';
        $status['stripePublishableKey'] = $config['stripePublishableKey'];
        $status['stripeSecretSet'] = $config['stripeSecretKey'] !== '';
        $status['stripeWebhookSet'] = $config['stripeWebhookSecret'] !== '';
        $status['webhookPaystack'] = $base !== '' ? $base . '/pay-webhook.php?provider=paystack' : '';
        $status['webhookStripe'] = $base !== '' ? $base . '/pay-webhook.php?provider=stripe' : '';
        $status['momoEnabled'] = (bool) $config['momoEnabled'];
        $status['momoProvider'] = $config['momoProvider'];
        $status['momoAccountName'] = $config['momoAccountName'];
        $status['momoNumber'] = $config['momoNumber'];
        $status['momoInstructions'] = $config['momoInstructions'];
        $status['bankEnabled'] = (bool) $config['bankEnabled'];
        $status['bankName'] = $config['bankName'];
        $status['bankAccountName'] = $config['bankAccountName'];
        $status['bankAccountNumber'] = $config['bankAccountNumber'];
        $status['bankBranch'] = $config['bankBranch'];
        $status['bankInstructions'] = $config['bankInstructions'];
    }
    return $status;
}

function studio_payment_key_ok($value, $prefixes) {
    $value = trim((string) $value);
    if ($value === '' || strlen($value) < 16 || strlen($value) > 200) {
        return false;
    }
    if (!preg_match('/^[A-Za-z0-9_]+$/', $value)) {
        return false;
    }
    foreach ($prefixes as $prefix) {
        if (strpos($value, $prefix) === 0) {
            return true;
        }
    }
    return false;
}

function studio_payment_save($item) {
    studio_require_platform();
    if (!is_array($item)) {
        $item = array();
    }
    $next = studio_payment_config();
    if (isset($item['currency'])) {
        $currency = strtoupper(substr(preg_replace('/[^A-Za-z]/', '', (string) $item['currency']), 0, 3));
        if (in_array($currency, array('USD', 'GHS', 'NGN', 'KES', 'EUR', 'GBP'), true)) {
            $next['currency'] = $currency;
        }
    }
    $publicKeys = array(
        'paystackPublicKey' => array('pk_test_', 'pk_live_'),
        'stripePublishableKey' => array('pk_test_', 'pk_live_')
    );
    foreach ($publicKeys as $key => $prefixes) {
        if (!array_key_exists($key, $item)) {
            continue;
        }
        $value = trim((string) $item[$key]);
        if ($value === '') {
            $next[$key] = '';
            continue;
        }
        if (!studio_payment_key_ok($value, $prefixes)) {
            return array('ok' => false, 'error' => 'Enter a public key that starts with pk_test_ or pk_live_.');
        }
        $next[$key] = $value;
    }
    $secrets = array(
        'paystackSecretKey' => array('sk_test_', 'sk_live_'),
        'stripeSecretKey' => array('sk_test_', 'sk_live_'),
        'stripeWebhookSecret' => array('whsec_')
    );
    foreach ($secrets as $key => $prefixes) {
        if (!array_key_exists($key, $item)) {
            continue;
        }
        $value = trim((string) $item[$key]);
        if ($value === '') {
            continue;
        }
        if ($value === '-') {
            $next[$key] = '';
            continue;
        }
        if (!studio_payment_key_ok($value, $prefixes)) {
            $hint = $key === 'stripeWebhookSecret' ? 'whsec_' : 'sk_test_ or sk_live_';
            return array('ok' => false, 'error' => 'Enter a secret key that starts with ' . $hint . '.');
        }
        $next[$key] = $value;
    }
    foreach (array('paystackEnabled', 'stripeEnabled', 'momoEnabled', 'bankEnabled') as $boolKey) {
        if (array_key_exists($boolKey, $item)) {
            $next[$boolKey] = !empty($item[$boolKey]) && $item[$boolKey] !== '0' && $item[$boolKey] !== 'false';
        }
    }
    $textFields = array(
        'momoProvider' => 120,
        'momoAccountName' => 120,
        'momoNumber' => 60,
        'momoInstructions' => 400,
        'bankName' => 120,
        'bankAccountName' => 120,
        'bankAccountNumber' => 80,
        'bankBranch' => 120,
        'bankInstructions' => 400,
        'manualNote' => 400
    );
    foreach ($textFields as $tKey => $maxLen) {
        if (array_key_exists($tKey, $item)) {
            $val = trim(strip_tags((string) $item[$tKey]));
            $next[$tKey] = function_exists('studio_text') ? studio_text($val, $maxLen) : substr($val, 0, $maxLen);
        }
    }
    db_save_scope('payments', $next);
    if (!empty($next['currency']) && function_exists('studio_platform_settings') && function_exists('db_meta_set')) {
        $plat = studio_platform_settings();
        if (($plat['currency'] ?? '') !== $next['currency']) {
            $plat['currency'] = $next['currency'];
            db_meta_set('platform_settings', json_encode($plat));
        }
    }
    studio_audit('platform.payments', 'Payment methods updated');
    if (function_exists('studio_live_touch')) {
        studio_live_touch('admin', 0);
        studio_live_touch('workspace', 0);
    }
    return array('ok' => true, 'gateways' => studio_payment_status());
}

function studio_payment_http($method, $url, $headers, $body = null) {
    if (!function_exists('curl_init')) {
        return array('ok' => false, 'error' => 'The server needs curl before it can reach Paystack or Stripe.');
    }
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_CUSTOMREQUEST, $method);
    curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
    curl_setopt($ch, CURLOPT_TIMEOUT, 25);
    curl_setopt($ch, CURLOPT_FOLLOWLOCATION, false);
    if ($body !== null) {
        curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
    }
    $raw = curl_exec($ch);
    $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $failed = $raw === false;
    curl_close($ch);
    if ($failed) {
        return array('ok' => false, 'error' => 'Could not reach the payment service.');
    }
    $json = json_decode((string) $raw, true);
    return array(
        'ok' => $code >= 200 && $code < 300,
        'status' => $code,
        'json' => is_array($json) ? $json : array()
    );
}

function studio_payment_provider_error($response, $fallback) {
    $json = isset($response['json']) && is_array($response['json']) ? $response['json'] : array();
    $message = '';
    if (!empty($json['message']) && is_string($json['message'])) {
        $message = $json['message'];
    } elseif (!empty($json['error']['message']) && is_string($json['error']['message'])) {
        $message = $json['error']['message'];
    }
    $message = trim(strip_tags($message));
    if ($message === '') {
        return $fallback;
    }
    return function_exists('studio_text') ? studio_text($message, 180) : substr($message, 0, 180);
}

function studio_checkout_find($token) {
    studio_ensure_checkout_schema();
    $token = substr((string) $token, 0, 180);
    if ($token === '') {
        return null;
    }
    $stmt = db()->prepare('SELECT * FROM studio_checkouts WHERE reference = ? OR provider_ref = ? LIMIT 1');
    $stmt->bind_param('ss', $token, $token);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    return $row ?: null;
}

function studio_payment_settle($row) {
    $conn = db();
    $conn->begin_transaction();
    try {
        $id = (int) $row['id'];
        $lock = $conn->prepare('SELECT * FROM studio_checkouts WHERE id = ? FOR UPDATE');
        $lock->bind_param('i', $id);
        $lock->execute();
        $current = $lock->get_result()->fetch_assoc();
        if (!$current) {
            $conn->rollback();
            return array('ok' => false, 'error' => 'That payment was not found.');
        }
        if ($current['status'] === 'paid') {
            $conn->commit();
            $catalog = studio_plan_catalog($current['plan']);
            return array(
                'ok' => true,
                'already' => true,
                'planName' => $catalog ? (string) $catalog['name'] : (string) $current['plan']
            );
        }
        $note = (string) $current['note'];
        $result = studio_apply_paid_upgrade((int) $current['organization_id'], (string) $current['plan'], $note, array(
            'provider' => (string) $current['provider'],
            'reference' => (string) $current['reference'],
            'currency' => (string) $current['currency']
        ));
        if (empty($result['ok'])) {
            $conn->rollback();
            return $result;
        }
        $now = db_now();
        $paid = 'paid';
        $upd = $conn->prepare('UPDATE studio_checkouts SET status = ?, paid_at = ? WHERE id = ?');
        $upd->bind_param('sii', $paid, $now, $id);
        $upd->execute();
        $conn->commit();
        $catalog = studio_plan_catalog($current['plan']);
        $result['already'] = false;
        $result['planName'] = $catalog ? (string) $catalog['name'] : (string) $current['plan'];
        return $result;
    } catch (Throwable $err) {
        $conn->rollback();
        return array('ok' => false, 'error' => 'The payment was received, but the plan could not be updated. Open billing and try the return link again.');
    }
}

function studio_payment_amounts_match($row, $amount, $currency) {
    $expected = strtoupper((string) $row['currency']);
    $got = strtoupper(substr((string) $currency, 0, 3));
    return (int) $amount === (int) $row['amount_cents'] && $got === $expected;
}

function studio_payment_verify($provider, $token) {
    $provider = $provider === 'stripe' ? 'stripe' : ($provider === 'paystack' ? 'paystack' : '');
    if ($provider === '') {
        return array('ok' => false, 'error' => 'Choose Paystack or Stripe.');
    }
    $row = studio_checkout_find($token);
    if (!$row || (string) $row['provider'] !== $provider) {
        return array('ok' => false, 'error' => 'That payment was not found.');
    }
    if ($row['status'] === 'paid') {
        $catalog = studio_plan_catalog($row['plan']);
        return array(
            'ok' => true,
            'already' => true,
            'planName' => $catalog ? (string) $catalog['name'] : (string) $row['plan']
        );
    }
    $config = studio_payment_config();
    if ($provider === 'paystack') {
        $response = studio_payment_http(
            'GET',
            'https://api.paystack.co/transaction/verify/' . rawurlencode((string) $row['reference']),
            array('Authorization: Bearer ' . $config['paystackSecretKey'])
        );
        if (empty($response['ok']) || empty($response['json']['status'])) {
            return array('ok' => false, 'error' => studio_payment_provider_error($response, 'Paystack could not confirm this payment.'));
        }
        $data = isset($response['json']['data']) && is_array($response['json']['data']) ? $response['json']['data'] : array();
        if (!isset($data['status']) || $data['status'] !== 'success') {
            return array('ok' => false, 'error' => 'Paystack has not confirmed this payment yet.');
        }
        if (!studio_payment_amounts_match($row, isset($data['amount']) ? $data['amount'] : 0, isset($data['currency']) ? $data['currency'] : '')) {
            return array('ok' => false, 'error' => 'The Paystack amount does not match this plan.');
        }
        return studio_payment_settle($row);
    }
    $sessionId = (string) $row['provider_ref'] !== '' ? (string) $row['provider_ref'] : (string) $token;
    $response = studio_payment_http(
        'GET',
        'https://api.stripe.com/v1/checkout/sessions/' . rawurlencode($sessionId),
        array('Authorization: Bearer ' . $config['stripeSecretKey'])
    );
    if (empty($response['ok'])) {
        return array('ok' => false, 'error' => studio_payment_provider_error($response, 'Stripe could not confirm this payment.'));
    }
    $data = $response['json'];
    if (!isset($data['payment_status']) || $data['payment_status'] !== 'paid') {
        return array('ok' => false, 'error' => 'Stripe has not confirmed this payment yet.');
    }
    if ((string) $data['client_reference_id'] !== (string) $row['reference']) {
        return array('ok' => false, 'error' => 'The Stripe payment does not match this checkout.');
    }
    if (!studio_payment_amounts_match($row, isset($data['amount_total']) ? $data['amount_total'] : 0, isset($data['currency']) ? $data['currency'] : '')) {
        return array('ok' => false, 'error' => 'The Stripe amount does not match this plan.');
    }
    return studio_payment_settle($row);
}

function studio_payment_start($plan, $provider, $note) {
    $role = studio_actor_role();
    if (studio_role_rank($role) < 1) {
        return array('ok' => false, 'error' => 'Only the institution owner or an admin can pay for a plan.');
    }
    $provider = $provider === 'stripe' ? 'stripe' : ($provider === 'paystack' ? 'paystack' : '');
    if ($provider === '') {
        return array('ok' => false, 'error' => 'Choose Paystack or Stripe.');
    }
    $org = studio_public_org(studio_org_id());
    if (!$org) {
        return array('ok' => false, 'error' => 'This workspace has no institution.');
    }
    if ($org['status'] === 'suspended' && $role !== 'platform') {
        return array('ok' => false, 'error' => 'The platform admin must restore a suspended institution.');
    }
    $catalog = studio_plan_catalog($plan);
    if (!$catalog) {
        return array('ok' => false, 'error' => 'Choose a subscription plan.');
    }
    $amount = (int) $catalog['amountCents'];
    if ($amount <= 0) {
        return array('ok' => false, 'error' => 'This plan has no charge. Confirm it from the plans page.');
    }
    $config = studio_payment_config();
    if (!studio_payment_ready($provider, $config)) {
        $name = $provider === 'stripe' ? 'Stripe' : 'Paystack';
        return array('ok' => false, 'error' => $name . ' is not connected yet. Add the keys in Platform settings.');
    }
    $user = studio_actor_id() > 0 ? studio_find_user_by_email_id(studio_actor_id()) : null;
    $email = $user && !empty($user['email']) ? (string) $user['email'] : '';
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        return array('ok' => false, 'error' => 'This account needs an email address before it can pay.');
    }
    $base = studio_app_base_url();
    if ($base === '') {
        return array('ok' => false, 'error' => 'The payment return address is not available.');
    }
    studio_ensure_checkout_schema();
    $reference = 'cs' . bin2hex(random_bytes(12));
    $currency = $config['currency'];
    $userNote = studio_text($note, 180);
    $label = $provider === 'stripe' ? 'Stripe' : 'Paystack';
    $summary = 'Paid ' . $currency . ' ' . number_format($amount / 100, 2, '.', '') . ' via ' . $label . ' · ' . $reference;
    $summary = studio_text($userNote !== '' ? $summary . '. ' . $userNote : $summary, 300);
    $orgId = (int) $org['id'];
    $userId = studio_actor_id();
    $planId = (string) $catalog['id'];
    $status = 'pending';
    $providerRef = '';
    $now = db_now();
    $stmt = db()->prepare(
        'INSERT INTO studio_checkouts
            (organization_id, user_id, plan, provider, reference, provider_ref, amount_cents, currency, status, note, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->bind_param('iissssisssi', $orgId, $userId, $planId, $provider, $reference, $providerRef, $amount, $currency, $status, $summary, $now);
    $stmt->execute();
    $checkoutId = (int) db()->insert_id;
    if ($provider === 'paystack') {
        $payload = json_encode(array(
            'email' => $email,
            'amount' => $amount,
            'currency' => $currency,
            'reference' => $reference,
            'callback_url' => $base . '/pay-return.php?provider=paystack&reference=' . rawurlencode($reference),
            'metadata' => array(
                'org' => (string) $orgId,
                'plan' => $planId,
                'checkout' => $reference
            )
        ));
        $response = studio_payment_http(
            'POST',
            'https://api.paystack.co/transaction/initialize',
            array('Authorization: Bearer ' . $config['paystackSecretKey'], 'Content-Type: application/json'),
            $payload
        );
        $url = '';
        if (!empty($response['json']['data']['authorization_url'])) {
            $url = (string) $response['json']['data']['authorization_url'];
        }
        if (empty($response['ok']) || $url === '' || !preg_match('#^https://#i', $url)) {
            $failed = 'failed';
            $mark = db()->prepare('UPDATE studio_checkouts SET status = ? WHERE id = ?');
            $mark->bind_param('si', $failed, $checkoutId);
            $mark->execute();
            return array('ok' => false, 'error' => studio_payment_provider_error($response, 'Paystack could not open the payment page.'));
        }
        return array('ok' => true, 'url' => $url, 'reference' => $reference);
    }
    $success = $base . '/pay-return.php?provider=stripe&session_id={CHECKOUT_SESSION_ID}';
    $cancel = $base . '/checkout?plan=' . rawurlencode($planId);
    $body = http_build_query(array(
        'mode' => 'payment',
        'success_url' => $success,
        'cancel_url' => $cancel,
        'client_reference_id' => $reference,
        'customer_email' => $email,
        'metadata' => array(
            'org' => (string) $orgId,
            'plan' => $planId,
            'checkout' => $reference
        ),
        'line_items' => array(array(
            'quantity' => 1,
            'price_data' => array(
                'currency' => strtolower($currency),
                'unit_amount' => $amount,
                'product_data' => array('name' => $catalog['name'] . ' for 12 months')
            )
        ))
    ));
    $body = str_replace(array('%7BCHECKOUT_SESSION_ID%7D', '%7bCHECKOUT_SESSION_ID%7d'), '{CHECKOUT_SESSION_ID}', $body);
    $response = studio_payment_http(
        'POST',
        'https://api.stripe.com/v1/checkout/sessions',
        array('Authorization: Bearer ' . $config['stripeSecretKey'], 'Content-Type: application/x-www-form-urlencoded'),
        $body
    );
    $url = !empty($response['json']['url']) ? (string) $response['json']['url'] : '';
    $sessionId = !empty($response['json']['id']) ? (string) $response['json']['id'] : '';
    if (empty($response['ok']) || $url === '' || !preg_match('#^https://#i', $url) || $sessionId === '') {
        $failed = 'failed';
        $mark = db()->prepare('UPDATE studio_checkouts SET status = ? WHERE id = ?');
        $mark->bind_param('si', $failed, $checkoutId);
        $mark->execute();
        return array('ok' => false, 'error' => studio_payment_provider_error($response, 'Stripe could not open the payment page.'));
    }
    $save = db()->prepare('UPDATE studio_checkouts SET provider_ref = ? WHERE id = ?');
    $save->bind_param('si', $sessionId, $checkoutId);
    $save->execute();
    return array('ok' => true, 'url' => $url, 'reference' => $reference);
}

function studio_payment_webhook($provider, $raw, $signature) {
    $provider = $provider === 'stripe' ? 'stripe' : ($provider === 'paystack' ? 'paystack' : '');
    if ($provider === '' || !is_string($raw) || $raw === '') {
        return array('ok' => false, 'status' => 400);
    }
    $config = studio_payment_config();
    if ($provider === 'paystack') {
        $secret = $config['paystackSecretKey'];
        $expected = $secret !== '' ? hash_hmac('sha512', $raw, $secret) : '';
        if ($expected === '' || !is_string($signature) || !hash_equals($expected, $signature)) {
            return array('ok' => false, 'status' => 401);
        }
        $event = json_decode($raw, true);
        $name = is_array($event) && isset($event['event']) ? (string) $event['event'] : '';
        if ($name !== 'charge.success') {
            return array('ok' => true, 'status' => 200);
        }
        $reference = is_array($event) && isset($event['data']['reference']) ? (string) $event['data']['reference'] : '';
        if ($reference !== '') {
            studio_payment_verify('paystack', $reference);
        }
        return array('ok' => true, 'status' => 200);
    }
    $secret = $config['stripeWebhookSecret'];
    if ($secret === '' || !studio_stripe_signature_ok($raw, (string) $signature, $secret)) {
        return array('ok' => false, 'status' => 401);
    }
    $event = json_decode($raw, true);
    $name = is_array($event) && isset($event['type']) ? (string) $event['type'] : '';
    if ($name !== 'checkout.session.completed' && $name !== 'checkout.session.async_payment_succeeded') {
        return array('ok' => true, 'status' => 200);
    }
    $session = is_array($event) && isset($event['data']['object']['id']) ? (string) $event['data']['object']['id'] : '';
    if ($session !== '') {
        studio_payment_verify('stripe', $session);
    }
    return array('ok' => true, 'status' => 200);
}

function studio_recent_checkouts($limit = 20) {
    studio_ensure_checkout_schema();
    $limit = max(1, min(40, (int) $limit));
    $result = db()->query(
        'SELECT c.id, c.organization_id, c.plan, c.provider, c.reference, c.amount_cents, c.currency, c.status, c.created_at, c.paid_at, o.name
         FROM studio_checkouts c
         LEFT JOIN organizations o ON o.id = c.organization_id
         ORDER BY c.created_at DESC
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
                'provider' => (string) $row['provider'],
                'reference' => (string) $row['reference'],
                'amountCents' => (int) $row['amount_cents'],
                'currency' => (string) $row['currency'],
                'status' => (string) $row['status'],
                'createdAt' => (int) $row['created_at'],
                'paidAt' => $row['paid_at'] !== null ? (int) $row['paid_at'] : null
            );
        }
    }
    return $list;
}

function studio_admin_payments() {
    $config = studio_payment_config();
    return array(
        'currency' => $config['currency'],
        'paystack' => studio_payment_ready('paystack', $config),
        'stripe' => studio_payment_ready('stripe', $config),
        'checkouts' => studio_recent_checkouts(20)
    );
}

function studio_stripe_signature_ok($payload, $header, $secret) {
    $timestamp = '';
    $signatures = array();
    foreach (explode(',', (string) $header) as $piece) {
        $pair = explode('=', trim($piece), 2);
        if (count($pair) !== 2) {
            continue;
        }
        if ($pair[0] === 't') {
            $timestamp = $pair[1];
        } elseif ($pair[0] === 'v1') {
            $signatures[] = $pair[1];
        }
    }
    if ($timestamp === '' || !$signatures || abs(time() - (int) $timestamp) > 300) {
        return false;
    }
    $expected = hash_hmac('sha256', $timestamp . '.' . $payload, $secret);
    foreach ($signatures as $signature) {
        if (hash_equals($expected, $signature)) {
            return true;
        }
    }
    return false;
}
