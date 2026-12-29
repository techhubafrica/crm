const helpState = {
    data: null,
    openedSupport: false
};

function helpT(key, vars, fallback) {
    if (typeof t === 'function') {
        const value = t(key, vars);
        if (value && value !== key) return value;
    }
    if (fallback != null) {
        if (vars && typeof vars === 'object') {
            return String(fallback).replace(/\{(\w+)\}/g, (_, name) => (
                vars[name] != null ? String(vars[name]) : `{${name}}`
            ));
        }
        return fallback;
    }
    return key;
}

function helpEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
}

function helpWhen(ms) {
    if (!ms) return '';
    if (typeof formatStudioDate === 'function') return formatStudioDate(ms);
    return new Date(Number(ms)).toLocaleString();
}

function helpStatusLabel(state) {
    if (state === 'operational') return helpT('help.status.operational', null, 'Operational');
    if (state === 'degraded') return helpT('help.status.degraded', null, 'Degraded');
    if (state === 'maintenance') return helpT('help.status.maintenance', null, 'Maintenance');
    return helpT('help.status.unknown', null, state || 'Unknown');
}

function helpStartedLabel(item) {
    const key = item && item.id ? `help.started.${item.id}` : '';
    if (key) {
        const translated = helpT(key, null, '');
        if (translated) return translated;
    }
    return (item && item.label) || '';
}

function openSupportChat(event) {
    if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
    const workspace = typeof readStudioWorkspace === 'function' ? readStudioWorkspace() : null;
    if (workspace && workspace.role === 'platform' && typeof platformAwayFromHome === 'function' && !platformAwayFromHome()) {
        window.location.href = 'admin#support';
        return;
    }
    if (typeof window.openStudioSupportChat === 'function') {
        window.openStudioSupportChat();
        return;
    }
    const launch = document.getElementById('supportLaunch');
    if (launch) {
        launch.dispatchEvent(new MouseEvent('click', { bubbles: false, cancelable: true }));
        return;
    }
    showToast(helpT('help.chat.unavailable', null, 'Support chat is available on institution pages after you sign in.'), 'info');
}

function paintHelpAlert(alerts) {
    const banner = document.getElementById('helpAlert');
    banner.innerHTML = '';
    if (!(alerts || []).length) {
        banner.classList.add('hidden');
        return;
    }
    const item = alerts[0];
    banner.className = `dash-banner${item.kind === 'access' ? ' is-warn' : ' is-info'}`;
    const text = helpEl('p');
    text.append(
        helpEl('strong', '', `${item.title}. `),
        document.createTextNode(item.body || '')
    );
    const link = helpEl('a', 'btn-secondary btn-small', helpT('help.alert.open', null, 'Open'));
    link.href = item.href || '#access';
    banner.append(text, link);
}

function paintStatus(status) {
    const grid = document.getElementById('helpStatusGrid');
    const overall = document.getElementById('helpStatusOverall');
    const note = document.getElementById('helpStatusNote');
    grid.innerHTML = '';
    overall.textContent = helpStatusLabel(status && status.overall);
    overall.className = `dash-panel-link help-state is-${(status && status.overall) || 'unknown'}`;
    if (status && status.note) {
        note.textContent = status.note;
    } else if (status && status.checkedAt) {
        note.textContent = helpT('help.status.checked', { when: helpWhen(status.checkedAt) }, `Checked ${helpWhen(status.checkedAt)}.`);
    } else {
        note.textContent = '';
    }
    (status && status.services || []).forEach((service) => {
        const card = helpEl('div', `help-service is-${service.state}`);
        card.append(
            helpEl('strong', '', service.name),
            helpEl('span', '', helpStatusLabel(service.state))
        );
        grid.appendChild(card);
    });
}

function paintStarted(items) {
    const host = document.getElementById('startedList');
    const count = document.getElementById('startedCount');
    host.innerHTML = '';
    const done = (items || []).filter((item) => item.done).length;
    const total = (items || []).length;
    count.textContent = helpT('help.started.ready', { done, total }, `${done} / ${total} ready`);
    (items || []).forEach((item) => {
        const row = helpEl('a', `check-row${item.done ? ' is-done' : ''}`);
        row.href = item.href || '#';
        const mark = helpEl('span', 'check-mark', '');
        mark.setAttribute('aria-hidden', 'true');
        row.append(mark, helpEl('span', '', helpStartedLabel(item)));
        host.appendChild(row);
    });
}

function paintReleases(items) {
    const host = document.getElementById('releaseList');
    host.innerHTML = '';
    if (!(items || []).length) {
        host.appendChild(helpEl('p', 'field-hint', helpT('help.releases.empty', null, 'No release notes yet.')));
        return;
    }
    items.forEach((item) => {
        const card = helpEl('article', 'release-card');
        card.append(
            helpEl('strong', '', item.title),
            helpEl('span', 'release-when', item.releasedOn || ''),
            helpEl('p', '', item.summary)
        );
        host.appendChild(card);
    });
}

function paintArticles(items) {
    const host = document.getElementById('helpArticles');
    host.innerHTML = '';
    (items || []).forEach((item) => {
        const card = helpEl('article', 'help-article');
        card.id = `guide-${item.id}`;
        card.append(
            helpEl('h3', '', item.title),
            helpEl('p', '', item.body)
        );
        host.appendChild(card);
    });
}

function paintAccess(data) {
    const panel = document.getElementById('accessPanel');
    const state = document.getElementById('accessState');
    const log = document.getElementById('accessLog');
    panel.innerHTML = '';
    log.innerHTML = '';
    const access = data.access;
    const canManage = Boolean(data.canManage);
    state.textContent = access
        ? (access.status === 'active'
            ? helpT('help.access.open', null, 'Session open')
            : helpT('help.access.waiting', null, 'Waiting for approval'))
        : helpT('help.access.none', null, 'No active session');

    if (!access) {
        const idle = helpPlatformHome()
            ? 'There is no open session in this workspace. Institutions approve a visit from their own Help page before you can look inside.'
            : helpT('help.access.idle', null, 'There is no open support session. If Tech Hub Africa needs to look inside, they will ask first.');
        panel.appendChild(helpEl('p', 'field-hint', idle));
        if (canManage) {
            const form = helpEl('form', 'help-grant');
            form.innerHTML = `
                <div class="form-section">
                    <label class="form-label" for="grantReason">${helpT('help.access.grant', null, 'Grant temporary access')}</label>
                    <input class="modern-input" id="grantReason" maxlength="500" placeholder="${helpT('help.access.reasonPh', null, 'Reason shown on the audit log')}">
                </div>
                <div class="field-pair">
                    <div class="form-section">
                        <label class="form-label" for="grantMinutes">${helpT('help.access.duration', null, 'Duration')}</label>
                        <select class="modern-input" id="grantMinutes">
                            <option value="15">15 minutes</option>
                            <option value="30" selected>30 minutes</option>
                            <option value="60">60 minutes</option>
                            <option value="120">2 hours</option>
                        </select>
                    </div>
                </div>
                <div class="help-scopes" id="grantScopes"></div>
                <div class="form-actions"><button class="btn-secondary" type="submit">${helpT('help.access.grantBtn', null, 'Grant support access')}</button></div>
            `;
            const scopes = form.querySelector('#grantScopes');
            Object.entries(data.scopeCatalog || {}).forEach(([key, label]) => {
                const row = helpEl('label', 'switch-row');
                const input = document.createElement('input');
                input.type = 'checkbox';
                input.name = 'scope';
                input.value = key;
                input.checked = key === 'settings' || key === 'domain' || key === 'errors';
                row.append(input, helpEl('span', 'switch-copy', label));
                scopes.appendChild(row);
            });
            form.addEventListener('submit', async (event) => {
                event.preventDefault();
                const picked = [...form.querySelectorAll('input[name="scope"]:checked')].map((node) => node.value);
                const payload = await postLibrary({
                    kind: 'help',
                    action: 'access_grant',
                    item: {
                        reason: form.querySelector('#grantReason').value.trim(),
                        minutes: Number(form.querySelector('#grantMinutes').value),
                        scopes: picked
                    }
                }, { announce: true });
                if (!payload) return;
                showToast(helpT('help.access.granted', null, 'Support access granted.'), 'success');
                await loadHelp();
            });
            panel.appendChild(form);
        }
    } else if (access.status === 'requested') {
        const card = helpEl('div', 'help-access-card is-request');
        card.append(
            helpEl('strong', '', helpT('help.access.requesting', { agent: access.agent }, `${access.agent} is requesting access`)),
            helpEl('p', '', access.reason || ''),
            helpEl('p', 'field-hint', helpT(
                'help.access.scopes',
                { scopes: (access.scopeLabels || []).join(', ') || 'Email settings', minutes: access.minutes },
                `Scopes: ${(access.scopeLabels || []).join(', ') || 'Email settings'} · ${access.minutes} minutes`
            ))
        );
        if (canManage) {
            const actions = helpEl('div', 'form-actions');
            const approve = helpEl('button', 'btn-primary', helpT('help.access.approve', { minutes: access.minutes }, `Allow for ${access.minutes} minutes`));
            approve.type = 'button';
            const deny = helpEl('button', 'btn-secondary', helpT('help.access.deny', null, 'Deny'));
            deny.type = 'button';
            approve.addEventListener('click', async () => {
                const payload = await postLibrary({
                    kind: 'help',
                    action: 'access_decide',
                    item: { id: access.id, decision: 'approve', minutes: access.minutes }
                }, { announce: true });
                if (!payload) return;
                showToast(helpT('help.access.approved', null, 'Support access approved.'), 'success');
                await loadHelp();
            });
            deny.addEventListener('click', async () => {
                const payload = await postLibrary({
                    kind: 'help',
                    action: 'access_decide',
                    item: { id: access.id, decision: 'deny' }
                }, { announce: true });
                if (!payload) return;
                showToast(helpT('help.access.denied', null, 'Request denied.'), 'success');
                await loadHelp();
            });
            actions.append(approve, deny);
            card.appendChild(actions);
        } else {
            card.appendChild(helpEl('p', 'field-hint', helpT('help.access.needAdmin', null, 'An owner or admin must approve this request.')));
        }
        panel.appendChild(card);
    } else if (access.status === 'active') {
        const card = helpEl('div', 'help-access-card is-active');
        const left = access.expiresAt ? Math.max(0, Math.round((access.expiresAt - Date.now()) / 60000)) : access.minutes;
        card.append(
            helpEl('strong', '', helpT('help.access.active', null, 'Campaign Studio Support is in your workspace')),
            helpEl('p', '', helpT('help.access.agent', { agent: access.agent }, `Agent: ${access.agent}`)),
            helpEl('p', '', access.reason || ''),
            helpEl('p', 'field-hint', helpT(
                'help.access.expires',
                { scopes: (access.scopeLabels || []).join(', '), minutes: left },
                `Access: ${(access.scopeLabels || []).join(', ')} · expires in about ${left} minute(s)`
            ))
        );
        if (canManage) {
            const revoke = helpEl('button', 'btn-secondary is-danger', helpT('help.access.revoke', null, 'Revoke access'));
            revoke.type = 'button';
            revoke.addEventListener('click', async () => {
                const payload = await postLibrary({
                    kind: 'help',
                    action: 'access_revoke',
                    item: { id: access.id }
                }, { announce: true });
                if (!payload) return;
                showToast(helpT('help.access.revoked', null, 'Support access revoked.'), 'success');
                await loadHelp();
            });
            card.appendChild(revoke);
        }
        panel.appendChild(card);
    }

    (data.accessLog || []).forEach((item) => {
        const row = helpEl('div', 'access-row');
        const copy = helpEl('div');
        copy.append(
            helpEl('strong', '', `${item.status} · ${item.agent}`),
            helpEl('span', '', `${item.reason || ''} · ${(item.scopeLabels || []).join(', ')}`)
        );
        row.append(copy, helpEl('span', 'access-when', helpWhen(item.at)));
        log.appendChild(row);
    });
}

function helpLabel(value, fallback) {
    const text = String(value || fallback || '').replace(/[_-]+/g, ' ').trim();
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
}

function helpPlatformHome() {
    const workspace = typeof readStudioWorkspace === 'function' ? readStudioWorkspace() : null;
    return Boolean(workspace && workspace.role === 'platform' && typeof platformAwayFromHome === 'function' && !platformAwayFromHome());
}

function paintSupport(data) {
    const peek = document.getElementById('supportPeek');
    const ticketState = document.getElementById('ticketState');
    peek.innerHTML = '';
    peek.className = 'help-thread';
    const ticket = data.ticket;
    const platformHome = helpPlatformHome();
    ticketState.textContent = ticket
        ? helpLabel(ticket.status, 'Open')
        : helpT('help.support.none', null, 'No open ticket');
    if (ticket) {
        peek.appendChild(helpEl(
            'p',
            '',
            `${ticket.subject || helpT('help.support.request', null, 'Support request')} · ${helpLabel(ticket.category, 'General')} · ${helpLabel(ticket.priority, 'Normal')}`
        ));
    }
    const messages = data.messages || [];
    if (!messages.length) {
        const empty = platformHome
            ? 'Institution messages are in the support inbox. Open it to read and reply.'
            : helpT('help.support.empty', null, 'No messages yet. Open the chat when you need a human specialist.');
        peek.appendChild(helpEl('p', 'field-hint', empty));
        return;
    }
    messages.slice(-4).forEach((message) => {
        const row = helpEl('p', `support-bubble is-${message.role === 'platform' ? 'team' : 'mine'}`);
        row.textContent = message.body;
        peek.appendChild(row);
    });
}

const helpAuditSelected = new Set();

function helpCanDeleteAudit() {
    const workspace = typeof readStudioWorkspace === 'function' ? readStudioWorkspace() : null;
    return Boolean(workspace && ['owner', 'admin', 'platform'].includes(workspace.role));
}

function paintAudit(rows) {
    const section = document.getElementById('audit');
    const host = document.getElementById('orgAudit');
    const tools = document.getElementById('orgAuditTools');
    const selectAll = document.getElementById('orgAuditSelect');
    const remove = document.getElementById('orgAuditDelete');
    host.innerHTML = '';
    const list = rows || [];
    if (!list.length) {
        const showEmpty = location.hash === '#audit' || helpCanDeleteAudit();
        section.hidden = !showEmpty;
        if (tools) tools.hidden = true;
        if (showEmpty) {
            host.appendChild(helpEl('p', 'field-hint', 'No audit events recorded yet for this workspace.'));
        }
        return;
    }
    section.hidden = false;
    const canDelete = helpCanDeleteAudit();
    if (tools) tools.hidden = !canDelete;
    const visible = list.map((item) => Number(item.id)).filter((id) => id > 0);
    Array.from(helpAuditSelected).forEach((id) => {
        if (!visible.includes(id)) helpAuditSelected.delete(id);
    });
    const picked = visible.filter((id) => helpAuditSelected.has(id));
    if (selectAll) {
        selectAll.checked = visible.length > 0 && picked.length === visible.length;
        selectAll.indeterminate = picked.length > 0 && picked.length < visible.length;
        selectAll.disabled = !canDelete || visible.length === 0;
    }
    if (remove) {
        remove.disabled = picked.length === 0;
        remove.textContent = picked.length ? `Delete ${picked.length}` : 'Delete';
    }
    list.forEach((item) => {
        const id = Number(item.id);
        const row = helpEl('div', 'access-row');
        const copy = helpEl('div');
        copy.append(
            helpEl('strong', '', helpLabel(String(item.action || 'event').replace(/\./g, ' '), 'Event')),
            helpEl('span', '', [item.email, item.detail].filter(Boolean).join(' · '))
        );
        if (canDelete && id > 0) {
            const box = document.createElement('input');
            box.type = 'checkbox';
            box.className = 'notice-check';
            box.checked = helpAuditSelected.has(id);
            box.setAttribute('aria-label', `Select ${item.action || 'audit entry'}`);
            box.addEventListener('change', () => {
                if (box.checked) helpAuditSelected.add(id);
                else helpAuditSelected.delete(id);
                paintAudit(list);
            });
            row.appendChild(box);
        }
        row.append(copy, helpEl('span', 'access-when', helpWhen(item.at || item.created_at)));
        if (canDelete && id > 0) {
            const button = helpEl('button', 'btn-secondary btn-small is-danger', 'Delete');
            button.type = 'button';
            button.addEventListener('click', () => deleteOrgAudit([id], list));
            row.appendChild(button);
        }
        host.appendChild(row);
    });
}

async function deleteOrgAudit(ids) {
    const clean = [...new Set(ids.map(Number))].filter((id) => id > 0);
    if (!clean.length) return;
    const label = clean.length === 1 ? 'this audit entry' : `${clean.length} audit entries`;
    if (!window.confirm(`Delete ${label}? This cannot be undone.`)) return;
    clean.forEach((id) => helpAuditSelected.delete(id));
    const payload = await postLibrary({ kind: 'help', action: 'audit_delete', item: { ids: clean, orgOnly: true } }, { announce: true });
    if (!payload) return;
    showToast(clean.length === 1 ? 'Audit entry deleted.' : `${clean.length} audit entries deleted.`, 'success');
    if (Array.isArray(payload.audit)) {
        if (helpState.data) helpState.data.audit = payload.audit;
        paintAudit(payload.audit);
    }
    else loadHelp().catch((err) => showToast(err.message, 'error'));
}

function paintHelp(data) {
    helpState.data = data;
    const meta = document.getElementById('helpMeta');
    meta.innerHTML = '';
    meta.appendChild(helpEl('span', 'dash-badge', helpStatusLabel(data.status && data.status.overall)));
    if (data.unread) {
        meta.appendChild(helpEl('span', 'dash-badge', helpT('help.unread', { count: data.unread }, `${data.unread} unread`)));
    }
    paintHelpAlert(data.alerts || []);
    paintStatus(data.status || {});
    paintStarted(data.started || []);
    paintReleases(data.releases || []);
    paintArticles(data.articles || []);
    paintAccess(data);
    paintSupport(data);
    paintAudit(data.audit || []);
    if (typeof applyStudioLocale === 'function') applyStudioLocale(document.querySelector('.studio-main') || document);
    const platformHome = helpPlatformHome();
    if (platformHome) {
        const notices = document.getElementById('helpNotices');
        const ask = document.getElementById('helpOpenChat');
        const askAlt = document.getElementById('helpOpenChatAlt');
        const hint = document.querySelector('#support .field-hint');
        if (notices) notices.href = 'admin#notifications';
        if (ask) ask.textContent = 'Open support inbox';
        if (askAlt) askAlt.textContent = 'Open support inbox';
        if (hint) hint.textContent = 'Messages from institutions are in the support inbox. A reply shows up in their chat.';
    }
    if (location.hash === '#support') {
        const section = document.getElementById('support');
        if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (!helpState.openedSupport) {
            helpState.openedSupport = true;
            openSupportChat();
        }
        return;
    }
    if (location.hash) {
        const target = document.querySelector(location.hash);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

async function loadHelp() {
    const payload = await studioFetchView('help');
    paintHelp(payload);
}

document.addEventListener('DOMContentLoaded', () => {
    const orgAuditSelect = document.getElementById('orgAuditSelect');
    if (orgAuditSelect) {
        orgAuditSelect.addEventListener('change', (event) => {
            const rows = (helpState.data && helpState.data.audit) || [];
            rows.forEach((item) => {
                const id = Number(item.id);
                if (!(id > 0)) return;
                if (event.target.checked) helpAuditSelected.add(id);
                else helpAuditSelected.delete(id);
            });
            paintAudit(rows);
        });
    }
    const orgAuditDelete = document.getElementById('orgAuditDelete');
    if (orgAuditDelete) {
        orgAuditDelete.addEventListener('click', () => {
            const rows = (helpState.data && helpState.data.audit) || [];
            const visible = new Set(rows.map((item) => Number(item.id)));
            deleteOrgAudit([...helpAuditSelected].filter((id) => visible.has(id)));
        });
    }
    document.getElementById('helpRefresh').addEventListener('click', () => {
        loadHelp().catch((err) => showToast(err.message, 'error'));
    });
    document.getElementById('helpOpenChat').addEventListener('click', openSupportChat);
    document.getElementById('helpOpenChatAlt').addEventListener('click', openSupportChat);
    loadHelp().catch((err) => showToast(err.message, 'error'));
});

document.addEventListener('tha-workspace', () => {
    if (!helpState.data) return;
    loadHelp().catch(() => { /* ignore soft refresh errors */ });
});

document.addEventListener('tha-locale', () => {
    if (helpState.data) paintHelp(helpState.data);
});

document.addEventListener('tha-live', (event) => {
    const rows = Array.isArray(event.detail) ? event.detail : [];
    const relevant = rows.some((row) => row && (row.topic === 'support' || row.topic === 'notify' || row.topic === 'workspace'));
    if (!relevant) return;
    loadHelp().catch(() => { /* keep the page if the refresh misses */ });
});
