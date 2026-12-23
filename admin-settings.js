const PLAT_SET_ICONS = {
    general: '<circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9c.3.6.9 1 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"></path>',
    security: '<rect x="4" y="11" width="16" height="10" rx="2"></rect><path d="M8 11V7a4 4 0 0 1 8 0v4"></path>',
    users: '<circle cx="9" cy="8" r="3.5"></circle><path d="M2.5 20a6.5 6.5 0 0 1 13 0"></path><path d="M16 4.5a3.5 3.5 0 0 1 0 7"></path><path d="M18 14.5a6.5 6.5 0 0 1 3.5 5.5"></path>',
    organizations: '<path d="M3 21h18"></path><path d="M5 21V7l7-4 7 4v14"></path><path d="M9 9h.01M15 9h.01M9 13h.01M15 13h.01M10 21v-4h4v4"></path>',
    plans: '<rect x="3" y="4" width="18" height="16" rx="2"></rect><path d="M3 10h18M8 4v16"></path>',
    email: '<path d="M22 2 11 13"></path><path d="M22 2 15 22l-4-9-9-4Z"></path>',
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
                title: 'Support contact',
                fields: [
                    { name: 'supportEmail', label: 'Support email', type: 'email' },
                    { name: 'supportPhone', label: 'Support phone', type: 'text' }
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
            { href: 'admin.html#signin', title: 'Login activity', body: 'Suspicious sign-ins, Google client ID, and recent logins.' }
        ]
    },
    {
        id: 'users',
        label: 'Platform users',
        title: 'Platform users and roles',
        lead: 'Who can administer Campaign Studio. Institution users stay on the Users board.',
        groups: [
            {
                title: 'Access policy',
                fields: [
                    { name: 'invitePlatformAdmins', label: 'Allow inviting more platform admins', type: 'toggle' }
                ]
            }
        ],
        links: [
            { href: 'admin.html#users', title: 'Manage platform users', body: 'Create accounts, change roles, and turn access off.' }
        ],
        note: 'Roles later: Platform Owner, Platform Admin, Support Admin, Billing Admin, Security Auditor. Today the live roles are Platform admin, Owner, Admin, and Member.'
    },
    {
        id: 'organizations',
        label: 'Organizations',
        title: 'Organization policy',
        lead: 'How institutions join, what they start with, and how they can be removed.',
        groups: [
            {
                title: 'Registration and approval',
                fields: [
                    { name: 'orgRegistration', label: 'Organization registration', type: 'select', options: [['invite', 'Invite or provision only'], ['open', 'Open self-signup'], ['closed', 'Closed']] },
                    { name: 'orgApproval', label: 'Require platform approval', type: 'toggle' },
                    { name: 'orgVerification', label: 'Require organization verification', type: 'toggle' },
                    { name: 'defaultOrgRole', label: 'Default user role', type: 'select', options: [['member', 'Member'], ['admin', 'Admin'], ['owner', 'Owner']] },
                    { name: 'orgTypes', label: 'Organization types', type: 'text', span: 2, hint: 'Comma-separated list shown on the profile form.' }
                ]
            },
            {
                title: 'Lifecycle',
                fields: [
                    { name: 'orgDeletion', label: 'Deletion policy', type: 'select', options: [['soft', 'Soft delete (retain records)'], ['hard', 'Hard delete']] },
                    { name: 'orgSuspension', label: 'Suspension policy', type: 'select', options: [['immediate', 'Immediate'], ['grace', 'After the grace period']] },
                    { name: 'tenantIsolation', label: 'Enforce tenant data isolation', type: 'toggle' }
                ]
            }
        ],
        links: [
            { href: 'admin.html#institutions', title: 'Organizations board', body: 'Provision, suspend, and open an institution.' }
        ]
    },
    {
        id: 'plans',
        label: 'Plans & subscriptions',
        title: 'Plans and trials',
        lead: 'Trial length, grace period, and how upgrades and expiries behave. Edit plan prices on the catalog.',
        groups: [
            {
                title: 'Trials',
                fields: [
                    { name: 'trialDays', label: 'Trial duration (days)', type: 'number', min: 1, max: 90 },
                    { name: 'trialSends', label: 'Trial email allowance', type: 'number', min: 50, max: 5000 },
                    { name: 'gracePeriodDays', label: 'Grace period (days)', type: 'number', min: 0, max: 60 }
                ]
            },
            {
                title: 'Subscription rules',
                fields: [
                    { name: 'billingInterval', label: 'Default billing', type: 'select', options: [['yearly', 'Yearly'], ['monthly', 'Monthly']] },
                    { name: 'upgradeImmediate', label: 'Upgrades take effect immediately', type: 'toggle' },
                    { name: 'downgradeAtRenewal', label: 'Downgrades wait until renewal', type: 'toggle' },
                    { name: 'expireOnTermEnd', label: 'Expire the term on the end date', type: 'toggle' }
                ]
            }
        ],
        links: [
            { href: 'admin.html#billing', title: 'Plan catalog', body: 'Create, edit, and deactivate plans, seats, sends, and contact limits.' }
        ]
    },
    {
        id: 'email',
        label: 'Email infrastructure',
        title: 'Sending and tracking',
        lead: 'Global limits, retries, and which events are tracked. SMTP credentials stay on the mail relay screen.',
        groups: [
            {
                title: 'Sending',
                fields: [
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
            { href: 'admin.html#infrastructure', title: 'SMTP & mail infrastructure', body: 'Shared relay, host, queue, and sending domains.' },
            { href: 'admin.html#monitoring', title: 'Email monitoring', body: 'Failures, bounces, and retries.' }
        ]
    },
    {
        id: 'domains',
        label: 'Domains & DNS',
        title: 'Sending domains',
        lead: 'The shared sending domain and how institutions verify their own.',
        groups: [
            {
                title: 'Platform domain',
                fields: [
                    { name: 'sharedSendingDomain', label: 'Shared sending domain', type: 'text', placeholder: 'mail.campaign.example.org', span: 2 }
                ]
            }
        ],
        links: [
            { href: 'admin.html#infrastructure', title: 'Check SPF, DKIM, DMARC', body: 'Verify a domain and review every institution domain.' }
        ]
    },
    {
        id: 'compliance',
        label: 'Suppression & compliance',
        title: 'Suppression and compliance',
        lead: 'Global protection for unsubscribes, bounces, and complaints.',
        groups: [
            {
                title: 'Suppression rules',
                fields: [
                    { name: 'hardBounceSuppress', label: 'Suppress hard bounces', type: 'toggle' },
                    { name: 'spamComplaintSuppress', label: 'Suppress spam complaints', type: 'toggle' },
                    { name: 'softBounceThreshold', label: 'Soft bounces before suppression', type: 'number', min: 1, max: 10 },
                    { name: 'unsubPolicy', label: 'Unsubscribe policy', type: 'select', options: [['one-click', 'One-click (RFC 8058)'], ['link', 'Link in footer only']] }
                ]
            }
        ],
        links: [
            { href: 'admin.html#infrastructure', title: 'Global suppression list', body: 'Blocked addresses and domains.' }
        ]
    },
    {
        id: 'notifications',
        label: 'Notifications',
        title: 'Platform notifications',
        lead: 'What the platform itself sends to admins and institutions.',
        groups: [
            {
                title: 'Channels',
                fields: [
                    { name: 'notifyEmail', label: 'Email notifications', type: 'toggle' },
                    { name: 'notifyInApp', label: 'In-app notifications', type: 'toggle' }
                ]
            },
            {
                title: 'Alerts',
                fields: [
                    { name: 'notifySecurity', label: 'Security alerts', type: 'toggle' },
                    { name: 'notifySubscription', label: 'Subscription alerts', type: 'toggle' },
                    { name: 'notifyTrial', label: 'Trial expiration alerts', type: 'toggle' },
                    { name: 'notifyDelivery', label: 'Delivery alerts', type: 'toggle' },
                    { name: 'notifySupport', label: 'Support notifications', type: 'toggle' }
                ]
            }
        ]
    },
    {
        id: 'support',
        label: 'Support',
        title: 'Support desk',
        lead: 'How institutions reach Campaign Studio, and how tickets are handled.',
        groups: [
            {
                title: 'Availability',
                fields: [
                    { name: 'supportEmail', label: 'Support email', type: 'email' },
                    { name: 'supportChat', label: 'Support chat available', type: 'toggle' },
                    { name: 'supportHours', label: 'Support hours', type: 'text' },
                    { name: 'supportAutoReply', label: 'Auto-reply', type: 'textarea', span: 2, hint: 'Sent when an institution opens a ticket. Leave empty for none.' }
                ]
            }
        ],
        links: [
            { href: 'admin.html#support', title: 'Support inbox', body: 'Categories, priority, assignment, and replies.' }
        ]
    },
    {
        id: 'announcements',
        label: 'Announcements',
        title: 'Announcement defaults',
        lead: 'Publish maintenance, feature, and security messages from the announcements board.',
        links: [
            { href: 'admin.html#announcements', title: 'Write an announcement', body: 'Global, scheduled, or targeted to a plan or one institution.' }
        ]
    },
    {
        id: 'analytics',
        label: 'Analytics & tracking',
        title: 'Analytics',
        lead: 'What the platform records, and how long it is kept.',
        groups: [
            {
                title: 'Collection',
                fields: [
                    { name: 'analyticsEnabled', label: 'Platform analytics', type: 'toggle' },
                    { name: 'openTracking', label: 'Open tracking', type: 'toggle' },
                    { name: 'clickTracking', label: 'Click tracking', type: 'toggle' },
                    { name: 'conversionTracking', label: 'Conversion tracking', type: 'toggle' },
                    { name: 'dataRetentionDays', label: 'Data retention (days)', type: 'number', min: 30, max: 2555 }
                ]
            }
        ],
        links: [
            { href: 'admin.html#analytics', title: 'Analytics board', body: 'Growth, plan mix, delivery, and conversion.' }
        ]
    },
    {
        id: 'storage',
        label: 'Storage & data',
        title: 'Storage and retention',
        lead: 'Attachment size, backups, and how long deleted data is kept.',
        groups: [
            {
                title: 'Limits',
                fields: [
                    { name: 'maxAttachmentMb', label: 'Maximum attachment size (MB)', type: 'number', min: 1, max: 50 },
                    { name: 'maxStorageGb', label: 'Maximum storage per organization (GB)', type: 'number', min: 1, max: 500 }
                ]
            },
            {
                title: 'Retention',
                fields: [
                    { name: 'backupFrequency', label: 'Database backup frequency', type: 'select', options: [['daily', 'Daily'], ['weekly', 'Weekly'], ['off', 'Off']] },
                    { name: 'deletedRetentionDays', label: 'Deleted-data retention (days)', type: 'number', min: 1, max: 365 },
                    { name: 'dataRetentionDays', label: 'Data retention (days)', type: 'number', min: 30, max: 2555 }
                ]
            }
        ]
    },
    {
        id: 'integrations',
        label: 'Integrations',
        title: 'Integrations',
        lead: 'Connect sign-in, mail, and future payment or analytics tools.',
        links: [
            { href: 'admin.html#signin', title: 'Google authentication', body: 'OAuth web client ID for Google sign-in.' },
            { href: 'admin.html#infrastructure', title: 'SMTP providers', body: 'Shared relay and institution mail servers.' }
        ],
        payments: true
    },
    {
        id: 'api',
        label: 'API & developer',
        title: 'API access',
        lead: 'Keys, rate limits, and allowed origins for the Campaign Studio API.',
        groups: [
            {
                title: 'Access',
                fields: [
                    { name: 'apiEnabled', label: 'Enable API access', type: 'toggle' },
                    { name: 'apiRateLimit', label: 'API rate limit (requests / minute)', type: 'number', min: 10, max: 10000 },
                    { name: 'allowedOrigins', label: 'Allowed origins', type: 'textarea', span: 2, hint: 'One origin per line, for example https://app.example.org' }
                ]
            }
        ]
    },
    {
        id: 'audit',
        label: 'Audit logs',
        title: 'Audit and activity',
        lead: 'Sign-ins, admin changes, and configuration history. Passwords are never written here.',
        links: [
            { href: 'admin.html#audit', title: 'Platform audit log', body: 'Filter and export configuration, user, and organization events.' },
            { href: 'admin.html#signin', title: 'Login activity', body: 'Sign-ins and suspicious failures.' }
        ]
    },
    {
        id: 'advanced',
        label: 'Advanced / System',
        title: 'Advanced system',
        lead: 'Restricted to the highest-level platform administrator.',
        groups: [
            {
                title: 'Runtime',
                fields: [
                    { name: 'maintenanceMode', label: 'Maintenance mode', type: 'toggle' },
                    { name: 'queueEnabled', label: 'Background send queue', type: 'toggle' },
                    { name: 'errorMonitoring', label: 'Error monitoring', type: 'toggle' },
                    { name: 'featureFlags', label: 'Feature flags', type: 'textarea', span: 2, hint: 'Comma-separated flags. Empty means defaults only.' }
                ]
            }
        ],
        links: [
            { href: 'admin.html#infrastructure', title: 'System diagnostics', body: 'Database, relay, tracking, and service health.' }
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
    host.querySelectorAll('[name]').forEach((node) => {
        if (!(node.name in settings)) return;
        if (document.activeElement === node) return;
        if (node.type === 'checkbox') node.checked = Boolean(settings[node.name]);
        else node.value = settings[node.name] == null ? '' : settings[node.name];
    });
}

function showPlatformSettingsPanel(id) {
    const host = document.getElementById('adminSettingsHost');
    if (!host) return;
    const known = PLAT_SET_PANELS.some((panel) => panel.id === id);
    const target = known ? id : 'general';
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

        if (panel.groups && panel.groups.length > 1) {
            const toc = platSetEl('nav', 'set-toc');
            panel.groups.forEach((group) => {
                const chip = platSetEl('button', '', group.title);
                chip.type = 'button';
                chip.addEventListener('click', () => {
                    const node = section.querySelector(`[data-group="${group.title}"]`);
                    if (node) node.scrollIntoView({ behavior: 'smooth', block: 'start' });
                });
                toc.appendChild(chip);
            });
            section.appendChild(toc);
        }

        const form = document.createElement('form');
        form.className = 'set-form';
        form.dataset.platForm = panel.id;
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
        if (panel.groups && panel.groups.length) {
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
        if (panel.payments) section.appendChild(buildPaymentSettingsForm());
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

function payField(label, id, type, hint) {
    const wrap = platSetEl('label', 'set-field set-span-2');
    wrap.appendChild(platSetEl('span', '', label));
    const input = document.createElement('input');
    input.className = 'modern-input';
    input.id = id;
    input.type = type;
    input.autocomplete = 'off';
    wrap.appendChild(input);
    if (hint) wrap.appendChild(platSetEl('small', '', hint));
    return wrap;
}

function buildPaymentSettingsForm() {
    const form = document.createElement('form');
    form.className = 'set-form';
    form.id = 'platPayForm';
    const box = platSetEl('fieldset', 'set-cluster');
    box.appendChild(platSetEl('h3', '', 'Paystack and Stripe'));
    box.appendChild(platSetEl('p', 'field-hint', 'Plan prices are charged in this currency through the account that owns these keys. Test keys start with pk_test_ and sk_test_. Secret keys stay on the server.'));
    const grid = platSetEl('div', 'set-grid');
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
    grid.appendChild(currencyWrap);
    grid.appendChild(payField('Paystack public key', 'platPaystackPublic', 'text', ''));
    grid.appendChild(payField('Paystack secret key', 'platPaystackSecret', 'password', 'Leave blank to keep the saved key.'));
    grid.appendChild(payField('Stripe publishable key', 'platStripePublic', 'text', ''));
    grid.appendChild(payField('Stripe secret key', 'platStripeSecret', 'password', 'Leave blank to keep the saved key.'));
    grid.appendChild(payField('Stripe webhook signing secret', 'platStripeWebhook', 'password', 'Starts with whsec_. Leave blank to keep the saved secret.'));
    const paystackHook = payField('Paystack webhook URL', 'platPaystackHook', 'text', 'Paste this into the Paystack dashboard. The browser return still confirms a payment when this address is local.');
    const stripeHook = payField('Stripe webhook URL', 'platStripeHook', 'text', 'Paste this into the Stripe dashboard for checkout.session.completed.');
    paystackHook.querySelector('input').readOnly = true;
    stripeHook.querySelector('input').readOnly = true;
    grid.append(paystackHook, stripeHook);
    box.appendChild(grid);
    const clears = platSetEl('div', 'set-grid');
    ['platPaystackClear', 'platStripeClear', 'platStripeWebhookClear'].forEach((id, index) => {
        const labels = ['Remove the saved Paystack secret', 'Remove the saved Stripe secret', 'Remove the saved Stripe webhook secret'];
        const row = platSetEl('label', 'switch-row set-span-2');
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.id = id;
        const copy = platSetEl('span', 'switch-copy');
        copy.appendChild(platSetEl('strong', '', labels[index]));
        row.append(input, copy);
        clears.appendChild(row);
    });
    box.appendChild(clears);
    form.appendChild(box);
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
            paystackPublicKey: document.getElementById('platPaystackPublic').value.trim(),
            stripePublishableKey: document.getElementById('platStripePublic').value.trim()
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
    const currency = document.getElementById('platPayCurrency');
    const paystackPublic = document.getElementById('platPaystackPublic');
    const stripePublic = document.getElementById('platStripePublic');
    if (!currency || !paystackPublic || !stripePublic) return;
    currency.value = gateways.currency || 'USD';
    paystackPublic.value = gateways.paystackPublicKey || '';
    stripePublic.value = gateways.stripePublishableKey || '';
    document.getElementById('platPaystackSecret').value = '';
    document.getElementById('platStripeSecret').value = '';
    document.getElementById('platStripeWebhook').value = '';
    document.getElementById('platPaystackSecret').placeholder = gateways.paystackSecretSet ? 'Saved. Leave blank to keep it.' : '';
    document.getElementById('platStripeSecret').placeholder = gateways.stripeSecretSet ? 'Saved. Leave blank to keep it.' : '';
    document.getElementById('platStripeWebhook').placeholder = gateways.stripeWebhookSet ? 'Saved. Leave blank to keep it.' : '';
    document.getElementById('platPaystackHook').value = gateways.webhookPaystack || '';
    document.getElementById('platStripeHook').value = gateways.webhookStripe || '';
    ['platPaystackClear', 'platStripeClear', 'platStripeWebhookClear'].forEach((id) => {
        const box = document.getElementById(id);
        if (box) box.checked = false;
    });
}

function loadPaymentSettings() {
    if (typeof studioFetchView !== 'function' || !document.getElementById('platPayForm')) return;
    studioFetchView('gateways').then((payload) => fillPaymentSettings(payload.gateways)).catch(() => {});
}

document.addEventListener('DOMContentLoaded', () => {
    buildPlatformSettings();
    loadPaymentSettings();
    const hash = (window.location.hash || '').replace(/^#/, '');
    if (hash.indexOf('settings') === 0) {
        showPlatformSettingsPanel(hash.split('/')[1] || 'general');
    }
});
