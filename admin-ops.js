function opsMark(ok) {
    return ok ? 'Verified' : 'Not seen';
}

function paintAdminOps(ops, board) {
    ops = ops || adminState.ops || {};
    board = board || adminState.board || {};
    paintPlanCatalog(ops.plans || board.plans || []);
    paintNoticeTargets(board.organizations || []);
    paintNoticeHistory(ops.notices || []);
    paintSecurityForm(ops.settings || {});
    paintLoginActivity(ops);
    paintInfrastructure(ops);
    paintMonitoring(ops.mail || {});
    paintAnalytics(board, ops);
    paintPlatformSettings(ops.settings || {});
    paintTicketAssignees(ops.staff || []);
}

const planSelected = new Set();
const BUILTIN_PLANS = new Set(['starter', 'institution', 'campus', 'global', 'free']);

function planCanDelete(plan) {
    return plan && plan.id && !BUILTIN_PLANS.has(String(plan.id));
}

async function deletePlans(ids) {
    const clean = [...new Set(ids.map(String))].filter((id) => id && !BUILTIN_PLANS.has(id));
    if (!clean.length) return;
    const label = clean.length === 1 ? clean[0] : `${clean.length} plans`;
    if (!window.confirm(`Delete ${label}? Institutions using a plan must be moved first. This cannot be undone.`)) return;
    const payload = await adminPost(
        { kind: 'platform', action: 'plan_delete', item: { ids: clean } },
        clean.length === 1 ? 'Plan deleted.' : `${clean.length} plans deleted.`
    );
    if (!payload) return;
    clean.forEach((id) => planSelected.delete(id));
    if (payload.plans && adminState.ops) adminState.ops.plans = payload.plans;
    if (payload.plans) paintPlanCatalog(payload.plans);
    if (payload.warning) showToast(payload.warning, 'info');
}

function paintBillingKpis(plans, board) {
    const host = document.getElementById('adminBillingKpis');
    if (!host) return;
    const orgs = ((board || adminState.board || {}).organizations || []).filter((o) => Number(o.id) !== 1);
    const active = orgs.filter((o) => o.status === 'active').length;
    const trials = orgs.filter((o) => o.status === 'trialing').length;
    const subs = ((board || adminState.board || {}).subscriptions || []).length;
    const activePlans = (plans || []).filter((p) => p.active !== false).length;
    const estArr = orgs.filter((o) => o.status === 'active').reduce((sum, o) => {
        const match = (plans || []).find((p) => p.id === o.plan);
        return sum + Number((match && match.amountCents) || 0);
    }, 0);
    host.innerHTML = [
        { label: 'Active Plans', value: String(activePlans), sub: `${(plans || []).length} total in catalog` },
        { label: 'Paid Institutions', value: String(active), sub: `${trials} on free trial` },
        { label: 'Est. Annual Value', value: typeof formatStudioMoney === 'function' ? formatStudioMoney(estArr) : `$${(estArr / 100).toFixed(0)}`, sub: 'Active subscriptions' },
        { label: 'Billing Records', value: String(subs), sub: 'Tracked terms & renewals' }
    ].map((k) => `<div class="sp-billing-kpi"><span>${k.label}</span><strong>${k.value}</strong><small>${k.sub}</small></div>`).join('');
}

function paintPlanCatalog(plans) {
    const host = document.getElementById('adminPlanList');
    if (!host) return;
    paintBillingKpis(plans || [], adminState.board || {});
    if (Array.isArray(plans) && plans.length) {
        const pickers = ['orgPlan', 'editOrgPlan', 'noticePlan'];
        pickers.forEach((pickerId) => {
            const sel = document.getElementById(pickerId);
            if (!sel) return;
            const prev = sel.value;
            sel.innerHTML = '';
            if (pickerId === 'noticePlan') sel.appendChild(new Option('All plans', ''));
            plans.forEach((p) => {
                if (p.id === 'free' && pickerId !== 'noticePlan') return;
                sel.appendChild(new Option(p.name || p.id, p.id));
            });
            if (prev && [...sel.options].some((o) => o.value === prev)) sel.value = prev;
            if (typeof refreshSelect === 'function') refreshSelect(sel);
        });
    }
    const known = new Set((plans || []).map((plan) => String(plan.id)));
    Array.from(planSelected).forEach((id) => {
        if (!known.has(id)) planSelected.delete(id);
    });
    host.innerHTML = '';
    const removable = (plans || []).filter(planCanDelete);
    if (removable.length) {
        const bar = adminEl('div', 'notice-tools plan-delete-tools');
        const selectLabel = adminEl('label', 'notice-select-all');
        const selectAll = document.createElement('input');
        selectAll.type = 'checkbox';
        const picked = removable.filter((plan) => planSelected.has(String(plan.id)));
        selectAll.checked = removable.length > 0 && picked.length === removable.length;
        selectAll.indeterminate = picked.length > 0 && picked.length < removable.length;
        selectAll.addEventListener('change', () => {
            removable.forEach((plan) => {
                if (selectAll.checked) planSelected.add(String(plan.id));
                else planSelected.delete(String(plan.id));
            });
            paintPlanCatalog(plans);
        });
        selectLabel.append(selectAll, document.createTextNode(' Select custom plans'));
        const remove = adminButton(picked.length ? `Delete ${picked.length}` : 'Delete selected', 'btn-ghost btn-small', () => deletePlans(picked.map((plan) => plan.id)));
        remove.disabled = picked.length === 0;
        bar.append(selectLabel, remove);
        host.appendChild(bar);
    }

    const grid = adminEl('div', 'sp-plan-grid');
    const checkSvg = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
    (plans || []).forEach((plan) => {
        const isPopular = String(plan.id) === 'institution';
        const isCustom = planCanDelete(plan);
        const card = adminEl('article', 'sp-plan-card' + (isPopular ? ' is-popular' : ''));
        card.dataset.tier = String(plan.id || 'custom').toLowerCase();

        const top = adminEl('div', 'sp-plan-top');
        const titleWrap = adminEl('div', 'sp-plan-title-wrap');
        if (isCustom) {
            const box = document.createElement('input');
            box.type = 'checkbox';
            box.checked = planSelected.has(String(plan.id));
            box.setAttribute('aria-label', `Select ${plan.name || plan.id}`);
            box.addEventListener('click', (e) => e.stopPropagation());
            box.addEventListener('change', () => {
                if (box.checked) planSelected.add(String(plan.id));
                else planSelected.delete(String(plan.id));
                paintPlanCatalog(plans);
            });
            titleWrap.appendChild(box);
        }
        titleWrap.appendChild(adminEl('h3', '', plan.name || plan.id));
        top.appendChild(titleWrap);

        if (plan.active === false) {
            top.appendChild(adminEl('span', 'sp-plan-badge is-off', 'Paused'));
        } else if (isPopular) {
            top.appendChild(adminEl('span', 'sp-plan-badge is-popular', 'Popular'));
        } else if (isCustom) {
            top.appendChild(adminEl('span', 'sp-plan-badge is-custom', 'Custom'));
        } else {
            top.appendChild(adminEl('span', 'sp-plan-badge is-current', 'Active'));
        }

        const priceRow = adminEl('div', 'sp-plan-price-row');
        priceRow.append(
            adminEl('strong', 'sp-plan-price', formatStudioMoney(plan.amountCents)),
            adminEl('span', 'sp-plan-period', '/ year')
        );

        const blurb = adminEl('p', 'sp-plan-blurb', plan.blurb || 'Full CRM, campaigns, analytics, and dedicated SMTP support.');

        const list = adminEl('ul', 'sp-plan-features');
        const contactsVal = Number(plan.contactsLimit || 0);
        list.innerHTML = [
            `<li>${checkSvg}<span><strong>${Number(plan.sends || 0).toLocaleString()}</strong> sends / month</span></li>`,
            `<li>${checkSvg}<span>Up to <strong>${Number(plan.seats || 1).toLocaleString()}</strong> team seats</span></li>`,
            `<li>${checkSvg}<span>${contactsVal > 0 ? `<strong>${contactsVal.toLocaleString()}</strong> contacts` : 'Unlimited contacts'}</span></li>`,
            `<li>${checkSvg}<span>Plan ID: <code>${String(plan.id || '')}</code></span></li>`
        ].join('');

        const foot = adminEl('div', 'sp-plan-foot');
        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'btn-secondary btn-small sp-export-btn';
        editBtn.style.flex = '1';
        editBtn.style.justifyContent = 'center';
        editBtn.innerHTML = `${(window.STUDIO_ICONS && window.STUDIO_ICONS.edit) || ''}<span>Edit plan</span>`;
        editBtn.addEventListener('click', () => {
            document.getElementById('planId').value = plan.id;
            document.getElementById('planName').value = plan.name || '';
            document.getElementById('planSends').value = plan.sends || 0;
            document.getElementById('planSeats').value = plan.seats || 1;
            document.getElementById('planAmount').value = plan.amountCents || 0;
            document.getElementById('planContacts').value = plan.contactsLimit || 0;
            document.getElementById('planBlurb').value = plan.blurb || '';
            const modalTitle = document.getElementById('adminPlanModalTitle');
            if (modalTitle) modalTitle.textContent = `Edit ${plan.name || plan.id} plan`;
            if (typeof openStudioModal === 'function') openStudioModal('adminPlanModal', '#planName');
        });
        foot.appendChild(editBtn);

        if (isCustom) {
            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'sp-icon-btn is-danger';
            delBtn.title = `Delete ${plan.name || plan.id}`;
            delBtn.setAttribute('aria-label', `Delete ${plan.name || plan.id}`);
            delBtn.innerHTML = (window.STUDIO_ICONS && window.STUDIO_ICONS.trash) || '×';
            delBtn.addEventListener('click', () => deletePlans([plan.id]));
            foot.appendChild(delBtn);
        }

        card.append(top, priceRow, blurb, list, foot);
        grid.appendChild(card);
    });
    host.appendChild(grid);
}

function paintNoticeTargets(orgs) {
    const select = document.getElementById('noticeOrg');
    if (!select) return;
    const current = select.value;
    select.innerHTML = '';
    select.appendChild(new Option('Every institution', '0'));
    orgs.forEach((org) => {
        if (Number(org.id) === 1) return;
        select.appendChild(new Option(org.name, String(org.id)));
    });
    if (current) select.value = current;
}

const noticeHistorySelected = new Set();

function rememberNoticeHistory(payload, message) {
    if (!payload || !payload.ok) return;
    if (adminState.ops) adminState.ops.notices = payload.notices || [];
    if (adminState.board) adminState.board.notice = payload.notice || null;
    paintNoticeHistory(payload.notices || []);
    if (typeof paintNotice === 'function') paintNotice(adminState.board || {});
    if (message && typeof showToast === 'function') showToast(message, 'success');
}

function paintNoticeHistory(notices) {
    const host = document.getElementById('adminNoticeHistory');
    if (!host) return;
    host.innerHTML = '';
    const known = new Set((notices || []).map((item) => Number(item.id)));
    Array.from(noticeHistorySelected).forEach((id) => {
        if (!known.has(id)) noticeHistorySelected.delete(id);
    });
    if (!notices.length) {
        host.appendChild(adminEl('p', 'field-hint', 'No announcements yet.'));
        return;
    }
    const bar = adminEl('div', 'notice-tools');
    const selectLabel = adminEl('label', 'notice-select-all');
    const selectAll = document.createElement('input');
    selectAll.type = 'checkbox';
    const picked = notices.filter((item) => noticeHistorySelected.has(Number(item.id)));
    selectAll.checked = picked.length === notices.length;
    selectAll.indeterminate = picked.length > 0 && picked.length < notices.length;
    selectAll.addEventListener('change', () => {
        notices.forEach((item) => {
            if (selectAll.checked) noticeHistorySelected.add(Number(item.id));
            else noticeHistorySelected.delete(Number(item.id));
        });
        paintNoticeHistory(notices);
    });
    selectLabel.append(selectAll, document.createTextNode(' Select'));
    const remove = adminButton(picked.length ? `Delete ${picked.length}` : 'Delete', 'btn-ghost btn-small', async () => {
        const ids = notices.map((item) => Number(item.id)).filter((id) => noticeHistorySelected.has(id));
        if (!ids.length) return;
        if (!window.confirm(`Delete ${ids.length} announcement${ids.length === 1 ? '' : 's'}? This cannot be undone.`)) return;
        const payload = await adminPost({ kind: 'platform', action: 'notice_delete', item: { ids } }, '');
        ids.forEach((id) => noticeHistorySelected.delete(id));
        rememberNoticeHistory(payload, ids.length === 1 ? 'Announcement deleted.' : `${ids.length} announcements deleted.`);
    });
    remove.disabled = picked.length === 0;
    bar.append(selectLabel, remove);
    host.appendChild(bar);
    notices.forEach((item) => {
        const card = adminEl('article', 'sub-record');
        const head = adminEl('div', 'sub-record-head');
        const check = document.createElement('input');
        check.type = 'checkbox';
        check.className = 'notice-check';
        check.checked = noticeHistorySelected.has(Number(item.id));
        check.setAttribute('aria-label', `Select ${item.title || 'announcement'}`);
        check.addEventListener('change', () => {
            if (check.checked) noticeHistorySelected.add(Number(item.id));
            else noticeHistorySelected.delete(Number(item.id));
            paintNoticeHistory(notices);
        });
        const label = item.title
            ? `${item.title} · ${item.kind || 'feature'} · ${item.active ? 'live' : (item.scheduledAt ? 'scheduled' : 'ended')}`
            : `${item.kind || 'feature'} · ${item.active ? 'live' : (item.scheduledAt ? 'scheduled' : 'ended')}`;
        const title = adminEl('span', 'notice-select-all');
        title.append(check, adminEl('strong', '', label));
        head.append(title);
        head.appendChild(adminButton('Delete', 'btn-secondary btn-small is-danger', async () => {
            const preview = (item.title || item.message || 'this announcement').slice(0, 80);
            if (!window.confirm(`Delete “${preview}”? This cannot be undone.`)) return;
            const payload = await adminPost({ kind: 'platform', action: 'notice_delete', item: { ids: [item.id] } }, '');
            noticeHistorySelected.delete(Number(item.id));
            rememberNoticeHistory(payload, 'Announcement deleted.');
        }));
        card.append(head, adminEl('p', '', item.message));
        host.appendChild(card);
    });
}

function paintSecurityForm(settings) {
    const set = (id, value) => {
        const node = document.getElementById(id);
        if (node && document.activeElement !== node) {
            if (node.type === 'checkbox') node.checked = Boolean(value);
            else node.value = value == null ? '' : value;
        }
    };
    set('secSession', settings.sessionDays);
    set('secLockout', settings.lockoutAttempts);
    set('secMinutes', settings.lockoutMinutes);
    set('secGoogle', settings.googleEnabled !== false);
    set('sec2faPlatform', settings.require2faPlatform);
    set('sec2faOrg', settings.require2faOrg);
}

const loginSelected = new Set();
const suspiciousSelected = new Set();

function suspiciousKey(item) {
    return `${item.email || ''}|${item.ip || ''}`;
}

function paintLoginActivity(ops) {
    const suspicious = ops.suspicious || [];
    const logins = ops.logins || [];
    const suspiciousKeys = suspicious.map(suspiciousKey).filter((key) => key !== '|');
    const loginIds = logins.map((item) => Number(item.id)).filter((id) => id > 0);
    Array.from(suspiciousSelected).forEach((key) => {
        if (!suspiciousKeys.includes(key)) suspiciousSelected.delete(key);
    });
    Array.from(loginSelected).forEach((id) => {
        if (!loginIds.includes(id)) loginSelected.delete(id);
    });
    syncBulkDelete('adminSuspiciousSelect', 'adminDeleteSuspicious', suspiciousKeys, suspiciousSelected);
    syncBulkDelete('adminLoginSelect', 'adminDeleteLogins', loginIds, loginSelected);

    const suspiciousHost = document.getElementById('adminSuspicious');
    if (suspiciousHost) {
        suspiciousHost.innerHTML = '';
        if (!suspicious.length) {
            suspiciousHost.appendChild(adminEl('p', 'field-hint', 'No repeated failures in the last day.'));
        }
        suspicious.forEach((item) => {
            const key = suspiciousKey(item);
            const row = adminEl('div', 'access-row');
            const copy = adminEl('div');
            copy.append(
                adminEl('strong', '', item.email || item.ip || 'event'),
                adminEl('span', '', [`${item.count} failures`, item.ip].filter(Boolean).join(' · '))
            );
            const actions = adminEl('div', 'pulse-actions');
            actions.appendChild(adminButton('Delete', 'btn-secondary btn-small is-danger', () => clearSuspicious([item])));
            row.append(
                logCheck(`Select ${item.email || item.ip}`, suspiciousSelected.has(key), (on) => {
                    if (on) suspiciousSelected.add(key);
                    else suspiciousSelected.delete(key);
                    syncBulkDelete('adminSuspiciousSelect', 'adminDeleteSuspicious', suspiciousKeys, suspiciousSelected);
                }),
                copy,
                actions
            );
            suspiciousHost.appendChild(row);
        });
    }

    const loginHost = document.getElementById('adminLogins');
    if (loginHost) {
        loginHost.innerHTML = '';
        if (!logins.length) {
            loginHost.appendChild(adminEl('p', 'field-hint', 'Sign-ins appear here after the next login.'));
        }
        logins.forEach((item) => {
            const id = Number(item.id);
            const row = adminEl('div', 'access-row');
            const copy = adminEl('div');
            copy.append(
                adminEl('strong', '', item.email || item.ip || 'event'),
                adminEl('span', '', [item.outcome, item.ip, item.organization].filter(Boolean).join(' · '))
            );
            const actions = adminEl('div', 'pulse-actions');
            actions.append(adminEl('span', 'access-when', item.at ? formatStudioDate(item.at) : ''));
            if (id > 0) actions.appendChild(adminButton('Delete', 'btn-secondary btn-small is-danger', () => deleteLogins([id])));
            if (id > 0) {
                row.append(logCheck(`Select ${item.email || 'sign-in'}`, loginSelected.has(id), (on) => {
                    if (on) loginSelected.add(id);
                    else loginSelected.delete(id);
                    syncBulkDelete('adminLoginSelect', 'adminDeleteLogins', loginIds, loginSelected);
                }));
            }
            row.append(copy, actions);
            loginHost.appendChild(row);
        });
    }
}

async function clearSuspicious(items) {
    const pairs = items.map((item) => ({ email: item.email || '', ip: item.ip || '' })).filter((pair) => pair.email || pair.ip);
    if (!pairs.length) return;
    const label = pairs.length === 1 ? 'this failure group' : `${pairs.length} failure groups`;
    if (!window.confirm(`Clear ${label}? The failed sign-in attempts are removed.`)) return;
    pairs.forEach((pair) => suspiciousSelected.delete(`${pair.email}|${pair.ip}`));
    const payload = await adminPost(
        { kind: 'platform', action: 'suspicious_clear', item: { pairs } },
        pairs.length === 1 ? 'Failed attempts cleared.' : `${pairs.length} failure groups cleared.`
    );
    if (payload && payload.warning) showToast(payload.warning, 'error');
}

async function deleteLogins(ids) {
    const clean = [...new Set(ids.map(Number))].filter((id) => id > 0);
    if (!clean.length) return;
    const label = clean.length === 1 ? 'this sign-in record' : `${clean.length} sign-in records`;
    if (!window.confirm(`Delete ${label}?`)) return;
    clean.forEach((id) => loginSelected.delete(id));
    const payload = await adminPost(
        { kind: 'platform', action: 'login_delete', item: { ids: clean } },
        clean.length === 1 ? 'Sign-in record deleted.' : `${clean.length} sign-in records deleted.`
    );
    if (payload && payload.warning) showToast(payload.warning, 'error');
}

function paintInfrastructure(ops) {
    const healthHost = document.getElementById('infraHealth');
    if (healthHost) {
        const health = ops.health || {};
        healthHost.innerHTML = '';
        [
            ['Database', health.database !== false],
            ['Mail relay', Boolean(health.relay)],
            ['Tracking', Boolean(health.tracking)],
            ['Google sign-in', Boolean(health.google)],
            ['Maintenance', !health.maintenance]
        ].forEach(([label, ok]) => {
            healthHost.appendChild(adminMetric(label, ok ? 'Ready' : 'Check', '', ok ? 'accent' : ''));
        });
    }
    const body = document.getElementById('adminDomains');
    if (body) {
        body.innerHTML = '';
        (ops.domains || []).forEach((item) => {
            const row = adminEl('tr');
            const act = adminEl('td', 'cell-actions');
            act.appendChild(adminButton('Delete', 'btn-secondary btn-small is-danger', () => {
                if (!window.confirm(`Remove ${item.domain} from tracked sending domains?`)) return;
                adminPost({ kind: 'platform', action: 'domain_delete', id: item.id }, `${item.domain} removed.`);
            }));
            row.append(
                adminEl('td', '', item.domain),
                adminEl('td', '', item.organization || 'Platform'),
                adminEl('td', '', opsMark(item.spf)),
                adminEl('td', '', opsMark(item.dkim)),
                adminEl('td', '', opsMark(item.dmarc)),
                act
            );
            body.appendChild(row);
        });
        if (!body.children.length) {
            const row = adminEl('tr');
            const cell = adminEl('td', 'admin-empty', 'Check a sending domain to monitor SPF, DKIM, and DMARC.');
            cell.colSpan = 6;
            row.appendChild(cell);
            body.appendChild(row);
        }
    }
    const suppress = document.getElementById('adminSuppressions');
    if (suppress) {
        paintSuppressions(ops.suppressions || []);
    }
}

const suppressionSelected = new Set();

function paintSuppressions(rows) {
    const suppress = document.getElementById('adminSuppressions');
    if (!suppress) return;
    suppress.innerHTML = '';
    const known = new Set(rows.map((item) => item.email));
    Array.from(suppressionSelected).forEach((email) => {
        if (!known.has(email)) suppressionSelected.delete(email);
    });
    if (!rows.length) {
        suppress.appendChild(adminEl('p', 'field-hint', 'Nobody is on the global suppression list.'));
        return;
    }
    const picked = rows.filter((item) => suppressionSelected.has(item.email));
    const bar = adminEl('div', 'notice-tools');
    const selectLabel = adminEl('label', 'notice-select-all');
    const selectAll = document.createElement('input');
    selectAll.type = 'checkbox';
    selectAll.checked = picked.length === rows.length;
    selectAll.indeterminate = picked.length > 0 && picked.length < rows.length;
    selectAll.addEventListener('change', () => {
        rows.forEach((item) => {
            if (selectAll.checked) suppressionSelected.add(item.email);
            else suppressionSelected.delete(item.email);
        });
        paintSuppressions(rows);
    });
    selectLabel.append(selectAll, document.createTextNode(' Select'));
    const remove = adminButton(picked.length ? `Remove ${picked.length}` : 'Remove', 'btn-ghost btn-small', () => {
        const emails = rows.map((item) => item.email).filter((email) => suppressionSelected.has(email));
        if (!emails.length) return;
        if (!window.confirm(`Remove ${emails.length} address${emails.length === 1 ? '' : 'es'} from the suppression list?`)) return;
        emails.forEach((email) => suppressionSelected.delete(email));
        adminPost({ kind: 'platform', action: 'suppress_remove', item: { emails } }, emails.length === 1 ? 'Address restored.' : `${emails.length} addresses restored.`);
    });
    remove.disabled = picked.length === 0;
    bar.append(selectLabel, remove);
    suppress.appendChild(bar);
    rows.forEach((item) => {
        const row = adminEl('div', 'access-row');
        const check = document.createElement('input');
        check.type = 'checkbox';
        check.className = 'notice-check';
        check.checked = suppressionSelected.has(item.email);
        check.setAttribute('aria-label', `Select ${item.email}`);
        check.addEventListener('change', () => {
            if (check.checked) suppressionSelected.add(item.email);
            else suppressionSelected.delete(item.email);
            paintSuppressions(rows);
        });
        const copy = adminEl('div');
        copy.append(adminEl('strong', '', item.email), adminEl('span', '', item.reason || 'suppressed'));
        row.append(check, copy, adminButton('Remove', 'btn-secondary btn-small', () => {
            if (!window.confirm(`Remove ${item.email} from the suppression list?`)) return;
            suppressionSelected.delete(item.email);
            adminPost({ kind: 'platform', action: 'suppress_remove', item: { emails: [item.email] } }, 'Address restored.');
        }));
        suppress.appendChild(row);
    });
}

let monitorFilter = 'recent';
const monitorSelected = new Set();
let monitorRowsCache = [];

function monitorVisibleRows() {
    if (monitorFilter === 'failed') return monitorRowsCache.failed || [];
    if (monitorFilter === 'bounced') return monitorRowsCache.bounced || [];
    return monitorRowsCache.recent || [];
}

function paintMonitoring(mail) {
    const queue = document.getElementById('monitorQueue');
    const q = (mail && mail.queue) || {};
    if (queue) queue.textContent = `${Number(q.pending || 0).toLocaleString()} pending · ${Number(q.failed || 0).toLocaleString()} failed`;
    const metrics = document.getElementById('monitorMetrics');
    if (metrics) {
        metrics.innerHTML = '';
        metrics.append(
            adminMetric('Pending', q.pending || 0, 'Waiting in the send queue'),
            adminMetric('Failed', q.failed || 0, 'Retry where the provider still accepts mail'),
            adminMetric('Delivered', q.sent || 0, 'Accepted by the mailer')
        );
    }
    monitorRowsCache = mail || {};
    const rows = document.getElementById('monitorRows');
    if (!rows) return;
    const list = monitorVisibleRows();
    const visible = list.map((item) => Number(item.id)).filter((id) => id > 0);
    const known = new Set([...(mail.recent || []), ...(mail.failed || []), ...(mail.bounced || [])].map((item) => Number(item.id)));
    Array.from(monitorSelected).forEach((id) => {
        if (!known.has(id)) monitorSelected.delete(id);
    });
    syncBulkDelete('monitorSelect', 'monitorDelete', visible, monitorSelected);
    rows.innerHTML = '';
    list.forEach((item) => {
        const id = Number(item.id);
        const row = adminEl('tr');
        const pick = id > 0
            ? rowCheck(`Select ${item.email || 'recipient'}`, monitorSelected.has(id), (on) => {
                if (on) monitorSelected.add(id);
                else monitorSelected.delete(id);
                syncBulkDelete('monitorSelect', 'monitorDelete', visible, monitorSelected);
            })
            : adminEl('td', 'row-check', '');
        row.append(
            pick,
            adminEl('td', '', item.email),
            adminEl('td', '', item.organization || ''),
            adminEl('td', '', item.bounceType ? `bounce · ${item.bounceType}` : item.status),
            adminEl('td', '', item.subject || '')
        );
        const cell = adminEl('td', 'cell-actions');
        if (item.status === 'failed') {
            cell.appendChild(adminButton('Retry', 'btn-primary btn-small', () => {
                adminPost({ kind: 'platform', action: 'retry', id: item.id }, `Retried ${item.email}.`);
            }));
        }
        if (id > 0) {
            cell.appendChild(adminButton('Delete', 'btn-secondary btn-small is-danger', () => deleteMonitorRows([id])));
        }
        row.appendChild(cell);
        rows.appendChild(row);
    });
    if (!list.length) {
        const row = adminEl('tr');
        const cell = adminEl('td', 'admin-empty', 'No messages in this view yet.');
        cell.colSpan = 6;
        row.appendChild(cell);
        rows.appendChild(row);
    }
}

async function deleteMonitorRows(ids) {
    const clean = [...new Set(ids.map(Number))].filter((id) => id > 0);
    if (!clean.length) return;
    const label = clean.length === 1 ? 'this delivery row' : `${clean.length} delivery rows`;
    if (!window.confirm(`Delete ${label}?`)) return;
    clean.forEach((id) => monitorSelected.delete(id));
    const payload = await adminPost(
        { kind: 'platform', action: 'recipient_delete', item: { ids: clean } },
        clean.length === 1 ? 'Delivery row deleted.' : `${clean.length} delivery rows deleted.`
    );
    if (payload && payload.warning) showToast(payload.warning, 'error');
}

function paintAnalytics(board, ops) {
    const summary = board.summary || {};
    const host = document.getElementById('analyticsMetrics');
    if (host) {
        host.innerHTML = '';
        host.append(
            adminMetric('Institutions', summary.institutions || 0, `${summary.signups30d || 0} new in 30 days`, 'featured'),
            adminMetric('Users', summary.users || 0, `${summary.activeUsers30d || 0} active in 30 days`),
            adminMetric('Email volume', Number(summary.delivered || 0).toLocaleString(), `${summary.openRate || 0}% opened · ${summary.clickRate || 0}% clicked`),
            adminMetric('Delivery', `${summary.tracked ? Math.max(0, 100 - (summary.bounceRate || 0)).toFixed(1) : 0}%`, `${summary.bounceRate || 0}% bounce`),
            adminMetric('Trial conversion', `${summary.trialConversion || 0}%`, `${summary.trialConverted || 0} of ${summary.trialStarted || 0} trials`),
            adminMetric('Revenue', formatStudioMoney(summary.annualRevenueCents), 'Active paid yearly terms')
        );
    }
    const growth = document.getElementById('analyticsGrowth');
    if (growth && document.getElementById('adminGrowth')) growth.innerHTML = document.getElementById('adminGrowth').innerHTML;
    const mix = document.getElementById('analyticsMix');
    if (mix && document.getElementById('adminMix')) mix.innerHTML = document.getElementById('adminMix').innerHTML;
    const top = document.getElementById('analyticsTop');
    if (top && document.getElementById('adminTop')) top.innerHTML = document.getElementById('adminTop').innerHTML;
    const conv = document.getElementById('analyticsConversion');
    if (conv) {
        conv.innerHTML = '';
        conv.append(
            adminEl('p', '', `${summary.trialConverted || 0} institutions moved from trial to a paid term.`),
            adminEl('p', 'field-hint', `${summary.trialStarted || 0} trials started in the subscription history.`)
        );
    }
}

function paintPlatformSettings(settings) {
    if (typeof buildPlatformSettings === 'function') buildPlatformSettings();
    if (typeof fillPlatSettings === 'function') fillPlatSettings(settings || {});
}

function paintTicketAssignees(staff) {
    const select = document.getElementById('ticketAssignee');
    if (!select) return;
    const current = select.value;
    select.innerHTML = '';
    select.appendChild(new Option('Unassigned', '0'));
    staff.forEach((person) => select.appendChild(new Option(person.name || person.email, String(person.id))));
    if (current) select.value = current;
}

function fillTicketForm(ticket) {
    if (!ticket) return;
    const set = (id, value) => {
        const node = document.getElementById(id);
        if (node) node.value = value == null ? '' : value;
    };
    set('ticketCategory', ticket.category || 'general');
    set('ticketPriority', ticket.priority || 'normal');
    set('ticketStatus', ticket.status || 'open');
    set('ticketAssignee', String(ticket.assignedTo || 0));
    set('ticketNotes', ticket.internalNotes || '');
    ['ticketCategory', 'ticketPriority', 'ticketStatus', 'ticketAssignee'].forEach((id) => {
        if (typeof refreshSelect === 'function') refreshSelect(document.getElementById(id));
    });
}

const originalOpenOrgEditor = typeof openOrgEditor === 'function' ? openOrgEditor : null;
if (originalOpenOrgEditor) {
    window.openOrgEditor = function (org) {
        originalOpenOrgEditor(org);
        const host = document.getElementById('adminOrgDetail');
        if (!host || !org) return;
        host.innerHTML = '<p class="field-hint">Loading usage and people…</p>';
        studioFetchView('org_detail', { id: org.id }).then((payload) => {
            host.innerHTML = '';
            const users = payload.users || [];
            const activity = payload.activity || [];
            host.append(
                adminEl('p', '', `${Number(payload.contacts || 0).toLocaleString()} contacts · ${users.length} users`),
                adminEl('p', 'field-hint', activity.slice(0, 3).map((item) => item.action || item.detail).filter(Boolean).join(' · ') || 'No recent activity yet.')
            );
            if (users.length) {
                const list = adminEl('div', 'admin-users');
                users.slice(0, 8).forEach((user) => list.appendChild(adminEl('span', '', `${user.name || user.email} · ${user.role}`)));
                host.appendChild(list);
            }
        }).catch((err) => {
            host.innerHTML = '';
            host.appendChild(adminEl('p', 'field-hint', err.message));
        });
    };
}

const originalOpenSupport = typeof openSupportThread === 'function' ? openSupportThread : null;
if (originalOpenSupport) {
    window.openSupportThread = async function (orgId) {
        const payload = await originalOpenSupport(orgId);
        if (payload && payload.ticket) fillTicketForm(payload.ticket);
        return payload;
    };
}

document.addEventListener('DOMContentLoaded', () => {
    const planForm = document.getElementById('adminPlanForm');
    if (planForm) {
        const planReset = document.getElementById('planResetBtn');
        if (planReset) {
            planReset.addEventListener('click', () => {
                planForm.reset();
                document.getElementById('planId').value = '';
                document.getElementById('planName').value = '';
                document.getElementById('planBlurb').value = '';
                const modalTitle = document.getElementById('adminPlanModalTitle');
                if (modalTitle) modalTitle.textContent = 'Create new plan';
                if (typeof openStudioModal === 'function') openStudioModal('adminPlanModal', '#planId');
            });
        }
        planForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            const payload = await adminPost({
                kind: 'platform',
                action: 'plan_save',
                item: {
                    id: document.getElementById('planId').value.trim(),
                    name: document.getElementById('planName').value.trim(),
                    sends: Number(document.getElementById('planSends').value || 0),
                    seats: Number(document.getElementById('planSeats').value || 1),
                    amountCents: Number(document.getElementById('planAmount').value || 0),
                    contactsLimit: Number(document.getElementById('planContacts').value || 0),
                    blurb: document.getElementById('planBlurb').value.trim()
                }
            }, 'Plan saved.');
            if (payload && payload.ok) {
                planForm.reset();
                document.getElementById('planId').value = '';
                if (typeof closeStudioModal === 'function') closeStudioModal('adminPlanModal');
            }
        });
    }
    const securityForm = document.getElementById('adminSecurityForm');
    if (securityForm) {
        securityForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            await adminPost({
                kind: 'platform',
                action: 'settings',
                item: {
                    sessionDays: Number(document.getElementById('secSession').value || 14),
                    lockoutAttempts: Number(document.getElementById('secLockout').value || 8),
                    lockoutMinutes: Number(document.getElementById('secMinutes').value || 15),
                    googleEnabled: document.getElementById('secGoogle').checked,
                    require2faPlatform: document.getElementById('sec2faPlatform').checked,
                    require2faOrg: document.getElementById('sec2faOrg').checked
                }
            }, 'Security policy saved.');
        });
    }
    const settingsForm = document.getElementById('adminSettingsForm');
    if (settingsForm) {
        settingsForm.addEventListener('submit', async (event) => {
            event.preventDefault();
        });
    }
    const domainForm = document.getElementById('adminDomainForm');
    if (domainForm) {
        domainForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            await adminPost({ kind: 'platform', action: 'domain', item: { domain: document.getElementById('adminDomain').value.trim() } }, 'Domain checked.');
        });
    }
    const suppressForm = document.getElementById('adminSuppressForm');
    if (suppressForm) {
        suppressForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            await adminPost({
                kind: 'platform',
                action: 'suppress_add',
                item: {
                    email: document.getElementById('adminSuppressEmail').value.trim(),
                    reason: document.getElementById('adminSuppressReason').value.trim() || 'manual'
                }
            }, 'Address suppressed globally.');
            event.target.reset();
        });
    }
    const ticketForm = document.getElementById('adminTicketForm');
    if (ticketForm) {
        ticketForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            if (!supportOrgId) {
                showToast('Choose an institution first.', 'info');
                return;
            }
            await adminPost({
                kind: 'platform',
                action: 'ticket',
                item: {
                    organizationId: supportOrgId,
                    category: document.getElementById('ticketCategory').value,
                    priority: document.getElementById('ticketPriority').value,
                    status: document.getElementById('ticketStatus').value,
                    assignedTo: Number(document.getElementById('ticketAssignee').value || 0),
                    internalNotes: document.getElementById('ticketNotes').value
                }
            }, 'Ticket updated.');
        });
    }
    const monitorFilters = document.getElementById('monitorFilters');
    if (monitorFilters) {
        monitorFilters.addEventListener('click', (event) => {
            const button = event.target.closest('[data-mail]');
            if (!button) return;
            monitorFilters.querySelectorAll('[data-mail]').forEach((node) => node.classList.toggle('is-on', node === button));
            monitorFilter = button.dataset.mail;
            paintMonitoring((adminState.ops && adminState.ops.mail) || {});
        });
    }
    const monitorSelect = document.getElementById('monitorSelect');
    if (monitorSelect) {
        monitorSelect.addEventListener('change', (event) => {
            monitorVisibleRows().forEach((item) => {
                const id = Number(item.id);
                if (!(id > 0)) return;
                if (event.target.checked) monitorSelected.add(id);
                else monitorSelected.delete(id);
            });
            paintMonitoring(monitorRowsCache);
        });
    }
    const monitorDelete = document.getElementById('monitorDelete');
    if (monitorDelete) {
        monitorDelete.addEventListener('click', () => {
            const visible = new Set(monitorVisibleRows().map((item) => Number(item.id)));
            deleteMonitorRows([...monitorSelected].filter((id) => visible.has(id)));
        });
    }
    const suspiciousSelect = document.getElementById('adminSuspiciousSelect');
    if (suspiciousSelect) {
        suspiciousSelect.addEventListener('change', (event) => {
            (((adminState.ops || {}).suspicious) || []).forEach((item) => {
                const key = suspiciousKey(item);
                if (event.target.checked) suspiciousSelected.add(key);
                else suspiciousSelected.delete(key);
            });
            paintLoginActivity(adminState.ops || {});
        });
    }
    const suspiciousDelete = document.getElementById('adminDeleteSuspicious');
    if (suspiciousDelete) {
        suspiciousDelete.addEventListener('click', () => {
            const rows = (((adminState.ops || {}).suspicious) || []).filter((item) => suspiciousSelected.has(suspiciousKey(item)));
            clearSuspicious(rows);
        });
    }
    const loginSelect = document.getElementById('adminLoginSelect');
    if (loginSelect) {
        loginSelect.addEventListener('change', (event) => {
            (((adminState.ops || {}).logins) || []).forEach((item) => {
                const id = Number(item.id);
                if (!(id > 0)) return;
                if (event.target.checked) loginSelected.add(id);
                else loginSelected.delete(id);
            });
            paintLoginActivity(adminState.ops || {});
        });
    }
    const loginDelete = document.getElementById('adminDeleteLogins');
    if (loginDelete) {
        loginDelete.addEventListener('click', () => deleteLogins([...loginSelected]));
    }
    const del = document.getElementById('editOrgDelete');
    if (del) {
        del.addEventListener('click', () => {
            const org = orgsById().get(adminState.editingId);
            if (!org || Number(org.id) === 1) return;
            if (!window.confirm(`Permanently delete ${org.name}? Users, contacts, and campaigns for this institution are removed. This cannot be undone.`)) return;
            adminPost({ kind: 'platform', action: 'org_delete', id: org.id }, `${org.name} deleted.`).then(() => closeOrgEditor());
        });
    }

    // Admin data exports (Plans, Subscriptions, Analytics, Audit, Monitoring, Logins)
    const bindExport = (id, fn) => {
        const btn = document.getElementById(id);
        if (btn && !btn.dataset.exportBound) {
            btn.dataset.exportBound = '1';
            btn.addEventListener('click', fn);
        }
    };
    bindExport('adminExportPlans', () => {
        const plans = ((adminState.ops || {}).plans) || ((adminState.board || {}).plans) || [];
        window.studioExportCsv(
            'platform-plans',
            ['Plan ID', 'Name', 'Monthly Sends', 'Seats', 'Contact Limit', 'Yearly Price (cents)', 'Formatted Price', 'Status', 'Description'],
            plans.map((p) => [p.id, p.name, p.sends || 0, p.seats || 0, p.contactsLimit || 0, p.amountCents || 0, typeof formatStudioMoney === 'function' ? formatStudioMoney(p.amountCents) : '', p.active === false ? 'Paused' : 'Active', p.blurb || ''])
        );
    });
    bindExport('adminExportSubs', () => {
        const subs = ((adminState.board || {}).subscriptions) || [];
        window.studioExportCsv(
            'platform-subscriptions',
            ['ID', 'Institution', 'Plan', 'Status', 'Amount', 'Starts', 'Ends', 'Notes'],
            subs.map((s) => [s.id || '', s.organizationName || s.organization || '', s.plan || '', s.status || '', s.amountCents != null ? formatStudioMoney(s.amountCents) : '', s.startsAt ? new Date(Number(s.startsAt)).toISOString() : '', s.endsAt ? new Date(Number(s.endsAt)).toISOString() : '', s.note || s.reference || ''])
        );
    });
    bindExport('adminExportAnalytics', () => {
        const board = adminState.board || {};
        const ops = adminState.ops || {};
        const a = ops.analytics || {};
        const rows = [];
        rows.push(['Summary', 'Total Institutions', (board.organizations || []).length, '']);
        rows.push(['Summary', 'Total Users', (adminState.users || []).length, '']);
        rows.push(['Summary', 'Sends This Month', a.sentThisMonth != null ? a.sentThisMonth : (board.sentThisMonth || 0), '']);
        rows.push(['Summary', 'Open Rate %', a.openRate != null ? a.openRate : '', '']);
        rows.push(['Summary', 'Bounce Rate %', a.bounceRate != null ? a.bounceRate : '', '']);
        rows.push(['Summary', 'Trial Started', a.trialStarted || 0, '']);
        rows.push(['Summary', 'Trial Converted', a.trialConverted || 0, `${a.trialConversion || 0}%`]);
        ((ops.mail && ops.mail.volume) || []).forEach((d) => rows.push(['Daily Volume', d.day, d.sent, 'emails sent']));
        (board.organizations || []).forEach((o) => rows.push(['Institution', o.name, o.plan || '', `status=${o.status || ''}; sends=${o.sentThisMonth || 0}/${o.monthlyQuota || 0}`]));
        window.studioExportCsv('platform-analytics', ['Section', 'Metric / Name', 'Value', 'Details'], rows);
    });
    bindExport('adminExportAudit', () => {
        const logs = ((adminState.board || {}).audit) || ((adminState.ops || {}).audit) || [];
        const q = (document.getElementById('adminAuditSearch') && document.getElementById('adminAuditSearch').value || '').trim().toLowerCase();
        const filtered = q ? logs.filter((item) => JSON.stringify(item).toLowerCase().includes(q)) : logs;
        window.studioExportCsv(
            'platform-audit-log',
            ['ID', 'Action', 'Actor', 'Institution', 'Detail', 'Timestamp'],
            filtered.map((l) => [l.id || '', l.action || '', l.actorEmail || l.actor || '', l.organizationName || l.organization || '', l.detail || l.message || '', l.createdAt || l.at ? new Date(Number(l.createdAt || l.at)).toISOString() : ''])
        );
    });
    bindExport('adminExportMonitor', () => {
        const rows = monitorVisibleRows();
        window.studioExportCsv(
            `mail-delivery-${monitorFilter || 'recent'}`,
            ['ID', 'Recipient', 'Institution', 'Status', 'Subject', 'Bounce Type', 'Reason', 'Opened', 'Clicked', 'Timestamp'],
            rows.map((r) => [r.id || '', r.email || '', r.organization || '', r.status || '', r.subject || '', r.bounceType || '', r.bounceReason || r.reason || '', r.opened ? 'Yes' : 'No', r.clicked ? 'Yes' : 'No', r.at ? new Date(Number(r.at)).toISOString() : ''])
        );
    });
    bindExport('adminExportLogins', () => {
        const logins = ((adminState.ops || {}).logins) || [];
        window.studioExportCsv(
            'platform-login-history',
            ['ID', 'Email', 'Outcome', 'Institution', 'IP Address', 'User Agent', 'Timestamp'],
            logins.map((l) => [l.id || '', l.email || '', l.outcome || l.status || '', l.organizationName || l.organization || '', l.ip || l.ipAddress || '', l.userAgent || '', l.createdAt || l.at ? new Date(Number(l.createdAt || l.at)).toISOString() : ''])
        );
    });
});
