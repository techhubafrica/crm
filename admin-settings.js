const PLAT_SET_ICONS = {
    general: '<circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9c.3.6.9 1 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"></path>',
    security: '<rect x="4" y="11" width="16" height="10" rx="2"></rect><path d="M8 11V7a4 4 0 0 1 8 0v4"></path>',
    users: '<circle cx="9" cy="8" r="3.5"></circle><path d="M2.5 20a6.5 6.5 0 0 1 13 0"></path><path d="M16 4.5a3.5 3.5 0 0 1 0 7"></path><path d="M18 14.5a6.5 6.5 0 0 1 3.5 5.5"></path>',
    organizations: '<path d="M3 21h18"></path><path d="M5 21V7l7-4 7 4v14"></path><path d="M9 9h.01M15 9h.01M9 13h.01M15 13h.01M10 21v-4h4v4"></path>',
    plans: '<rect x="3" y="4" width="18" height="16" rx="2"></rect><path d="M3 10h18M8 4v16"></path>',
    email: '<path d="M22 2 11 13"></path><path d="M22 2 15 22l-4-9-9-4Z"></path>',
    payments: '<rect x="2" y="5" width="20" height="14" rx="2.5"></rect><path d="M2 10h20M6 15h4"></path>',
    domains: '<circle cx="12" cy="12" r="9"></circle><path d="M3 12h18"></path><path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18Z"></path>',
    compliance: '<path d="M12 3 4 7v5c0 5 3.4 8.4 8 9 4.6-.6 8-4 8-9V7Z"></path><path d="m9 12 2 2 4-4"></path>',
    notifications: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"></path><path d="M10 21a2 2 0 0 0 4 0"></path>',
    support: '<path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z"></path>',
    announcements: '<path d="M3 11v2a4 4 0 0 0 4 4h1"></path><path d="M21 5v14l-8-3H8a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3h5Z"></path>',
    analytics: '<path d="M3 3v18h18"></path><path d="M7 14v4M12 9v9M17 5v13"></path>',
    storage: '<rect x="3" y="4" width="18" height="6" rx="2"></rect><rect x="3" y="14" width="18" height="6" rx="2"></rect><path d="M7 7h.01M7 17h.01"></path>',
    integrations: '<path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.1 1"></path><path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.1-1"></path>',
    api: '<path d="M4 17v2a2 2 0 0 0 2 2h2M16 21h2a2 2 0 0 0 2-2v-2M21 8V6a2 2 0 0 0-2-2h-2M8 3H6a2 2 0 0 0-2 2v2"></path><circle cx="12" cy="12" r="3"></circle>',
    audit: '<path d="M8 6h13M8 12h13M8 18h13"></path><path d="M3 6h.01M3 12h.01M3 18h.01"></path>',
    advanced: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"></path>'
};

const PLAT_SET_PANELS = [
    {
        id: 'general',
        label: 'General',
        title: 'Platform identity',
        lead: 'The name, mark, and regional defaults every institution inherits.',
        groups: [
            {
                title: 'Identity',
                fields: [
                    { name: 'name', label: 'Platform name', type: 'text', max: 80 },
                    { name: 'description', label: 'Platform description', type: 'textarea', span: 2, hint: 'A short line shown on public pages and in support messages.' },
                    { name: 'platformUrl', label: 'Platform URL', type: 'url', placeholder: 'https://campaign.example.org' },
                    { name: 'logoUrl', label: 'Platform logo URL', type: 'url', placeholder: 'https://…/logo.png' },
                    { name: 'faviconUrl', label: 'Favicon URL', type: 'url', placeholder: 'https://…/favicon.ico' }
                ]
            },
            {
                title: 'Support & public contact',
                fields: [
                    { name: 'contactEmail', label: 'Public Contact Us receiving email', type: 'email', hint: 'Messages from the public Contact Us form go directly to this inbox and this email is shown on public pages.' },
                    { name: 'supportEmail', label: 'Support desk receiving email', type: 'email', hint: 'Receives support alerts when institutions open or reply to support tickets.' },
                    { name: 'supportPhone', label: 'Public phone number', type: 'text', placeholder: '+233 ...' },
                    { name: 'contactLocation', label: 'Office location', type: 'text', placeholder: 'Accra, Ghana' },
                    { name: 'publicContactEnabled', label: 'Show live Contact Us form on public pages', type: 'toggle', hint: 'Turn off to hide the public website contact form.' }
                ]
            },
            {
                title: 'Regional defaults',
                fields: [
                    { name: 'defaultLanguage', label: 'Default language', type: 'select', options: [['en', 'English'], ['fr', 'Français'], ['es', 'Español'], ['pt', 'Português'], ['ar', 'العربية']] },
                    { name: 'defaultTimezone', label: 'Default timezone', type: 'text', placeholder: 'Africa/Accra' },
                    { name: 'dateFormat', label: 'Date format', type: 'select', options: [['d M Y', '30 Oct 2026'], ['Y-m-d', '2026-10-30'], ['m/d/Y', '10/30/2026'], ['d/m/Y', '30/10/2026']] },
                    { name: 'timeFormat', label: 'Time format', type: 'select', options: [['H:i', '18:30'], ['h:i A', '6:30 PM']] },
                    { name: 'currency', label: 'Default currency', type: 'select', options: [['USD', 'USD'], ['GHS', 'GHS'], ['EUR', 'EUR'], ['GBP', 'GBP'], ['NGN', 'NGN'], ['KES', 'KES']] }
                ]
            },
            {
                title: 'Platform status',
                fields: [
                    { name: 'platformStatus', label: 'Platform status', type: 'select', options: [['live', 'Live'], ['degraded', 'Degraded'], ['maintenance', 'Maintenance']] },
                    { name: 'maintenanceMode', label: 'Maintenance mode', type: 'toggle', hint: 'Blocks new sends and shows a banner to institutions.' }
                ]
            }
        ]
    },
    {
        id: 'security',
        label: 'Security',
        title: 'Security policy',
        lead: 'Password rules, lockouts, sessions, and how people may sign in.',
        groups: [
            {
                title: 'Password policy',
                fields: [
                    { name: 'passwordMinLength', label: 'Minimum password length', type: 'number', min: 8, max: 64 },
                    { name: 'passwordExpiryDays', label: 'Password expiry (days)', type: 'number', min: 0, max: 365, hint: '0 means passwords never expire.' },
                    { name: 'passwordRequireMixed', label: 'Require letters and numbers', type: 'toggle' },
                    { name: 'forceLogoutOnPasswordChange', label: 'Force logout after a password change', type: 'toggle' }
                ]
            },
            {
                title: 'Sign-in protection',
                fields: [
                    { name: 'lockoutAttempts', label: 'Login attempt limit', type: 'number', min: 3, max: 30 },
                    { name: 'lockoutMinutes', label: 'Account lockout (minutes)', type: 'number', min: 5, max: 120 },
                    { name: 'sessionDays', label: 'Session timeout (days)', type: 'number', min: 1, max: 90 },
                    { name: 'sessionDeviceTracking', label: 'Track IP and device on sessions', type: 'toggle' },
                    { name: 'suspiciousLoginDetection', label: 'Suspicious-login detection', type: 'toggle' },
                    { name: 'securityNotifications', label: 'Security notifications', type: 'toggle' }
                ]
            },
            {
                title: 'Authentication methods',
                fields: [
                    { name: 'authPassword', label: 'Allow password sign-in', type: 'toggle' },
                    { name: 'googleEnabled', label: 'Allow Google sign-in', type: 'toggle' },
                    { name: 'require2faPlatform', label: 'Require 2FA for platform admins', type: 'toggle' },
                    { name: 'require2faOrg', label: 'Require 2FA for institution users', type: 'toggle' }
                ]
            }
        ],
        links: [
            { href: 'admin#signin', title: 'Login activity', body: 'Suspicious sign-ins, Google client ID, and recent logins.' }
        ]
    },
    {
        id: 'organizations',
        label: 'Organizations & Trials',
        title: 'Organizations, trials & compliance',
        lead: 'How institutions join, trial allowances, subscription rules, and global bounce compliance.',
        groups: [
            {
                title: 'Registration & lifecycle',
                fields: [
                    { name: 'orgRegistration', label: 'Organization registration', type: 'select', options: [['invite', 'Invite or provision only'], ['open', 'Open self-signup'], ['closed', 'Closed']] },
                    { name: 'orgApproval', label: 'Require platform approval', type: 'toggle' },
                    { name: 'orgVerification', label: 'Require organization verification', type: 'toggle' },
                    { name: 'defaultOrgRole', label: 'Default user role', type: 'select', options: [['member', 'Member'], ['admin', 'Admin'], ['owner', 'Owner']] },
                    { name: 'orgTypes', label: 'Organization types', type: 'text', span: 2, hint: 'Comma-separated list shown on the profile form.' },
                    { name: 'orgDeletion', label: 'Deletion policy', type: 'select', options: [['soft', 'Soft delete (retain records)'], ['hard', 'Hard delete']] },
                    { name: 'orgSuspension', label: 'Suspension policy', type: 'select', options: [['immediate', 'Immediate'], ['grace', 'After the grace period']] },
                    { name: 'tenantIsolation', label: 'Enforce tenant data isolation', type: 'toggle' }
                ]
            },
            {
                title: 'Trials & subscription rules',
                fields: [
                    { name: 'trialDays', label: 'Trial duration (days)', type: 'number', min: 1, max: 90 },
                    { name: 'trialSends', label: 'Trial email allowance', type: 'number', min: 50, max: 5000 },
                    { name: 'gracePeriodDays', label: 'Grace period (days)', type: 'number', min: 0, max: 60 },
                    { name: 'billingInterval', label: 'Default billing', type: 'select', options: [['yearly', 'Yearly'], ['monthly', 'Monthly']] },
                    { name: 'upgradeImmediate', label: 'Upgrades take effect immediately', type: 'toggle' },
                    { name: 'downgradeAtRenewal', label: 'Downgrades wait until renewal', type: 'toggle' },
                    { name: 'expireOnTermEnd', label: 'Expire the term on the end date', type: 'toggle' }
                ]
            },
            {
                title: 'Suppression & compliance',
                fields: [
                    { name: 'hardBounceSuppress', label: 'Suppress hard bounces', type: 'toggle' },
                    { name: 'spamComplaintSuppress', label: 'Suppress spam complaints', type: 'toggle' },
                    { name: 'softBounceThreshold', label: 'Soft bounces before suppression', type: 'number', min: 1, max: 10 },
                    { name: 'unsubPolicy', label: 'Unsubscribe policy', type: 'select', options: [['one-click', 'One-click (RFC 8058)'], ['link', 'Link in footer only']] }
                ]
            }
        ],
        links: [
            { href: 'admin#institutions', title: 'Organizations board', body: 'Provision, suspend, and open an institution.' },
            { href: 'admin#billing', title: 'Plan catalog', body: 'Create and edit yearly plans, seats, and send limits.' }
        ]
    },
    {
        id: 'email',
        label: 'Email & SMTP',
        title: 'Platform email, SMTP & contact routing',
        lead: 'Configure the Platform Admin sending email, SMTP server (Gmail or custom domain), and the receiving email for public Contact Us forms and support messages.',
        platformMail: true,
        groups: [
            {
                title: 'Shared domain & sending limits',
                fields: [
                    { name: 'sharedSendingDomain', label: 'Shared sending domain', type: 'text', placeholder: 'mail.techhubafrica.org', span: 2 },
                    { name: 'sendingLimitPerMinute', label: 'Global sending limit per minute', type: 'number', min: 0, max: 10000, hint: '0 means no extra cap beyond the provider.' },
                    { name: 'queueEnabled', label: 'Use the send queue', type: 'toggle' },
                    { name: 'maxRetries', label: 'Maximum retries', type: 'number', min: 0, max: 10 },
                    { name: 'batchSize', label: 'Batch size', type: 'number', min: 1, max: 500 },
                    { name: 'sendingIntervalMs', label: 'Sending interval (ms)', type: 'number', min: 0, max: 60000 }
                ]
            },
            {
                title: 'Tracking',
                fields: [
                    { name: 'trackingEnabled', label: 'Email tracking on', type: 'toggle' },
                    { name: 'openTracking', label: 'Open tracking', type: 'toggle' },
                    { name: 'clickTracking', label: 'Click tracking', type: 'toggle' },
                    { name: 'replyTracking', label: 'Reply tracking', type: 'toggle' },
                    { name: 'bounceTracking', label: 'Bounce tracking', type: 'toggle' },
                    { name: 'unsubTracking', label: 'Unsubscribe tracking', type: 'toggle' }
                ]
            }
        ],
        links: [
            { href: 'admin#infrastructure', title: 'Domains & suppression list', body: 'Shared relay health, sending domains, and global suppressions.' },
            { href: 'admin#monitoring', title: 'Email monitoring', body: 'Failures, bounces, and retries.' }
        ]
    },
    {
        id: 'payments',
        label: 'Payment Methods',
        title: 'Payment methods & billing gateways',
        lead: 'Configure Paystack, Stripe, Mobile Money (MTN MoMo / Telecel / AirtelTigo), and Bank Transfer for plan upgrades and public pricing.',
        payments: true,
        links: [
            { href: 'admin#billing', title: 'Plan catalog & billing records', body: 'Manage yearly plans, prices, seats, and active subscriptions.' }
        ]
    },
    {
        id: 'system',
        label: 'System & API',
        title: 'Notifications, storage, API & runtime',
        lead: 'Platform alerts, backup retention, API access, and system-level controls.',
        groups: [
            {
                title: 'Platform notifications',
                fields: [
                    { name: 'notifyEmail', label: 'Email notifications', type: 'toggle' },
                    { name: 'notifyInApp', label: 'In-app notifications', type: 'toggle' },
                    { name: 'notifySecurity', label: 'Security alerts', type: 'toggle' },
                    { name: 'notifySubscription', label: 'Subscription alerts', type: 'toggle' },
                    { name: 'notifyTrial', label: 'Trial expiration alerts', type: 'toggle' },
                    { name: 'notifyDelivery', label: 'Delivery alerts', type: 'toggle' },
                    { name: 'notifySupport', label: 'Support notifications', type: 'toggle' }
                ]
            },
            {
                title: 'Storage & retention',
                fields: [
                    { name: 'maxAttachmentMb', label: 'Maximum attachment size (MB)', type: 'number', min: 1, max: 50 },
                    { name: 'maxStorageGb', label: 'Maximum storage per organization (GB)', type: 'number', min: 1, max: 500 },
                    { name: 'backupFrequency', label: 'Database backup frequency', type: 'select', options: [['daily', 'Daily'], ['weekly', 'Weekly'], ['off', 'Off']] },
                    { name: 'deletedRetentionDays', label: 'Deleted-data retention (days)', type: 'number', min: 1, max: 365 },
                    { name: 'dataRetentionDays', label: 'Data retention (days)', type: 'number', min: 30, max: 2555 }
                ]
            },
            {
                title: 'API & runtime',
                fields: [
                    { name: 'apiEnabled', label: 'Enable API access', type: 'toggle' },
                    { name: 'apiRateLimit', label: 'API rate limit (requests / minute)', type: 'number', min: 10, max: 10000 },
                    { name: 'allowedOrigins', label: 'Allowed origins', type: 'textarea', span: 2, hint: 'One origin per line, for example https://app.example.org' },
                    { name: 'analyticsEnabled', label: 'Platform analytics', type: 'toggle' },
                    { name: 'errorMonitoring', label: 'Error monitoring', type: 'toggle' },
                    { name: 'invitePlatformAdmins', label: 'Allow inviting more platform admins', type: 'toggle' },
                    { name: 'featureFlags', label: 'Feature flags', type: 'textarea', span: 2, hint: 'Comma-separated flags. Empty means defaults only.' }
                ]
            }
        ],
        links: [
            { href: 'admin#audit', title: 'Platform audit log', body: 'Review admin and organization audit history.' }
        ]
    }
];

function platSetEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
}

function platSetField(field, panelId) {
    const wrap = platSetEl('label', 'set-field' + (field.span === 2 ? ' set-span-2' : ''));
    const fieldId = `plat-${panelId}-${field.name}`;
    if (field.type === 'toggle') {
        wrap.className = 'switch-row set-span-2';
        const box = document.createElement('input');
        box.type = 'checkbox';
        box.name = field.name;
        box.id = fieldId;
        const copy = platSetEl('span', 'switch-copy');
        copy.append(platSetEl('strong', '', field.label));
        if (field.hint) copy.appendChild(platSetEl('span', '', field.hint));
        wrap.append(box, copy);
        return wrap;
    }
    wrap.appendChild(platSetEl('span', '', field.label));
    let input;
    if (field.type === 'textarea') {
        input = document.createElement('textarea');
        input.rows = 2;
        input.className = 'modern-input';
    } else if (field.type === 'select') {
        input = document.createElement('select');
        input.className = 'modern-input';
        (field.options || []).forEach((pair) => {
            const option = document.createElement('option');
            option.value = pair[0];
            option.textContent = pair[1];
            input.appendChild(option);
        });
    } else {
        input = document.createElement('input');
        input.className = 'modern-input';
        input.type = field.type === 'number' ? 'number' : field.type === 'email' ? 'email' : field.type === 'url' ? 'url' : 'text';
        if (field.min != null) input.min = field.min;
        if (field.max != null && field.type === 'number') input.max = field.max;
        if (field.max && field.type !== 'number') input.maxLength = field.max;
        if (field.placeholder) input.placeholder = field.placeholder;
    }
    input.name = field.name;
    input.id = fieldId;
    wrap.appendChild(input);
    if (field.hint) wrap.appendChild(platSetEl('small', '', field.hint));
    return wrap;
}

function platSetIcon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '18');
    svg.setAttribute('height', '18');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.8');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = PLAT_SET_ICONS[name] || PLAT_SET_ICONS.general;
    return svg;
}

function collectPlatForm(form) {
    const item = {};
    form.querySelectorAll('[name]').forEach((node) => {
        if (node.type === 'checkbox') item[node.name] = node.checked;
        else item[node.name] = node.value;
    });
    return item;
}

function fillPlatSettings(settings) {
    const host = document.getElementById('adminSettingsHost');
    if (!host || !settings) return;
    if (settings.currency) window.__STUDIO_CURRENCY = String(settings.currency).toUpperCase();
    if (typeof applyStudioPlatformMeta === 'function') applyStudioPlatformMeta(settings);
    host.querySelectorAll('[name]').forEach((node) => {
        if (!(node.name in settings)) return;
        if (document.activeElement === node) return;
        if (node.type === 'checkbox') node.checked = Boolean(settings[node.name]);
        else {
            node.value = settings[node.name] == null ? '' : settings[node.name];
            if (node.tagName === 'SELECT' && typeof enhanceSelect === 'function') enhanceSelect(node);
        }
    });
}

function showPlatformSettingsPanel(id) {
    const host = document.getElementById('adminSettingsHost');
    if (!host) return;
    const alias = {
        plans: 'organizations',
        compliance: 'organizations',
        domains: 'email',
        integrations: 'payments',
        notifications: 'system',
        storage: 'system',
        api: 'system',
        analytics: 'system',
        advanced: 'system',
        support: 'general',
        users: 'general',
        announcements: 'general',
        audit: 'system'
    };
    const resolved = alias[id] || id;
    const known = PLAT_SET_PANELS.some((panel) => panel.id === resolved);
    const target = known ? resolved : 'general';
    host.querySelectorAll('.set-panel').forEach((panel) => {
        panel.hidden = panel.id !== `plat-${target}`;
    });
    host.querySelectorAll('#platSetRail a').forEach((link) => {
        const on = link.dataset.target === target;
        link.classList.toggle('is-active', on);
        link.setAttribute('aria-selected', on ? 'true' : 'false');
        if (on && typeof link.scrollIntoView === 'function') {
            try { link.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' }); } catch (e) { /* ignore */ }
        }
    });
}

function buildPlatformSettings() {
    const host = document.getElementById('adminSettingsHost');
    if (!host || host.dataset.ready === '1') return;
    host.innerHTML = '';
    const layout = platSetEl('div', 'set-layout plat-set-layout');
    const rail = platSetEl('nav', 'set-rail');
    rail.id = 'platSetRail';
    rail.setAttribute('role', 'tablist');
    rail.setAttribute('aria-label', 'Platform settings');
    const panels = platSetEl('div', 'set-panels');

    PLAT_SET_PANELS.forEach((panel) => {
        const link = document.createElement('a');
        link.href = `#settings/${panel.id}`;
        link.dataset.target = panel.id;
        link.setAttribute('role', 'tab');
        link.append(platSetIcon(panel.id), platSetEl('span', '', panel.label));
        rail.appendChild(link);

        const section = platSetEl('section', 'glass-card set-panel');
        section.id = `plat-${panel.id}`;
        section.hidden = panel.id !== 'general';
        const head = platSetEl('header', 'set-head');
        const copy = document.createElement('div');
        copy.append(platSetEl('h2', '', panel.title), platSetEl('p', '', panel.lead));
        head.appendChild(copy);
        section.appendChild(head);

        const hasGroups = panel.groups && panel.groups.length > 0;
        const form = document.createElement('form');
        form.className = 'set-form';
        form.dataset.platForm = panel.id;

        if (panel.groups && panel.groups.length > 1 && !panel.platformMail) {
            const tabRow = platSetEl('div', 'sp-config-tabs');
            tabRow.setAttribute('role', 'tablist');
            const boxes = [];
            panel.groups.forEach((group, index) => {
                const box = platSetEl('fieldset', 'set-cluster sp-config-pane');
                box.setAttribute('data-group', group.title);
                box.hidden = index !== 0;
                box.appendChild(platSetEl('h3', '', group.title));
                if (group.hint) box.appendChild(platSetEl('p', 'field-hint', group.hint));
                const grid = platSetEl('div', 'set-grid');
                (group.fields || []).forEach((field) => grid.appendChild(platSetField(field, panel.id)));
                box.appendChild(grid);
                boxes.push(box);

                const tab = document.createElement('button');
                tab.type = 'button';
                tab.className = 'sp-config-tab' + (index === 0 ? ' is-active' : '');
                tab.setAttribute('role', 'tab');
                tab.setAttribute('aria-selected', index === 0 ? 'true' : 'false');
                tab.innerHTML = `<strong>${group.title}</strong><span>${(group.fields || []).length} settings</span>`;
                tab.addEventListener('click', () => {
                    tabRow.querySelectorAll('.sp-config-tab').forEach((b, i) => {
                        const on = i === index;
                        b.classList.toggle('is-active', on);
                        b.setAttribute('aria-selected', on ? 'true' : 'false');
                    });
                    boxes.forEach((b, i) => { b.hidden = i !== index; });
                });
                tabRow.appendChild(tab);
            });
            section.appendChild(tabRow);
            boxes.forEach((b) => form.appendChild(b));
        } else {
            (panel.groups || []).forEach((group, index) => {
                const box = platSetEl('fieldset', index ? 'set-sub' : 'set-cluster');
                box.setAttribute('data-group', group.title);
                box.appendChild(platSetEl('h3', '', group.title));
                if (group.hint) box.appendChild(platSetEl('p', 'field-hint', group.hint));
                const grid = platSetEl('div', 'set-grid');
                (group.fields || []).forEach((field) => grid.appendChild(platSetField(field, panel.id)));
                box.appendChild(grid);
                form.appendChild(box);
            });
        }
        if (panel.platformMail) section.appendChild(buildPlatformEmailStudio());
        if (panel.payments) section.appendChild(buildPaymentSettingsForm());
        if (hasGroups) {
            const actions = platSetEl('div', 'set-actions');
            const save = platSetEl('button', 'btn-primary', 'Save');
            save.type = 'submit';
            const done = platSetEl('span', 'set-saved', 'Saved');
            done.hidden = true;
            done.id = `plat-saved-${panel.id}`;
            actions.append(save, done);
            form.appendChild(actions);
            form.addEventListener('submit', async (event) => {
                event.preventDefault();
                if (typeof adminPost !== 'function') return;
                const payload = await adminPost({ kind: 'platform', action: 'settings', item: collectPlatForm(form) }, 'Settings saved.');
                if (payload && payload.settings) fillPlatSettings(payload.settings);
                const mark = document.getElementById(`plat-saved-${panel.id}`);
                if (mark) {
                    mark.hidden = false;
                    window.setTimeout(() => { mark.hidden = true; }, 2200);
                }
            });
            section.appendChild(form);
        }
        if (panel.links && panel.links.length) {
            const links = platSetEl('div', 'set-links');
            panel.links.forEach((item) => {
                const card = document.createElement('a');
                card.className = 'set-link-card';
                card.href = item.href;
                card.append(platSetEl('strong', '', item.title), platSetEl('span', '', item.body));
                links.appendChild(card);
            });
            section.appendChild(links);
        }
        if (panel.note) section.appendChild(platSetEl('p', 'field-hint', panel.note));
        panels.appendChild(section);
    });

    rail.addEventListener('click', (event) => {
        const link = event.target.closest('a[data-target]');
        if (!link) return;
        event.preventDefault();
        showPlatformSettingsPanel(link.dataset.target);
        const next = `#settings/${link.dataset.target}`;
        if ((window.location.hash || '') !== next) history.pushState(null, '', next);
        if (typeof syncNavActive === 'function') syncNavActive();
    });

    layout.append(rail, panels);
    host.appendChild(layout);
    host.dataset.ready = '1';
    if (typeof enhanceAllSelects === 'function') enhanceAllSelects(host);
}

function buildPlatformEmailStudio() {
    const wrap = platSetEl('div', 'plat-mail-studio');
    wrap.id = 'platMailStudio';

    // Status Banner
    const banner = platSetEl('div', 'plat-mail-banner');
    banner.innerHTML = `
        <div>
            <strong>Platform mail &amp; public contact routing</strong>
            <p>Sending email &amp; SMTP power system alerts, public Contact Us notifications, replies, and the shared institution relay.</p>
        </div>
        <div class="plat-mail-pills">
            <span class="badge" id="pmStatusBadge">Checking…</span>
            <span class="plat-mail-from-pill" id="pmActiveFrom"></span>
        </div>
    `;
    wrap.appendChild(banner);

    // Sub-tabs for Platform Email Studio: SMTP Server vs Sending & Contact Routing
    const mailTabs = platSetEl('div', 'sp-config-tabs');
    mailTabs.setAttribute('role', 'tablist');
    const smtpTabBtn = document.createElement('button');
    smtpTabBtn.type = 'button';
    smtpTabBtn.className = 'sp-config-tab is-active';
    smtpTabBtn.innerHTML = '<strong>Mail Server &amp; SMTP</strong><span>Gmail App Password or Own Domain</span>';
    const routeTabBtn = document.createElement('button');
    routeTabBtn.type = 'button';
    routeTabBtn.className = 'sp-config-tab';
    routeTabBtn.innerHTML = '<strong>Sending &amp; Contact Routing</strong><span>From email, Contact Us &amp; Support inbox</span>';
    mailTabs.append(smtpTabBtn, routeTabBtn);
    wrap.appendChild(mailTabs);

    const smtpTabPane = platSetEl('div', 'sp-config-pane');
    const routeTabPane = platSetEl('div', 'sp-config-pane');
    routeTabPane.hidden = true;

    const showMailTab = (which) => {
        const isSmtp = which !== 'routing';
        smtpTabBtn.classList.toggle('is-active', isSmtp);
        routeTabBtn.classList.toggle('is-active', !isSmtp);
        smtpTabPane.hidden = !isSmtp;
        routeTabPane.hidden = isSmtp;
    };
    smtpTabBtn.addEventListener('click', () => showMailTab('smtp'));
    routeTabBtn.addEventListener('click', () => showMailTab('routing'));

    // 1. Sending & Public Receiving Identity Form (inside Routing pane)
    const idForm = document.createElement('form');
    idForm.className = 'set-form';
    idForm.id = 'pmIdentityForm';
    idForm.innerHTML = `
        <fieldset class="set-cluster">
            <h3>Platform sending &amp; receiving emails</h3>
            <p class="field-hint">Changes here immediately update the Contact Us form destination and public contact links across the website.</p>
            <div class="set-grid">
                <label class="set-field">
                    <span>Platform sender name</span>
                    <input class="modern-input" id="pmFromName" placeholder="Tech Hub Africa" maxlength="120">
                    <small>Display name shown on outgoing platform emails.</small>
                </label>
                <label class="set-field">
                    <span>Platform sending email (From)</span>
                    <input class="modern-input" id="pmFromEmail" type="email" placeholder="events@techhubafrica.org">
                    <small>The verified email address used to send outgoing platform mail.</small>
                </label>
                <label class="set-field">
                    <span>Public Contact Us receiving email</span>
                    <input class="modern-input" id="pmContactEmail" type="email" placeholder="events@techhubafrica.org">
                    <small>Receives Contact Us form messages from public pages &amp; sets public mailto links.</small>
                </label>
                <label class="set-field">
                    <span>Support desk receiving email</span>
                    <input class="modern-input" id="pmSupportEmail" type="email" placeholder="support@techhubafrica.org">
                    <small>Receives email alerts when institutions submit support messages.</small>
                </label>
                <label class="set-field">
                    <span>Platform no-reply email</span>
                    <input class="modern-input" id="pmNoreplyEmail" type="email" placeholder="noreply@techhubafrica.org">
                </label>
                <label class="set-field">
                    <span>Public phone number</span>
                    <input class="modern-input" id="pmSupportPhone" placeholder="+233 ...">
                </label>
                <label class="set-field">
                    <span>Support hours</span>
                    <input class="modern-input" id="pmSupportHours" placeholder="09:00–17:00 GMT">
                </label>
                <label class="set-field">
                    <span>Office location</span>
                    <input class="modern-input" id="pmContactLocation" placeholder="Accra, Ghana">
                </label>
                <label class="set-field set-span-2">
                    <span>Public Contact Us auto-reply (optional)</span>
                    <textarea class="modern-input" id="pmContactAutoReply" rows="2" placeholder="Thank you for reaching out to Tech Hub Africa. Our team will respond within one business day."></textarea>
                    <small>If filled and Platform SMTP is connected, visitors automatically receive a confirmation email.</small>
                </label>
                <label class="switch-row set-span-2">
                    <input type="checkbox" id="pmPublicContactEnabled" checked>
                    <span class="switch-copy">
                        <strong>Enable public Contact Us form on website</strong>
                        <span>Allow visitors on the homepage to send inquiries directly to your receiving email and admin inbox.</span>
                    </span>
                </label>
            </div>
            <div class="set-actions">
                <button type="submit" class="btn-primary">Save email &amp; contact routing</button>
                <span class="set-saved" id="pmIdentitySaved" hidden>Saved</span>
            </div>
        </fieldset>
    `;
    idForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (typeof adminPost !== 'function') return;
        const payload = await adminPost({
            kind: 'platform',
            action: 'mail_save',
            item: {
                fromName: document.getElementById('pmFromName').value.trim(),
                fromEmail: document.getElementById('pmFromEmail').value.trim(),
                noreplyEmail: document.getElementById('pmNoreplyEmail').value.trim(),
                contactEmail: document.getElementById('pmContactEmail').value.trim(),
                supportEmail: document.getElementById('pmSupportEmail').value.trim(),
                supportPhone: document.getElementById('pmSupportPhone').value.trim(),
                supportHours: document.getElementById('pmSupportHours').value.trim(),
                contactLocation: document.getElementById('pmContactLocation').value.trim(),
                contactAutoReply: document.getElementById('pmContactAutoReply').value.trim(),
                publicContactEnabled: document.getElementById('pmPublicContactEnabled').checked
            }
        }, 'Platform email & contact routing saved.');
        if (payload && payload.mail) fillPlatformEmailStudio(payload.mail);
        const mark = document.getElementById('pmIdentitySaved');
        if (mark) { mark.hidden = false; window.setTimeout(() => { mark.hidden = true; }, 2400); }
    });
    routeTabPane.appendChild(idForm);

    // 2. Succession-style Quick Gmail vs Own Domain Assistant + Setup Guides (inside SMTP pane)
    const assistHost = platSetEl('div', 'mail-assist-host');
    assistHost.id = 'pmAssistHost';
    smtpTabPane.appendChild(assistHost);

    // 3. Custom / Own Domain SMTP Form (with Provider Dropdown)
    const smtpForm = document.createElement('form');
    smtpForm.className = 'set-form';
    smtpForm.id = 'pmSmtpForm';
    smtpForm.autocomplete = 'off';
    const domainGuides = Array.isArray(window.STUDIO_MAIL_GUIDES)
        ? window.STUDIO_MAIL_GUIDES.filter((g) => g.category === 'domain')
        : [];
    const providerOptsHtml = domainGuides.map((g) => `<option value="${g.id}">${g.host ? `${g.name} — ${g.host}` : g.name}</option>`).join('');
    smtpForm.innerHTML = `
        <fieldset class="set-sub">
            <h3>Connect your mail server (Own Domain / Custom SMTP)</h3>
            <p class="field-hint">Choose your provider below to auto-fill host, port, and security. Credentials are verified live and stored strictly on the server.</p>
            <input type="hidden" id="pmProvider" value="webmail">
            <div class="set-grid" style="margin-bottom:0.85rem;">
                <label class="set-field set-span-2">
                    <span>Mail / hosting provider</span>
                    <select class="modern-input" id="pmProviderSelect">${providerOptsHtml}</select>
                </label>
            </div>
            <div class="set-grid set-grid-4">
                <label class="set-field set-span-2">
                    <span>SMTP host</span>
                    <input class="modern-input" id="pmHost" placeholder="mail.yourdomain.com or smtp.office365.com">
                </label>
                <label class="set-field">
                    <span>Port</span>
                    <input class="modern-input" id="pmPort" inputmode="numeric" value="587">
                </label>
                <label class="set-field">
                    <span>Security</span>
                    <select class="modern-input" id="pmEnc">
                        <option value="tls">STARTTLS (587)</option>
                        <option value="ssl">SSL/TLS (465)</option>
                    </select>
                </label>
                <label class="set-field set-span-2">
                    <span>SMTP username / login</span>
                    <input class="modern-input" id="pmUser" autocomplete="off" placeholder="you@yourdomain.com">
                </label>
                <label class="set-field set-span-2">
                    <span>SMTP password / app key</span>
                    <input class="modern-input" id="pmPass" type="password" autocomplete="new-password" placeholder="Leave blank to keep saved password">
                </label>
            </div>
            <div class="set-actions">
                <button type="submit" class="btn-primary" id="pmSmtpSaveBtn">Check &amp; save platform SMTP</button>
                <span class="set-saved" id="pmSmtpSaved" hidden>Verified &amp; saved</span>
            </div>
        </fieldset>
    `;
    const pmSel = smtpForm.querySelector('#pmProviderSelect');
    if (pmSel) {
        pmSel.addEventListener('change', () => {
            const g = domainGuides.find((x) => x.id === pmSel.value);
            if (!g) return;
            smtpForm.querySelector('#pmProvider').value = g.provider || 'webmail';
            smtpForm.querySelector('#pmHost').value = g.host || '';
            smtpForm.querySelector('#pmPort').value = String(g.port || 587);
            smtpForm.querySelector('#pmEnc').value = g.encryption === 'ssl' ? 'ssl' : 'tls';
        });
    }
    smtpForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (typeof adminPost !== 'function') return;
        const btn = document.getElementById('pmSmtpSaveBtn');
        btn.disabled = true;
        try {
            const payload = await adminPost({
                kind: 'platform',
                action: 'mail_save',
                item: {
                    saveSmtp: true,
                    provider: document.getElementById('pmProvider').value || 'webmail',
                    host: document.getElementById('pmHost').value.trim(),
                    port: Number(document.getElementById('pmPort').value) || 587,
                    encryption: document.getElementById('pmEnc').value || 'tls',
                    username: document.getElementById('pmUser').value.trim(),
                    password: document.getElementById('pmPass').value.trim()
                }
            }, 'Platform SMTP verified and saved.');
            if (payload && payload.mail) {
                document.getElementById('pmPass').value = '';
                fillPlatformEmailStudio(payload.mail);
                const mark = document.getElementById('pmSmtpSaved');
                if (mark) { mark.hidden = false; window.setTimeout(() => { mark.hidden = true; }, 2600); }
            }
        } finally {
            btn.disabled = false;
        }
    });
    smtpTabPane.appendChild(smtpForm);

    // 4. Send Test Email Strip
    const testStrip = platSetEl('div', 'test-strip');
    testStrip.innerHTML = `
        <div>
            <strong>Send a live platform test email</strong>
            <p>Confirms your platform sending email and SMTP deliver cleanly.</p>
        </div>
        <input class="modern-input" id="pmTestTo" type="email" placeholder="you@example.com">
        <button type="button" class="btn-secondary" id="pmTestBtn">Send test</button>
    `;
    testStrip.querySelector('#pmTestBtn').addEventListener('click', async () => {
        if (typeof adminPost !== 'function') return;
        const btn = document.getElementById('pmTestBtn');
        const to = document.getElementById('pmTestTo').value.trim();
        btn.disabled = true;
        try {
            const res = await adminPost({ kind: 'platform', action: 'mail_test', item: { to } }, 'Platform test email sent!');
            if (res && res.ok && typeof showToast === 'function') {
                showToast(`Test email sent to ${res.to || to} from ${res.from || ''}.`, 'success');
            }
        } finally {
            btn.disabled = false;
        }
    });
    smtpTabPane.appendChild(testStrip);
    wrap.append(smtpTabPane, routeTabPane);

    // Mount Succession-style assistant with strict Gmail vs Own Domain isolation
    if (typeof mountMailSetupAssistant === 'function') {
        wrap._assistant = mountMailSetupAssistant(assistHost, {
            idPrefix: 'platQg',
            initialMode: 'gmail',
            defaultSenderName: 'Tech Hub Africa',
            onModeChange(mode) {
                smtpForm.hidden = mode !== 'advanced';
            },
            onApplyGuide(guide) {
                smtpForm.hidden = false;
                document.getElementById('pmProvider').value = guide.provider || 'webmail';
                document.getElementById('pmHost').value = guide.host || '';
                document.getElementById('pmPort').value = String(guide.port || 587);
                document.getElementById('pmEnc').value = guide.encryption || 'tls';
                const u = document.getElementById('pmUser');
                if (u) { u.focus(); u.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
                if (typeof showToast === 'function') {
                    showToast(`Applied ${guide.name} settings to Platform SMTP.`, 'info');
                }
            },
            async onQuickGmail({ senderName, email, password }) {
                if (typeof adminPost !== 'function') throw new Error('Admin session not ready.');
                const payload = await adminPost({
                    kind: 'platform',
                    action: 'mail_save',
                    item: {
                        saveSmtp: true,
                        provider: 'google',
                        host: 'smtp.gmail.com',
                        port: 587,
                        encryption: 'tls',
                        username: email,
                        password,
                        fromName: senderName || document.getElementById('pmFromName').value.trim() || 'Tech Hub Africa',
                        fromEmail: email,
                        contactEmail: document.getElementById('pmContactEmail').value.trim() || email
                    }
                }, 'Platform Gmail SMTP verified and connected!');
                if (!payload || !payload.mail) throw new Error('Could not verify Gmail SMTP.');
                fillPlatformEmailStudio(payload.mail);
                return `Connected ${email} via smtp.gmail.com (587 STARTTLS).`;
            }
        });
    }

    return wrap;
}

function fillPlatformEmailStudio(mail) {
    if (!mail) return;
    const badge = document.getElementById('pmStatusBadge');
    const fromPill = document.getElementById('pmActiveFrom');
    if (badge) {
        badge.textContent = mail.ready ? 'Ready to send' : 'Needs SMTP setup';
        badge.className = 'badge ' + (mail.ready ? 'is-ok' : 'is-warn');
    }
    if (fromPill) {
        fromPill.textContent = mail.fromEmail ? `From: ${mail.fromEmail}` : '';
        fromPill.hidden = !mail.fromEmail;
    }
    const setVal = (id, val) => { const n = document.getElementById(id); if (n && document.activeElement !== n) n.value = val == null ? '' : val; };
    setVal('pmFromName', mail.fromName);
    setVal('pmFromEmail', mail.fromEmail);
    setVal('pmNoreplyEmail', mail.noreplyEmail);
    setVal('pmContactEmail', mail.contactEmail);
    setVal('pmSupportEmail', mail.supportEmail);
    setVal('pmSupportPhone', mail.supportPhone);
    setVal('pmSupportHours', mail.supportHours);
    setVal('pmContactLocation', mail.contactLocation);
    setVal('pmContactAutoReply', mail.contactAutoReply);
    const pubToggle = document.getElementById('pmPublicContactEnabled');
    if (pubToggle) pubToggle.checked = mail.publicContactEnabled !== false;
    setVal('pmProvider', mail.provider || 'webmail');
    setVal('pmHost', mail.host || '');
    setVal('pmPort', String(mail.port || 587));
    setVal('pmEnc', mail.encryption || 'tls');
    setVal('pmUser', mail.username || '');
    const pass = document.getElementById('pmPass');
    if (pass) pass.placeholder = mail.passwordSet ? 'Saved on server — leave blank to keep' : 'SMTP password or app key';
    setVal('pmTestTo', document.getElementById('pmTestTo')?.value || mail.contactEmail || mail.supportEmail || '');
    const studio = document.getElementById('platMailStudio');
    if (studio && studio._assistant) {
        studio._assistant.prefillQuickGmail(mail.fromName, mail.fromEmail);
        if (!studio.dataset.modeSynced) {
            studio.dataset.modeSynced = '1';
            const isDomainHost = Boolean(mail.ready && mail.host && !/gmail\.com/i.test(String(mail.host)));
            studio._assistant.setMode(isDomainHost ? 'advanced' : 'gmail');
        }
    }
}

function loadPlatformEmailStudio() {
    if (typeof studioFetchView !== 'function' || !document.getElementById('platMailStudio')) return;
    studioFetchView('platform_mail').then((payload) => {
        if (payload && payload.mail) fillPlatformEmailStudio(payload.mail);
    }).catch(() => {});
}

let adminContactMessagesCache = [];

function renderContactMessages(messages) {
    adminContactMessagesCache = Array.isArray(messages) ? messages : [];
    const expBtn = document.getElementById('adminExportContacts');
    if (expBtn && !expBtn.dataset.exportBound) {
        expBtn.dataset.exportBound = '1';
        expBtn.addEventListener('click', () => {
            window.studioExportCsv(
                'public-contact-inquiries',
                ['ID', 'Name', 'Email', 'Organization', 'Subject', 'Message', 'Status', 'Delivered To', 'Created At'],
                adminContactMessagesCache.map((m) => [m.id || '', m.name || '', m.email || '', m.organization || '', m.subject || '', m.message || '', m.status || '', m.deliveredTo || '', m.createdAt ? new Date(Number(m.createdAt)).toISOString() : ''])
            );
        });
    }
    const host = document.getElementById('adminContactList');
    const countEl = document.getElementById('adminContactCount');
    const overviewHost = document.getElementById('adminOverviewContacts');
    const overviewCount = document.getElementById('adminOverviewContactCount');
    const list = Array.isArray(messages) ? messages : [];
    const unread = list.filter((m) => m.status === 'new').length;
    const summaryText = list.length ? `${list.length} total · ${unread} new` : 'No messages yet';
    if (countEl) countEl.textContent = summaryText;
    if (overviewCount) overviewCount.textContent = summaryText;

    if (overviewHost) {
        overviewHost.innerHTML = '';
        if (!list.length) {
            overviewHost.appendChild(platSetEl('p', 'field-hint', 'No public website messages yet. Inquiries from the Contact Us form and public Help Desk appear here automatically.'));
        } else {
            list.slice(0, 5).forEach((msg) => {
                const row = platSetEl('article', 'contact-msg-card' + (msg.status === 'new' ? ' is-new' : ''));
                const head = platSetEl('div', 'contact-msg-head');
                const left = platSetEl('div', 'contact-msg-meta');
                left.append(
                    platSetEl('strong', '', `${msg.name} · ${msg.subject || 'Public inquiry'}`),
                    platSetEl('span', '', `${msg.email}${msg.organization ? ' · ' + msg.organization : ''} · ${msg.sourcePage === 'help_modal' ? 'Help Desk' : 'Contact Us'}`)
                );
                const right = platSetEl('div', 'contact-msg-badges');
                right.appendChild(platSetEl('span', 'badge ' + (msg.status === 'new' ? 'is-warn' : 'is-ok'), msg.status));
                const openLink = platSetEl('a', 'btn-secondary btn-small', 'Reply →');
                openLink.href = 'admin#support';
                right.appendChild(openLink);
                head.append(left, right);
                const snippet = platSetEl('p', 'contact-msg-body', (msg.message || '').slice(0, 220) + ((msg.message || '').length > 220 ? '…' : ''));
                row.append(head, snippet);
                overviewHost.appendChild(row);
            });
        }
    }
    if (!host) return;
    host.innerHTML = '';
    if (!list.length) {
        host.appendChild(platSetEl('p', 'field-hint', 'No public Contact Us messages yet. Submissions from your homepage contact form will appear here automatically.'));
        return;
    }
    list.forEach((msg) => {
        const card = platSetEl('article', 'contact-msg-card' + (msg.status === 'new' ? ' is-new' : ''));
        const head = platSetEl('div', 'contact-msg-head');
        const left = platSetEl('div', 'contact-msg-meta');
        left.append(
            platSetEl('strong', '', `${msg.name} · ${msg.subject || 'General inquiry'}`),
            platSetEl('span', '', `${msg.email}${msg.organization ? ' · ' + msg.organization : ''}`)
        );
        const right = platSetEl('div', 'contact-msg-badges');
        right.appendChild(platSetEl('span', 'badge ' + (msg.status === 'new' ? 'is-warn' : 'is-ok'), msg.status));
        right.appendChild(platSetEl('span', 'contact-msg-delivery', msg.emailSent ? `Emailed → ${msg.deliveredTo}` : `Stored in inbox (${msg.emailError || 'SMTP not connected'})`));
        head.append(left, right);

        const body = platSetEl('p', 'contact-msg-body', msg.message);
        const actions = platSetEl('div', 'contact-msg-actions');
        const replyToggle = platSetEl('button', 'btn-secondary btn-small', 'Reply by email');
        replyToggle.type = 'button';
        const doneBtn = platSetEl('button', 'btn-ghost btn-small', msg.status === 'replied' ? 'Mark new' : 'Mark replied');
        doneBtn.type = 'button';
        const delBtn = platSetEl('button', 'btn-ghost btn-small', 'Delete');
        delBtn.type = 'button';

        const replyBox = platSetEl('form', 'contact-reply-form');
        replyBox.hidden = true;
        replyBox.innerHTML = `
            <textarea class="modern-input" rows="3" required placeholder="Write your reply to ${msg.email}…"></textarea>
            <div class="set-actions">
                <button type="submit" class="btn-primary btn-small">Send reply via Platform SMTP</button>
                <button type="button" class="btn-ghost btn-small" data-cancel-reply>Cancel</button>
            </div>
        `;
        replyToggle.addEventListener('click', () => {
            replyBox.hidden = !replyBox.hidden;
            if (!replyBox.hidden) replyBox.querySelector('textarea').focus();
        });
        replyBox.querySelector('[data-cancel-reply]').addEventListener('click', () => { replyBox.hidden = true; });
        replyBox.addEventListener('submit', async (event) => {
            event.preventDefault();
            const text = replyBox.querySelector('textarea').value.trim();
            if (!text || typeof adminPost !== 'function') return;
            const res = await adminPost({ kind: 'platform', action: 'contact_reply', id: msg.id, item: { message: text } }, `Reply sent to ${msg.email}.`);
            if (res && res.messages) renderContactMessages(res.messages);
        });
        doneBtn.addEventListener('click', async () => {
            if (typeof adminPost !== 'function') return;
            const nextStatus = msg.status === 'replied' ? 'new' : 'replied';
            const res = await adminPost({ kind: 'platform', action: 'contact_status', id: msg.id, item: { status: nextStatus } }, 'Status updated.');
            if (res && res.messages) renderContactMessages(res.messages);
        });
        delBtn.addEventListener('click', async () => {
            if (typeof adminPost !== 'function') return;
            const res = await adminPost({ kind: 'platform', action: 'contact_delete', id: msg.id }, 'Message deleted.');
            if (res && res.messages) renderContactMessages(res.messages);
        });

        actions.append(replyToggle, doneBtn, delBtn);
        card.append(head, body, actions, replyBox);
        host.appendChild(card);
    });
}

function loadContactMessages() {
    if (typeof studioFetchView !== 'function' || !document.getElementById('adminContactList')) return;
    studioFetchView('contact_messages').then((payload) => {
        if (payload && payload.messages) renderContactMessages(payload.messages);
    }).catch(() => {});
}

function payField(label, id, type, hint, placeholder) {
    const wrap = platSetEl('label', 'set-field set-span-2');
    wrap.appendChild(platSetEl('span', '', label));
    let input;
    if (type === 'textarea') {
        input = document.createElement('textarea');
        input.rows = 2;
        input.className = 'modern-input';
    } else {
        input = document.createElement('input');
        input.className = 'modern-input';
        input.type = type;
        input.autocomplete = 'off';
    }
    input.id = id;
    if (placeholder) input.placeholder = placeholder;
    wrap.appendChild(input);
    if (hint) wrap.appendChild(platSetEl('small', '', hint));
    return wrap;
}

function payToggleRow(id, title, hint) {
    const row = platSetEl('label', 'switch-row set-span-2');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.id = id;
    const copy = platSetEl('span', 'switch-copy');
    copy.appendChild(platSetEl('strong', '', title));
    if (hint) copy.appendChild(platSetEl('span', '', hint));
    row.append(input, copy);
    return row;
}

function buildPaymentSettingsForm() {
    const form = document.createElement('form');
    form.className = 'set-form';
    form.id = 'platPayForm';

    // Aligned clickable payment method selector cards
    const methodBar = platSetEl('div', 'sp-pay-method-grid');
    methodBar.setAttribute('role', 'tablist');
    methodBar.setAttribute('aria-label', 'Payment methods');

    const methodDefs = [
        {
            id: 'paystack',
            name: 'Paystack',
            sub: 'MoMo, Cards & Bank',
            badgeId: 'pmBadgePaystack',
            icon: '<rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M2 10h20M6 15h4"/>'
        },
        {
            id: 'stripe',
            name: 'Stripe',
            sub: 'International Cards',
            badgeId: 'pmBadgeStripe',
            icon: '<circle cx="12" cy="12" r="9"/><path d="M8.5 9.5c0-1.1 1.5-2 3.5-2s3.5.9 3.5 2-1.5 2-3.5 2.5-3.5 1.4-3.5 2.5 1.5 2 3.5 2 3.5-.9 3.5-2"/>'
        },
        {
            id: 'momo',
            name: 'Mobile Money',
            sub: 'MTN / Telecel / AT',
            badgeId: 'pmBadgeMomo',
            icon: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M10 18h4"/>'
        },
        {
            id: 'bank',
            name: 'Bank Transfer',
            sub: 'Wire & Invoice',
            badgeId: 'pmBadgeBank',
            icon: '<path d="M3 21h18M4 10h16M5 6l7-3 7 3M6 10v8M10 10v8M14 10v8M18 10v8"/>'
        },
        {
            id: 'currency',
            name: 'Currency',
            sub: 'Default Billing',
            badgeId: 'pmBadgeCurrency',
            icon: '<circle cx="12" cy="12" r="9"/><path d="M12 6v12M15 9.5a3 2.2 0 1 0-3 2.5 3 2.2 0 1 1-3 2.5"/>'
        }
    ];

    const panes = {};

    // Paystack
    const psBox = platSetEl('fieldset', 'set-cluster sp-config-pane');
    psBox.dataset.payPane = 'paystack';
    psBox.appendChild(platSetEl('h3', '', 'Paystack (Mobile Money, Cards & Bank)'));
    const psGrid = platSetEl('div', 'set-grid');
    psGrid.appendChild(payToggleRow('platPaystackEnabled', 'Enable Paystack checkout', 'Accept MTN MoMo, Telecel Cash, AirtelTigo, Visa, Mastercard, and local bank payments automatically.'));
    psGrid.appendChild(payField('Paystack public key', 'platPaystackPublic', 'text', '', 'pk_live_... or pk_test_...'));
    psGrid.appendChild(payField('Paystack secret key', 'platPaystackSecret', 'password', 'Leave blank to keep the saved key.', 'sk_live_... or sk_test_...'));
    const paystackHook = payField('Paystack webhook URL', 'platPaystackHook', 'text', 'Paste this into your Paystack Dashboard → Settings → API Keys & Webhooks.');
    const psInput = paystackHook.querySelector('input');
    psInput.readOnly = true;
    const psRow = platSetEl('div', 'sp-copy-input-row');
    const psCopyBtn = document.createElement('button');
    psCopyBtn.type = 'button';
    psCopyBtn.className = 'sp-icon-btn';
    psInput.replaceWith(psRow);
    psRow.append(psInput, psCopyBtn);
    if (typeof studioBindCopyIconBtn === 'function') studioBindCopyIconBtn(psCopyBtn, () => psInput.value, 'Copy Paystack webhook URL');
    psGrid.appendChild(paystackHook);
    psGrid.appendChild(payToggleRow('platPaystackClear', 'Remove the saved Paystack secret'));
    psBox.appendChild(psGrid);
    panes.paystack = psBox;

    // Stripe
    const stBox = platSetEl('fieldset', 'set-cluster sp-config-pane');
    stBox.dataset.payPane = 'stripe';
    stBox.hidden = true;
    stBox.appendChild(platSetEl('h3', '', 'Stripe (International Cards)'));
    const stGrid = platSetEl('div', 'set-grid');
    stGrid.appendChild(payToggleRow('platStripeEnabled', 'Enable Stripe checkout', 'Accept international Visa, Mastercard, and Apple/Google Pay via Stripe Checkout.'));
    stGrid.appendChild(payField('Stripe publishable key', 'platStripePublic', 'text', '', 'pk_live_... or pk_test_...'));
    stGrid.appendChild(payField('Stripe secret key', 'platStripeSecret', 'password', 'Leave blank to keep the saved key.', 'sk_live_... or sk_test_...'));
    stGrid.appendChild(payField('Stripe webhook signing secret', 'platStripeWebhook', 'password', 'Starts with whsec_. Leave blank to keep the saved secret.'));
    const stripeHook = payField('Stripe webhook URL', 'platStripeHook', 'text', 'Paste into Stripe Dashboard → Developers → Webhooks for checkout.session.completed.');
    const stInput = stripeHook.querySelector('input');
    stInput.readOnly = true;
    const stRow = platSetEl('div', 'sp-copy-input-row');
    const stCopyBtn = document.createElement('button');
    stCopyBtn.type = 'button';
    stCopyBtn.className = 'sp-icon-btn';
    stInput.replaceWith(stRow);
    stRow.append(stInput, stCopyBtn);
    if (typeof studioBindCopyIconBtn === 'function') studioBindCopyIconBtn(stCopyBtn, () => stInput.value, 'Copy Stripe webhook URL');
    stGrid.appendChild(stripeHook);
    stGrid.appendChild(payToggleRow('platStripeClear', 'Remove the saved Stripe secret'));
    stGrid.appendChild(payToggleRow('platStripeWebhookClear', 'Remove the saved Stripe webhook secret'));
    stBox.appendChild(stGrid);
    panes.stripe = stBox;

    // Mobile Money (Direct / Manual)
    const mmBox = platSetEl('fieldset', 'set-cluster sp-config-pane');
    mmBox.dataset.payPane = 'momo';
    mmBox.hidden = true;
    mmBox.appendChild(platSetEl('h3', '', 'Direct Mobile Money (MTN MoMo / Telecel / AirtelTigo)'));
    const mmGrid = platSetEl('div', 'set-grid');
    mmGrid.appendChild(payToggleRow('platMomoEnabled', 'Enable direct Mobile Money instructions on checkout', 'Displays your MoMo merchant/wallet number directly to institutions upgrading their plan.'));
    mmGrid.appendChild(payField('Supported networks', 'platMomoProvider', 'text', '', 'MTN MoMo / Telecel Cash / AirtelTigo Money'));
    mmGrid.appendChild(payField('Account / Merchant name', 'platMomoName', 'text', '', 'Tech Hub Africa Ltd'));
    mmGrid.appendChild(payField('Mobile Money number / Merchant ID', 'platMomoNumber', 'text', '', '024 000 0000'));
    mmGrid.appendChild(payField('Payment instructions', 'platMomoInstructions', 'textarea', 'Shown to institutions during checkout.'));
    mmBox.appendChild(mmGrid);
    panes.momo = mmBox;

    // Bank Transfer
    const bkBox = platSetEl('fieldset', 'set-cluster sp-config-pane');
    bkBox.dataset.payPane = 'bank';
    bkBox.hidden = true;
    bkBox.appendChild(platSetEl('h3', '', 'Bank Transfer / Invoice'));
    const bkGrid = platSetEl('div', 'set-grid');
    bkGrid.appendChild(payToggleRow('platBankEnabled', 'Enable Bank Transfer details on checkout', 'Displays your institutional bank account for wire or local transfers.'));
    bkGrid.appendChild(payField('Bank name', 'platBankName', 'text', '', 'GCB Bank / Ecobank / Stanbic'));
    bkGrid.appendChild(payField('Account name', 'platBankAccName', 'text', '', 'Tech Hub Africa'));
    bkGrid.appendChild(payField('Account number / IBAN', 'platBankAccNum', 'text', '', ''));
    bkGrid.appendChild(payField('Branch / SWIFT code', 'platBankBranch', 'text', '', 'Accra Main · SWIFT ...'));
    bkGrid.appendChild(payField('Transfer instructions', 'platBankInstructions', 'textarea', ''));
    bkGrid.appendChild(payField('General billing / invoice note', 'platManualNote', 'textarea', 'Optional extra note displayed on the checkout screen.'));
    bkBox.appendChild(bkGrid);
    panes.bank = bkBox;

    // Currency & Billing Defaults
    const curBox = platSetEl('fieldset', 'set-cluster sp-config-pane');
    curBox.dataset.payPane = 'currency';
    curBox.hidden = true;
    curBox.appendChild(platSetEl('h3', '', 'Billing currency & checkout defaults'));
    curBox.appendChild(platSetEl('p', 'field-hint', 'Plan prices across public pricing, billing, and checkout are displayed and charged in this currency.'));
    const curGrid = platSetEl('div', 'set-grid');
    const currencyWrap = platSetEl('label', 'set-field');
    currencyWrap.appendChild(platSetEl('span', '', 'Charge currency'));
    const currency = document.createElement('select');
    currency.className = 'modern-input';
    currency.id = 'platPayCurrency';
    ['USD', 'GHS', 'NGN', 'KES', 'EUR', 'GBP'].forEach((code) => {
        const option = document.createElement('option');
        option.value = code;
        option.textContent = code;
        currency.appendChild(option);
    });
    currencyWrap.appendChild(currency);
    curGrid.appendChild(currencyWrap);
    curBox.appendChild(curGrid);
    panes.currency = curBox;

    const showMethod = (id) => {
        methodBar.querySelectorAll('.sp-pay-method-card').forEach((btn) => {
            const on = btn.dataset.method === id;
            btn.classList.toggle('is-active', on);
            btn.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        Object.keys(panes).forEach((k) => { panes[k].hidden = k !== id; });
    };

    methodDefs.forEach((m, idx) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'sp-pay-method-card' + (idx === 0 ? ' is-active' : '');
        card.dataset.method = m.id;
        card.setAttribute('role', 'tab');
        card.setAttribute('aria-selected', idx === 0 ? 'true' : 'false');
        card.innerHTML = `
            <span class="sp-pay-method-top">
                <span class="sp-pay-method-ico"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${m.icon}</svg></span>
                <em class="sp-pay-badge" id="${m.badgeId}">—</em>
            </span>
            <strong>${m.name}</strong>
            <small>${m.sub}</small>
        `;
        card.addEventListener('click', () => showMethod(m.id));
        methodBar.appendChild(card);
    });

    form.appendChild(methodBar);
    Object.values(panes).forEach((p) => form.appendChild(p));

    const syncPayBadges = () => {
        const setB = (id, on, text) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.textContent = text || (on ? 'Enabled' : 'Off');
            el.classList.toggle('is-on', Boolean(on));
        };
        setB('pmBadgePaystack', document.getElementById('platPaystackEnabled')?.checked);
        setB('pmBadgeStripe', document.getElementById('platStripeEnabled')?.checked);
        setB('pmBadgeMomo', document.getElementById('platMomoEnabled')?.checked);
        setB('pmBadgeBank', document.getElementById('platBankEnabled')?.checked);
        const c = document.getElementById('platPayCurrency')?.value || 'USD';
        setB('pmBadgeCurrency', true, c);
    };
    form.addEventListener('change', syncPayBadges);
    form._syncPayBadges = syncPayBadges;

    const actions = platSetEl('div', 'set-actions');
    const save = platSetEl('button', 'btn-primary', 'Save payment methods');
    save.type = 'submit';
    const done = platSetEl('span', 'set-saved', 'Saved');
    done.hidden = true;
    done.id = 'plat-saved-payments';
    actions.append(save, done);
    form.appendChild(actions);

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (typeof adminPost !== 'function') return;
        const item = {
            currency: document.getElementById('platPayCurrency').value,
            paystackEnabled: document.getElementById('platPaystackEnabled').checked,
            paystackPublicKey: document.getElementById('platPaystackPublic').value.trim(),
            stripeEnabled: document.getElementById('platStripeEnabled').checked,
            stripePublishableKey: document.getElementById('platStripePublic').value.trim(),
            momoEnabled: document.getElementById('platMomoEnabled').checked,
            momoProvider: document.getElementById('platMomoProvider').value.trim(),
            momoAccountName: document.getElementById('platMomoName').value.trim(),
            momoNumber: document.getElementById('platMomoNumber').value.trim(),
            momoInstructions: document.getElementById('platMomoInstructions').value.trim(),
            bankEnabled: document.getElementById('platBankEnabled').checked,
            bankName: document.getElementById('platBankName').value.trim(),
            bankAccountName: document.getElementById('platBankAccName').value.trim(),
            bankAccountNumber: document.getElementById('platBankAccNum').value.trim(),
            bankBranch: document.getElementById('platBankBranch').value.trim(),
            bankInstructions: document.getElementById('platBankInstructions').value.trim(),
            manualNote: document.getElementById('platManualNote').value.trim()
        };
        const paystackSecret = document.getElementById('platPaystackSecret').value.trim();
        const stripeSecret = document.getElementById('platStripeSecret').value.trim();
        const webhook = document.getElementById('platStripeWebhook').value.trim();
        if (paystackSecret) item.paystackSecretKey = paystackSecret;
        else if (document.getElementById('platPaystackClear').checked) item.paystackSecretKey = '-';
        if (stripeSecret) item.stripeSecretKey = stripeSecret;
        else if (document.getElementById('platStripeClear').checked) item.stripeSecretKey = '-';
        if (webhook) item.stripeWebhookSecret = webhook;
        else if (document.getElementById('platStripeWebhookClear').checked) item.stripeWebhookSecret = '-';
        const payload = await adminPost({ kind: 'platform', action: 'gateways', item }, 'Payment methods saved.');
        if (payload && payload.gateways) fillPaymentSettings(payload.gateways);
        const mark = document.getElementById('plat-saved-payments');
        if (mark) {
            mark.hidden = false;
            window.setTimeout(() => { mark.hidden = true; }, 2200);
        }
    });
    return form;
}

function fillPaymentSettings(gateways) {
    if (!gateways) return;
    const setV = (id, v) => {
        const n = document.getElementById(id);
        if (!n) return;
        n.value = v == null ? '' : v;
        if (n.tagName === 'SELECT' && typeof enhanceSelect === 'function') enhanceSelect(n);
    };
    const setC = (id, v) => { const n = document.getElementById(id); if (n) n.checked = Boolean(v); };
    if (gateways.currency) window.__STUDIO_CURRENCY = String(gateways.currency).toUpperCase();
    if (!document.getElementById('platPayCurrency')) return;
    setV('platPayCurrency', gateways.currency || 'USD');
    setC('platPaystackEnabled', gateways.paystackEnabled !== false);
    setV('platPaystackPublic', gateways.paystackPublicKey || '');
    setC('platStripeEnabled', gateways.stripeEnabled !== false);
    setV('platStripePublic', gateways.stripePublishableKey || '');
    setV('platPaystackSecret', '');
    setV('platStripeSecret', '');
    setV('platStripeWebhook', '');
    document.getElementById('platPaystackSecret').placeholder = gateways.paystackSecretSet ? 'Saved. Leave blank to keep it.' : 'sk_live_... or sk_test_...';
    document.getElementById('platStripeSecret').placeholder = gateways.stripeSecretSet ? 'Saved. Leave blank to keep it.' : 'sk_live_... or sk_test_...';
    document.getElementById('platStripeWebhook').placeholder = gateways.stripeWebhookSet ? 'Saved. Leave blank to keep it.' : 'whsec_...';
    setV('platPaystackHook', gateways.webhookPaystack || '');
    setV('platStripeHook', gateways.webhookStripe || '');
    setC('platMomoEnabled', gateways.momoEnabled);
    setV('platMomoProvider', gateways.momoProvider || 'MTN MoMo / Telecel Cash / AirtelTigo Money');
    setV('platMomoName', gateways.momoAccountName || '');
    setV('platMomoNumber', gateways.momoNumber || '');
    setV('platMomoInstructions', gateways.momoInstructions || '');
    setC('platBankEnabled', gateways.bankEnabled);
    setV('platBankName', gateways.bankName || '');
    setV('platBankAccName', gateways.bankAccountName || '');
    setV('platBankAccNum', gateways.bankAccountNumber || '');
    setV('platBankBranch', gateways.bankBranch || '');
    setV('platBankInstructions', gateways.bankInstructions || '');
    setV('platManualNote', gateways.manualNote || '');
    ['platPaystackClear', 'platStripeClear', 'platStripeWebhookClear'].forEach((id) => setC(id, false));
    const payForm = document.getElementById('platPayForm');
    if (payForm && typeof payForm._syncPayBadges === 'function') payForm._syncPayBadges();
}

function loadPaymentSettings() {
    if (typeof studioFetchView !== 'function' || !document.getElementById('platPayForm')) return;
    studioFetchView('gateways').then((payload) => fillPaymentSettings(payload.gateways)).catch(() => {});
}

document.addEventListener('DOMContentLoaded', () => {
    buildPlatformSettings();
    loadPaymentSettings();
    loadPlatformEmailStudio();
    loadContactMessages();
    const hash = (window.location.hash || '').replace(/^#/, '');
    if (hash.indexOf('settings') === 0) {
        showPlatformSettingsPanel(hash.split('/')[1] || 'general');
    }
    window.addEventListener('hashchange', () => {
        const h = (window.location.hash || '').replace(/^#/, '');
        if (h === 'support') loadContactMessages();
        if (h.indexOf('settings/email') === 0) loadPlatformEmailStudio();
        if (h.indexOf('settings/payments') === 0) loadPaymentSettings();
    });
});
