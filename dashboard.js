const DAY_MS = 86400000;

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
}

function motionOk() {
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const DASH_SPARK_PATHS = [
    ['#028043', 'M2 28 Q 20 24, 36 17 T 64 13 T 88 6'],
    ['#0ea5e9', 'M2 26 Q 22 22, 42 15 T 68 11 T 88 8'],
    ['#16a34a', 'M2 29 Q 24 20, 44 17 T 70 10 T 88 6'],
    ['#f59e0b', 'M2 27 Q 22 23, 46 15 T 72 12 T 88 8'],
    ['#10b981', 'M2 26 Q 20 21, 40 16 T 66 9 T 88 5']
];
const DASH_STAT_ICONS = [
    '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4Z"/>',
    '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/>',
    '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z"/>',
    '<path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z"/>',
    '<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>',
    '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>',
    '<polygon points="22 3 2 3 10 12.5 10 19 14 21 14 12.5 22 3"/>',
    '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
    '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2"/>'
];
let dashStatIdx = 0;

function statCard(label, value, hint, variant, count) {
    const idx = dashStatIdx++;
    const [sparkColor, sparkPath] = DASH_SPARK_PATHS[idx % DASH_SPARK_PATHS.length];
    const ico = DASH_STAT_ICONS[idx % DASH_STAT_ICONS.length];
    const card = el('article', 'dash-stat sp-kpi-spark' + (variant ? ` dash-stat--${variant}` : ''));
    const top = el('div', 'sp-kpi-top');
    const iconBox = el('span', 'sp-kpi-ico', '');
    iconBox.setAttribute('aria-hidden', 'true');
    iconBox.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ico}</svg>`;
    const badge = el('span', 'sp-kpi-trend', '↑ Live');
    top.append(iconBox, badge);

    const mid = el('div', 'sp-kpi-mid');
    const left = el('div', 'sp-kpi-copy');
    const figure = el('p', 'dash-stat-value', value);
    if (count != null && Number.isFinite(Number(count))) {
        figure.dataset.count = String(Math.round(Number(count)));
        figure.dataset.suffix = String(value).endsWith('%') ? '%' : '';
        if (motionOk()) figure.textContent = figure.dataset.suffix ? '0%' : '0';
    }
    left.append(figure, el('p', 'dash-stat-label', label));
    const spark = el('div', 'sp-kpi-wave');
    spark.setAttribute('aria-hidden', 'true');
    spark.innerHTML = `<svg viewBox="0 0 90 34"><path d="${sparkPath}" stroke="${sparkColor}"/></svg>`;
    mid.append(left, spark);

    card.append(top, mid);
    if (hint) card.appendChild(el('p', 'dash-stat-hint', hint));
    return card;
}

function riseNumbers(root) {
    if (!root || !motionOk()) return;
    root.querySelectorAll('[data-count]').forEach((node, index) => {
        const target = Number(node.dataset.count);
        const suffix = node.dataset.suffix || '';
        const startAt = performance.now() + index * 45;
        const dur = 900;
        const tick = (now) => {
            const t = Math.min(1, Math.max(0, (now - startAt) / dur));
            const eased = 1 - Math.pow(1 - t, 3);
            node.textContent = Math.round(target * eased).toLocaleString() + suffix;
            if (t < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    });
}

function statusBadge(status) {
    const key = String(status || 'active').toLowerCase();
    const label = key === 'trialing' ? 'Free trial' : key.charAt(0).toUpperCase() + key.slice(1);
    const tone = key === 'active' || key === 'trialing' ? ' is-ok' : key === 'pending' ? ' is-warn' : ' is-danger';
    return el('span', `dash-badge${tone}`, label);
}

function planLabel(plan) {
    return String(plan || 'plan').replace(/^./, (c) => c.toUpperCase());
}

function greeting(name) {
    const hour = new Date().getHours();
    const part = hour < 12
        ? (typeof t === 'function' ? t('dash.greeting.morning') : 'Good morning')
        : hour < 18
            ? (typeof t === 'function' ? t('dash.greeting.afternoon') : 'Good afternoon')
            : (typeof t === 'function' ? t('dash.greeting.evening') : 'Good evening');
    const first = String(name || '').trim().split(/\s+/)[0];
    return first ? `${part}, ${first}` : part;
}

function daysLeft(org) {
    if (!org.subscriptionEnds) return null;
    return Math.ceil((Number(org.subscriptionEnds) - Date.now()) / DAY_MS);
}

function paintBanner(board, org, member) {
    const banner = document.getElementById('dashBanner');
    const left = daysLeft(org);
    const trialSends = board.trial ? board.trial.sends : 500;
    let tone = '';
    let copy = '';
    let action = null;
    if (board.needsPlan) {
        tone = 'is-info';
        copy = board.canTrial
            ? `Your account is ready. Start a free ${board.trial ? board.trial.days : 14}-day trial to open Compose, contacts, and the inbox.`
            : 'Your account is ready. Choose a plan to open Compose, contacts, and the inbox.';
        action = [board.canTrial ? 'Start free trial' : 'Choose a plan', 'billing'];
    } else if (org.status === 'suspended') {
        tone = 'is-danger';
        copy = 'This institution is suspended. The platform admin has to restore it before mail can go out.';
    } else if (org.status === 'pending') {
        tone = 'is-warn';
        copy = 'This institution is waiting for the platform admin to activate its subscription.';
    } else if (org.status === 'trialing' && left != null && left <= 0) {
        tone = 'is-danger';
        copy = 'The free trial has ended. Choose a plan and pay for it to keep sending.';
        action = ['Choose a plan', 'billing'];
    } else if (org.status === 'trialing') {
        tone = left != null && left <= 3 ? 'is-warn' : 'is-info';
        copy = `Free trial: ${left} day${left === 1 ? '' : 's'} left and ${Math.max(0, trialSends - Number(org.sentThisMonth || 0)).toLocaleString()} trial sends to go.`;
        action = ['See plans', 'billing'];
    } else if (left != null && left <= 0) {
        tone = 'is-danger';
        copy = 'The subscription has ended. Pay for a plan to keep sending.';
        action = ['Choose a plan', 'billing'];
    } else if (left != null && left <= 30) {
        tone = 'is-warn';
        copy = `The subscription ends in ${left} day${left === 1 ? '' : 's'}.`;
        action = ['Renew', 'billing'];
    }
    if (member) action = null;
    banner.className = 'dash-banner' + (copy ? ` ${tone}` : ' hidden');
    banner.innerHTML = '';
    if (!copy) return;
    banner.appendChild(el('p', '', copy));
    if (action) {
        const link = el('a', 'btn-primary', action[0]);
        link.href = action[1];
        banner.appendChild(link);
    }
}

function paintCounts(counts, open) {
    const host = document.getElementById('dashCounts');
    host.innerHTML = '';
    [
        ['people', typeof t === 'function' ? t('dash.contacts') : 'Contacts', 'people'],
        ['segments', typeof t === 'function' ? t('dash.segments') : 'Audiences', 'people'],
        ['templates', typeof t === 'function' ? t('dash.templates') : 'Templates', 'templates'],
        ['events', typeof t === 'function' ? t('dash.events') : 'Saved lists', 'events'],
        ['campaigns', typeof t === 'function' ? t('dash.campaigns') : 'Campaigns', 'history'],
        ['replies', typeof t === 'function' ? t('dash.replies') : 'Replies', 'responses']
    ].forEach(([key, label, href]) => {
        const tile = el('a', 'dash-count');
        tile.href = open ? href : 'billing';
        const strong = el('strong', '', Number(counts[key] || 0).toLocaleString());
        strong.dataset.count = String(Number(counts[key] || 0));
        if (motionOk()) strong.textContent = '0';
        tile.append(strong, el('span', '', label));
        host.appendChild(tile);
    });
}

const dashCampaignSelected = new Set();
const dashReplySelected = new Set();

async function deleteDashCampaigns(ids) {
    const clean = [...new Set(ids.map(String))].filter(Boolean);
    if (!clean.length) return;
    const label = clean.length === 1 ? 'this campaign' : `${clean.length} campaigns`;
    if (!window.confirm(`Delete ${label}? They move to Trash for 30 days, then the Recovery Vault.`)) return;
    try {
        if (typeof deleteHistoryMessages === 'function') {
            await deleteHistoryMessages(clean.map((id) => ({ id })), 'trash');
        } else {
            for (const id of clean) {
                await studioAction({ kind: 'history', action: 'delete', id, mode: 'trash' });
            }
        }
        clean.forEach((id) => dashCampaignSelected.delete(id));
        showToast(clean.length === 1 ? 'Campaign moved to Trash.' : `${clean.length} campaigns moved to Trash.`, 'success');
        await reloadStudioDashboard();
    } catch (err) {
        showToast(err && err.message ? err.message : 'Could not delete those campaigns.', 'error');
    }
}

function paintCampaigns(insights, open) {
    const panel = document.getElementById('dashCampaigns');
    const member = typeof isStudioMember === 'function' && isStudioMember();
    panel.innerHTML = '';
    const head = el('div', 'dash-panel-head');
    head.appendChild(el('h2', '', typeof t === 'function' ? t('dash.recent') : 'Recent campaigns'));
    const tools = el('div', 'notice-tools');
    const all = el('a', 'dash-panel-link', typeof t === 'function' ? t('dash.allReports') : 'All reports');
    all.href = 'insights';
    tools.appendChild(all);
    head.appendChild(tools);
    panel.appendChild(head);
    const rows = (insights.campaigns || []).slice(0, 8);
    const known = new Set(rows.map((row) => String(row.id)));
    Array.from(dashCampaignSelected).forEach((id) => {
        if (!known.has(id)) dashCampaignSelected.delete(id);
    });
    if (!member && rows.length) {
        const selectLabel = el('label', 'notice-select-all');
        const selectAll = document.createElement('input');
        selectAll.type = 'checkbox';
        const picked = rows.filter((row) => dashCampaignSelected.has(String(row.id)));
        selectAll.checked = picked.length === rows.length;
        selectAll.indeterminate = picked.length > 0 && picked.length < rows.length;
        selectAll.addEventListener('change', () => {
            rows.forEach((row) => {
                if (selectAll.checked) dashCampaignSelected.add(String(row.id));
                else dashCampaignSelected.delete(String(row.id));
            });
            paintCampaigns(insights, open);
        });
        selectLabel.append(selectAll, document.createTextNode(' Select'));
        const remove = el('button', 'btn-ghost btn-small', picked.length ? `Delete ${picked.length}` : 'Delete');
        remove.type = 'button';
        remove.disabled = picked.length === 0;
        remove.addEventListener('click', () => deleteDashCampaigns(picked.map((row) => row.id)));
        tools.prepend(remove);
        tools.prepend(selectLabel);
    }
    if (!rows.length) {
        const empty = el('div', 'dash-empty');
        empty.appendChild(el('p', '', 'No campaigns yet. The first send shows up here with its open and reply numbers.'));
        const start = el('a', 'btn-secondary', open ? 'Write the first mail' : 'Choose a plan first');
        start.href = open ? 'compose' : 'billing';
        empty.appendChild(start);
        panel.appendChild(empty);
        return;
    }
    const wrap = el('div', 'dash-table-wrap');
    const table = el('table', 'dash-table');
    const th = (key, fallback) => (typeof t === 'function' ? t(key) : fallback);
    const headRow = el('tr');
    if (!member) headRow.appendChild(el('th', 'row-check', ''));
    [th('dash.subject', 'Subject'), th('dash.sent', 'Sent'), th('dash.opens', 'Opens'), th('dash.clicks', 'Clicks'), th('dash.replies', 'Replies'), th('dash.date', 'Date')].forEach((label) => {
        headRow.appendChild(el('th', '', label));
    });
    if (!member) headRow.appendChild(el('th', '', ''));
    const thead = el('thead');
    thead.appendChild(headRow);
    table.appendChild(thead);
    const body = el('tbody');
    rows.forEach((row) => {
        const tr = el('tr');
        if (!member) {
            const pick = el('td', 'row-check');
            const box = document.createElement('input');
            box.type = 'checkbox';
            box.checked = dashCampaignSelected.has(String(row.id));
            box.setAttribute('aria-label', `Select ${row.subject || 'campaign'}`);
            box.addEventListener('change', () => {
                if (box.checked) dashCampaignSelected.add(String(row.id));
                else dashCampaignSelected.delete(String(row.id));
                paintCampaigns(insights, open);
            });
            pick.appendChild(box);
            tr.appendChild(pick);
        }
        tr.append(
            el('td', 'dash-table-subject', row.subject || 'Untitled'),
            el('td', '', String(row.delivered || 0)),
            el('td', '', `${row.openRate || 0}%`),
            el('td', '', `${row.clickRate || 0}%`),
            el('td', '', String(row.replied || 0)),
            el('td', 'dash-table-date', row.createdAt ? formatStudioDate(row.createdAt) : '—')
        );
        if (!member) {
            const action = el('td', 'cell-actions');
            const button = el('button', 'btn-secondary btn-small is-danger', 'Delete');
            button.type = 'button';
            button.addEventListener('click', () => deleteDashCampaigns([row.id]));
            action.appendChild(button);
            tr.appendChild(action);
        }
        body.appendChild(tr);
    });
    table.appendChild(body);
    wrap.appendChild(table);
    panel.appendChild(wrap);
}

function paintPlan(board, org) {
    const panel = document.getElementById('dashQuota');
    panel.innerHTML = '';
    panel.appendChild(el('h2', '', typeof t === 'function' ? t('dash.subscription') : 'Subscription'));
    const name = board.needsPlan ? 'No plan yet' : `${planLabel(org.plan)} plan`;
    const top = el('div', 'dash-plan-top');
    top.append(el('strong', 'dash-plan-name', name), statusBadge(board.needsPlan ? 'pending' : org.status));
    panel.appendChild(top);

    const left = daysLeft(org);
    const trial = org.status === 'trialing';
    const term = el('p', 'dash-plan-term');
    if (board.needsPlan) term.textContent = board.canTrial ? 'Start a free trial to open the workspace.' : 'Pick a yearly plan to open the workspace.';
    else if (left == null) term.textContent = 'Open term with no end date.';
    else if (left <= 0) term.textContent = `${trial ? 'Trial ended' : 'Ended'} ${formatStudioDate(org.subscriptionEnds)}.`;
    else term.textContent = `${left} days left · ${trial ? 'trial ends' : 'renews'} ${formatStudioDate(org.subscriptionEnds)}`;
    panel.appendChild(term);

    const sent = Number(org.sentThisMonth || 0);
    const quota = Number(org.monthlyQuota || 0);
    const percent = quota ? Math.min(100, Math.round((sent / quota) * 100)) : 0;
    const ring = el('div', 'dash-ring');
    ring.style.setProperty('--p', String(percent));
    ring.setAttribute('aria-hidden', 'true');
    ring.innerHTML = '<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.5"></circle><circle class="dash-ring-value" cx="18" cy="18" r="15.5"></circle></svg><strong></strong>';
    ring.querySelector('strong').textContent = `${percent}%`;
    top.appendChild(ring);
    const usage = el('div', 'dash-plan-usage');
    usage.append(
        el('span', '', typeof t === 'function' ? t('dash.sendsMonth') : 'Sends this month'),
        el('strong', '', quota ? `${sent.toLocaleString()} / ${quota.toLocaleString()}` : sent.toLocaleString())
    );
    panel.appendChild(usage);
    const track = el('div', 'quota-track' + (percent >= 90 ? ' is-high' : ''));
    const fill = el('span', 'quota-fill');
    fill.style.width = motionOk() ? '0%' : `${percent}%`;
    track.appendChild(fill);
    if (motionOk()) requestAnimationFrame(() => { fill.style.width = `${percent}%`; });
    panel.appendChild(track);
    panel.appendChild(el('p', 'field-hint', quota
        ? `${percent}% used. The allowance resets at the start of each month.`
        : 'No monthly allowance until a plan is active.'));

    const seats = el('div', 'dash-plan-facts');
    seats.append(
        el('span', '', `${org.seats || 0} seats`),
        el('span', '', org.timezone || 'UTC'),
        el('span', '', org.country || 'No country set')
    );
    panel.appendChild(seats);
    if (typeof isStudioMember === 'function' && isStudioMember()) return;
    const link = el('a', board.needsPlan ? 'btn-primary' : 'btn-secondary', board.needsPlan ? (board.canTrial ? 'Start free trial' : 'Choose a plan') : 'Plans and renewal');
    link.href = 'billing';
    panel.appendChild(link);
}

async function deleteDashReplies(ids) {
    const clean = [...new Set(ids.map(Number))].filter((id) => id > 0);
    if (!clean.length) return;
    const label = clean.length === 1 ? 'this reply' : `${clean.length} replies`;
    if (!window.confirm(`Delete ${label}?`)) return;
    clean.forEach((id) => dashReplySelected.delete(id));
    const payload = await postLibrary({ kind: 'replies', action: 'delete', item: { ids: clean } }, { announce: true });
    if (!payload) return;
    showToast(clean.length === 1 ? 'Reply deleted.' : `${clean.length} replies deleted.`, 'success');
    await reloadStudioDashboard();
}

function paintActivity(replies, insights) {
    const activity = document.getElementById('dashActivity');
    activity.innerHTML = '';
    const head = el('div', 'dash-panel-head');
    head.appendChild(el('h2', '', typeof t === 'function' ? t('dash.latest') : 'Latest replies'));
    const list = (replies || []).slice(0, 6).filter((reply) => Number(reply.id) > 0);
    const member = typeof isStudioMember === 'function' && isStudioMember();
    const visible = list.map((reply) => Number(reply.id));
    Array.from(dashReplySelected).forEach((id) => {
        if (!visible.includes(id)) dashReplySelected.delete(id);
    });
    const tools = el('div', 'notice-tools');
    if (!member && list.length) {
        const selectAll = document.createElement('input');
        selectAll.type = 'checkbox';
        selectAll.setAttribute('aria-label', 'Select replies');
        const picked = visible.filter((id) => dashReplySelected.has(id));
        selectAll.checked = picked.length === visible.length;
        selectAll.indeterminate = picked.length > 0 && picked.length < visible.length;
        selectAll.addEventListener('change', () => {
            visible.forEach((id) => {
                if (selectAll.checked) dashReplySelected.add(id);
                else dashReplySelected.delete(id);
            });
            paintActivity(replies, insights);
        });
        const label = el('label', 'notice-select-all', 'Select');
        label.prepend(selectAll);
        const remove = el('button', 'btn-ghost btn-small', picked.length ? `Delete ${picked.length}` : 'Delete');
        remove.type = 'button';
        remove.disabled = picked.length === 0;
        remove.addEventListener('click', () => deleteDashReplies(picked));
        tools.append(label, remove);
    }
    const inboxLink = el('a', 'dash-panel-link', 'Open Inbox →');
    inboxLink.href = 'responses';
    tools.appendChild(inboxLink);
    head.appendChild(tools);
    activity.appendChild(head);
    const feed = el('div', 'activity-feed');
    list.forEach((reply) => {
        const id = Number(reply.id);
        const line = el('div', 'activity-line');
        if (!member) {
            const box = document.createElement('input');
            box.type = 'checkbox';
            box.className = 'notice-check';
            box.checked = dashReplySelected.has(id);
            box.setAttribute('aria-label', `Select ${reply.fromEmail || 'reply'}`);
            box.addEventListener('change', () => {
                if (box.checked) dashReplySelected.add(id);
                else dashReplySelected.delete(id);
                paintActivity(replies, insights);
            });
            line.appendChild(box);
        }
        const row = el('a', 'activity-row');
        row.href = 'responses';
        const who = reply.fromName || reply.fromEmail || 'Someone';
        row.append(el('span', 'activity-avatar', who.charAt(0).toUpperCase()));
        const text = el('span', 'activity-text');
        const snippet = String(reply.body || '').replace(/\s+/g, ' ').trim().slice(0, 120);
        text.append(
            el('strong', '', `${who}${reply.fromEmail && reply.fromName ? ` (${reply.fromEmail})` : ''}`),
            el('em', '', reply.subject || 'Response'),
            snippet ? el('small', 'dash-reply-snippet', snippet + (String(reply.body || '').length > 120 ? '…' : '')) : document.createTextNode('')
        );
        row.appendChild(text);
        line.appendChild(row);
        if (!member) {
            const button = el('button', 'btn-secondary btn-small is-danger', 'Delete');
            button.type = 'button';
            button.addEventListener('click', () => deleteDashReplies([id]));
            line.appendChild(button);
        }
        feed.appendChild(line);
    });
    if (!feed.children.length) {
        feed.appendChild(el('p', 'field-hint', insights.delivered
            ? 'No replies have come back yet. Whenever recipients click "Send a response" in your emails, their messages appear right here and in your Inbox.'
            : 'Replies land here and in your Inbox after you send your first reply-enabled email.'));
    }
    activity.appendChild(feed);
}

function paintActions(board, member) {
    const quick = document.getElementById('dashActions');
    quick.innerHTML = '';
    quick.appendChild(el('h2', '', typeof t === 'function' ? t('dash.quick') : 'Quick actions'));
    const list = el('div', 'dash-links');
    const links = member
        ? [
            ['nav.campaign', 'dash.writeMember', 'compose'],
            ['nav.responses', 'dash.threads', 'responses'],
            ['nav.people', 'dash.findColleague', 'people'],
            ['nav.settings', 'dash.yourSignin', 'settings']
        ]
        : [
            ['nav.campaign', 'dash.write', 'compose'],
            ['dash.import', 'dash.addPeople', 'people'],
            ['nav.responses', 'dash.readReplies', 'responses'],
            ['nav.insights', 'dash.metrics', 'insights'],
            ['nav.team', 'dash.manageTeam', 'team'],
            ['nav.billing', 'dash.planRenew', 'billing']
        ];
    links.forEach(([label, copy, href]) => {
        const link = el('a', 'dash-tile');
        const blocked = !board.open && href !== 'billing' && href !== 'team' && !href.startsWith('settings');
        link.href = blocked ? 'billing' : href;
        link.append(el('strong', '', typeof t === 'function' ? t(label) : label), el('span', '', typeof t === 'function' ? t(copy) : copy));
        list.appendChild(link);
    });
    quick.appendChild(list);
}

function paintReady(board) {
    const checks = board.ready || {};
    const ready = document.getElementById('dashReady');
    ready.innerHTML = '';
    const items = [
        [checks.subscription, 'dash.keepSub', 'billing'],
        [checks.mail, 'dash.connectMail', 'settings'],
        [checks.audience, 'dash.importFirst', 'people'],
        [checks.message, 'dash.saveTemplate', 'templates'],
        [checks.sent, 'dash.sendTest', 'compose']
    ];
    const done = items.filter(([ok]) => ok).length;
    const head = el('div', 'dash-panel-head');
    head.append(el('h2', '', typeof t === 'function' ? t('dash.setup') : 'First-time setup'), el('span', 'dash-panel-link', typeof t === 'function' ? t('dash.setupProgress', { done, total: items.length }) : `${done} of ${items.length} done`));
    ready.appendChild(head);
    const track = el('div', 'quota-track dash-setup-track');
    const fill = el('span', 'quota-fill');
    const setupPercent = Math.round((done / items.length) * 100);
    fill.style.width = motionOk() ? '0%' : `${setupPercent}%`;
    track.appendChild(fill);
    if (motionOk()) requestAnimationFrame(() => { fill.style.width = `${setupPercent}%`; });
    ready.appendChild(track);
    const grid = el('div', 'check-grid');
    items.forEach(([ok, label, href]) => {
        const row = el('a', `check-row${ok ? ' is-done' : ''}`);
        row.href = board.open || href === 'billing' || href === 'settings' ? href : 'billing';
        const mark = el('span', 'check-mark', '');
        mark.setAttribute('aria-hidden', 'true');
        row.append(mark, el('span', '', typeof t === 'function' ? t(label) : label));
        grid.appendChild(row);
    });
    ready.appendChild(grid);
}

let lastDash = null;
let lastReplies = [];

function paintDashboard(board, replies) {
    lastDash = board;
    lastReplies = replies || [];
    const org = board.organization || {};
    const insights = board.insights || {};
    const member = typeof isStudioMember === 'function' && isStudioMember();
    const user = board.user || {};
    const now = document.getElementById('dashNow');
    if (now) {
        now.textContent = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
    }
    document.getElementById('dashKicker').textContent = org.name || 'Institution';
    document.getElementById('dashTitle').textContent = greeting(user.name);
    document.getElementById('dashLead').textContent = member
        ? (typeof t === 'function' ? t('dash.memberLead') : 'Your inbox, the people you can write to, and compose stay on this workspace.')
        : (typeof t === 'function' ? t('dash.lead', { name: org.name || 'your institution' }) : `Here is how ${org.name || 'your institution'} is doing: mail sent, replies, and what is left to set up.`);

    const meta = document.getElementById('dashMeta');
    meta.innerHTML = '';
    meta.append(
        statusBadge(board.needsPlan ? 'pending' : org.status),
        el('span', 'dash-badge', board.needsPlan ? (typeof t === 'function' ? t('dash.noPlan') : 'No plan yet') : (typeof t === 'function' ? t('dash.plan', { plan: planLabel(org.plan) }) : `${planLabel(org.plan)} plan`)),
        el('span', 'dash-badge', org.timezone || 'UTC')
    );

    const actions = document.getElementById('dashHeroActions');
    actions.innerHTML = '';
    const campaign = el('a', 'btn-primary', board.open ? (typeof t === 'function' ? t('dash.compose') : 'Compose mail') : (board.canTrial ? (typeof t === 'function' ? t('dash.trial') : 'Start free trial') : (typeof t === 'function' ? t('dash.choosePlan') : 'Choose a plan')));
    campaign.href = board.open ? 'compose' : 'billing';
    const people = el('a', 'btn-secondary', typeof t === 'function' ? t('dash.import') : 'Import contacts');
    people.href = board.open ? 'people' : 'billing';
    const desk = el('a', 'btn-secondary', 'Letter desk');
    desk.href = board.open ? 'compose#letterDesk' : 'billing';
    actions.append(campaign, desk, people);

    paintBanner(board, org, member);

    const metrics = document.getElementById('dashMetrics');
    metrics.innerHTML = '';
    dashStatIdx = 0;
    const sent = org.sentThisMonth || 0;
    const quota = org.monthlyQuota || 0;
    const directory = board.directory || {};
    const remaining = Math.max(0, Number(quota || 0) - Number(sent || 0));
    metrics.append(
        statCard(typeof t === 'function' ? t('dash.delivered') : 'Mails delivered', Number(insights.delivered || 0).toLocaleString(), quota ? `${Number(sent).toLocaleString()} of ${Number(quota).toLocaleString()} sends this month` : 'Across every campaign', 'featured', insights.delivered || 0),
        statCard(typeof t === 'function' ? t('dash.openRate') : 'Open rate', `${insights.openRate || 0}%`, `${insights.opened || 0} opened`, 'accent', insights.openRate || 0),
        statCard(typeof t === 'function' ? t('dash.clickRate') : 'Click rate', `${insights.clickRate || 0}%`, `${insights.clicked || 0} clicked`, '', insights.clickRate || 0),
        statCard(typeof t === 'function' ? t('dash.replyRate') : 'Reply rate', `${insights.replyRate || 0}%`, `${insights.replied || 0} replies`, '', insights.replyRate || 0),
        statCard(typeof t === 'function' ? t('dash.bounceRate') : 'Bounce rate', `${insights.bounceRate || 0}%`, `${insights.bounced || 0} bounced`, '', insights.bounceRate || 0),
        statCard('Employees', Number(directory.employees || 0).toLocaleString(), `${Number(directory.external || 0).toLocaleString()} external contacts`, '', directory.employees || 0),
        statCard('Audiences', Number((board.counts || {}).segments || 0).toLocaleString(), `${Number((board.counts || {}).events || 0).toLocaleString()} saved lists`, '', (board.counts || {}).segments || 0),
        statCard('Allowance left', remaining.toLocaleString(), quota ? `${Number(sent).toLocaleString()} used this month` : 'No monthly cap until a plan is active', '', remaining),
        statCard('Seats', `${Number(directory.seatUsed || 0)} / ${Number(directory.seats || org.seats || 0)}`, `${Number(directory.unsubscribed || 0).toLocaleString()} unsubscribed`)
    );

    paintCounts(board.counts || {}, board.open);
    riseNumbers(metrics);
    riseNumbers(document.getElementById('dashCounts'));
    paintCampaigns(insights, board.open);
    paintPlan(board, org);
    paintActivity(replies, insights);
    paintActions(board, member);
    paintReady(board);
    paintNkabomHome();
}

async function paintNkabomHome() {
    const host = document.getElementById('nkabomHome');
    if (!host || typeof postLibrary !== 'function') return;
    const data = await postLibrary({ kind: 'nkabom', action: 'board' }, { announce: false });
    const board = data && data.board ? data.board : null;
    host.innerHTML = '';
    host.appendChild(el('p', 'nk-kicker', 'Nkabom'));
    host.appendChild(el('h2', '', 'One relationship, one story'));
    const pillars = el('div', 'nk-pillars');
    [
        ['know', 'Know', 'Timeline, score, and pipeline'],
        ['reach', 'Reach', 'WhatsApp, SMS, voice, journeys'],
        ['listen', 'Listen', 'Surveys that open tasks'],
        ['revenue', 'Get paid', 'MoMo, cards, and campaign revenue'],
        ['grow', 'Grow', 'Ask who to call today']
    ].forEach(([href, title, copy]) => {
        const link = el('a', 'nk-pillar');
        link.href = href;
        link.append(el('strong', '', title), el('span', '', copy));
        pillars.appendChild(link);
    });
    host.appendChild(pillars);
    if (!board || !board.next) return;
    board.next.forEach((person) => {
        const row = el('p', '', '');
        row.append(el('strong', '', person.name + '. '), document.createTextNode(person.action));
        host.appendChild(row);
    });
}

async function reloadStudioDashboard() {
    const [payload, replyPayload] = await Promise.all([
        studioFetchView('dashboard'),
        studioFetchView('replies').catch(() => ({ replies: [] }))
    ]);
    const board = payload.dashboard || {};
    if (board.organization) rememberStudioWorkspace({ organization: board.organization });
    paintDashboard(board, replyPayload.replies || []);
}

document.addEventListener('DOMContentLoaded', () => {
    reloadStudioDashboard().catch((err) => showToast(err.message, 'error'));
});
document.addEventListener('tha-locale', () => {
    if (lastDash) paintDashboard(lastDash, lastReplies);
});
document.addEventListener('tha-live', (event) => {
    const rows = Array.isArray(event.detail) ? event.detail : [];
    if (rows.some((r) => r && (r.topic === 'mail' || r.topic === 'notify' || r.topic === 'workspace'))) {
        reloadStudioDashboard().catch(() => {});
    }
});
