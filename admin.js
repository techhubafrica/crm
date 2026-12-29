const ADMIN_PLAN_LABELS = {
    starter: 'Starter',
    institution: 'Institution',
    campus: 'Campus',
    global: 'Global',
    unassigned: 'No plan yet'
};
const ADMIN_STATUS_LABELS = {
    active: 'active',
    trialing: 'trial',
    pending: 'pending',
    suspended: 'suspended',
    cancelled: 'cancelled',
    unassigned: 'no plan'
};
const ADMIN_ROLE_LABELS = { platform: 'Platform admin', owner: 'Owner', admin: 'Admin', member: 'Member', user: 'Member', standard: 'Member', employee: 'Member' };
const ADMIN_DAY = 86400000;

const adminState = {
    board: null,
    filter: 'all',
    query: '',
    users: [],
    userFilter: 'all',
    userQuery: '',
    auditQuery: '',
    editingId: 0,
    view: 'overview',
    feedArea: 'all',
    pulseQuery: '',
    orgSelected: new Set(),
    userSelected: new Set(),
    auditSelected: new Set(),
    subSelected: new Set(),
    feedSelected: new Set(),
    watchSelected: new Set()
};

const ADMIN_VIEWS = {
    overview: {
        title: 'Overview',
        lead: 'How the platform is doing: institutions, subscriptions, delivery, and what needs a decision.'
    },
    activity: {
        title: 'Activity',
        lead: 'Everything institutions are doing: programs, messages, memberships, payments, signals, and the latest move in each workspace.'
    },
    notifications: {
        title: 'Notifications',
        lead: 'Updates for this admin account. Support replies, access changes, and platform messages land here.'
    },
    institutions: {
        title: 'Institutions',
        lead: 'Every institution on the platform. Search them, change a plan, suspend one, delete one, or provision a new institution. The platform workspace stays.'
    },
    users: {
        title: 'Users',
        lead: 'Institution sign-ins on the platform. Create accounts, change roles, reset passwords, turn access off, or delete an account. Your own admin account is not listed here.'
    },
    billing: {
        title: 'Plans & subscriptions',
        lead: 'Plans, Paystack and Stripe charges, and each institution term. A plan changes when the payment is confirmed.'
    },
    announcements: {
        title: 'Announcements & notifications',
        lead: 'Push in-app notifications to users, and publish banner announcements for maintenance, security, or feature updates.'
    },
    signin: {
        title: 'Security',
        lead: 'Authentication, Google sign-in, two-factor policy, session length, and login protection for the whole platform.'
    },
    infrastructure: {
        title: 'Email infrastructure',
        lead: 'Shared relay, tracking, sending domains, SPF/DKIM/DMARC, queues, and the global suppression list.'
    },
    monitoring: {
        title: 'Email monitoring',
        lead: 'Delivery, failures, bounces, complaints, and retries across every institution.'
    },
    analytics: {
        title: 'Platform analytics',
        lead: 'Growth, conversion, plan mix, delivery health, and the institutions sending the most mail.'
    },
    settings: {
        title: 'Platform settings',
        lead: 'Global configuration for Campaign Studio: identity, security, organizations, mail, and the rest of the platform.'
    },
    support: {
        title: 'Support',
        lead: 'Messages from institutions that need help. A reply shows up in their chat.'
    },
    audit: {
        title: 'Audit log',
        lead: 'Sign-ins, plan changes, user changes, and institution changes across the platform. Passwords are never written here.'
    }
};

const ADMIN_HASH = {
    overview: 'overview',
    activity: 'activity',
    notifications: 'notifications',
    institutions: 'institutions',
    adminprovision: 'institutions',
    users: 'users',
    billing: 'billing',
    plans: 'billing',
    subscriptions: 'billing',
    announcements: 'announcements',
    notice: 'announcements',
    signin: 'signin',
    google: 'signin',
    security: 'signin',
    infrastructure: 'infrastructure',
    relay: 'infrastructure',
    domains: 'infrastructure',
    monitoring: 'monitoring',
    analytics: 'analytics',
    settings: 'settings',
    support: 'support',
    audit: 'audit'
};

function adminViewFromHash() {
    const raw = (window.location.hash || '').replace(/^#/, '').toLowerCase();
    const view = raw.split('/')[0];
    if (view === 'settings') return 'settings';
    return ADMIN_HASH[view] || 'overview';
}

function paintAdminView(view, options = {}) {
    const name = ADMIN_VIEWS[view] ? view : 'overview';
    adminState.view = name;
    document.querySelectorAll('[data-admin-view]').forEach((node) => {
        node.hidden = node.getAttribute('data-admin-view') !== name;
    });
    const copy = ADMIN_VIEWS[name];
    const title = document.getElementById('adminTitle');
    const lead = document.getElementById('adminLead');
    if (title) title.textContent = copy.title;
    if (lead) lead.textContent = copy.lead;
    if (name === 'notifications' && typeof window.refreshNoticePage === 'function') {
        window.refreshNoticePage();
    }
    if ((name === 'overview' || name === 'support') && typeof loadContactMessages === 'function') {
        loadContactMessages();
    }
    const now = document.getElementById('adminNow');
    if (now) now.textContent = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
    document.title = `${copy.title} | Campaign Studio`;
    window.__adminPageTitle = copy.title;
    const pageTitle = document.getElementById('studioPageTitle');
    if (pageTitle) pageTitle.textContent = copy.title;
    const meta = document.getElementById('adminMeta');
    if (meta) meta.hidden = name !== 'overview';
    const provision = document.getElementById('adminGoProvision');
    const addUser = document.getElementById('adminAddUserOpen');
    const goActivity = document.getElementById('adminGoActivity');
    if (provision) provision.hidden = name !== 'institutions';
    if (addUser) addUser.hidden = name !== 'users';
    if (goActivity) goActivity.hidden = name !== 'overview';
    const hashRaw = (window.location.hash || '').replace(/^#/, '');
    let next = `#${name}`;
    if (name === 'settings') {
        const parts = hashRaw.split('/');
        const panel = (parts[0] === 'settings' && parts[1]) ? parts[1] : (options.panel || 'general');
        next = `#settings/${panel}`;
        if (typeof showPlatformSettingsPanel === 'function') showPlatformSettingsPanel(panel);
    }
    if ((window.location.hash || '') !== next) {
        if (options.replace) history.replaceState(null, '', next);
        else history.pushState(null, '', next);
    }
    if (typeof syncNavActive === 'function') syncNavActive();
    if (options.scroll !== false) window.scrollTo(0, 0);
}

function adminEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
}

function adminButton(label, className, onClick) {
    const button = adminEl('button', className, label);
    button.type = 'button';
    button.addEventListener('click', onClick);
    return button;
}

const ADMIN_SPARK_PATHS = [
    ['#6366f1', 'M2 28 Q 20 24, 36 17 T 64 13 T 88 6'],
    ['#0ea5e9', 'M2 26 Q 22 22, 42 15 T 68 11 T 88 8'],
    ['#16a34a', 'M2 29 Q 24 20, 44 17 T 70 10 T 88 6'],
    ['#f59e0b', 'M2 27 Q 22 23, 46 15 T 72 12 T 88 8'],
    ['#10b981', 'M2 26 Q 20 21, 40 16 T 66 9 T 88 5']
];
const ADMIN_STAT_ICONS = [
    '<path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/>',
    '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
    '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4Z"/>',
    '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/>',
    '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z"/>',
    '<path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
    '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>',
    '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    '<path d="M3 17l6-6 4 4 8-8"/>',
    '<path d="M12 3l7 3v6c0 4.5-2.8 7.4-7 9-4.2-1.6-7-4.5-7-9V6l7-3z"/>'
];
let adminStatIdx = 0;

function adminMetric(label, value, hint, variant) {
    const idx = adminStatIdx++;
    const [sparkColor, sparkPath] = ADMIN_SPARK_PATHS[idx % ADMIN_SPARK_PATHS.length];
    const ico = ADMIN_STAT_ICONS[idx % ADMIN_STAT_ICONS.length];
    const card = adminEl('article', 'dash-stat sp-kpi-spark' + (variant ? ` dash-stat--${variant}` : ''));
    const top = adminEl('div', 'sp-kpi-top');
    const iconBox = adminEl('span', 'sp-kpi-ico', '');
    iconBox.setAttribute('aria-hidden', 'true');
    iconBox.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ico}</svg>`;
    const badge = adminEl('span', 'sp-kpi-trend', '↑ Live');
    top.append(iconBox, badge);

    const mid = adminEl('div', 'sp-kpi-mid');
    const left = adminEl('div', 'sp-kpi-copy');
    left.append(adminEl('p', 'dash-stat-value', String(value)), adminEl('p', 'dash-stat-label', label));
    const spark = adminEl('div', 'sp-kpi-wave');
    spark.setAttribute('aria-hidden', 'true');
    spark.innerHTML = `<svg viewBox="0 0 90 34"><path d="${sparkPath}" stroke="${sparkColor}"/></svg>`;
    mid.append(left, spark);

    card.append(top, mid);
    if (hint) card.appendChild(adminEl('p', 'dash-stat-hint', hint));
    return card;
}

function planLabel(plan) {
    return ADMIN_PLAN_LABELS[plan] || plan || 'plan';
}

function orgState(org) {
    return org.plan === 'unassigned' ? 'unassigned' : (org.status || 'active');
}

function daysUntil(ms) {
    if (!ms) return null;
    return Math.ceil((Number(ms) - Date.now()) / ADMIN_DAY);
}

function relativeDay(ms) {
    if (!ms) return 'Never';
    const days = Math.floor((Date.now() - Number(ms)) / ADMIN_DAY);
    if (days <= 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 30) return `${days} days ago`;
    return formatStudioDate(ms);
}

function quotaPercent(org) {
    const quota = Number(org.monthlyQuota || 0);
    return quota ? Math.min(100, Math.round((Number(org.sentThisMonth || 0) / quota) * 100)) : 0;
}

function orgsById() {
    const map = new Map();
    ((adminState.board || {}).organizations || []).forEach((org) => map.set(Number(org.id), org));
    return map;
}

function refreshSelect(select) {
    if (typeof enhanceSelect === 'function') enhanceSelect(select);
}

async function adminPost(body, success) {
    const payload = await postLibrary(body, { announce: true });
    if (!payload) return null;
    if (payload.settings && payload.settings.currency) {
        window.__STUDIO_CURRENCY = String(payload.settings.currency).toUpperCase();
    }
    if (payload.gateways && payload.gateways.currency) {
        window.__STUDIO_CURRENCY = String(payload.gateways.currency).toUpperCase();
    }
    if (payload.settings && typeof applyStudioPlatformMeta === 'function') {
        applyStudioPlatformMeta(payload.settings);
    }
    if (success) showToast(success, 'success');
    await loadAdmin();
    if (typeof loadPlatformEmailStudio === 'function') loadPlatformEmailStudio();
    if (typeof loadPaymentSettings === 'function') loadPaymentSettings();
    if (typeof loadContactMessages === 'function') loadContactMessages();
    return payload;
}

function setStatus(id, status, plan) {
    return adminPost({ kind: 'orgs', action: 'status', id, status, plan: plan || '' },
        status === 'active' ? 'Subscription activated for 12 months.' : `Institution ${status}.`);
}

function decideRequest(org, decision) {
    if (decision === 'decline' && !window.confirm(`Decline the ${planLabel(org.requestedPlan)} request from ${org.name}?`)) return null;
    return adminPost({ kind: 'platform', action: 'plan_decide', id: org.id, decision },
        decision === 'approve' ? `${org.name} is active on ${planLabel(org.requestedPlan)} for 12 months.` : 'Request declined.');
}

function setTerm(org, plan, term) {
    const labels = { year: 'A new 12-month term started.', extend: 'Term extended by 12 months.', trial: 'Free trial started.' };
    return adminPost({ kind: 'platform', action: 'org_term', id: org.id, plan, term }, labels[term] || 'Saved.');
}

async function openOrg(org) {
    // Open a blank tab synchronously in the click event so popup blockers never block it.
    const tab = window.open('about:blank', '_blank');
    if (tab) {
        try {
            tab.document.title = `Opening ${org.name || 'Institution'}…`;
            tab.document.body.innerHTML = '<div style="font-family:Urbanist,Epilogue,system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;color:#0f172a;background:#f6f8f7;"><div style="text-align:center;"><strong style="font-size:1.1rem;color:#028043;">Opening institution workspace…</strong><p style="margin:0.4rem 0 0;color:#64748b;font-size:0.9rem;">Preparing secure assistance session.</p></div></div>';
        } catch {
            /* ignore */
        }
    }
    try {
        const payload = await postLibrary({ kind: 'orgs', action: 'switch', id: org.id, newTab: true }, { announce: true });
        if (!payload || !payload.viewToken) {
            if (tab) tab.close();
            return;
        }
        const targetUrl = `dashboard?view_token=${encodeURIComponent(payload.viewToken)}&view_org=${encodeURIComponent(String(org.id))}`;
        if (tab && !tab.closed) {
            tab.location.href = targetUrl;
            try { tab.focus(); } catch { /* ignore */ }
        } else {
            window.open(targetUrl, '_blank', 'noopener');
        }
        showToast(`Opened ${org.name} in a new tab.`, 'success');
    } catch (err) {
        if (tab && !tab.closed) tab.close();
        throw err;
    }
}

function openAddUserForOrg(org) {
    if (!org) return;
    if (typeof closeStudioModal === 'function') closeStudioModal('adminOrgEditModal');
    paintAdminView('users', { scroll: false });
    const roleSel = document.getElementById('newUserRole');
    if (roleSel) {
        roleSel.value = Number(org.id) === 1 ? 'platform' : 'admin';
        roleSel.dispatchEvent(new Event('change'));
    }
    const orgSel = document.getElementById('newUserOrg');
    if (orgSel) {
        orgSel.value = String(org.id);
        orgSel.dispatchEvent(new Event('change'));
        if (typeof enhanceSelect === 'function') enhanceSelect(orgSel);
    }
    if (typeof enhanceSelect === 'function' && roleSel) enhanceSelect(roleSel);
    const title = document.getElementById('adminAddUserTitle');
    if (title) title.textContent = `Create account for ${org.name}`;
    if (typeof openStudioModal === 'function') openStudioModal('adminAddUserModal', '#newUserEmail');
}

function paintMetrics(board) {
    const summary = board.summary || {};
    const meta = document.getElementById('adminMeta');
    meta.innerHTML = '';
    meta.append(
        adminEl('span', 'dash-badge', `${summary.users || 0} ${Number(summary.users) === 1 ? 'user' : 'users'}`),
        adminEl('span', 'dash-badge', `${summary.googleUsers || 0} with Google sign-in`),
        adminEl('span', 'dash-badge', `${summary.signups30d || 0} new ${Number(summary.signups30d) === 1 ? 'institution' : 'institutions'} in 30 days`)
    );
    const metrics = document.getElementById('adminMetrics');
    metrics.innerHTML = '';
    adminStatIdx = 0;
    const sent = Number(summary.sentThisMonth || 0);
    const quota = Number(summary.quotaThisMonth || 0);
    metrics.append(
        adminMetric('Active institutions', summary.active || 0, `${summary.institutions || 0} total · ${summary.trialing || 0} on trial`, 'featured'),
        adminMetric('Yearly revenue', formatStudioMoney(summary.annualRevenueCents), 'Active paid plans, recorded terms', 'accent'),
        adminMetric('Mails this month', sent.toLocaleString(), quota ? `${Math.round((sent / quota) * 100)}% of all allowances` : 'Across every institution'),
        adminMetric('Open rate', `${summary.openRate || 0}%`, `${Number(summary.opened || 0).toLocaleString()} opened of ${Number(summary.tracked || 0).toLocaleString()} delivered`),
        adminMetric('Click rate', `${summary.clickRate || 0}%`, `${Number(summary.clicked || 0).toLocaleString()} clicked · ${Number(summary.replied || 0).toLocaleString()} replies`),
        adminMetric('Bounce rate', `${summary.bounceRate || 0}%`, `${Number(summary.bounced || 0).toLocaleString()} bounced · ${Number(summary.complaints || 0).toLocaleString()} complaints`),
        adminMetric('Contacts', Number(summary.contacts || 0).toLocaleString(), `${Number(summary.campaigns || 0).toLocaleString()} campaigns · ${Number(summary.delivered || 0).toLocaleString()} delivered`),
        adminMetric('Expired terms', summary.expired || 0, `${summary.suspended || 0} suspended · ${summary.trialing || 0} on trial`),
        adminMetric('Queue', Number(summary.queuePending || 0).toLocaleString(), `${Number(summary.failed || 0).toLocaleString()} failed · retry from Email monitoring`),
        adminMetric('Active users', summary.activeUsers30d || 0, `Signed in within 30 days, of ${summary.users || 0}`)
    );
    const health = board.health || {};
    const queue = board.queue || {};
    meta.append(
        adminEl('span', 'dash-badge' + (health.database === false ? ' is-danger' : ' is-ok'), health.database === false ? 'Database down' : 'Database ok'),
        adminEl('span', 'dash-badge' + (health.relay ? ' is-ok' : ' is-warn'), health.relay ? 'Relay ready' : 'Relay not set'),
        adminEl('span', 'dash-badge', `${Number(queue.pending || 0).toLocaleString()} queued`)
    );
}

function attentionItems(board) {
    const items = [];
    (board.organizations || []).forEach((org) => {
        if (Number(org.id) === 1) return;
        const left = daysUntil(org.subscriptionEnds);
        const state = orgState(org);
        const manage = ['Manage', () => openOrgEditor(org)];
        if (state === 'unassigned') {
            items.push({
                rank: 3, tone: 'info', org,
                title: `${org.name} signed up but has no plan`,
                detail: `${org.ownerEmail || 'No owner email'} · joined ${relativeDay(org.createdAt).toLowerCase()}`,
                actions: [['Start a free trial', () => setTerm(org, 'institution', 'trial'), true], manage]
            });
        } else if (state === 'pending') {
            items.push({
                rank: 2, tone: 'warn', org,
                title: `${org.name} is waiting for activation`,
                detail: `${planLabel(org.plan)} plan · ${org.ownerEmail || 'no owner email'}`,
                actions: [[`Activate ${planLabel(org.plan)}`, () => setStatus(org.id, 'active', org.plan), true], manage]
            });
        } else if (state === 'trialing' && left != null && left <= 5) {
            items.push({
                rank: 1, tone: 'warn', org,
                title: left > 0 ? `${org.name}'s trial ends in ${left} day${left === 1 ? '' : 's'}` : `${org.name}'s trial has ended`,
                detail: `${planLabel(org.plan)} trial · ${Number(org.sentThisMonth || 0).toLocaleString()} sends so far`,
                actions: [[`Activate ${planLabel(org.plan)}`, () => setTerm(org, org.plan, 'year'), true], manage]
            });
        } else if (state === 'active' && left != null && left <= 30) {
            items.push({
                rank: left <= 0 ? 0 : 2, tone: left <= 0 ? 'danger' : 'warn', org,
                title: left > 0 ? `${org.name}'s term ends in ${left} day${left === 1 ? '' : 's'}` : `${org.name}'s term has ended`,
                detail: `${planLabel(org.plan)} plan · ends ${formatStudioDate(org.subscriptionEnds)}`,
                actions: [['Extend 12 months', () => setTerm(org, org.plan, 'extend'), true], manage]
            });
        }
        if ((state === 'active' || state === 'trialing') && quotaPercent(org) >= 80) {
            items.push({
                rank: 2, tone: 'warn', org,
                title: `${org.name} has used ${quotaPercent(org)}% of this month's sends`,
                detail: `${Number(org.sentThisMonth || 0).toLocaleString()} of ${Number(org.monthlyQuota || 0).toLocaleString()} on ${planLabel(org.plan)}`,
                actions: [['Change plan', () => openOrgEditor(org), true]]
            });
        }
        if (state !== 'suspended' && !org.lastLoginAt && Date.now() - Number(org.createdAt || 0) > 3 * ADMIN_DAY) {
            items.push({
                rank: 4, tone: 'info', org,
                title: `Nobody at ${org.name} has signed in yet`,
                detail: `${org.ownerEmail || 'No owner email'} · created ${relativeDay(org.createdAt).toLowerCase()}`,
                actions: [manage]
            });
        }
    });
    return items.sort((a, b) => a.rank - b.rank);
}

function paintAttention(board) {
    const host = document.getElementById('adminAttention');
    host.innerHTML = '';
    const items = attentionItems(board);
    document.getElementById('adminAttentionCount').textContent = items.length ? `${items.length} item${items.length === 1 ? '' : 's'}` : 'All clear';
    if (!items.length) {
        const empty = adminEl('div', 'attention-empty');
        empty.append(adminEl('strong', '', 'Everything is in order.'), adminEl('span', '', 'Trials ending, terms expiring, and institutions near their send limit appear here.'));
        host.appendChild(empty);
        return;
    }
    items.forEach((item) => {
        const row = adminEl('div', `attention-row attention--${item.tone}`);
        row.appendChild(adminEl('span', 'attention-dot'));
        const text = adminEl('div', 'attention-text');
        text.append(adminEl('strong', '', item.title), adminEl('span', '', item.detail));
        const actions = adminEl('div', 'attention-actions');
        item.actions.forEach(([label, run, primary]) => {
            actions.appendChild(adminButton(label, primary ? 'btn-primary btn-small' : 'btn-secondary btn-small', () => {
                Promise.resolve(run()).catch((err) => showToast(err.message, 'error'));
            }));
        });
        row.append(text, actions);
        host.appendChild(row);
    });
}

function shortMonth(key) {
    const [year, month] = String(key).split('-').map(Number);
    return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString(undefined, { month: 'short', timeZone: 'UTC' });
}

function paintGrowth(board) {
    const host = document.getElementById('adminGrowth');
    host.innerHTML = '';
    const series = board.growth || [];
    const top = Math.max(1, ...series.map((m) => Number(m.delivered || 0)));
    series.forEach((m) => {
        const col = adminEl('div', 'growth-col');
        col.title = `${shortMonth(m.month)}: ${Number(m.delivered || 0).toLocaleString()} delivered in ${m.campaigns || 0} campaigns, ${m.signups || 0} new institutions`;
        const value = adminEl('span', 'growth-value', Number(m.delivered || 0).toLocaleString());
        const bar = adminEl('div', 'growth-bar');
        const fill = adminEl('span');
        fill.style.height = `${Math.max(2, Math.round((Number(m.delivered || 0) / top) * 100))}%`;
        bar.appendChild(fill);
        const orgs = adminEl('span', 'growth-orgs' + (m.signups ? ' has-signups' : ''), m.signups ? `+${m.signups}` : '0');
        col.append(value, bar, orgs, adminEl('span', 'growth-month', shortMonth(m.month)));
        host.appendChild(col);
    });
}

function paintMix(board) {
    const mix = board.planMix || {};
    const host = document.getElementById('adminMix');
    host.innerHTML = '';
    const total = Object.values(mix).reduce((sum, n) => sum + Number(n || 0), 0);
    document.getElementById('adminMixTotal').textContent = `${total} institution${total === 1 ? '' : 's'}`;
    Object.keys(ADMIN_PLAN_LABELS).forEach((key) => {
        const count = Number(mix[key] || 0);
        const row = adminEl('div', `plan-mix-row plan-mix--${key}`);
        const label = adminEl('div', 'plan-mix-label');
        label.append(adminEl('span', '', ADMIN_PLAN_LABELS[key]), adminEl('strong', '', String(count)));
        const bar = adminEl('div', 'plan-mix-bar');
        const fill = adminEl('span');
        fill.style.width = total ? `${Math.round((count / total) * 100)}%` : '0%';
        bar.appendChild(fill);
        row.append(label, bar);
        host.appendChild(row);
    });
}

function statusPill(org) {
    const state = orgState(org);
    return adminEl('span', `status-pill status-${state}`, ADMIN_STATUS_LABELS[state] || state);
}

function orgRowLink(org, sideNodes) {
    const row = adminEl('div', 'signup-row is-clickable');
    row.tabIndex = 0;
    row.setAttribute('role', 'button');
    row.setAttribute('aria-label', `Manage ${org.name}`);
    row.appendChild(adminEl('span', 'activity-avatar', (org.name || '?').charAt(0).toUpperCase()));
    const text = adminEl('div', 'signup-text');
    text.append(adminEl('strong', '', org.name), adminEl('span', '', org.ownerEmail || org.country || 'No owner email'));
    row.appendChild(text);
    const side = adminEl('div', 'signup-side');
    side.append(...sideNodes);
    row.appendChild(side);
    const open = () => openOrgEditor(org);
    row.addEventListener('click', open);
    row.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            open();
        }
    });
    return row;
}

function paintSignups(board) {
    const host = document.getElementById('adminSignups');
    host.innerHTML = '';
    const list = board.recentSignups || [];
    if (!list.length) {
        host.appendChild(adminEl('p', 'field-hint', 'New institutions show up here when they create an account.'));
        return;
    }
    list.forEach((org) => host.appendChild(orgRowLink(org, [statusPill(org), adminEl('span', '', relativeDay(org.createdAt))])));
}

function paintTopSenders(board) {
    const host = document.getElementById('adminTop');
    host.innerHTML = '';
    const list = (board.organizations || [])
        .filter((org) => Number(org.sentThisMonth || 0) > 0)
        .sort((a, b) => Number(b.sentThisMonth || 0) - Number(a.sentThisMonth || 0))
        .slice(0, 5);
    if (!list.length) {
        host.appendChild(adminEl('p', 'field-hint', 'No institution has sent mail this month yet. The busiest senders appear here with how much of their allowance they have used.'));
        return;
    }
    list.forEach((org) => {
        const percent = quotaPercent(org);
        const track = adminEl('div', 'quota-track quota-track--slim' + (percent >= 90 ? ' is-high' : ''));
        const fill = adminEl('span', 'quota-fill');
        fill.style.width = `${percent}%`;
        track.appendChild(fill);
        host.appendChild(orgRowLink(org, [adminEl('strong', '', Number(org.sentThisMonth || 0).toLocaleString()), track]));
    });
}

function planPicker(org) {
    const select = adminEl('select', 'modern-input admin-plan-pick');
    select.setAttribute('aria-label', `Plan for ${org.name}`);
    ['starter', 'institution', 'campus', 'global'].forEach((id) => {
        const option = adminEl('option', '', ADMIN_PLAN_LABELS[id]);
        option.value = id;
        if (id === org.plan || (org.plan === 'unassigned' && id === 'institution')) option.selected = true;
        select.appendChild(option);
    });
    return select;
}

function tenantMatches(org) {
    const filter = adminState.filter;
    if (filter === 'expired' && !org.expired) return false;
    if (filter !== 'all' && filter !== 'expired' && orgState(org) !== filter) return false;
    const query = adminState.query.toLowerCase();
    return !query || `${org.name} ${org.ownerEmail || ''} ${org.country || ''}`.toLowerCase().includes(query);
}

function syncBulkDelete(selectId, buttonId, visibleIds, selected) {
    const picked = visibleIds.filter((id) => selected.has(id));
    const all = document.getElementById(selectId);
    const button = document.getElementById(buttonId);
    if (all) {
        all.checked = visibleIds.length > 0 && picked.length === visibleIds.length;
        all.indeterminate = picked.length > 0 && picked.length < visibleIds.length;
        all.disabled = visibleIds.length === 0;
    }
    if (button) {
        button.disabled = picked.length === 0;
        button.textContent = picked.length ? `Delete ${picked.length}` : 'Delete';
    }
}

function logCheck(label, checked, onChange) {
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.className = 'notice-check';
    box.checked = checked;
    box.setAttribute('aria-label', label);
    box.addEventListener('change', () => onChange(box.checked));
    return box;
}

function rowCheck(label, checked, onChange) {
    const cell = adminEl('td', 'row-check');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = checked;
    box.setAttribute('aria-label', label);
    box.addEventListener('change', () => onChange(box.checked));
    cell.appendChild(box);
    return cell;
}

async function deleteOrgs(ids) {
    const clean = [...new Set(ids.map(Number))].filter((id) => id > 1);
    if (!clean.length) return;
    const names = clean.map((id) => (orgsById().get(id) || {}).name).filter(Boolean);
    const label = clean.length === 1 ? (names[0] || 'this institution') : `${clean.length} institutions`;
    if (!window.confirm(`Permanently delete ${label}? Users, contacts, and campaigns are removed. This cannot be undone.`)) return;
    const payload = await adminPost(
        { kind: 'platform', action: 'org_delete_many', item: { ids: clean } },
        clean.length === 1 ? `${names[0] || 'Institution'} deleted.` : `${clean.length} institutions deleted.`
    );
    if (!payload) return;
    clean.forEach((id) => adminState.orgSelected.delete(id));
    if (clean.includes(adminState.editingId)) closeOrgEditor();
    if (payload.warning) showToast(payload.warning, 'info');
}

async function deleteUsers(ids) {
    const clean = [...new Set(ids.map(Number))].filter((id) => id > 0);
    if (!clean.length) return;
    const people = clean.map((id) => (adminState.users || []).find((user) => Number(user.id) === id)).filter(Boolean);
    const label = people.length === 1 ? people[0].email : `${clean.length} users`;
    if (!window.confirm(`Delete ${label}? This cannot be undone.`)) return;
    const payload = await adminPost(
        { kind: 'platform', action: 'user_delete_many', item: { ids: clean } },
        clean.length === 1 ? `${people[0] ? people[0].email : 'User'} deleted.` : `${clean.length} users deleted.`
    );
    if (!payload) return;
    clean.forEach((id) => adminState.userSelected.delete(id));
    if (payload.warning) showToast(payload.warning, 'info');
}

function paintTenants() {
    const board = adminState.board || {};
    const body = document.getElementById('adminOrgs');
    body.innerHTML = '';
    const all = board.organizations || [];
    const known = new Set(all.map((org) => Number(org.id)));
    Array.from(adminState.orgSelected).forEach((id) => {
        if (!known.has(id)) adminState.orgSelected.delete(id);
    });
    const orgs = all.filter(tenantMatches);
    document.getElementById('adminCount').textContent = orgs.length === all.length ? `${all.length} total` : `${orgs.length} of ${all.length}`;
    const deletable = orgs.filter((org) => Number(org.id) !== 1).map((org) => Number(org.id));
    syncBulkDelete('adminOrgSelect', 'adminDeleteOrgs', deletable, adminState.orgSelected);
    if (!orgs.length) {
        const row = adminEl('tr');
        const cell = adminEl('td', 'admin-empty', !all.length
            ? 'No institutions yet.'
            : (adminState.query ? 'No institution matches that search.' : 'No institution matches this filter.'));
        cell.colSpan = 7;
        row.appendChild(cell);
        body.appendChild(row);
        return;
    }
    orgs.forEach((org) => {
        const row = adminEl('tr');
        const id = Number(org.id);
        const pick = id === 1
            ? adminEl('td', 'row-check')
            : rowCheck(`Select ${org.name}`, adminState.orgSelected.has(id), (on) => {
                if (on) adminState.orgSelected.add(id);
                else adminState.orgSelected.delete(id);
                syncBulkDelete('adminOrgSelect', 'adminDeleteOrgs', deletable, adminState.orgSelected);
            });
        const name = adminEl('td', 'cell-org');
        const nameBox = adminEl('div', 'admin-org');
        nameBox.append(adminEl('strong', '', org.name), adminEl('span', '', org.ownerEmail || org.country || '—'));
        if (Number(org.id) === 1) nameBox.appendChild(adminEl('em', 'admin-user-org', 'Platform workspace'));
        name.appendChild(nameBox);

        const plan = adminEl('td');
        const planBox = adminEl('div', 'admin-org');
        const left = daysUntil(org.subscriptionEnds);
        let term = org.plan === 'unassigned' ? 'No term yet' : 'Open term';
        if (org.subscriptionEnds) {
            term = org.status === 'trialing'
                ? (left > 0 ? `Trial · ${left} day${left === 1 ? '' : 's'} left` : 'Trial ended')
                : `${left > 0 ? 'Renews' : 'Ended'} ${formatStudioDate(org.subscriptionEnds)}`;
        }
        planBox.append(adminEl('strong', 'cell-nowrap', planLabel(org.plan)), adminEl('span', 'cell-nowrap', term));
        plan.appendChild(planBox);

        const status = adminEl('td');
        status.appendChild(statusPill(org));

        const sends = adminEl('td', 'admin-sends');
        const sent = Number(org.sentThisMonth || 0);
        const quota = Number(org.monthlyQuota || 0);
        const percent = quotaPercent(org);
        sends.appendChild(adminEl('span', '', quota ? `${sent.toLocaleString()} / ${quota.toLocaleString()}` : String(sent)));
        const track = adminEl('div', 'quota-track quota-track--slim' + (percent >= 90 ? ' is-high' : ''));
        const fill = adminEl('span', 'quota-fill');
        fill.style.width = `${percent}%`;
        track.appendChild(fill);
        sends.appendChild(track);

        const activity = adminEl('td');
        const activityBox = adminEl('div', 'admin-users');
        const userCount = Number(org.users || 0);
        activityBox.append(
            adminEl('span', 'cell-nowrap', `${userCount} user${userCount === 1 ? '' : 's'} · ${relativeDay(org.lastLoginAt)}`),
            adminEl('em', 'cell-nowrap', `${Number(org.contacts || 0).toLocaleString()} contacts · ${Number(org.delivered || 0).toLocaleString()} sent`),
            adminEl('em', '', `${org.openRate || 0}% opened · ${org.clickRate || 0}% clicked · ${Number(org.replied || 0).toLocaleString()} replies`)
        );
        activity.appendChild(activityBox);

        const cell = adminEl('td', 'cell-actions');
        const actions = adminEl('div', 'admin-actions sp-org-actions');
        cell.appendChild(actions);
        const open = adminButton('Open ↗', 'btn-secondary btn-small sp-act-open', () => openOrg(org).catch((err) => showToast(err.message, 'error')));
        open.title = 'Open this institution’s dashboard in a new tab for assistance.';
        const manage = adminButton('Manage', 'btn-secondary btn-small', () => openOrgEditor(org));
        const addAcct = adminButton('+ Account', 'btn-secondary btn-small sp-act-acct', () => openAddUserForOrg(org));
        addAcct.title = `Create a new user or testing account inside ${org.name}`;
        actions.append(open, manage, addAcct);
        if (org.status === 'pending' || org.status === 'suspended' || org.status === 'cancelled' || org.plan === 'unassigned') {
            actions.appendChild(adminButton('Activate', 'btn-primary btn-small', () => {
                setStatus(org.id, 'active', org.plan === 'unassigned' ? 'institution' : org.plan).catch((err) => showToast(err.message, 'error'));
            }));
        } else if (Number(org.id) !== 1 && org.status !== 'suspended') {
            actions.appendChild(adminButton('Suspend', 'btn-secondary btn-small is-danger', () => {
                if (!window.confirm(`Suspend ${org.name}? Its users will be signed out and cannot send.`)) return;
                setStatus(org.id, 'suspended').catch((err) => showToast(err.message, 'error'));
            }));
        }
        if (id !== 1) {
            const delBtn = adminButton('', 'btn-secondary btn-small is-danger sp-act-icon', () => deleteOrgs([id]));
            delBtn.setAttribute('aria-label', `Delete ${org.name}`);
            delBtn.title = `Delete ${org.name}`;
            delBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>';
            actions.appendChild(delBtn);
        }
        row.append(pick, name, plan, status, sends, activity, cell);
        body.appendChild(row);
        enhanceAllSelects(row);
    });
}

function payVia(item) {
    const name = item.provider === 'stripe' ? 'Stripe' : item.provider === 'paystack' ? 'Paystack' : '';
    if (!name) return '';
    return item.reference ? `${name} · ${item.reference}` : name;
}

function payAmount(cents, currency) {
    const money = formatStudioMoney(cents);
    return !currency || currency === 'USD' ? money : `${currency} ${money.replace('$', '')}`;
}

function paintPayments(board) {
    const payments = (board && board.payments) || {};
    const status = document.getElementById('adminPayStatus');
    const list = document.getElementById('adminCheckouts');
    if (!status || !list) return;
    status.innerHTML = '';
    const lines = adminEl('div', 'admin-pay-status');
    lines.append(
        adminEl('span', payments.paystack ? 'is-on' : '', `Paystack ${payments.paystack ? 'connected' : 'not connected'}`),
        adminEl('span', payments.stripe ? 'is-on' : '', `Stripe ${payments.stripe ? 'connected' : 'not connected'}`),
        adminEl('span', '', `Currency ${payments.currency || 'USD'}`)
    );
    const keys = document.createElement('a');
    keys.className = 'btn-secondary btn-small';
    keys.href = 'admin#settings/integrations';
    keys.textContent = 'Payment keys';
    status.append(lines, keys);
    list.innerHTML = '';
    const rows = payments.checkouts || [];
    if (!rows.length) {
        list.appendChild(adminEl('p', 'field-hint', 'Checkout attempts appear here when an institution pays with Paystack or Stripe.'));
        return;
    }
    rows.forEach((item) => {
        const card = adminEl('article', 'sub-record');
        const head = adminEl('div', 'sub-record-head');
        const provider = item.provider === 'stripe' ? 'Stripe' : 'Paystack';
        head.append(
            adminEl('strong', '', item.name || 'Institution'),
            adminEl('span', '', payAmount(item.amountCents, item.currency)),
            adminEl('span', '', item.status === 'paid' ? 'Paid' : item.status === 'failed' ? 'Failed' : 'Pending')
        );
        card.append(
            head,
            adminEl('p', '', `${provider} · ${planLabel(item.plan)} · ${item.reference || 'no reference'}`)
        );
        list.appendChild(card);
    });
}

function paintRecords(board) {
    const subs = document.getElementById('adminSubs');
    subs.innerHTML = '';
    const records = (board.subscriptions || []).filter((item) => Number(item.id) > 0);
    const visible = records.map((item) => Number(item.id));
    Array.from(adminState.subSelected).forEach((id) => {
        if (!visible.includes(id)) adminState.subSelected.delete(id);
    });
    syncBulkDelete('adminSubSelect', 'adminDeleteSubs', visible, adminState.subSelected);
    if (!records.length) {
        subs.appendChild(adminEl('p', 'field-hint', 'Subscription records appear here as institutions subscribe or get activated.'));
        return;
    }
    records.forEach((item) => {
        const id = Number(item.id);
        const card = adminEl('article', 'sub-record');
        const head = adminEl('div', 'sub-record-head');
        head.append(
            logCheck(`Select ${item.name || 'billing record'}`, adminState.subSelected.has(id), (on) => {
                if (on) adminState.subSelected.add(id);
                else adminState.subSelected.delete(id);
                syncBulkDelete('adminSubSelect', 'adminDeleteSubs', visible, adminState.subSelected);
            }),
            adminEl('strong', '', item.name || 'Institution'),
            adminEl('span', '', item.status === 'trialing' ? 'Free' : formatStudioMoney(item.amountCents))
        );
        card.append(
            head,
            adminEl('p', '', [planLabel(item.plan), ADMIN_STATUS_LABELS[item.status] || item.status, payVia(item), item.note].filter(Boolean).join(' · ')),
            adminButton('Delete', 'btn-secondary btn-small is-danger', () => deleteSubscriptions([id]))
        );
        subs.appendChild(card);
    });
}

async function deleteSubscriptions(ids) {
    const clean = [...new Set(ids.map(Number))].filter((id) => id > 0);
    if (!clean.length) return;
    const label = clean.length === 1 ? 'this billing record' : `${clean.length} billing records`;
    if (!window.confirm(`Delete ${label}? The institution's current plan stays as it is.`)) return;
    clean.forEach((id) => adminState.subSelected.delete(id));
    const payload = await adminPost(
        { kind: 'platform', action: 'subscription_delete', item: { ids: clean } },
        clean.length === 1 ? 'Billing record deleted.' : `${clean.length} billing records deleted.`
    );
    if (payload && payload.warning) showToast(payload.warning, 'error');
}

function visibleAuditIds() {
    const events = ((adminState.board || {}).audit || []);
    const query = adminState.auditQuery.toLowerCase();
    return events
        .filter((item) => !query || `${item.action} ${item.detail} ${item.email} ${item.organization}`.toLowerCase().includes(query))
        .map((item) => Number(item.id))
        .filter((id) => id > 0);
}

function paintAudit() {
    const audit = document.getElementById('adminAudit');
    audit.innerHTML = '';
    const events = ((adminState.board || {}).audit || []);
    const query = adminState.auditQuery.toLowerCase();
    const list = events.filter((item) => !query || `${item.action} ${item.detail} ${item.email} ${item.organization}`.toLowerCase().includes(query));
    const visible = list.map((item) => Number(item.id)).filter((id) => id > 0);
    const known = new Set((events || []).map((item) => Number(item.id)));
    Array.from(adminState.auditSelected).forEach((id) => {
        if (!known.has(id)) adminState.auditSelected.delete(id);
    });
    syncBulkDelete('adminAuditSelect', 'adminDeleteAudit', visible, adminState.auditSelected);
    document.getElementById('adminAuditCount').textContent = list.length === events.length ? `Latest ${events.length}` : `${list.length} of ${events.length}`;
    if (!list.length) {
        audit.appendChild(adminEl('p', 'field-hint', events.length ? 'No event matches that filter.' : 'Access events appear here after the next sign-in.'));
        return;
    }
    list.forEach((item) => {
        const id = Number(item.id);
        const row = adminEl('div', 'access-row');
        const copy = adminEl('div');
        const detail = [item.detail, item.email, item.organization].filter(Boolean).filter((v, i, all) => all.indexOf(v) === i).join(' · ');
        copy.append(adminEl('strong', '', item.action || 'event'), adminEl('span', '', detail));
        const actions = adminEl('div', 'pulse-actions');
        actions.append(
            adminEl('span', 'access-when', formatStudioDate(item.at)),
            adminButton('Delete', 'btn-secondary btn-small is-danger', () => deleteAudit([id]))
        );
        if (id > 0) {
            row.append(logCheck(`Select ${item.action || 'audit entry'}`, adminState.auditSelected.has(id), (on) => {
                if (on) adminState.auditSelected.add(id);
                else adminState.auditSelected.delete(id);
                syncBulkDelete('adminAuditSelect', 'adminDeleteAudit', visible, adminState.auditSelected);
            }));
        }
        row.append(copy, actions);
        audit.appendChild(row);
    });
}

async function deleteAudit(ids) {
    const clean = [...new Set(ids.map(Number))].filter((id) => id > 0);
    if (!clean.length) return;
    const label = clean.length === 1 ? 'this audit entry' : `${clean.length} audit entries`;
    if (!window.confirm(`Delete ${label}? This cannot be undone.`)) return;
    clean.forEach((id) => adminState.auditSelected.delete(id));
    const payload = await adminPost(
        { kind: 'platform', action: 'audit_delete', item: { ids: clean } },
        clean.length === 1 ? 'Audit entry deleted.' : `${clean.length} audit entries deleted.`
    );
    if (payload && payload.warning) showToast(payload.warning, 'error');
}

function paintGoogle(board) {
    const google = board.google || {};
    const input = document.getElementById('googleClientId');
    const systemDefault = document.getElementById('googleDefaultId');
    const origin = document.getElementById('googleOrigin');
    const origins = document.getElementById('googleOrigins');
    const status = document.getElementById('googleStatus');
    const issues = document.getElementById('googleIssues');
    if (origin) origin.value = window.location.origin;
    if (systemDefault) systemDefault.value = google.defaultClientId || '';
    if (input && document.activeElement !== input) input.value = google.savedClientId || '';
    if (origins && document.activeElement !== origins) {
        const savedOrigins = Array.isArray(google.savedOrigins) ? google.savedOrigins : [];
        origins.value = savedOrigins.join('\n');
    }
    if (status) {
        status.innerHTML = '';
        const sourceLabel = google.source === 'settings' ? 'Admin settings' : (google.source === 'system' ? 'System default' : 'Missing');
        const chips = [
            ['Client ID', sourceLabel, Boolean(google.clientId)],
            ['Sign-up', google.enabled === false ? 'Off' : 'Allowed', google.enabled !== false],
            ['Google', google.reach ? (google.reach.ok ? 'Reachable' : 'Unreachable') : 'Not checked', Boolean(google.reach && google.reach.ok)]
        ];
        chips.forEach(([label, value, on]) => {
            const chip = adminEl('span', on ? 'is-on' : '', `${label}: ${value}`);
            status.appendChild(chip);
        });
    }
    if (issues) {
        issues.innerHTML = '';
        (google.issues || []).forEach((item) => {
            const line = document.createElement('li');
            line.textContent = item;
            issues.appendChild(line);
        });
    }
    const state = document.getElementById('googleState');
    if (!state) return;
    const fault = google.fault;
    if (fault && fault.message) {
        const when = fault.at ? new Date(Number(fault.at)).toLocaleString() : '';
        state.textContent = fault.message + (when ? ' Last seen ' + when + '.' : '');
        return;
    }
    if (google.ready) {
        const when = google.lastOk ? ' Last success ' + new Date(Number(google.lastOk)).toLocaleString() + '.' : '';
        const where = google.source === 'settings' ? 'the client ID saved in admin settings' : 'the system default in google.config.php';
        state.textContent = 'Google sign-in is using ' + where + '.' + when;
        return;
    }
    state.textContent = 'Add the client ID in google.config.php, or paste it here and save. Allow Google sign-in must also stay on.';
}

function paintNotice(board) {
    const notice = board.notice;
    const live = document.getElementById('adminNoticeLive');
    live.innerHTML = '';
    const tone = notice && notice.tone === 'warn' ? 'is-warn' : 'is-info';
    live.className = 'dash-banner' + (notice ? ` ${tone}` : ' hidden');
    if (notice) {
        const text = adminEl('p');
        text.append(adminEl('strong', '', 'Live announcement: '), notice.message);
        live.appendChild(text);
    }
    const field = document.getElementById('noticeMessage');
    const toneField = document.getElementById('noticeTone');
    if (document.activeElement !== field) field.value = notice ? notice.message : '';
    toneField.value = notice ? notice.tone : 'info';
    refreshSelect(toneField);
    document.getElementById('noticeClear').disabled = !notice;
}

function paintUserOrgPicker() {
    const select = document.getElementById('newUserOrg');
    const current = select.value;
    select.innerHTML = '';
    ((adminState.board || {}).organizations || []).forEach((org) => {
        const option = adminEl('option', '', org.name);
        option.value = org.id;
        select.appendChild(option);
    });
    if (current) select.value = current;
    syncUserRole();
    paintNotifyPickers();
}

function paintNotifyPickers() {
    const orgSelect = document.getElementById('notifyOrg');
    const userSelect = document.getElementById('notifyUser');
    if (orgSelect) {
        const current = orgSelect.value;
        orgSelect.innerHTML = '';
        orgSelect.appendChild(new Option('Choose an institution', '0'));
        ((adminState.board || {}).organizations || []).forEach((org) => {
            if (Number(org.id) === 1) return;
            orgSelect.appendChild(new Option(org.name, String(org.id)));
        });
        if (current) orgSelect.value = current;
        if (typeof refreshSelect === 'function') refreshSelect(orgSelect);
    }
    if (userSelect) {
        const current = userSelect.value;
        userSelect.innerHTML = '';
        userSelect.appendChild(new Option('Choose a user', '0'));
        (adminState.users || [])
            .filter((user) => !user.self && user.role !== 'platform' && user.status !== 'disabled')
            .forEach((user) => {
                const label = `${user.name || user.email} · ${user.email}${user.organization ? ` (${user.organization})` : ''}`;
                userSelect.appendChild(new Option(label, String(user.id)));
            });
        if (current) userSelect.value = current;
        if (typeof refreshSelect === 'function') refreshSelect(userSelect);
    }
}

function syncNotifyAudience() {
    const audience = (document.getElementById('notifyAudience') || {}).value || 'all';
    const orgWrap = document.getElementById('notifyOrgWrap');
    const userWrap = document.getElementById('notifyUserWrap');
    if (orgWrap) orgWrap.hidden = audience !== 'org';
    if (userWrap) userWrap.hidden = audience !== 'user';
}

function syncUserRole() {
    const role = document.getElementById('newUserRole').value;
    const select = document.getElementById('newUserOrg');
    if (role === 'platform') select.value = '1';
    select.disabled = role === 'platform';
    refreshSelect(select);
}

function activityData() {
    return (adminState.board && adminState.board.activity) || { areas: [], watch: [], feed: [], orgs: [] };
}

function paintCount(node, value) {
    const target = Number(value) || 0;
    node.textContent = target.toLocaleString();
    node.classList.add('is-counted');
}

function pulseCard(area) {
    const tone = String(area.group || 'operate').toLowerCase().replace(/\s+/g, '-');
    const card = adminEl('article', `pulse-card pulse-card--${tone}`);
    const value = adminEl('b', '', '0');
    card.append(value, adminEl('span', '', area.label || ''), adminEl('small', '', area.hint || ''));
    paintCount(value, area.count);
    return card;
}

function paintPulsePreview() {
    const host = document.getElementById('adminPulsePreviewGrid');
    if (!host) return;
    const areas = [...(activityData().areas || [])].sort((a, b) => Number(b.count || 0) - Number(a.count || 0));
    const live = areas.filter((area) => Number(area.count) > 0);
    const picked = live.concat(areas.filter((area) => Number(area.count) <= 0)).slice(0, 8);
    host.innerHTML = '';
    picked.forEach((area) => host.appendChild(pulseCard(area)));
    if (!host.children.length) {
        host.appendChild(adminEl('p', 'field-hint', 'Activity appears here as institutions use programs, channels, payments, and signals.'));
    }
}

function paintPulseGroups() {
    const host = document.getElementById('adminPulseGroups');
    if (!host) return;
    host.innerHTML = '';
    const groups = [];
    (activityData().areas || []).forEach((area) => {
        let group = groups.find((item) => item.name === area.group);
        if (!group) {
            group = { name: area.group || 'Platform', items: [] };
            groups.push(group);
        }
        group.items.push(area);
    });
    groups.forEach((group) => {
        const section = adminEl('section', 'glass-card dash-panel pulse-group');
        const head = adminEl('div', 'dash-panel-head');
        head.appendChild(adminEl('h2', '', group.name));
        const grid = adminEl('div', 'pulse-grid');
        group.items.forEach((area) => grid.appendChild(pulseCard(area)));
        section.append(head, grid);
        host.appendChild(section);
    });
}

function activityRef(item) {
    if (!item || !item.source || item.rowId == null || item.rowId === '') return '';
    return `${item.source}:${item.rowId}`;
}

function activityRow(item, withOpen, selected, onToggle) {
    const row = adminEl('article', 'activity-item');
    const ref = activityRef(item);
    const copy = adminEl('div', 'activity-copy');
    copy.append(
        adminEl('strong', '', item.title || item.area || 'Update'),
        adminEl('p', '', [item.org, item.detail].filter(Boolean).join(' · '))
    );
    copy.prepend(adminEl('span', 'activity-pill', item.area || 'Update'));
    if (ref) {
        row.classList.add('has-check');
        row.appendChild(logCheck(`Select ${item.title || item.area || 'record'}`, selected.has(ref), onToggle));
    }
    row.appendChild(copy);
    const actions = adminEl('div', 'pulse-actions');
    if (withOpen) {
        const org = orgsById().get(Number(item.orgId));
        if (org) actions.appendChild(adminButton('Open', 'btn-secondary btn-small', () => openOrg(org)));
    }
    actions.appendChild(adminEl('time', 'activity-when', relativeDay(item.at)));
    if (ref) actions.appendChild(adminButton('Delete', 'btn-secondary btn-small is-danger', () => deleteActivity([ref])));
    row.appendChild(actions);
    return row;
}

async function deleteActivity(refs) {
    const clean = [...new Set(refs)].filter(Boolean);
    if (!clean.length) return;
    const label = clean.length === 1 ? 'this record' : `${clean.length} records`;
    if (!window.confirm(`Delete ${label}? Mail campaigns move to Trash. Other records are removed.`)) return;
    clean.forEach((ref) => {
        adminState.feedSelected.delete(ref);
        adminState.watchSelected.delete(ref);
    });
    const payload = await adminPost(
        { kind: 'platform', action: 'activity_delete', item: { refs: clean } },
        clean.length === 1 ? 'Record deleted.' : `${clean.length} records deleted.`
    );
    if (payload && payload.warning) showToast(payload.warning, 'error');
}

function paintWatch() {
    const host = document.getElementById('adminWatch');
    const count = document.getElementById('adminWatchCount');
    if (!host) return;
    const items = activityData().watch || [];
    const refs = items.map(activityRef).filter(Boolean);
    const known = new Set([...(activityData().feed || []).map(activityRef), ...refs]);
    Array.from(adminState.watchSelected).forEach((ref) => {
        if (!known.has(ref)) adminState.watchSelected.delete(ref);
    });
    syncBulkDelete('adminWatchSelect', 'adminDeleteWatch', refs, adminState.watchSelected);
    if (count) count.textContent = items.length ? `${items.length} waiting` : 'Clear';
    host.innerHTML = '';
    if (!items.length) {
        host.appendChild(adminEl('p', 'field-hint', 'Nothing is waiting. Open signals, approvals, invoices, and field submissions show up here.'));
        return;
    }
    items.forEach((item) => host.appendChild(activityRow(item, true, adminState.watchSelected, (on) => {
        const ref = activityRef(item);
        if (!ref) return;
        if (on) adminState.watchSelected.add(ref);
        else adminState.watchSelected.delete(ref);
        syncBulkDelete('adminWatchSelect', 'adminDeleteWatch', refs, adminState.watchSelected);
    })));
}

function paintFeedFilters() {
    const host = document.getElementById('adminFeedFilters');
    if (!host) return;
    const areas = ['all', ...new Set((activityData().feed || []).map((item) => item.area).filter(Boolean))];
    host.innerHTML = '';
    areas.forEach((area) => {
        const button = adminEl('button', adminState.feedArea === area ? 'is-on' : '', area === 'all' ? 'All' : area);
        button.type = 'button';
        button.dataset.feed = area;
        host.appendChild(button);
    });
}

function paintFeed() {
    const host = document.getElementById('adminFeed');
    if (!host) return;
    const area = adminState.feedArea || 'all';
    const items = (activityData().feed || []).filter((item) => area === 'all' || item.area === area);
    const refs = items.map(activityRef).filter(Boolean);
    const known = new Set((activityData().feed || []).map(activityRef));
    Array.from(adminState.feedSelected).forEach((ref) => {
        if (!known.has(ref)) adminState.feedSelected.delete(ref);
    });
    syncBulkDelete('adminFeedSelect', 'adminDeleteFeed', refs, adminState.feedSelected);
    host.innerHTML = '';
    if (!items.length) {
        host.appendChild(adminEl('p', 'field-hint', area === 'all' ? 'No moves yet. Campaigns, programs, messages, and payments land here.' : 'Nothing in this view yet.'));
        return;
    }
    items.forEach((item) => host.appendChild(activityRow(item, false, adminState.feedSelected, (on) => {
        const ref = activityRef(item);
        if (!ref) return;
        if (on) adminState.feedSelected.add(ref);
        else adminState.feedSelected.delete(ref);
        syncBulkDelete('adminFeedSelect', 'adminDeleteFeed', refs, adminState.feedSelected);
    })));
}

function paintPulseOrgs() {
    const body = document.getElementById('adminPulseOrgs');
    const count = document.getElementById('adminPulseCount');
    if (!body) return;
    const query = (adminState.pulseQuery || '').trim().toLowerCase();
    const orgs = (activityData().orgs || []).filter((org) => !query || String(org.name || '').toLowerCase().includes(query));
    if (count) count.textContent = `${orgs.length} ${orgs.length === 1 ? 'institution' : 'institutions'}`;
    body.innerHTML = '';
    if (!orgs.length) {
        const row = document.createElement('tr');
        const cell = adminEl('td', '', query ? 'No institutions match.' : 'No institutions yet.');
        cell.colSpan = 10;
        row.appendChild(cell);
        body.appendChild(row);
        return;
    }
    orgs.forEach((org) => {
        const row = document.createElement('tr');
        ['name', 'programs', 'registrations', 'flows', 'messages', 'members', 'signals', 'invoices', 'deals'].forEach((key) => {
            row.appendChild(adminEl('td', '', key === 'name' ? org.name : Number(org[key] || 0).toLocaleString()));
        });
        const actions = document.createElement('td');
        actions.className = 'pulse-actions';
        const full = orgsById().get(Number(org.id));
        if (full) {
            actions.append(
                adminButton('Open', 'btn-secondary btn-small', () => openOrg(full)),
                adminButton('Manage', 'btn-ghost btn-small', () => openOrgEditor(full))
            );
        }
        row.appendChild(actions);
        body.appendChild(row);
    });
}

function paintActivity() {
    paintPulsePreview();
    paintPulseGroups();
    paintWatch();
    paintFeedFilters();
    paintFeed();
    paintPulseOrgs();
}

function paintAdmin(board) {
    adminState.board = board;
    paintMetrics(board);
    paintAttention(board);
    paintActivity();
    paintGrowth(board);
    paintMix(board);
    paintTopSenders(board);
    paintSignups(board);
    paintTenants();
    paintPayments(board);
    paintRecords(board);
    paintAudit();
    paintGoogle(board);
    paintNotice(board);
    paintUserOrgPicker();
    if (adminState.editingId) {
        const org = orgsById().get(adminState.editingId);
        if (org) paintOrgEditor(org);
    }
}

let supportOrgId = 0;

function setSupportOpen(open) {
    const work = document.getElementById('adminSupportWork');
    const thread = document.getElementById('adminSupportThread');
    if (work) work.hidden = !open;
    if (thread) thread.classList.toggle('is-open', Boolean(open));
}

let supportPollTimer = 0;
let adminSupportTypingPing = 0;
let adminSupportTypingStop = 0;

function pingAdminSupportTyping(active) {
    if (!supportOrgId || typeof postLibrary !== 'function') return;
    const now = Date.now();
    if (active && now - adminSupportTypingPing < 2200) return;
    adminSupportTypingPing = active ? now : 0;
    postLibrary({ kind: 'support', action: 'typing', organizationId: supportOrgId, typing: Boolean(active) }, { announce: false }).catch(() => {});
}

function paintSupportMessages(messages, peerTyping = false) {
    const log = document.getElementById('adminSupportLog');
    if (!log) return;
    log.innerHTML = '';
    (messages || []).forEach((message) => {
        const mine = message.role === 'platform';
        const row = document.createElement('div');
        row.className = `support-bubble is-${mine ? 'mine' : 'team'}`;
        const who = document.createElement('span');
        who.className = 'support-bubble-who';
        who.textContent = mine ? 'Campaign Studio' : (message.name || 'Institution');
        const body = document.createElement('span');
        body.textContent = message.body;
        row.append(who, body);
        log.appendChild(row);
    });
    if (peerTyping) {
        const typing = document.createElement('div');
        typing.className = 'support-bubble is-team is-typing';
        typing.setAttribute('role', 'status');
        typing.setAttribute('aria-label', 'Institution is typing');
        typing.innerHTML = '<span class="sp-typing-dots" aria-hidden="true"><span></span><span></span><span></span></span>';
        log.appendChild(typing);
    }
    if (!log.children.length) {
        const empty = document.createElement('p');
        empty.className = 'support-chat-empty';
        empty.textContent = supportOrgId
            ? 'No messages in this conversation yet. Send a reply and it shows up in their chat.'
            : 'Choose an institution to read the conversation.';
        log.appendChild(empty);
    }
    const meta = document.getElementById('adminSupportMeta');
    if (meta && supportOrgId) {
        const active = document.querySelector(`.support-thread-btn[data-org="${supportOrgId}"]`);
        meta.textContent = peerTyping ? 'Typing…' : (active && active.classList.contains('is-waiting') ? 'Waiting for a reply' : 'Conversation');
    }
    log.scrollTop = log.scrollHeight;
}

async function openSupportThread(orgId) {
    supportOrgId = Number(orgId) || 0;
    window.clearInterval(supportPollTimer);
    document.querySelectorAll('.support-thread-btn').forEach((button) => {
        button.classList.toggle('is-on', Number(button.dataset.org) === supportOrgId);
    });
    if (!supportOrgId || typeof postLibrary !== 'function') {
        setSupportOpen(false);
        return null;
    }
    const active = document.querySelector(`.support-thread-btn[data-org="${supportOrgId}"]`);
    const who = document.getElementById('adminSupportWho');
    const meta = document.getElementById('adminSupportMeta');
    if (who) who.textContent = active ? active.querySelector('strong').textContent : 'Institution';
    if (meta) meta.textContent = active && active.classList.contains('is-waiting') ? 'Waiting for a reply' : 'Conversation';
    setSupportOpen(true);
    const payload = await postLibrary({ kind: 'support', action: 'thread', organizationId: supportOrgId }, { announce: false });
    paintSupportMessages(payload && payload.messages, Boolean(payload && payload.peerTyping));
    supportPollTimer = window.setInterval(async () => {
        const view = document.querySelector('.admin-view[data-admin-view="support"]');
        if (!supportOrgId || !view || view.hidden) return;
        const fresh = await postLibrary({ kind: 'support', action: 'thread', organizationId: supportOrgId }, { announce: false }).catch(() => null);
        if (fresh && Array.isArray(fresh.messages)) {
            paintSupportMessages(fresh.messages, Boolean(fresh.peerTyping));
        }
    }, 3500);
    return payload;
}

async function paintSupportInbox() {
    const list = document.getElementById('adminSupportList');
    if (!list || typeof postLibrary !== 'function') return;
    const payload = await postLibrary({ kind: 'support', action: 'inbox' }, { announce: false });
    const threads = payload && payload.threads ? payload.threads : [];
    const count = document.getElementById('adminSupportCount');
    const waiting = threads.filter((thread) => thread.waiting).length;
    if (count) count.textContent = waiting ? `${waiting} waiting` : `${threads.length} conversations`;
    list.innerHTML = '';
    if (!threads.length) {
        list.appendChild(adminEl('p', 'support-list-empty', 'No messages yet.'));
        setSupportOpen(false);
        supportOrgId = 0;
        return;
    }
    threads.forEach((thread) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = `support-thread-btn${thread.waiting ? ' is-waiting' : ''}`;
        button.dataset.org = String(thread.organizationId);
        const name = document.createElement('strong');
        name.textContent = thread.organization || 'Institution';
        const preview = document.createElement('span');
        preview.className = 'support-preview';
        preview.textContent = thread.preview || 'No preview';
        button.append(name, preview);
        if (thread.waiting) button.appendChild(adminEl('em', 'support-wait', 'Waiting'));
        button.addEventListener('click', () => openSupportThread(thread.organizationId));
        list.appendChild(button);
    });
    const stillThere = threads.some((thread) => Number(thread.organizationId) === supportOrgId);
    if (!stillThere) {
        openSupportThread(threads[0].organizationId);
        return;
    }
    document.querySelectorAll('.support-thread-btn').forEach((button) => {
        button.classList.toggle('is-on', Number(button.dataset.org) === supportOrgId);
    });
    const fresh = await postLibrary({ kind: 'support', action: 'thread', organizationId: supportOrgId }, { announce: false });
    paintSupportMessages(fresh && fresh.messages, Boolean(fresh && fresh.peerTyping));
}

async function loadAdmin() {
    const [payload, users, ops] = await Promise.all([
        studioFetchView('admin'),
        studioFetchView('platform_users'),
        studioFetchView('platform_ops').catch(() => ({}))
    ]);
    adminState.users = users.users || [];
    adminState.ops = ops || {};
    if (ops && ops.settings) {
        if (ops.settings.currency) window.__STUDIO_CURRENCY = String(ops.settings.currency).toUpperCase();
        if (typeof applyStudioPlatformMeta === 'function') applyStudioPlatformMeta(ops.settings);
    }
    paintAdmin(payload.admin || {});
    if (typeof loadContactMessages === 'function') loadContactMessages();
    paintUsers();
    paintSupportInbox();
    if (typeof paintAdminOps === 'function') paintAdminOps(adminState.ops, payload.admin || {});
}

function paintOrgEditor(org) {
    document.getElementById('adminOrgEditTitle').textContent = `Manage ${org.name}`;
    const platformOrg = Number(org.id) === 1;
    const state = orgState(org);
    const left = daysUntil(org.subscriptionEnds);
    let term = 'No term yet. Start a trial or a 12-month term below.';
    if (state === 'trialing') term = left > 0 ? `${planLabel(org.plan)} trial with ${left} day${left === 1 ? '' : 's'} left (${Number(org.monthlyQuota || 0).toLocaleString()} trial sends).` : `The ${planLabel(org.plan)} trial has ended.`;
    else if (org.plan !== 'unassigned' && org.subscriptionEnds) term = `${planLabel(org.plan)} · ${ADMIN_STATUS_LABELS[state] || state} · ${left > 0 ? 'ends' : 'ended'} ${formatStudioDate(org.subscriptionEnds)}.`;
    else if (org.plan !== 'unassigned') term = `${planLabel(org.plan)} · ${ADMIN_STATUS_LABELS[state] || state} · open term.`;
    document.getElementById('editOrgTerm').textContent = term;

    const planField = document.getElementById('editOrgPlan');
    planField.value = org.plan === 'unassigned' ? 'institution' : org.plan;
    refreshSelect(planField);

    const request = document.getElementById('adminOrgRequest');
    if (request) {
        request.innerHTML = '';
        request.classList.add('hidden');
    }
    const suspend = document.getElementById('editOrgSuspend');
    suspend.hidden = platformOrg;
    suspend.textContent = org.status === 'suspended' ? 'Reactivate' : 'Suspend';
    suspend.classList.toggle('is-danger', org.status !== 'suspended');
    document.getElementById('editOrgTrial').hidden = platformOrg;
    const remove = document.getElementById('editOrgDelete');
    if (remove) remove.hidden = platformOrg;
}

function openOrgEditor(org) {
    if (adminState.view !== 'institutions') paintAdminView('institutions', { scroll: false });
    adminState.editingId = Number(org.id);
    document.getElementById('editOrgId').value = org.id;
    document.getElementById('editOrgName').value = org.name || '';
    document.getElementById('editOrgCountry').value = org.country || '';
    document.getElementById('editOrgSeats').value = org.seats || 1;
    document.getElementById('editOrgTimezone').value = org.timezone || '';
    paintOrgEditor(org);
    if (typeof openStudioModal === 'function') openStudioModal('adminOrgEditModal', '#editOrgName');
}

function closeOrgEditor() {
    adminState.editingId = 0;
    if (typeof closeStudioModal === 'function') closeStudioModal('adminOrgEditModal');
}

function userNeedsReview(user) {
    if (!user || user.self || user.role === 'platform') return false;
    if (user.status === 'disabled') return false;
    if (user.mustReset) return true;
    if (!user.lastLoginAt) return true;
    const org = orgsById().get(Number(user.organizationId || 0));
    return Boolean(org && (org.status === 'pending' || org.plan === 'unassigned'));
}

function userMatches(user) {
    if (user.self) return false;
    const filter = adminState.userFilter;
    const query = adminState.userQuery.toLowerCase();
    const textMatch = !query || `${user.email} ${user.name} ${user.organization} ${user.testNotes || ''}`.toLowerCase().includes(query);
    if (!textMatch) return false;
    if (filter === 'testing') return Boolean(user.isTestAccount || user.expiresAt);
    if (filter === 'pending') return userNeedsReview(user);
    if (user.role === 'platform' && filter !== 'platform') return false;
    if (filter === 'platform' && user.role !== 'platform') return false;
    if (filter === 'disabled') return user.status === 'disabled' || user.status === 'expired' || Boolean(user.expired);
    if (filter === 'member' && ['platform', 'owner', 'admin'].includes(user.role)) return false;
    if ((filter === 'owner' || filter === 'admin') && user.role !== filter) return false;
    return true;
}

function formatExpiryCountdown(ms) {
    if (!ms) return '';
    const diff = Number(ms) - Date.now();
    if (diff <= 0) return `Expired ${new Date(Number(ms)).toLocaleString()}`;
    const mins = Math.ceil(diff / 60000);
    if (mins < 60) return `Disables in ${mins}m`;
    const hours = Math.floor(mins / 60);
    if (hours < 48) return `Disables in ${hours}h ${mins % 60}m`;
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    return `Disables in ${days}d${remHours ? ` ${remHours}h` : ''}`;
}

function notifyOneUser(user) {
    if (adminState.view !== 'announcements') paintAdminView('announcements', { scroll: false });
    const audience = document.getElementById('notifyAudience');
    const userSelect = document.getElementById('notifyUser');
    if (audience) audience.value = 'user';
    syncNotifyAudience();
    paintNotifyPickers();
    if (userSelect) {
        userSelect.value = String(user.id);
        if (typeof refreshSelect === 'function') refreshSelect(userSelect);
    }
    const title = document.getElementById('notifyTitle');
    if (title && !title.value.trim()) title.value = `Message for ${user.name || user.email}`;
    document.getElementById('adminNotifyForm').scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => {
        const body = document.getElementById('notifyBody');
        if (body) body.focus();
    }, 250);
}

function userActionMenu(user) {
    const wrap = adminEl('div', 'user-actions');
    const disabled = user.status === 'disabled' || user.status === 'expired' || Boolean(user.expired);
    wrap.appendChild(adminButton(disabled ? 'Turn on' : 'Turn off', `btn-secondary btn-small${disabled ? '' : ' is-danger'}`, () => {
        if (user.expired) {
            const hrs = window.prompt(`This testing account has expired. Enter hours to re-enable it for (e.g. 24 for 1 day, 168 for 7 days, or 0 to remove expiry):`, '72');
            if (hrs === null) return;
            const n = Number(hrs);
            if (n === 0) {
                adminPost({ kind: 'platform', action: 'user_extend', id: user.id, item: { clear: true } }, 'Account re-enabled without expiry.');
            } else if (n > 0) {
                adminPost({ kind: 'platform', action: 'user_extend', id: user.id, item: { expiresInHours: n } }, `Account extended for ${n} hours.`);
            } else {
                showToast('Enter a valid number of hours.', 'error');
            }
            return;
        }
        if (!disabled && !window.confirm(`Turn off ${user.email}? They are signed out right away.`)) return;
        adminPost({ kind: 'platform', action: 'user_update', item: { id: user.id, status: disabled ? 'active' : 'disabled' } }, disabled ? 'Account turned on.' : 'Account turned off.');
    }));

    const more = adminEl('details', 'user-more');
    const summary = adminEl('summary', 'btn-secondary btn-small');
    summary.textContent = 'More';
    summary.setAttribute('aria-label', `More actions for ${user.email}`);
    const menu = adminEl('div', 'user-more-menu');
    if (user.portalUrl) {
        menu.appendChild(adminButton('Copy unique portal link', 'user-more-item', () => {
            more.open = false;
            const full = `${window.location.origin}${user.portalUrl}`;
            if (navigator.clipboard) navigator.clipboard.writeText(full).then(() => showToast('Unique portal link copied.', 'success'), () => {});
        }));
    }
    menu.appendChild(adminButton(user.expiresAt ? 'Extend / change expiry' : 'Set auto-disable timer', 'user-more-item', () => {
        more.open = false;
        const hrs = window.prompt(`Set auto-disable timer for ${user.email} in hours from now (e.g. 6, 24, 72, 168 for 7 days, 720 for 30 days). Enter 0 to clear expiry:`, '168');
        if (hrs === null) return;
        const n = Number(hrs);
        if (n === 0) {
            adminPost({ kind: 'platform', action: 'user_extend', id: user.id, item: { clear: true } }, 'Auto-disable timer removed.');
        } else if (Number.isFinite(n) && n > 0) {
            adminPost({ kind: 'platform', action: 'user_extend', id: user.id, item: { expiresInHours: n } }, `Auto-disable timer set (${n}h from now).`);
        } else {
            showToast('Enter a valid number of hours.', 'error');
        }
    }));
    const notify = adminButton('Send notification', 'user-more-item', () => {
        more.open = false;
        notifyOneUser(user);
    });
    const reset = adminButton('Reset password', 'user-more-item', async () => {
        more.open = false;
        if (!window.confirm(`Give ${user.email} a new temporary password?`)) return;
        const payload = await adminPost({ kind: 'platform', action: 'user_reset', id: user.id });
        if (payload && payload.temporaryPassword) showTemporaryPassword(payload.email, payload.temporaryPassword, { portalUrl: user.portalUrl, expiresAt: user.expiresAt, isTestAccount: user.isTestAccount });
    });
    const force = adminButton('Require new password', 'user-more-item', () => {
        more.open = false;
        if (!window.confirm(`Sign ${user.email} out and require a password change at next sign-in?`)) return;
        adminPost({ kind: 'platform', action: 'user_force_reset', id: user.id }, 'They must set a new password next time.');
    });
    const signout = adminButton('Sign out everywhere', 'user-more-item', () => {
        more.open = false;
        adminPost({ kind: 'platform', action: 'user_signout', id: user.id }, `${user.email} was signed out everywhere.`);
    });
    menu.append(notify, reset, force, signout);
    more.append(summary, menu);
    const remove = adminButton('Delete', 'btn-secondary btn-small is-danger', () => {
        if (!window.confirm(`Delete ${user.email}? Their sign-in is removed. This cannot be undone.`)) return;
        adminPost({ kind: 'platform', action: 'user_delete', id: user.id }, 'User deleted.');
    });
    wrap.append(more, remove);
    return wrap;
}

function showTemporaryPassword(email, password, extra = {}) {
    const banner = document.getElementById('adminUserPassword');
    banner.innerHTML = '';
    const fullPortal = extra.portalUrl ? `${window.location.origin}${extra.portalUrl}` : `${window.location.origin}/login`;
    const expText = extra.expiresAt ? new Date(Number(extra.expiresAt)).toLocaleString() : '';
    const box = adminEl('div', 'sp-cred-card');
    const title = adminEl('p', '', '');
    title.append(
        adminEl('strong', '', extra.isTestAccount ? `Testing account ready for ${email}` : `Account credentials for ${email}`),
        extra.emailSent ? ' · Credentials emailed automatically.' : ''
    );
    const details = adminEl('div', 'sp-cred-lines');
    const pwLine = adminEl('div', '');
    pwLine.append('Password: ', adminEl('code', 'team-secret', password));
    const linkLine = adminEl('div', '');
    linkLine.append('Unique portal link: ', adminEl('code', 'team-secret', fullPortal));
    details.append(pwLine, linkLine);
    if (expText) {
        const expLine = adminEl('div', '');
        expLine.append('Auto-disables on: ', adminEl('strong', '', expText));
        details.appendChild(expLine);
    }
    const actions = adminEl('div', 'pulse-actions');
    const allText = [
        `Email: ${email}`,
        `Password: ${password}`,
        `Unique Sign-In Link: ${fullPortal}`,
        expText ? `Auto-disables: ${expText}` : ''
    ].filter(Boolean).join('\n');
    const pwCopy = document.createElement('button');
    pwCopy.type = 'button';
    if (typeof studioBindCopyIconBtn === 'function') studioBindCopyIconBtn(pwCopy, () => password, 'Copy password');
    pwLine.append(' ', pwCopy);

    const linkCopy = document.createElement('button');
    linkCopy.type = 'button';
    if (typeof studioBindCopyIconBtn === 'function') studioBindCopyIconBtn(linkCopy, () => fullPortal, 'Copy unique portal link');
    linkLine.append(' ', linkCopy);

    actions.append(
        adminButton('Copy all details', 'btn-primary btn-small', () => {
            if (navigator.clipboard) navigator.clipboard.writeText(allText).then(() => showToast('Credentials and portal link copied.', 'success'), () => {});
        })
    );
    box.append(title, details, actions);
    banner.appendChild(box);
    banner.className = 'dash-banner is-info';
    banner.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function paintUsers() {
    const body = document.getElementById('adminUsers');
    body.innerHTML = '';
    const all = (adminState.users || []).filter((user) => {
        if (user.self) return false;
        if (adminState.userFilter === 'platform') return user.role === 'platform';
        if (adminState.userFilter === 'pending') return true;
        return user.role !== 'platform';
    });
    const knownUsers = new Set((adminState.users || []).map((user) => Number(user.id)));
    Array.from(adminState.userSelected).forEach((id) => {
        if (!knownUsers.has(id)) adminState.userSelected.delete(id);
    });
    const list = all.filter(userMatches);
    const deletableUsers = list.map((user) => Number(user.id));
    syncBulkDelete('adminUserSelect', 'adminDeleteUsers', deletableUsers, adminState.userSelected);
    const reviewCount = (adminState.users || []).filter(userNeedsReview).length;
    document.getElementById('adminUserCount').textContent = reviewCount && adminState.userFilter !== 'pending'
        ? `${list.length === all.length ? `${all.length} total` : `${list.length} of ${all.length}`} · ${reviewCount} need review`
        : (list.length === all.length ? `${all.length} total` : `${list.length} of ${all.length}`);
    if (!list.length) {
        const row = adminEl('tr');
        const empty = adminState.userFilter === 'platform'
            ? (all.length ? 'No platform admin matches that search.' : 'No other platform admins.')
            : adminState.userFilter === 'pending'
                ? 'No users currently need review.'
                : (all.length
                    ? (adminState.userQuery ? 'No user matches that search.' : 'No user matches this filter.')
                    : 'No institution users yet.');
        const cell = adminEl('td', 'admin-empty', empty);
        cell.colSpan = 7;
        row.appendChild(cell);
        body.appendChild(row);
        return;
    }
    list.forEach((user) => {
        const row = adminEl('tr');
        const id = Number(user.id);
        if (userNeedsReview(user)) row.classList.add('is-attention');
        const pick = rowCheck(`Select ${user.email}`, adminState.userSelected.has(id), (on) => {
            if (on) adminState.userSelected.add(id);
            else adminState.userSelected.delete(id);
            syncBulkDelete('adminUserSelect', 'adminDeleteUsers', deletableUsers, adminState.userSelected);
        });
        const who = adminEl('td', 'cell-org');
        const box = adminEl('div', 'admin-org');
        const nameRow = adminEl('strong', '', user.name || user.email.split('@')[0]);
        if (user.isTestAccount) {
            const badge = adminEl('span', 'sp-test-chip', 'TEST');
            nameRow.append(' ', badge);
        }
        box.append(
            nameRow,
            adminEl('span', '', user.email + (user.provider === 'google' ? ' · Google' : '') + (user.testNotes ? ` · ${user.testNotes}` : ''))
        );
        who.appendChild(box);

        const institution = adminEl('td', 'cell-nowrap', user.organization || 'No institution');

        const role = adminEl('td');
        if (user.self) {
            role.appendChild(adminEl('span', 'cell-nowrap', `${ADMIN_ROLE_LABELS[user.role] || user.role} (you)`));
        } else {
            const select = adminEl('select', 'modern-input admin-plan-pick');
            select.setAttribute('aria-label', `Role for ${user.email}`);
            ['platform', 'owner', 'admin', 'member'].forEach((id) => {
                const option = adminEl('option', '', ADMIN_ROLE_LABELS[id]);
                option.value = id;
                if (id === user.role || (id === 'member' && !['platform', 'owner', 'admin'].includes(user.role))) option.selected = true;
                select.appendChild(option);
            });
            select.addEventListener('change', () => {
                if (select.value === 'platform' && !window.confirm(`Make ${user.email} a platform admin? They will see and manage every institution.`)) {
                    paintUsers();
                    return;
                }
                adminPost({ kind: 'platform', action: 'user_update', item: { id: user.id, role: select.value } }, 'Role updated.');
            });
            role.appendChild(select);
        }

        const status = adminEl('td');
        let statusLabel = user.expired || user.status === 'expired' ? 'expired' : (user.status === 'disabled' ? 'turned off' : 'active');
        let statusClass = (user.expired || user.status === 'expired' || user.status === 'disabled') ? 'suspended' : 'active';
        if (statusClass === 'active' && userNeedsReview(user)) {
            statusLabel = !user.lastLoginAt ? 'never signed in' : (user.mustReset ? 'must reset' : 'needs review');
            statusClass = 'trialing';
        }
        status.appendChild(adminEl('span', `status-pill status-${statusClass}`, statusLabel));
        if (user.expiresAt) {
            status.appendChild(adminEl('small', 'sp-expiry-note', formatExpiryCountdown(user.expiresAt)));
        }
        const seen = adminEl('td', 'cell-nowrap', relativeDay(user.lastLoginAt));

        const cell = adminEl('td', 'cell-actions');
        cell.appendChild(userActionMenu(user));
        row.append(pick, who, institution, role, status, seen, cell);
        body.appendChild(row);
        enhanceAllSelects(row);
    });
    paintNotifyPickers();
}

function csvCell(value) {
    const text = value == null ? '' : String(value);
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function downloadCsv(name, header, rows) {
    const lines = [header, ...rows].map((row) => row.map(csvCell).join(','));
    const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function isoDate(ms) {
    return ms ? new Date(Number(ms)).toISOString().slice(0, 10) : '';
}

function exportOrgs() {
    const orgs = ((adminState.board || {}).organizations || []).filter(tenantMatches);
    downloadCsv('campaign-studio-institutions',
        ['Institution', 'Owner email', 'Country', 'Plan', 'Status', 'Term ends', 'Sends this month', 'Monthly allowance', 'Contacts', 'Campaigns', 'Delivered', 'Users', 'Seats', 'Last sign-in', 'Created'],
        orgs.map((o) => [o.name, o.ownerEmail, o.country, planLabel(o.plan), ADMIN_STATUS_LABELS[orgState(o)], isoDate(o.subscriptionEnds),
            o.sentThisMonth || 0, o.monthlyQuota || 0, o.contacts || 0, o.campaigns || 0, o.delivered || 0, o.users || 0, o.seats || 0, isoDate(o.lastLoginAt), isoDate(o.createdAt)]));
}

function exportUsers() {
    const users = (adminState.users || []).filter(userMatches);
    downloadCsv('campaign-studio-users',
        ['Name', 'Email', 'Institution', 'Role', 'Status', 'Sign-in', 'Last sign-in', 'Created'],
        users.map((u) => [u.name, u.email, u.organization, ADMIN_ROLE_LABELS[u.role] || u.role, u.status, u.provider, isoDate(u.lastLoginAt), isoDate(u.createdAt)]));
}

function toggleAddUser(open) {
    if (open) {
        if (adminState.view !== 'users') paintAdminView('users', { scroll: false });
        const title = document.getElementById('adminAddUserTitle');
        if (title) title.textContent = 'Create user or timed testing account';
        const editing = adminState.editingId;
        if (editing) document.getElementById('newUserOrg').value = String(editing);
        syncUserRole();
        if (typeof openStudioModal === 'function') openStudioModal('adminAddUserModal', '#newUserEmail');
    } else {
        if (typeof closeStudioModal === 'function') closeStudioModal('adminAddUserModal');
    }
}

function bindFilters(hostId, onPick) {
    document.getElementById(hostId).addEventListener('click', (event) => {
        const button = event.target.closest('[data-filter]');
        if (!button) return;
        document.querySelectorAll(`#${hostId} [data-filter]`).forEach((b) => b.classList.toggle('is-on', b === button));
        onPick(button.dataset.filter);
    });
}

document.addEventListener('DOMContentLoaded', () => {
    if (typeof isStudioAccessBlocked === 'function' && isStudioAccessBlocked()) return;
    paintAdminView(adminViewFromHash(), { replace: true, scroll: false });
    window.addEventListener('hashchange', () => paintAdminView(adminViewFromHash(), { replace: true }));
    window.addEventListener('popstate', () => paintAdminView(adminViewFromHash(), { replace: true, scroll: false }));

    document.getElementById('adminOrgSelect').addEventListener('change', (event) => {
        const visible = ((adminState.board || {}).organizations || []).filter(tenantMatches).filter((org) => Number(org.id) !== 1);
        visible.forEach((org) => {
            if (event.target.checked) adminState.orgSelected.add(Number(org.id));
            else adminState.orgSelected.delete(Number(org.id));
        });
        paintTenants();
    });
    document.getElementById('adminDeleteOrgs').addEventListener('click', () => {
        const visible = new Set(((adminState.board || {}).organizations || []).filter(tenantMatches).map((org) => Number(org.id)));
        deleteOrgs([...adminState.orgSelected].filter((id) => visible.has(id)));
    });
    document.getElementById('adminUserSelect').addEventListener('change', (event) => {
        const visible = (adminState.users || []).filter((user) => {
            if (user.self) return false;
            if (adminState.userFilter === 'platform') return user.role === 'platform';
            if (adminState.userFilter === 'pending') return true;
            return user.role !== 'platform';
        }).filter(userMatches);
        visible.forEach((user) => {
            if (event.target.checked) adminState.userSelected.add(Number(user.id));
            else adminState.userSelected.delete(Number(user.id));
        });
        paintUsers();
    });
    document.getElementById('adminDeleteUsers').addEventListener('click', () => {
        deleteUsers([...adminState.userSelected]);
    });
    document.getElementById('adminAuditSelect').addEventListener('change', (event) => {
        visibleAuditIds().forEach((id) => {
            if (event.target.checked) adminState.auditSelected.add(id);
            else adminState.auditSelected.delete(id);
        });
        paintAudit();
    });
    document.getElementById('adminDeleteAudit').addEventListener('click', () => {
        const visible = new Set(visibleAuditIds());
        deleteAudit([...adminState.auditSelected].filter((id) => visible.has(id)));
    });
    document.getElementById('adminSubSelect').addEventListener('change', (event) => {
        ((adminState.board || {}).subscriptions || []).forEach((item) => {
            const id = Number(item.id);
            if (!(id > 0)) return;
            if (event.target.checked) adminState.subSelected.add(id);
            else adminState.subSelected.delete(id);
        });
        paintRecords(adminState.board || {});
    });
    document.getElementById('adminDeleteSubs').addEventListener('click', () => {
        deleteSubscriptions([...adminState.subSelected]);
    });
    document.getElementById('adminWatchSelect').addEventListener('change', (event) => {
        (activityData().watch || []).forEach((item) => {
            const ref = activityRef(item);
            if (!ref) return;
            if (event.target.checked) adminState.watchSelected.add(ref);
            else adminState.watchSelected.delete(ref);
        });
        paintWatch();
    });
    document.getElementById('adminDeleteWatch').addEventListener('click', () => {
        const visible = new Set((activityData().watch || []).map(activityRef));
        deleteActivity([...adminState.watchSelected].filter((ref) => visible.has(ref)));
    });
    document.getElementById('adminFeedSelect').addEventListener('change', (event) => {
        const area = adminState.feedArea || 'all';
        (activityData().feed || []).filter((item) => area === 'all' || item.area === area).forEach((item) => {
            const ref = activityRef(item);
            if (!ref) return;
            if (event.target.checked) adminState.feedSelected.add(ref);
            else adminState.feedSelected.delete(ref);
        });
        paintFeed();
    });
    document.getElementById('adminDeleteFeed').addEventListener('click', () => {
        const area = adminState.feedArea || 'all';
        const visible = new Set((activityData().feed || []).filter((item) => area === 'all' || item.area === area).map(activityRef));
        deleteActivity([...adminState.feedSelected].filter((ref) => visible.has(ref)));
    });

    document.getElementById('adminGoActivity').addEventListener('click', () => paintAdminView('activity'));
    document.getElementById('adminFeedFilters').addEventListener('click', (event) => {
        const button = event.target.closest('[data-feed]');
        if (!button) return;
        adminState.feedArea = button.dataset.feed;
        paintFeedFilters();
        paintFeed();
    });
    document.getElementById('adminPulseSearch').addEventListener('input', (event) => {
        adminState.pulseQuery = event.target.value;
        paintPulseOrgs();
    });

    const orgPwToggle = document.getElementById('orgPasswordToggle');
    const orgPwInput = document.getElementById('orgPassword');
    if (orgPwToggle && orgPwInput) {
        orgPwToggle.addEventListener('click', () => {
            orgPwInput.type = orgPwInput.type === 'password' ? 'text' : 'password';
        });
    }
    const orgPwGen = document.getElementById('orgPasswordGen');
    if (orgPwGen && orgPwInput) {
        orgPwGen.addEventListener('click', () => {
            const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';
            let out = '';
            const arr = new Uint32Array(12);
            if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(arr);
            for (let i = 0; i < 12; i += 1) out += chars[(arr[i] || Math.floor(Math.random() * 999)) % chars.length];
            orgPwInput.value = out;
            orgPwInput.type = 'text';
            orgPwInput.focus();
        });
    }
    document.getElementById('adminOrgForm').addEventListener('submit', async (event) => {
        event.preventDefault();
        const password = (document.getElementById('orgPassword')?.value || '').trim();
        if (password.length < 8) {
            showToast('Enter an initial login password of at least 8 characters.', 'error');
            document.getElementById('orgPassword')?.focus();
            return;
        }
        const detected = typeof studioDetectGeoSync === 'function' ? studioDetectGeoSync() : {};
        const payload = await adminPost({
            kind: 'orgs',
            action: 'create',
            item: {
                name: document.getElementById('orgName').value.trim(),
                adminEmail: document.getElementById('orgEmail').value.trim(),
                password,
                country: document.getElementById('orgCountry').value.trim() || detected.country || '',
                timezone: (document.getElementById('orgTimezone')?.value || '').trim() || detected.timezone || 'UTC',
                locale: detected.locale || 'en',
                plan: document.getElementById('orgPlan').value
            }
        }, 'Institution and login credentials created.');
        if (payload && payload.temporaryPassword) {
            const portalFull = payload.portalUrl ? `${window.location.origin}${payload.portalUrl}` : '';
            const msg = `${payload.adminEmail} created. Initial password: ${payload.temporaryPassword}${portalFull ? ` · Unique link: ${portalFull}` : ''} (They will be prompted to set a new password upon first sign-in.)`;
            const createdP = document.getElementById('orgCreated');
            if (createdP) createdP.textContent = '';
            const banner = document.getElementById('orgCreatedBanner');
            if (banner) {
                banner.textContent = msg;
                banner.classList.remove('hidden');
            }
            event.target.reset();
            if (orgPwInput) orgPwInput.type = 'password';
            if (typeof closeStudioModal === 'function') closeStudioModal('adminProvisionModal');
        }
    });

    document.getElementById('adminGoogleForm').addEventListener('submit', async (event) => {
        event.preventDefault();
        const payload = await postLibrary({
            kind: 'platform',
            action: 'google',
            clientId: document.getElementById('googleClientId').value.trim(),
            origins: document.getElementById('googleOrigins').value
        }, { announce: true });
        if (!payload) return;
        showToast(payload.google && payload.google.ready ? 'Google sign-up setup saved.' : 'Google setup saved. It still needs a fix on this screen.', 'success');
        await loadAdmin();
    });
    const googleCheck = document.getElementById('googleCheck');
    if (googleCheck) {
        googleCheck.addEventListener('click', async () => {
            googleCheck.disabled = true;
            const payload = await postLibrary({ kind: 'platform', action: 'google_check' }, { announce: true });
            googleCheck.disabled = false;
            if (!payload || !payload.google) return;
            if (adminState.board) adminState.board.google = payload.google;
            paintGoogle(Object.assign({}, adminState.board || {}, { google: payload.google }));
            const ready = payload.google.ready && payload.google.reach && payload.google.reach.ok && !(payload.google.issues || []).length;
            showToast(ready ? 'Google sign-up is ready.' : 'Google sign-up still needs a fix on this screen.', ready ? 'success' : 'error');
        });
    }

    const notifyAudience = document.getElementById('notifyAudience');
    if (notifyAudience) {
        syncNotifyAudience();
        notifyAudience.addEventListener('change', syncNotifyAudience);
    }
    const notifyForm = document.getElementById('adminNotifyForm');
    if (notifyForm) {
        notifyForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            const title = document.getElementById('notifyTitle').value.trim();
            const body = document.getElementById('notifyBody').value.trim();
            const audience = document.getElementById('notifyAudience').value;
            const href = document.getElementById('notifyHref').value.trim() || 'dashboard';
            if (!title || !body) {
                showToast('Add a title and message.', 'error');
                return;
            }
            const item = { title, body, href, kind: 'admin' };
            if (audience === 'org') {
                item.organizationId = Number(document.getElementById('notifyOrg').value || 0);
                if (!item.organizationId) {
                    showToast('Choose an institution.', 'error');
                    return;
                }
            }
            if (audience === 'user') {
                item.userId = Number(document.getElementById('notifyUser').value || 0);
                if (!item.userId) {
                    showToast('Choose a user.', 'error');
                    return;
                }
            }
            const payload = await adminPost(
                { kind: 'platform', action: 'notify_send', item },
                audience === 'user'
                    ? 'Notification sent to that user’s bell.'
                    : 'Banner published on subscriber dashboards.'
            );
            if (payload && payload.ok) {
                notifyForm.reset();
                document.getElementById('notifyHref').value = 'dashboard';
                syncNotifyAudience();
                if (payload.notice && adminState.board) {
                    adminState.board.notice = payload.notice;
                }
                if (typeof paintNoticeHistory === 'function' && typeof studioFetchView === 'function') {
                    try {
                        const ops = await studioFetchView('platform_ops');
                        if (ops) {
                            adminState.ops = ops;
                            paintNoticeHistory(ops.notices || []);
                        }
                    } catch (err) {
                        /* history refresh is best-effort */
                    }
                }
            }
        });
    }

    document.getElementById('adminNoticeForm').addEventListener('submit', async (event) => {
        event.preventDefault();
        const message = document.getElementById('noticeMessage').value.trim();
        if (!message) {
            showToast('Write the announcement first.', 'error');
            return;
        }
        const when = document.getElementById('noticeWhen');
        const scheduledAt = when && when.value ? new Date(when.value).getTime() : 0;
        await adminPost({
            kind: 'platform',
            action: 'notice_save',
            item: {
                title: (document.getElementById('noticeTitle') || {}).value || '',
                message,
                tone: document.getElementById('noticeTone').value,
                kind: (document.getElementById('noticeKind') || {}).value || 'feature',
                targetPlan: (document.getElementById('noticePlan') || {}).value || '',
                targetOrgId: Number((document.getElementById('noticeOrg') || {}).value || 0),
                scheduledAt: scheduledAt > Date.now() ? scheduledAt : 0
            }
        }, scheduledAt > Date.now() ? 'Announcement scheduled.' : 'Announcement published.');
    });
    document.getElementById('noticeClear').addEventListener('click', async () => {
        if (!window.confirm('Remove the announcement for everyone?')) return;
        await adminPost({ kind: 'platform', action: 'notice_save', item: { message: '' } }, 'Announcement removed.');
    });

    document.getElementById('adminOrgEditForm').addEventListener('submit', async (event) => {
        event.preventDefault();
        await adminPost({
            kind: 'platform',
            action: 'org_update',
            id: Number(document.getElementById('editOrgId').value),
            item: {
                name: document.getElementById('editOrgName').value.trim(),
                country: document.getElementById('editOrgCountry').value.trim(),
                seats: Number(document.getElementById('editOrgSeats').value || 1),
                timezone: document.getElementById('editOrgTimezone').value.trim()
            }
        }, 'Institution saved.');
    });
    document.querySelectorAll('#adminOrgEdit [data-term]').forEach((button) => {
        button.addEventListener('click', () => {
            const org = orgsById().get(adminState.editingId);
            if (!org) return;
            const plan = document.getElementById('editOrgPlan').value;
            const term = button.dataset.term;
            const prompts = {
                year: `Start a new 12-month ${planLabel(plan)} term for ${org.name}, beginning today?`,
                extend: `Add 12 months to ${org.name}'s ${planLabel(plan)} term?`,
                trial: `Start a ${planLabel(plan)} free trial for ${org.name}? It replaces the current term.`
            };
            if (!window.confirm(prompts[term])) return;
            setTerm(org, plan, term);
        });
    });
    document.getElementById('editOrgSuspend').addEventListener('click', () => {
        const org = orgsById().get(adminState.editingId);
        if (!org) return;
        if (org.status === 'suspended') {
            setStatus(org.id, 'active', org.plan === 'unassigned' ? document.getElementById('editOrgPlan').value : org.plan);
            return;
        }
        if (!window.confirm(`Suspend ${org.name}? Its users will be signed out and cannot send.`)) return;
        setStatus(org.id, 'suspended');
    });
    document.getElementById('adminOrgEditClose').addEventListener('click', closeOrgEditor);
    const editOrgAddAccount = document.getElementById('editOrgAddAccount');
    if (editOrgAddAccount) {
        editOrgAddAccount.addEventListener('click', () => {
            const org = findOrg(adminState.editingId);
            if (org) openAddUserForOrg(org);
        });
    }

    const openProvisionModal = () => {
        if (adminState.view !== 'institutions') paintAdminView('institutions', { scroll: false });
        const form = document.getElementById('adminOrgForm');
        if (form) form.reset();
        const orgCountryEl = document.getElementById('orgCountry');
        const orgTzEl = document.getElementById('orgTimezone');
        if (orgCountryEl) delete orgCountryEl.dataset.userEdited;
        if (orgTzEl) delete orgTzEl.dataset.userEdited;
        if (typeof bindStudioGeoFields === 'function') {
            bindStudioGeoFields({ countryId: 'orgCountry', timezoneId: 'orgTimezone', force: true });
        }
        const created = document.getElementById('orgCreated');
        if (created) created.textContent = '';
        if (typeof openStudioModal === 'function') openStudioModal('adminProvisionModal', '#orgName');
    };
    if (typeof bindStudioGeoFields === 'function') {
        bindStudioGeoFields({ countryId: 'editOrgCountry', timezoneId: 'editOrgTimezone' });
    }
    document.getElementById('adminGoProvision').addEventListener('click', openProvisionModal);
    const openProvBtn = document.getElementById('adminOpenProvisionBtn');
    if (openProvBtn) openProvBtn.addEventListener('click', openProvisionModal);
    document.getElementById('adminAddUserOpen').addEventListener('click', () => toggleAddUser(true));
    const usersAddBtn = document.getElementById('adminUsersAddBtn');
    if (usersAddBtn) usersAddBtn.addEventListener('click', () => toggleAddUser(true));
    document.getElementById('adminAddUserCancel').addEventListener('click', () => toggleAddUser(false));
    document.getElementById('newUserRole').addEventListener('change', syncUserRole);
    const modeBar = document.getElementById('newUserModeBar');
    const expiryPreset = document.getElementById('newUserExpiryPreset');
    const customExpiryWrap = document.getElementById('newUserCustomExpiryWrap');
    const testOrgWrap = document.getElementById('newUserTestOrgWrap');
    const setAddUserMode = (mode) => {
        const isTest = mode === 'test';
        const hiddenInput = document.getElementById('newUserIsTest');
        if (hiddenInput) hiddenInput.value = isTest ? '1' : '0';
        if (modeBar) {
            modeBar.querySelectorAll('[data-user-mode]').forEach((b) => b.classList.toggle('is-on', b.dataset.userMode === mode));
        }
        if (testOrgWrap) testOrgWrap.hidden = !isTest;
        if (expiryPreset) {
            if (isTest && expiryPreset.value === '0') {
                expiryPreset.value = '168';
                refreshSelect(expiryPreset);
            } else if (!isTest && expiryPreset.value === '168') {
                expiryPreset.value = '0';
                refreshSelect(expiryPreset);
            }
        }
        if (customExpiryWrap && expiryPreset) customExpiryWrap.hidden = expiryPreset.value !== 'custom';
        const submitBtn = document.getElementById('newUserSubmitBtn');
        if (submitBtn) submitBtn.textContent = isTest ? 'Create timed testing account' : 'Create account';
        if (isTest) {
            const roleSel = document.getElementById('newUserRole');
            if (roleSel && roleSel.value === 'platform') {
                roleSel.value = 'owner';
                refreshSelect(roleSel);
            }
        }
        syncUserRole();
    };
    if (modeBar) {
        modeBar.addEventListener('click', (event) => {
            const btn = event.target.closest('[data-user-mode]');
            if (!btn) return;
            setAddUserMode(btn.dataset.userMode);
        });
    }
    if (expiryPreset) {
        expiryPreset.addEventListener('change', () => {
            if (customExpiryWrap) customExpiryWrap.hidden = expiryPreset.value !== 'custom';
        });
    }
    document.getElementById('adminAddUserForm').addEventListener('submit', async (event) => {
        event.preventDefault();
        const role = document.getElementById('newUserRole').value;
        const isTestAccount = document.getElementById('newUserIsTest')?.value === '1';
        if (role === 'platform' && !window.confirm('Platform admins see and manage every institution. Create this platform admin?')) return;
        const preset = expiryPreset ? expiryPreset.value : '0';
        const customRaw = document.getElementById('newUserCustomExpiry')?.value || '';
        const item = {
            email: document.getElementById('newUserEmail').value.trim(),
            name: document.getElementById('newUserName').value.trim(),
            role,
            organizationId: Number(document.getElementById('newUserOrg').value || 0),
            isTestAccount,
            testInstitutionName: (document.getElementById('newUserTestOrg')?.value || '').trim(),
            testNotes: (document.getElementById('newUserNotes')?.value || '').trim(),
            password: (document.getElementById('newUserPassword')?.value || '').trim(),
            sendEmail: Boolean(document.getElementById('newUserSendEmail')?.checked)
        };
        if (item.testInstitutionName && isTestAccount) {
            item.organizationId = 0;
        }
        if (preset === 'custom') {
            if (!customRaw) {
                showToast('Pick the exact auto-disable date and time.', 'error');
                return;
            }
            item.expiresAt = new Date(customRaw).getTime();
        } else if (Number(preset) > 0) {
            item.expiresInHours = Number(preset);
        }
        const payload = await adminPost({
            kind: 'platform',
            action: 'user_create',
            item
        }, isTestAccount ? 'Timed testing account created.' : 'User created.');
        if (payload && payload.temporaryPassword) {
            event.target.reset();
            setAddUserMode('standard');
            toggleAddUser(false);
            showTemporaryPassword(payload.email, payload.temporaryPassword, {
                portalUrl: payload.portalUrl || '',
                expiresAt: payload.expiresAt || null,
                isTestAccount: Boolean(payload.isTestAccount),
                emailSent: Boolean(payload.emailSent)
            });
        }
    });

    document.getElementById('adminUserSearch').addEventListener('input', (event) => {
        adminState.userQuery = event.target.value.trim();
        paintUsers();
    });
    document.getElementById('adminUsers').addEventListener('click', (event) => {
        const summary = event.target.closest('summary');
        if (!summary) return;
        const current = summary.closest('details');
        document.querySelectorAll('#adminUsers details.user-more').forEach((node) => {
            if (node !== current) node.open = false;
        });
    });
    document.addEventListener('click', (event) => {
        if (event.target.closest('#adminUsers details.user-more')) return;
        document.querySelectorAll('#adminUsers details.user-more[open]').forEach((node) => { node.open = false; });
    });
    bindFilters('adminUserFilters', (filter) => {
        adminState.userFilter = filter;
        paintUsers();
    });
    document.getElementById('adminSearch').addEventListener('input', (event) => {
        adminState.query = event.target.value.trim();
        paintTenants();
    });
    bindFilters('adminFilters', (filter) => {
        adminState.filter = filter;
        paintTenants();
    });
    document.getElementById('adminAuditSearch').addEventListener('input', (event) => {
        adminState.auditQuery = event.target.value.trim();
        paintAudit();
    });
    document.getElementById('adminExportOrgs').addEventListener('click', exportOrgs);
    document.getElementById('adminExportUsers').addEventListener('click', exportUsers);
    const expAct = document.getElementById('adminExportActivity');
    if (expAct) {
        expAct.addEventListener('click', () => {
            const pulse = ((adminState.board || {}).pulse) || {};
            const orgs = pulse.organizations || [];
            window.studioExportCsv(
                'platform-institution-activity',
                ['Institution', 'Programs', 'Registrations', 'Automations', 'Messages', 'Members', 'Signals', 'Invoices', 'Deals'],
                orgs.map((o) => [o.name || '', o.programs || 0, o.registrations || 0, o.automations || 0, o.messages || 0, o.members || 0, o.signals || 0, o.invoices || 0, o.deals || 0])
            );
        });
    }
    const adminSupInput = document.getElementById('adminSupportInput');
    if (adminSupInput) {
        adminSupInput.addEventListener('input', () => {
            const hasText = adminSupInput.value.trim().length > 0;
            window.clearTimeout(adminSupportTypingStop);
            if (hasText) {
                pingAdminSupportTyping(true);
                adminSupportTypingStop = window.setTimeout(() => pingAdminSupportTyping(false), 4500);
            } else {
                pingAdminSupportTyping(false);
            }
        });
        adminSupInput.addEventListener('blur', () => {
            window.clearTimeout(adminSupportTypingStop);
            if (adminSupportTypingPing) pingAdminSupportTyping(false);
        });
    }
    document.getElementById('adminSupportForm').addEventListener('submit', async (event) => {
        event.preventDefault();
        const input = document.getElementById('adminSupportInput');
        const body = input.value.trim();
        if (!supportOrgId) {
            showToast('Choose an institution first.', 'info');
            return;
        }
        if (!body) return;
        adminSupportTypingPing = 0;
        const payload = await postLibrary({ kind: 'support', action: 'send', item: { body, organizationId: supportOrgId } }, { announce: true });
        if (!payload) return;
        input.value = '';
        paintSupportMessages(payload.messages);
        paintSupportInbox();
    });
    const accessScopes = document.getElementById('adminAccessScopes');
    if (accessScopes && !accessScopes.children.length) {
        [
            ['settings', 'Email settings', true],
            ['domain', 'Domain configuration', true],
            ['errors', 'Campaign errors', true],
            ['contacts', 'Contacts', false],
            ['campaigns', 'Campaigns', false],
            ['send', 'Send emails', false],
            ['billing', 'Billing', false]
        ].forEach(([value, label, on]) => {
            const row = adminEl('label', 'switch-row');
            const input = document.createElement('input');
            input.type = 'checkbox';
            input.name = 'accessScope';
            input.value = value;
            input.checked = on;
            row.append(input, adminEl('span', 'switch-copy', label));
            accessScopes.appendChild(row);
        });
    }
    const accessForm = document.getElementById('adminAccessForm');
    if (accessForm) {
        accessForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            if (!supportOrgId) {
                showToast('Choose an institution first.', 'info');
                return;
            }
            const scopes = [...accessForm.querySelectorAll('input[name="accessScope"]:checked')].map((node) => node.value);
            const payload = await postLibrary({
                kind: 'help',
                action: 'access_request',
                item: {
                    organizationId: supportOrgId,
                    reason: document.getElementById('accessReason').value.trim(),
                    minutes: Number(document.getElementById('accessMinutes').value || 30),
                    scopes
                }
            }, { announce: true });
            if (!payload) return;
            showToast('Access request sent. Waiting for the institution to approve.', 'success');
            document.getElementById('accessReason').value = '';
        });
    }
    window.setInterval(() => {
        if (document.visibilityState === 'visible') paintSupportInbox();
    }, 30000);
    document.getElementById('adminRefresh').addEventListener('click', () => {
        loadAdmin().then(() => showToast('Everything is up to date.', 'success')).catch((err) => showToast(err.message, 'error'));
    });

    loadAdmin().catch((err) => {
        if (/platform admin/i.test(err.message) && typeof showPlatformOnlyNotice === 'function') {
            showPlatformOnlyNotice(typeof readStudioWorkspace === 'function' ? readStudioWorkspace() : null);
            return;
        }
        showToast(err.message, 'error');
    });
});
