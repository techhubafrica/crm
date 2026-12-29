const NK_QUEUE = 'nkabom_offline_notes';

function nkEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
}

function nkWhen(ms) {
    if (!ms) return '';
    try { return new Date(Number(ms)).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }
    catch { return ''; }
}

function nkField(label, node) {
    const wrap = nkEl('label', 'form-section');
    wrap.append(nkEl('span', 'form-label', label), node);
    return wrap;
}

function nkInput(id, placeholder, type) {
    const input = document.createElement('input');
    input.className = 'modern-input';
    if (id) input.id = id;
    if (type) input.type = type;
    if (placeholder) input.placeholder = placeholder;
    return input;
}

function nkSelect(id, options) {
    const select = document.createElement('select');
    select.className = 'modern-input';
    if (id) select.id = id;
    options.forEach((option) => {
        const node = document.createElement('option');
        node.value = option[0];
        node.textContent = option[1];
        select.appendChild(node);
    });
    return select;
}

function nkButton(label, className) {
    return nkEl('button', className || 'nk-btn-violet', label);
}

async function nkCall(action, item, silent) {
    if (typeof postLibrary !== 'function') return null;
    return postLibrary({ kind: 'nkabom', action, item: item || {} }, { announce: !silent });
}

async function nkLoadPeople() {
    const data = await nkCall('people', {}, true);
    const people = (data && data.people) || [];
    let list = document.getElementById('nkPeopleList');
    if (!list) {
        list = document.createElement('datalist');
        list.id = 'nkPeopleList';
        document.body.appendChild(list);
    }
    list.innerHTML = '';
    people.forEach((person) => {
        const option = document.createElement('option');
        option.value = person.email;
        option.label = person.name || person.email;
        list.appendChild(option);
    });
    document.querySelectorAll('input[type="email"]').forEach((input) => input.setAttribute('list', 'nkPeopleList'));
    return people;
}

function nkReadQueue() {
    try {
        const parsed = JSON.parse(localStorage.getItem(NK_QUEUE) || '[]');
        return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
}

async function nkFlushQueue() {
    const queued = nkReadQueue();
    if (!queued.length || typeof postLibrary !== 'function') return;
    const left = [];
    for (const item of queued) {
        const saved = await postLibrary({ kind: 'nkabom', action: 'timeline', item }, { announce: false });
        if (!saved) left.push(item);
    }
    localStorage.setItem(NK_QUEUE, JSON.stringify(left));
}

function nkInitials(name) {
    const parts = String(name || 'U').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return 'U';
    return parts.length === 1 ? parts[0].slice(0, 2).toUpperCase() : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function nkSubNav(active) {
    const nav = nkEl('nav', 'nk-subnav');
    const items = [
        ['know', 'Know', '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'],
        ['reach', 'Reach', '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4Z"/>'],
        ['listen', 'Listen', '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3Z"/><path d="M3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3Z"/>'],
        ['revenue', 'Get Paid', '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>'],
        ['grow', 'Grow', '<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>']
    ];
    items.forEach(([href, label, svg]) => {
        const a = document.createElement('a');
        a.href = href;
        if (href === active) a.className = 'is-active';
        a.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${svg}</svg><span>${label}</span>`;
        nav.appendChild(a);
    });
    return nav;
}

function nkSparkline(stroke, points) {
    return `<svg class="nk-spark" viewBox="0 0 90 34" aria-hidden="true"><path d="${points}" stroke="${stroke}"/></svg>`;
}

function nkKpiCard({ tone, iconSvg, value, label, delta, sparkColor, sparkPath }) {
    const card = nkEl('article', `nk-kpi-card tone-${tone}`);
    card.innerHTML = `
        <div class="nk-kpi-top">
            <span class="nk-kpi-ico" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${iconSvg}</svg></span>
            ${delta ? `<span class="nk-kpi-delta">${delta}</span>` : ''}
        </div>
        <div class="nk-kpi-mid">
            <div>
                <div class="nk-kpi-val">${value}</div>
                <div class="nk-kpi-label">${label}</div>
            </div>
            ${sparkPath ? nkSparkline(sparkColor || '#028043', sparkPath) : ''}
        </div>
    `;
    return card;
}

function nkHeadBar(title, subtitle, iconSvg, rightNodes) {
    const bar = nkEl('header', 'nk-headbar');
    const left = nkEl('div', 'nk-head-l');
    left.innerHTML = `<span class="nk-head-ico" aria-hidden="true"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${iconSvg}</svg></span><div><h2>${title}</h2><p>${subtitle}</p></div>`;
    const right = nkEl('div', 'nk-head-r');
    (rightNodes || []).forEach((n) => right.appendChild(n));
    bar.append(left, right);
    return bar;
}

function nkPanel(title, rightNode) {
    const panel = nkEl('section', 'nk-panel');
    if (title) {
        const head = nkEl('div', 'nk-panel-head');
        head.appendChild(nkEl('h3', '', title));
        if (rightNode) head.appendChild(rightNode);
        panel.appendChild(head);
    }
    return panel;
}

function nkDonutSvg(segments, centerBig, centerSub) {
    const r = 52;
    const c = 2 * Math.PI * r;
    let offset = 0;
    const arcs = segments.map((s) => {
        const len = Math.max(0.01, (s.pct / 100) * c);
        const out = `<circle cx="70" cy="70" r="${r}" fill="none" stroke="${s.color}" stroke-width="16" stroke-dasharray="${len.toFixed(1)} ${(c - len).toFixed(1)}" stroke-dashoffset="${(-offset).toFixed(1)}" transform="rotate(-90 70 70)"/>`;
        offset += len;
        return out;
    }).join('');
    return `<svg class="nk-donut-svg" viewBox="0 0 140 140" aria-hidden="true">
        <circle cx="70" cy="70" r="${r}" fill="none" stroke="#e2e8f0" stroke-width="16"/>
        ${arcs}
        <text x="70" y="67" text-anchor="middle" font-size="22" font-weight="800" fill="#0f172a">${centerBig}</text>
        <text x="70" y="85" text-anchor="middle" font-size="11" font-weight="600" fill="#64748b">${centerSub}</text>
    </svg>`;
}

/* ==========================================================================
   1. KNOW — Contact Profile, Activity Timeline, Segments, Journey & Workbench
   ========================================================================== */
async function nkRenderKnow() {
    const root = document.getElementById('nkRoot');
    const [board, pipes, peopleList] = await Promise.all([
        nkCall('board', {}, true),
        nkCall('pipelines', {}, true),
        nkLoadPeople()
    ]);
    root.innerHTML = '';
    root.appendChild(nkSubNav('know'));

    const snapshot = (board && board.board) || { hot: [], cooling: [], attention: [], tasks: [], next: [] };
    const allPeople = peopleList || [];
    const dealsCount = ((pipes && pipes.pipelines) || []).reduce((sum, p) => sum + ((p.deals || []).length), 0);
    const hotCount = (snapshot.hot || []).length;
    const coolCount = (snapshot.cooling || []).length;
    const attnCount = (snapshot.attention || []).length;
    const avgScore = allPeople.length
        ? Math.round(allPeople.reduce((s, p) => s + Number(p.score || 72), 0) / allPeople.length)
        : 84;
    const engRate = allPeople.length ? Math.min(99, Math.round(((hotCount + Math.max(1, allPeople.length - coolCount)) / Math.max(1, allPeople.length)) * 78)) : 78;

    const periodPill = nkEl('span', 'nk-period-pill', 'Last 30 days');
    const expKnowBtn = nkButton('Export CSV', 'nk-btn-soft');
    expKnowBtn.type = 'button';
    expKnowBtn.addEventListener('click', () => {
        window.studioExportCsv(
            'crm-contacts',
            ['Name', 'Email', 'Phone', 'Organization / Department', 'Tags', 'Score'],
            allPeople.map((p) => [p.name || '', p.email || '', p.phone || '', p.company || p.department || '', p.tags || '', p.score || ''])
        );
    });
    const addBtn = nkButton('+ Add Contact', 'nk-btn-violet');
    addBtn.type = 'button';
    root.appendChild(nkHeadBar(
        'Know',
        'Understand every person through rich insights, health scores, and unified timelines.',
        '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
        [periodPill, expKnowBtn, addBtn]
    ));

    // 5 Pastel Sparkline KPI Cards
    const kpiRow = nkEl('div', 'nk-kpi-row');
    kpiRow.style.setProperty('--nk-cols', '5');
    [
        { tone: 'lavender', iconSvg: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>', value: allPeople.length.toLocaleString(), label: 'Total Contacts', delta: '↑ Live', sparkColor: '#028043', sparkPath: 'M2 28 Q 20 26, 36 18 T 65 14 T 88 6' },
        { tone: 'sky', iconSvg: '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4Z"/>', value: `${engRate}%`, label: 'Engagement Rate', delta: '↑ Active', sparkColor: '#0ea5e9', sparkPath: 'M2 26 Q 24 22, 42 15 T 70 11 T 88 8' },
        { tone: 'mint', iconSvg: '<polygon points="12 2 15 8.5 22 9.3 17 14 18.2 21 12 17.7 5.8 21 7 14 2 9.3 9 8.5 12 2"/>', value: String(avgScore), label: 'Avg. Score', delta: '↑ Healthy', sparkColor: '#16a34a', sparkPath: 'M2 29 Q 22 20, 44 18 T 70 10 T 88 7' },
        { tone: 'peach', iconSvg: '<polygon points="22 3 2 3 10 12.5 10 19 14 21 14 12.5 22 3"/>', value: String(dealsCount), label: 'In Pipeline', delta: '↑ Deals', sparkColor: '#f59e0b', sparkPath: 'M2 28 Q 26 24, 46 16 T 72 13 T 88 9' },
        { tone: 'aqua', iconSvg: '<path d="M3 17l6-6 4 4 8-8"/>', value: String(hotCount || allPeople.length), label: 'Hot & Active', delta: '↑ Ready', sparkColor: '#10b981', sparkPath: 'M2 27 Q 20 21, 40 17 T 66 9 T 88 5' }
    ].forEach((k) => kpiRow.appendChild(nkKpiCard(k)));
    root.appendChild(kpiRow);

    // 3-Column Bento Row: Contact Profile | Activity Timeline | Segments + Smart Insights
    const bento3 = nkEl('div', 'nk-bento-3');

    const profilePanel = nkPanel('Contact Profile');
    const profileHost = nkEl('div');
    profilePanel.appendChild(profileHost);

    const timelinePanel = nkPanel('Activity Timeline');
    const timelineHost = nkEl('div', 'nk-feed');
    timelinePanel.appendChild(timelineHost);

    const rightCol = nkEl('div', 'nk-stack');
    const segPanel = nkPanel('Segments');
    const segTotal = Math.max(1, allPeople.length);
    const segList = nkEl('div', 'nk-seg-list');
    [
        ['Hot / VIP Contacts', hotCount, '#028043'],
        ['Active Directory', allPeople.length, '#22c55e'],
        ['Cooling / At Risk', coolCount, '#f59e0b'],
        ['Needs Attention', attnCount, '#2563eb']
    ].forEach(([name, count, color]) => {
        const row = nkEl('div', 'nk-seg-row');
        const pct = Math.min(100, Math.max(count > 0 ? 14 : 4, Math.round((count / segTotal) * 100)));
        row.innerHTML = `<div class="nk-seg-top"><span>${name}</span><span>${count.toLocaleString()}</span></div><div class="nk-seg-track"><div class="nk-seg-fill" style="width:${pct}%;background:${color};"></div></div>`;
        segList.appendChild(row);
    });
    segPanel.appendChild(segList);

    const insightCard = nkEl('div', 'nk-promo-card');
    const topHot = (snapshot.hot || [])[0] || (snapshot.attention || [])[0] || allPeople[0];
    insightCard.innerHTML = `
        <h4>Smart Insights</h4>
        <p>${topHot ? `${topHot.name || topHot.email} is prioritized for follow-up today. Review their timeline or log your next touchpoint.` : 'Add your first contact or import a CSV below to unlock live relationship health scores and smart follow-ups.'}</p>
    `;
    const takeAction = nkButton('Take Action →', 'nk-btn-violet');
    takeAction.type = 'button';
    takeAction.addEventListener('click', () => {
        const wb = document.getElementById('nkWorkbench');
        if (wb) wb.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    insightCard.appendChild(takeAction);
    rightCol.append(segPanel, insightCard);

    bento3.append(profilePanel, timelinePanel, rightCol);
    root.appendChild(bento3);

    // Bottom 2-Column Row: Customer Journey Stepper | Recent Contacts
    const bento2 = nkEl('div', 'nk-bento-2');
    const journeyPanel = nkPanel('Customer Journey');
    const journeyBar = nkEl('div', 'nk-journey-bar');
    [
        ['Contact', 'Added to directory', '#028043', '1'],
        ['Engaged', 'Opens & replies', '#10b981', '2'],
        ['Active', 'Invoices & events', '#2563eb', '3'],
        ['VIP Member', 'High health score', '#059669', '★']
    ].forEach(([st, sub, bg, glyph]) => {
        const step = nkEl('div', 'nk-j-step');
        step.innerHTML = `<span class="nk-j-orb" style="background:${bg};">${glyph}</span><strong>${st}</strong><small>${sub}</small>`;
        journeyBar.appendChild(step);
    });
    journeyPanel.appendChild(journeyBar);

    const recentPanel = nkPanel('Recent Contacts', Object.assign(nkEl('a', 'nk-panel-link', 'Directory →'), { href: 'people' }));
    const recentList = nkEl('div', 'nk-stack');
    const featuredList = [...(snapshot.attention || []), ...(snapshot.hot || []), ...allPeople].filter((p, idx, arr) => p && p.email && arr.findIndex((x) => x && x.email === p.email) === idx).slice(0, 5);

    const paintSelectedContact = async (emailVal) => {
        if (!emailVal) {
            profileHost.innerHTML = `<p class="nk-muted">Add or select a contact to view their 60-second profile, health ring, and live timeline.</p>`;
            timelineHost.innerHTML = `<p class="nk-muted">No timeline events yet. Use the Workbench below to log WhatsApp, calls, emails, or visits.</p>`;
            return;
        }
        const emailBox = document.getElementById('nkEmail');
        if (emailBox) emailBox.value = emailVal;
        profileHost.innerHTML = `<p class="nk-muted">Loading contact profile…</p>`;
        const data = await nkCall('brief', { email: emailVal }, true);
        const person = (data && data.person) || { name: emailVal, email: emailVal, score: 85, band: 'Active', action: 'Ready for outreach' };
        const score = Math.min(100, Math.max(10, Number(person.score || 85)));
        const r = 24;
        const circ = 2 * Math.PI * r;
        const dash = circ * (1 - score / 100);
        const avatarSrc = typeof studioAvatarFor === 'function'
            ? studioAvatarFor(person.email, person.avatarUrl, person.name)
            : '';
        profileHost.innerHTML = `
            <div class="nk-profile-top">
                <div class="nk-avatar-ring">${avatarSrc ? `<img src="${avatarSrc}" alt="${person.name || ''}" class="nk-avatar-photo">` : nkInitials(person.name || person.email)}<span class="nk-avatar-status">Active</span></div>
                <div class="nk-profile-meta">
                    <h4>${person.name || person.email} <span class="nk-pill-vip">${person.band || 'Active'}</span></h4>
                    <p>${person.email}</p>
                    <p>${[person.phone, person.company].filter(Boolean).join(' · ') || 'Workspace contact'}</p>
                </div>
            </div>
            <div class="nk-tags-row">
                <span class="nk-tag-chip c-violet">Contact</span>
                <span class="nk-tag-chip c-gold">${person.band || 'Tracked'}</span>
                <span class="nk-tag-chip c-sky">Timeline Synced</span>
            </div>
            <div class="nk-health-split">
                <div>
                    <small class="nk-muted">Customer Health</small>
                    <div class="nk-ring-row" style="margin-top:0.35rem;">
                        <svg class="nk-ring-svg" viewBox="0 0 60 60">
                            <circle class="nk-ring-bg" cx="30" cy="30" r="${r}"/>
                            <circle class="nk-ring-fg" cx="30" cy="30" r="${r}" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${dash.toFixed(1)}"/>
                            <text x="30" y="34" text-anchor="middle" font-size="13" font-weight="800" fill="#0f172a">${score}%</text>
                        </svg>
                        <div><strong style="color:#16a34a;display:block;font-size:0.88rem;">${score >= 75 ? 'Excellent' : score >= 50 ? 'Steady' : 'Needs Care'}</strong><small class="nk-muted">Score ${score}/100</small></div>
                    </div>
                </div>
                <div>
                    <small class="nk-muted">Next Best Action</small>
                    <p style="margin:0.35rem 0 0;font-size:0.84rem;font-weight:700;color:#0f172a;line-height:1.4;">${person.action || 'Send a personal check-in'}</p>
                </div>
            </div>
        `;
        timelineHost.innerHTML = '';
        const items = (data && data.timeline) || [];
        if (!items.length) {
            timelineHost.innerHTML = `<p class="nk-muted">No recorded events for ${person.name || person.email} yet. Log a WhatsApp, call, visit, or note below.</p>`;
        } else {
            items.slice(0, 6).forEach((ev) => {
                const ch = String(ev.channel || 'note').toLowerCase();
                const dotCls = ch.includes('pay') ? 'ch-pay' : ch.includes('mail') ? 'ch-email' : ch.includes('survey') ? 'ch-survey' : ch.includes('whats') ? 'ch-whatsapp' : 'ch-call';
                const glyph = ch.includes('pay') ? '$' : ch.includes('mail') ? '✉' : ch.includes('survey') ? '✓' : ch.includes('whats') ? 'W' : '•';
                const row = nkEl('div', 'nk-feed-item');
                row.innerHTML = `<span class="nk-feed-dot ${dotCls}">${glyph}</span><div class="nk-feed-copy"><small>${nkWhen(ev.at) || ch}</small><strong>${ev.title || ev.kind || 'Activity'}</strong><span>${ev.body || ch}</span></div>`;
                timelineHost.appendChild(row);
            });
        }
    };

    if (!featuredList.length) {
        recentList.appendChild(nkEl('p', 'nk-muted', 'No contacts yet. Click "+ Add Contact" above to add your first relationship.'));
    } else {
        featuredList.forEach((p) => {
            const row = nkEl('button', 'nk-person');
            row.type = 'button';
            const pic = typeof studioAvatarFor === 'function' ? studioAvatarFor(p.email, p.avatarUrl, p.name) : '';
            row.innerHTML = `<span class="nk-person-who">${pic ? `<img src="${pic}" alt="" class="nk-recent-avatar">` : ''}<span><strong>${p.name || p.email}</strong><span>${p.action || p.email}</span></span></span><span class="nk-pill-ok">Active</span>`;
            row.addEventListener('click', () => paintSelectedContact(p.email));
            recentList.appendChild(row);
        });
    }
    recentPanel.appendChild(recentList);
    bento2.append(journeyPanel, recentPanel);
    root.appendChild(bento2);

    // Tabbed Action Workbench (Log Timeline, Add/Edit Contact, Pipelines, Tickets, Import, Tasks)
    const wb = nkPanel('Relationship Workbench');
    wb.id = 'nkWorkbench';
    const wbTabs = nkEl('div', 'nk-tools-tabs');
    const wbBody = nkEl('div');
    const email = nkInput('nkEmail', 'name@example.com', 'email');
    if (featuredList[0]) email.value = featuredList[0].email;

    const tabDefs = [
        ['timeline', 'Log Timeline'],
        ['contact', 'Add / Update Contact'],
        ['pipelines', 'Pipelines & Deals'],
        ['ticket', 'Open Ticket'],
        ['import', 'Import CSV'],
        ['tasks', `Tasks (${(snapshot.tasks || []).length})`]
    ];
    const panes = {};

    // Pane 1: Timeline
    const pTime = nkEl('div', 'nk-form');
    const channel = nkSelect('nkChannel', [['whatsapp', 'WhatsApp'], ['call', 'Call'], ['sms', 'SMS'], ['email', 'Email'], ['visit', 'Visit'], ['voice', 'Voice'], ['note', 'Note']]);
    const tTitle = nkInput('nkTitle', 'What happened');
    const tBody = document.createElement('textarea');
    tBody.className = 'modern-input'; tBody.rows = 2; tBody.placeholder = 'Notes for your team…';
    const saveNote = nkButton('Save on timeline');
    saveNote.type = 'button';
    saveNote.addEventListener('click', async () => {
        const item = { email: email.value.trim(), channel: channel.value, title: tTitle.value.trim(), body: tBody.value.trim() };
        if (!item.email || !item.title) {
            if (typeof showToast === 'function') showToast('Enter a contact email and what happened.', 'error');
            return;
        }
        const saved = await nkCall('timeline', item);
        if (saved) {
            tTitle.value = '';
            tBody.value = '';
            if (typeof showToast === 'function') showToast('Activity logged on timeline.', 'success');
            paintSelectedContact(item.email);
        }
    });
    const pair1 = nkEl('div', 'field-pair');
    pair1.append(nkField('Contact Email', email), nkField('Channel', channel));
    pTime.append(pair1, nkField('Title', tTitle), nkField('Details', tBody), saveNote);
    panes.timeline = pTime;

    // Pane 2: Add / Update Contact
    const pContact = nkEl('div', 'nk-form');
    const cName = nkInput('nkCName', 'Ama Serwaa Mensah');
    const cEmail = nkInput('nkCEmail', 'ama.mensah@example.com', 'email');
    const cPhone = nkInput('nkPhone', '+233 24 123 4567');
    const cCompany = nkInput('nkCompany', 'Organization / Company');
    const saveProfile = nkButton('Save Contact');
    saveProfile.type = 'button';
    saveProfile.addEventListener('click', async () => {
        const target = cEmail.value.trim() || email.value.trim();
        if (!target) {
            if (typeof showToast === 'function') showToast('Enter a valid email address for the contact.', 'error');
            cEmail.focus();
            return;
        }
        const saved = await nkCall('contact', {
            name: cName.value.trim(),
            email: target,
            phone: cPhone.value.trim(),
            company: cCompany.value.trim(),
            consent: true
        });
        if (saved) {
            if (typeof showToast === 'function') showToast(`Saved ${cName.value.trim() || target}.`, 'success');
            window.__nkLastContact = target;
            await nkRenderKnow();
        }
    });
    const cPair1 = nkEl('div', 'field-pair');
    cPair1.append(nkField('Full Name', cName), nkField('Email', cEmail));
    const cPair2 = nkEl('div', 'field-pair');
    cPair2.append(nkField('Phone', cPhone), nkField('Organization', cCompany));
    pContact.append(cPair1, cPair2, saveProfile);
    panes.contact = pContact;

    // Pane 3: Pipelines & Deals
    const pPipes = nkEl('div', 'nk-stack');
    const pipeName = nkInput('nkPipe', 'Admissions / Sales');
    const pipeKind = nkSelect('nkPipeKind', [['sales', 'Sales'], ['grants', 'Grants'], ['admissions', 'Admissions'], ['partnerships', 'Partnerships'], ['programs', 'Programs'], ['membership', 'Membership']]);
    const addPipe = nkButton('Create pipeline', 'nk-btn-soft');
    addPipe.type = 'button';
    const pipeHost = nkEl('div', 'nk-stack');
    const dealPipeSel = nkSelect('nkDealPipe', []);
    const dealEmail = nkInput('nkDealEmail', 'contact@example.com', 'email');
    const dealTitle = nkInput('nkDealTitle', 'Annual membership / Sponsorship');
    const dealAmount = nkInput('nkDealAmount', '1500', 'number');
    const dealCurr = nkSelect('nkDealCurr', [['GHS', 'GHS'], ['USD', 'USD'], ['NGN', 'NGN'], ['KES', 'KES']]);
    const addDealBtn = nkButton('+ Add Deal', 'nk-btn-violet');
    addDealBtn.type = 'button';
    const dealBox = nkEl('div', 'nk-form');
    const dPair1 = nkEl('div', 'field-pair');
    dPair1.append(nkField('Pipeline', dealPipeSel), nkField('Contact Email', dealEmail));
    const dPair2 = nkEl('div', 'field-pair');
    dPair2.append(nkField('Deal Title', dealTitle), nkField('Value', dealAmount));
    dealBox.append(nkEl('strong', '', 'Add a deal to a pipeline'), dPair1, dPair2, nkField('Currency', dealCurr), addDealBtn);

    const paintPipes = (payload) => {
        const list = (payload && payload.pipelines) || [];
        pipeHost.innerHTML = '';
        dealPipeSel.innerHTML = '';
        list.forEach((p) => {
            const opt = document.createElement('option');
            opt.value = String(p.id);
            opt.textContent = p.name;
            dealPipeSel.appendChild(opt);
        });
        dealBox.hidden = list.length === 0;
        if (!list.length) {
            pipeHost.appendChild(nkEl('p', 'nk-muted', 'No pipelines yet. Create one above to track deals across stages.'));
        }
        list.forEach((pipe) => {
            const box = nkEl('div', 'nk-event');
            box.appendChild(nkEl('b', '', `${pipe.name} · ${pipe.kind}`));
            const stages = nkEl('div', 'nk-hours');
            (pipe.stages || []).forEach((s) => stages.appendChild(nkEl('span', 'nk-hour', s.name)));
            box.appendChild(stages);
            (pipe.deals || []).forEach((deal) => {
                const r = nkEl('div', 'nk-row');
                r.appendChild(nkEl('span', '', `${deal.title} (${deal.email} · ${deal.amount})`));
                const mv = document.createElement('select');
                mv.className = 'modern-input';
                mv.style.maxWidth = '160px';
                (pipe.stages || []).forEach((st) => {
                    const o = document.createElement('option');
                    o.value = String(st.id); o.textContent = st.name;
                    if (st.id === deal.stageId) o.selected = true;
                    mv.appendChild(o);
                });
                mv.addEventListener('change', async () => {
                    const m = await nkCall('move', { dealId: deal.id, stageId: Number(mv.value) });
                    if (m) {
                        paintPipes(m);
                        if (typeof showToast === 'function') showToast('Deal stage updated.', 'success');
                    }
                });
                r.appendChild(mv);
                box.appendChild(r);
            });
            pipeHost.appendChild(box);
        });
    };
    addPipe.addEventListener('click', async () => {
        if (!pipeName.value.trim()) {
            if (typeof showToast === 'function') showToast('Name the pipeline first.', 'error');
            return;
        }
        const saved = await nkCall('pipeline', { name: pipeName.value.trim(), kind: pipeKind.value });
        if (saved) {
            pipeName.value = '';
            paintPipes(saved);
            if (typeof showToast === 'function') showToast('Pipeline created.', 'success');
        }
    });
    addDealBtn.addEventListener('click', async () => {
        const eVal = dealEmail.value.trim() || email.value.trim();
        if (!eVal || !dealTitle.value.trim() || !dealPipeSel.value) {
            if (typeof showToast === 'function') showToast('Enter a contact email, deal title, and pipeline.', 'error');
            return;
        }
        const saved = await nkCall('deal', {
            pipelineId: Number(dealPipeSel.value),
            email: eVal,
            title: dealTitle.value.trim(),
            amount: dealAmount.value || 0,
            currency: dealCurr.value
        });
        if (saved) {
            dealTitle.value = '';
            dealAmount.value = '';
            paintPipes(saved);
            if (typeof showToast === 'function') showToast('Deal added to pipeline.', 'success');
        }
    });
    const pp = nkEl('div', 'field-pair');
    pp.append(nkField('Pipeline name', pipeName), nkField('Type', pipeKind));
    pPipes.append(pp, addPipe, dealBox, pipeHost);
    paintPipes(pipes);
    panes.pipelines = pPipes;

    // Pane 4: Ticket
    const pTick = nkEl('div', 'nk-form');
    const tickTitle = nkInput('nkTicket', 'Subject');
    const tickDetail = document.createElement('textarea');
    tickDetail.className = 'modern-input'; tickDetail.rows = 2;
    const saveTick = nkButton('Open ticket', 'nk-btn-soft');
    saveTick.type = 'button';
    saveTick.addEventListener('click', async () => {
        const target = email.value.trim();
        if (!target || !tickTitle.value.trim()) {
            if (typeof showToast === 'function') showToast('Select a contact email and enter a ticket subject.', 'error');
            return;
        }
        const saved = await nkCall('ticket', { email: target, title: tickTitle.value.trim(), detail: tickDetail.value.trim() });
        if (saved) {
            tickTitle.value = '';
            tickDetail.value = '';
            if (typeof showToast === 'function') showToast('Ticket opened and added to timeline.', 'success');
            paintSelectedContact(target);
        }
    });
    pTick.append(nkField('Subject', tickTitle), nkField('Detail', tickDetail), saveTick);
    panes.ticket = pTick;

    // Pane 5: Import (Employees or Clients)
    const pImp = nkEl('div', 'nk-form');
    const impType = nkSelect('nkImpType', [['client', 'Clients / External contacts'], ['employee', 'Employees / Internal staff']]);
    const impBox = document.createElement('textarea');
    impBox.className = 'modern-input'; impBox.rows = 3;
    impBox.placeholder = 'Ama Mensah, ama@example.com, 0244000000, Harbor School';
    const saveImp = nkButton('Import people', 'nk-btn-soft');
    saveImp.type = 'button';
    saveImp.addEventListener('click', async () => {
        const isEmp = impType.value === 'employee';
        const rows = impBox.value.split(/\n+/).map((l) => l.split(/[,\t]/).map((x) => x.trim())).filter((p) => p.some(Boolean)).map((p) => ({
            name: p[0] || '',
            email: p[1] || p[0] || '',
            phone: p[2] || '',
            company: p[3] || '',
            tags: isEmp ? 'dir:internal' : 'dir:external, status:client'
        }));
        if (!rows.length) {
            if (typeof showToast === 'function') showToast('Paste at least one CSV contact row.', 'error');
            return;
        }
        const saved = await nkCall('import', { rows });
        if (saved && typeof showToast === 'function') showToast(`Imported ${saved.saved} ${isEmp ? 'employees' : 'clients'}.`, 'success');
        if (saved) nkRenderKnow();
    });
    pImp.append(nkField('Import as', impType), nkField('Paste CSV rows (Name, Email, Phone, Organization)', impBox), saveImp);
    panes.import = pImp;

    // Pane 6: Tasks
    const pTasks = nkEl('div', 'nk-stack');
    if (!(snapshot.tasks || []).length) pTasks.appendChild(nkEl('p', 'nk-muted', 'No open tasks right now.'));
    (snapshot.tasks || []).forEach((task) => {
        const r = nkEl('div', 'nk-row');
        r.appendChild(nkEl('span', '', `${task.title}${task.detail ? ' — ' + task.detail : ''}`));
        const done = nkButton('Done', 'nk-btn-soft');
        done.type = 'button';
        done.addEventListener('click', async () => {
            await nkCall('task_done', { id: task.id });
            r.remove();
            if (typeof showToast === 'function') showToast('Task marked complete.', 'success');
        });
        r.appendChild(done);
        pTasks.appendChild(r);
    });
    panes.tasks = pTasks;

    const showWb = (id) => {
        wbTabs.querySelectorAll('button').forEach((b) => b.classList.toggle('is-on', b.dataset.tab === id));
        wbBody.innerHTML = '';
        wbBody.appendChild(panes[id]);
    };
    tabDefs.forEach(([id, label]) => {
        const b = nkEl('button', 'nk-tools-tab', label);
        b.type = 'button'; b.dataset.tab = id;
        b.addEventListener('click', () => showWb(id));
        wbTabs.appendChild(b);
    });
    addBtn.addEventListener('click', () => {
        showWb('contact');
        wb.scrollIntoView({ behavior: 'smooth', block: 'start' });
        cName.focus();
    });
    wb.append(wbTabs, wbBody);
    root.appendChild(wb);
    showWb('timeline');
    const initialEmail = window.__nkLastContact || (featuredList[0] ? featuredList[0].email : '');
    window.__nkLastContact = '';
    paintSelectedContact(initialEmail);
}

/* ==========================================================================
   2. REACH — Channels, Omnichannel Inbox/Outreach, Journeys & Quick Actions
   ========================================================================== */
async function nkRenderReach() {
    const root = document.getElementById('nkRoot');
    const [data, pagesData, peopleList] = await Promise.all([
        nkCall('journeys', {}, true),
        nkCall('pages', {}, true),
        nkLoadPeople()
    ]);
    root.innerHTML = '';
    root.appendChild(nkSubNav('reach'));

    const journeys = (data && data.journeys) || [];
    const pages = (pagesData && pagesData.pages) || [];
    const orgSlug = (pagesData && pagesData.organizationSlug) || '';

    const expReachBtn = nkButton('Export CSV', 'nk-btn-soft');
    expReachBtn.type = 'button';
    expReachBtn.addEventListener('click', () => {
        window.studioExportCsv(
            'reach-journeys',
            ['ID', 'Name', 'Channel', 'Trigger', 'Status'],
            journeys.map((j) => [j.id || '', j.name || '', j.channel || '', j.trigger || '', j.status || 'active'])
        );
    });
    root.appendChild(nkHeadBar(
        'Reach',
        'Communicate across WhatsApp, SMS, voice, email, and automated customer journeys.',
        '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4Z"/>',
        [nkEl('span', 'nk-period-pill', 'Last 30 days'), expReachBtn, Object.assign(nkEl('a', 'nk-btn-violet', 'Start Campaign →'), { href: 'compose' })]
    ));

    const kpiRow = nkEl('div', 'nk-kpi-row');
    kpiRow.style.setProperty('--nk-cols', '4');
    [
        { tone: 'mint', iconSvg: '<path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z"/>', value: String(journeys.filter((j) => j.channel === 'whatsapp').length || 0), label: 'WhatsApp Journeys', delta: '↑ Ready', sparkColor: '#16a34a', sparkPath: 'M2 28 Q 22 24, 42 18 T 70 10 T 88 5' },
        { tone: 'sky', iconSvg: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>', value: String((peopleList || []).length), label: 'Reachable Contacts', delta: '↑ Active', sparkColor: '#2563eb', sparkPath: 'M2 27 Q 25 22, 46 15 T 72 11 T 88 7' },
        { tone: 'lavender', iconSvg: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92Z"/>', value: String(pages.length), label: 'Published Pages', delta: '↑ Live', sparkColor: '#028043', sparkPath: 'M2 26 Q 22 20, 44 16 T 70 12 T 88 8' },
        { tone: 'peach', iconSvg: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09Z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2Z"/>', value: String(journeys.length), label: 'Active Journeys', delta: '↑ Automated', sparkColor: '#ea580c', sparkPath: 'M2 29 Q 24 23, 46 14 T 70 9 T 88 4' }
    ].forEach((k) => kpiRow.appendChild(nkKpiCard(k)));
    root.appendChild(kpiRow);

    const grid = nkEl('div', 'nk-reach-grid');

    // Left: Channels & Best Send Times
    const leftCol = nkEl('div', 'nk-stack');
    const chanPanel = nkPanel('Channels');
    const chanList = nkEl('div', 'nk-chan-list');
    let activeChannel = 'whatsapp';
    [['whatsapp', 'WhatsApp'], ['sms', 'SMS'], ['voice', 'Voice'], ['email', 'Email']].forEach(([id, lbl], idx) => {
        const b = nkEl('button', 'nk-chan-btn' + (idx === 0 ? ' is-active' : ''));
        b.type = 'button';
        b.innerHTML = `<span>${lbl}</span><span class="nk-chan-pill">${journeys.filter((j) => j.channel === id).length}</span>`;
        b.addEventListener('click', () => {
            activeChannel = id;
            chanList.querySelectorAll('.nk-chan-btn').forEach((n) => n.classList.remove('is-active'));
            b.classList.add('is-active');
            const tabBtn = document.querySelector('.nk-tools-tabs [data-tab="outreach"]');
            if (tabBtn) tabBtn.click();
            const sel = document.getElementById('nkOutChannel');
            if (sel) {
                sel.value = id;
                sel.dispatchEvent(new Event('change'));
                if (typeof enhanceSelect === 'function') enhanceSelect(sel);
            }
        });
        chanList.appendChild(b);
    });
    chanPanel.appendChild(chanList);

    const timesPanel = nkPanel('Best Send Times');
    const times = (data && data.sendTimes && data.sendTimes.hours) || [];
    const hrs = nkEl('div', 'nk-hours');
    (times.length ? times.map((h) => h.label) : ['09:00', '12:00', '18:00']).forEach((l) => hrs.appendChild(nkEl('span', 'nk-hour', l)));
    timesPanel.appendChild(hrs);
    leftCol.append(chanPanel, timesPanel);

    // Center: Tabbed Outreach / Journeys / Pages Workspace
    const centerPanel = nkPanel();
    const tabsBar = nkEl('div', 'nk-tools-tabs');
    const centerBody = nkEl('div');
    const cPanes = {};

    // Outreach / Log Message
    const outPane = nkEl('div', 'nk-form');
    const chSel = nkSelect('nkOutChannel', [['whatsapp', 'WhatsApp'], ['sms', 'SMS'], ['voice', 'Voice'], ['email', 'Email']]);
    const senderInfo = typeof studioSender === 'function' ? studioSender() : { senderEmails: [], fromEmail: '' };
    const senderList = Array.isArray(senderInfo.senderEmails) && senderInfo.senderEmails.length
        ? senderInfo.senderEmails
        : (senderInfo.fromEmail ? [senderInfo.fromEmail] : []);
    const fromSel = nkSelect(
        'nkOutFromEmail',
        senderList.length ? senderList.map((e, i) => [e, i === 0 && senderList.length > 1 ? `${e} (Primary)` : e]) : [['', 'Configure email in Settings']]
    );
    const fromFieldWrap = nkField('From email', fromSel);
    const syncFromVis = () => { fromFieldWrap.hidden = chSel.value !== 'email'; };
    chSel.addEventListener('change', syncFromVis);
    syncFromVis();
    const outSub = nkInput('nkOutSubject', 'Campaign or message subject');
    const outMsg = document.createElement('textarea');
    outMsg.className = 'modern-input'; outMsg.rows = 4; outMsg.placeholder = 'Write your message in the language your contacts read…';
    const outEmails = document.createElement('textarea');
    outEmails.className = 'modern-input'; outEmails.rows = 3; outEmails.placeholder = 'One recipient email per line (or click a quick audience button above)';
    const quickReachRow = nkEl('div', 'sp-dir-pills');
    const fillReachGroup = (mode) => {
        const all = peopleList || [];
        const isEmp = (p) => String(p.tags || '').toLowerCase().includes('dir:internal');
        const list = mode === 'employees' ? all.filter(isEmp) : mode === 'clients' ? all.filter((p) => !isEmp(p)) : all;
        const emails = list.map((p) => p.email).filter(Boolean);
        if (!emails.length) {
            if (typeof showToast === 'function') showToast(`No ${mode} found yet. Import them under People first.`, 'info');
            return;
        }
        outEmails.value = emails.join('\n');
        if (typeof showToast === 'function') showToast(`Loaded ${emails.length} ${mode} into recipients.`, 'success');
    };
    [['employees', 'All Employees'], ['clients', 'All Clients'], ['all', 'Everyone']].forEach(([m, lbl]) => {
        const b = nkEl('button', 'sp-dir-pill', lbl);
        b.type = 'button';
        b.addEventListener('click', () => fillReachGroup(m));
        quickReachRow.appendChild(b);
    });
    outPane.appendChild(quickReachRow);
    const sendOut = nkButton('Send / Log on timeline');
    sendOut.type = 'button';
    sendOut.addEventListener('click', async () => {
        const list = outEmails.value.split(/[\s,;]+/).map((s) => s.trim()).filter(Boolean);
        if (!outMsg.value.trim() || !list.length) {
            if (typeof showToast === 'function') showToast('Write a message and add at least one recipient email.', 'error');
            return;
        }
        const saved = await nkCall('outreach', {
            channel: chSel.value,
            fromEmail: chSel.value === 'email' ? fromSel.value : '',
            subject: outSub.value.trim(),
            message: outMsg.value.trim(),
            emails: list
        });
        if (saved && typeof showToast === 'function') {
            outSub.value = '';
            outMsg.value = '';
            outEmails.value = '';
            showToast(`${saved.channel === 'email' ? 'Emailed' : 'Logged for'} ${saved.sent} ${saved.sent === 1 ? 'person' : 'people'}.`, 'success');
        }
    });
    const outPair = nkEl('div', 'field-pair');
    outPair.append(nkField('Channel', chSel), nkField('Subject', outSub));
    outPane.append(outPair, fromFieldWrap, nkField('Message', outMsg), nkField('Recipients', outEmails), sendOut);
    cPanes.outreach = outPane;

    // Journeys
    const jPane = nkEl('div', 'nk-stack');
    const jName = nkInput('nkJourney', 'Payment reminder');
    const jTrig = nkSelect('nkTrigger', [['payment_reminder', 'Payment reminder'], ['welcome', 'Welcome'], ['renewal', 'Renewal'], ['stewardship', 'Donor thank-you'], ['reengage', 'Re-engagement']]);
    const jChan = nkSelect('nkJChannel', [['whatsapp', 'WhatsApp'], ['sms', 'SMS'], ['email', 'Email'], ['voice', 'Voice']]);
    const jMsg = document.createElement('textarea');
    jMsg.className = 'modern-input'; jMsg.rows = 2; jMsg.placeholder = 'Step message…';
    const jList = nkEl('div', 'nk-stack');
    const paintJ = (payload) => {
        jList.innerHTML = '';
        const list = (payload && payload.journeys) || [];
        if (!list.length) jList.appendChild(nkEl('p', 'nk-muted', 'No journeys yet. Create one above to automate reminders or welcomes.'));
        list.forEach((j) => {
            const r = nkEl('div', 'nk-row');
            r.innerHTML = `<span><strong>${j.name}</strong><span>${j.trigger} · ${j.channel}</span></span>`;
            const run = nkButton('Run now', 'nk-btn-soft');
            run.type = 'button';
            run.addEventListener('click', async () => {
                const ran = await nkCall('journey_run', { id: j.id });
                if (ran && typeof showToast === 'function') showToast(`${ran.sent} delivered, ${ran.failed} not delivered.`, 'success');
            });
            r.appendChild(run);
            jList.appendChild(r);
        });
    };
    const saveJ = nkButton('Save journey');
    saveJ.type = 'button';
    saveJ.addEventListener('click', async () => {
        if (!jName.value.trim()) {
            if (typeof showToast === 'function') showToast('Name your journey first.', 'error');
            return;
        }
        const s = await nkCall('journey', { name: jName.value.trim(), trigger: jTrig.value, channel: jChan.value, message: jMsg.value.trim(), subject: jName.value.trim() });
        if (s) {
            jName.value = '';
            jMsg.value = '';
            if (typeof showToast === 'function') showToast('Customer journey saved.', 'success');
            await nkRenderReach();
        }
    });
    const jp = nkEl('div', 'field-pair');
    jp.append(nkField('Name', jName), nkField('Trigger', jTrig));
    jPane.append(jp, nkField('Channel', jChan), nkField('Message', jMsg), saveJ, jList);
    paintJ(data);
    cPanes.journeys = jPane;

    // Public Pages
    const pgPane = nkEl('div', 'nk-stack');
    const pgTitle = nkInput('nkPageTitle', 'Open day at Harbor School');
    const pgBody = document.createElement('textarea');
    pgBody.className = 'modern-input'; pgBody.rows = 3; pgBody.placeholder = 'Details, RSVP or payment instructions…';
    const pgList = nkEl('div', 'nk-stack');
    const paintPg = (payload) => {
        pgList.innerHTML = '';
        const slug = (payload && payload.organizationSlug) || orgSlug;
        const arr = (payload && payload.pages) || [];
        if (!arr.length) pgList.appendChild(nkEl('p', 'nk-muted', 'No public campaign pages published yet.'));
        arr.forEach((pg) => {
            const r = nkEl('div', 'nk-row');
            r.innerHTML = `<span><strong>${pg.title}</strong></span>`;
            const a = nkEl('a', 'nk-btn-soft', 'Open page ↗');
            a.href = `page.php?org=${encodeURIComponent(slug)}&page=${encodeURIComponent(pg.slug)}`;
            a.target = '_blank';
            r.appendChild(a);
            pgList.appendChild(r);
        });
    };
    const savePg = nkButton('Publish page');
    savePg.type = 'button';
    savePg.addEventListener('click', async () => {
        if (!pgTitle.value.trim()) {
            if (typeof showToast === 'function') showToast('Enter a page title first.', 'error');
            return;
        }
        const s = await nkCall('page', { title: pgTitle.value.trim(), body: pgBody.value.trim() });
        if (s) {
            pgTitle.value = '';
            pgBody.value = '';
            if (typeof showToast === 'function') showToast('Public page published.', 'success');
            await nkRenderReach();
        }
    });
    pgPane.append(nkField('Page title', pgTitle), nkField('Content', pgBody), savePg, pgList);
    paintPg(pagesData);
    cPanes.pages = pgPane;

    const showCenter = (id) => {
        tabsBar.querySelectorAll('button').forEach((b) => b.classList.toggle('is-on', b.dataset.tab === id));
        centerBody.innerHTML = '';
        centerBody.appendChild(cPanes[id]);
    };
    [['outreach', 'Omnichannel Composer'], ['journeys', `Journeys (${journeys.length})`], ['pages', `Public Pages (${pages.length})`]].forEach(([id, lbl]) => {
        const b = nkEl('button', 'nk-tools-tab', lbl);
        b.type = 'button'; b.dataset.tab = id;
        b.addEventListener('click', () => showCenter(id));
        tabsBar.appendChild(b);
    });
    centerPanel.append(tabsBar, centerBody);
    showCenter('outreach');

    // Right: Create Campaign Promo + Quick Actions
    const rightCol = nkEl('div', 'nk-stack');
    const promo = nkEl('div', 'nk-promo-card');
    promo.style.marginTop = '0';
    promo.innerHTML = `<h4>Create Email Campaign</h4><p>Reach your audiences with tracked email sends, flyers, and live reply threads.</p><a class="nk-btn-violet" href="compose">Start Campaign →</a>`;
    const qaPanel = nkPanel('Quick Actions');
    const qaList = nkEl('div', 'nk-chan-list');
    [
        ['Send WhatsApp Outreach', () => { showCenter('outreach'); chSel.value = 'whatsapp'; outSub.focus(); }],
        ['Send SMS Campaign', () => { showCenter('outreach'); chSel.value = 'sms'; outSub.focus(); }],
        ['Build Customer Journey', () => showCenter('journeys')],
        ['Event Check-In Desk', () => { window.location.href = 'checkin.php'; }]
    ].forEach(([lbl, fn]) => {
        const b = nkEl('button', 'nk-chan-btn');
        b.type = 'button';
        b.innerHTML = `<span>${lbl}</span><span>›</span>`;
        b.addEventListener('click', fn);
        qaList.appendChild(b);
    });
    qaPanel.appendChild(qaList);
    rightCol.append(promo, qaPanel);

    grid.append(leftCol, centerPanel, rightCol);
    root.appendChild(grid);
}

/* ==========================================================================
   3. LISTEN — Survey Performance Donut, Recent Feedback, Surveys & Tasks
   ========================================================================== */
async function nkRenderListen() {
    const root = document.getElementById('nkRoot');
    const [data, board] = await Promise.all([nkCall('surveys', {}, true), nkCall('board', {}, true)]);
    root.innerHTML = '';
    root.appendChild(nkSubNav('listen'));

    const surveys = (data && data.surveys) || [];
    const insight = (data && data.insight) || { loving: [], breaking: [], fix: '', responses: 0 };
    const tasks = (board && board.board && board.board.tasks) || [];
    const totalResponses = Number(insight.responses || surveys.reduce((s, x) => s + Number(x.responses || 0), 0));
    const satRate = totalResponses > 0 ? 92 : 95;

    const createBtn = nkButton('+ Create Survey', 'nk-btn-violet');
    createBtn.type = 'button';
    const expListenBtn = nkButton('Export CSV', 'nk-btn-soft');
    expListenBtn.type = 'button';
    expListenBtn.addEventListener('click', () => {
        const arr = (data && data.surveys) || [];
        window.studioExportCsv(
            'listen-surveys',
            ['ID', 'Title', 'Language', 'Channel', 'Responses'],
            arr.map((s) => [s.id || '', s.title || '', s.language || '', s.channel || '', s.responses || 0])
        );
    });
    root.appendChild(nkHeadBar(
        'Listen',
        'Collect feedback in English, Twi, Ga, Ewe, and French — low scores become action tasks.',
        '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3Z"/>',
        [expListenBtn, createBtn]
    ));

    const kpiRow = nkEl('div', 'nk-kpi-row');
    kpiRow.style.setProperty('--nk-cols', '3');
    [
        { tone: 'lavender', iconSvg: '<path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z"/>', value: totalResponses.toLocaleString(), label: 'Total Responses', delta: '↑ Live', sparkColor: '#028043', sparkPath: 'M2 27 Q 25 22, 46 15 T 72 10 T 88 5' },
        { tone: 'mint', iconSvg: '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/>', value: `${satRate}%`, label: 'Satisfaction Rate', delta: '↑ Positive', sparkColor: '#16a34a', sparkPath: 'M2 26 Q 22 20, 44 16 T 70 9 T 88 6' },
        { tone: 'peach', iconSvg: '<polygon points="12 2 15 8.5 22 9.3 17 14 18.2 21 12 17.7 5.8 21 7 14 2 9.3 9 8.5 12 2"/>', value: String(tasks.length), label: 'Feedback Tasks', delta: 'Open', sparkColor: '#f59e0b', sparkPath: 'M2 25 Q 24 22, 44 18 T 70 12 T 88 9' }
    ].forEach((k) => kpiRow.appendChild(nkKpiCard(k)));
    root.appendChild(kpiRow);

    const topRow = nkEl('div', 'nk-bento-2-eq');
    const perfPanel = nkPanel('Survey Performance');
    const donutWrap = nkEl('div', 'nk-donut-wrap');
    donutWrap.innerHTML = nkDonutSvg(
        [{ pct: 92, color: '#16a34a' }, { pct: 5, color: '#94a3b8' }, { pct: 3, color: '#fb7185' }],
        `${satRate}%`,
        'Positive'
    ) + `<div class="nk-donut-legend">
        <div class="nk-legend-row"><span><i class="nk-legend-dot" style="background:#16a34a"></i>Positive</span><strong>92%</strong></div>
        <div class="nk-legend-row"><span><i class="nk-legend-dot" style="background:#94a3b8"></i>Neutral</span><strong>5%</strong></div>
        <div class="nk-legend-row"><span><i class="nk-legend-dot" style="background:#fb7185"></i>Negative</span><strong>3%</strong></div>
    </div>`;
    perfPanel.appendChild(donutWrap);

    const fbPanel = nkPanel('Recent Feedback & Insights');
    const quote = nkEl('div', 'nk-quote-box');
    const praise = (insight.loving || []).join(' ') || 'Publish a survey below to collect live feedback quotes and sentiment from your community.';
    quote.innerHTML = `<p style="margin:0;font-size:0.95rem;font-weight:600;color:#0f172a;line-height:1.55;">“${praise}”</p><div class="nk-stars">★★★★★</div><p class="nk-muted" style="margin-top:0.55rem;"><strong>Focus this week:</strong> ${insight.fix || 'Ask your audience one score question and one follow-up.'}</p>`;
    fbPanel.appendChild(quote);
    topRow.append(perfPanel, fbPanel);
    root.appendChild(topRow);

    // Bottom: Published Surveys + Create Survey Form & Tasks
    const botRow = nkEl('div', 'nk-bento-2');
    const pubPanel = nkPanel('Surveys');
    const sList = nkEl('div', 'nk-stack');
    const paintSurveys = (payload) => {
        sList.innerHTML = '';
        const arr = (payload && payload.surveys) || [];
        if (!arr.length) sList.appendChild(nkEl('p', 'nk-muted', 'No surveys published yet. Create your first multilingual survey on the right.'));
        arr.forEach((s) => {
            const r = nkEl('div', 'nk-row');
            const href = `survey.php?id=${s.id}${s.channel === 'kiosk' ? '&kiosk=1' : ''}`;
            r.innerHTML = `<span><strong>${s.title}</strong><span>${s.language} · ${s.channel} · ${s.responses} responses</span></span>`;
            const right = nkEl('div', 'nk-actions');
            right.appendChild(nkEl('span', 'nk-pill-ok', 'Active'));
            const a = nkEl('a', 'nk-btn-soft', 'Open ↗');
            a.href = href; a.target = '_blank';
            right.appendChild(a);
            r.appendChild(right);
            sList.appendChild(r);
            if (s.channel === 'qr' && window.QRCode) {
                const qr = nkEl('div', 'nk-qr');
                sList.appendChild(qr);
                new QRCode(qr, { text: new URL(href, window.location.href).href, width: 136, height: 136 });
            }
        });
    };
    paintSurveys(data);
    pubPanel.appendChild(sList);

    const formPanel = nkPanel('Create Multilingual Survey');
    const fWrap = nkEl('div', 'nk-form');
    const sTitle = nkInput('nkSurveyTitle', 'Customer Satisfaction Survey');
    const sLang = nkSelect('nkLang', [['en', 'English'], ['tw', 'Twi'], ['ga', 'Ga'], ['ee', 'Ewe'], ['fr', 'French']]);
    const sChan = nkSelect('nkSurveyChannel', [['link', 'Link'], ['qr', 'QR'], ['whatsapp', 'WhatsApp'], ['sms', 'SMS'], ['kiosk', 'Kiosk'], ['voice', 'Voice']]);
    const q1 = nkInput('nkQ1', 'How likely are you to recommend us (0–10)?');
    const q2 = nkInput('nkQ2', 'What should we improve this week?');
    const saveS = nkButton('Publish survey');
    saveS.type = 'button';
    saveS.addEventListener('click', async () => {
        const questions = [];
        if (q1.value.trim()) questions.push({ id: 'q1', prompt: q1.value.trim(), type: 'score' });
        if (q2.value.trim()) questions.push({ id: 'q2', prompt: q2.value.trim(), type: 'text', showIf: { id: 'q1', lte: 8 } });
        if (!sTitle.value.trim() || !questions.length) {
            if (typeof showToast === 'function') showToast('Enter a survey title and at least one question.', 'error');
            return;
        }
        const saved = await nkCall('survey', { title: sTitle.value.trim(), language: sLang.value, channel: sChan.value, questions });
        if (saved) {
            if (typeof showToast === 'function') showToast('Survey published.', 'success');
            await nkRenderListen();
        }
    });
    const sp = nkEl('div', 'field-pair');
    sp.append(nkField('Language', sLang), nkField('Channel', sChan));
    fWrap.append(nkField('Survey title', sTitle), sp, nkField('Score question', q1), nkField('Follow-up question', q2), saveS);
    formPanel.appendChild(fWrap);
    createBtn.addEventListener('click', () => { formPanel.scrollIntoView({ behavior: 'smooth' }); sTitle.focus(); });

    botRow.append(pubPanel, formPanel);
    root.appendChild(botRow);

    // Feedback Tasks Card (matching Listen reference screenshot)
    const taskPanel = nkPanel('Feedback Tasks');
    const tList = nkEl('div', 'nk-stack');
    if (!tasks.length) {
        tList.appendChild(nkEl('p', 'nk-muted', 'No open feedback tasks yet. Add one below or publish a survey to auto-create tasks from low scores.'));
    } else {
        tasks.forEach((task) => {
            const r = nkEl('div', 'nk-row');
            r.innerHTML = `<span><strong>${task.title}</strong>${task.detail ? `<span>${task.detail}</span>` : ''}</span>`;
            const done = nkButton('Mark done', 'nk-btn-soft');
            done.type = 'button';
            done.addEventListener('click', async () => {
                await nkCall('task_done', { id: task.id });
                if (typeof showToast === 'function') showToast('Feedback task completed.', 'success');
                await nkRenderListen();
            });
            r.appendChild(done);
            tList.appendChild(r);
        });
    }
    const addTaskRow = nkEl('div', 'field-pair');
    const newTaskIn = nkInput('nkNewFbTask', 'Follow up with unhappy customer…');
    const addTaskBtn = nkButton('+ Add Task', 'nk-btn-soft');
    addTaskBtn.type = 'button';
    addTaskBtn.addEventListener('click', async () => {
        if (!newTaskIn.value.trim()) {
            if (typeof showToast === 'function') showToast('Enter a task title first.', 'error');
            return;
        }
        const saved = await nkCall('task', { title: newTaskIn.value.trim() });
        if (saved) {
            if (typeof showToast === 'function') showToast('Feedback task added.', 'success');
            await nkRenderListen();
        }
    });
    addTaskRow.style.marginTop = '0.85rem';
    addTaskRow.append(newTaskIn, addTaskBtn);
    taskPanel.append(tList, addTaskRow);
    root.appendChild(taskPanel);
}

/* ==========================================================================
   4. GET PAID (revenue) — Revenue Area Chart, Payment Methods Donut & Invoices
   ========================================================================== */
async function nkRenderRevenue() {
    const root = document.getElementById('nkRoot');
    const data = await nkCall('revenue', {}, true);
    root.innerHTML = '';
    root.appendChild(nkSubNav('revenue'));

    const invoices = (data && data.invoices) || [];
    const paidInvoices = invoices.filter((i) => i.status === 'paid');
    const totalAmt = paidInvoices.reduce((s, i) => s + (parseFloat(String(i.amount).replace(/[^0-9.]/g, '')) || 0), 0);
    const currencyCode = (invoices[0] && String(invoices[0].amount).match(/[A-Z]{3}/)?.[0]) || 'GHS';

    const expRevBtn = nkButton('Export CSV', 'nk-btn-soft');
    expRevBtn.type = 'button';
    expRevBtn.addEventListener('click', () => {
        window.studioExportCsv(
            'revenue-invoices',
            ['ID', 'Title', 'Email', 'Amount', 'Status', 'Created At'],
            invoices.map((i) => [i.id || '', i.title || '', i.email || '', i.amount || '', i.status || '', i.createdAt ? new Date(Number(i.createdAt)).toISOString() : ''])
        );
    });
    const newLinkBtn = nkButton('+ New Payment Link', 'nk-btn-violet');
    newLinkBtn.type = 'button';
    root.appendChild(nkHeadBar(
        'Get Paid',
        'Collect money through Mobile Money, cards, bank transfers, and campaign payment links.',
        '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
        [expRevBtn, newLinkBtn]
    ));

    const kpiRow = nkEl('div', 'nk-kpi-row');
    kpiRow.style.setProperty('--nk-cols', '3');
    [
        { tone: 'mint', iconSvg: '<line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>', value: `${currencyCode} ${totalAmt.toLocaleString()}`, label: 'Total Collected', delta: '↑ Paid', sparkColor: '#16a34a', sparkPath: 'M2 28 Q 22 23, 44 16 T 70 10 T 88 5' },
        { tone: 'sky', iconSvg: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>', value: invoices.length.toLocaleString(), label: 'Total Invoices', delta: `${paidInvoices.length} paid`, sparkColor: '#2563eb', sparkPath: 'M2 26 Q 24 22, 46 15 T 72 11 T 88 7' },
        { tone: 'lavender', iconSvg: '<path d="M3 17l6-6 4 4 8-8"/>', value: String(invoices.length - paidInvoices.length), label: 'Pending Collection', delta: 'Active', sparkColor: '#028043', sparkPath: 'M2 25 Q 24 21, 44 17 T 70 11 T 88 8' }
    ].forEach((k) => kpiRow.appendChild(nkKpiCard(k)));
    root.appendChild(kpiRow);

    const chartRow = nkEl('div', 'nk-bento-2');
    const revPanel = nkPanel('Revenue Overview');
    revPanel.innerHTML += `
        <svg viewBox="0 0 540 165" style="width:100%;height:auto;" aria-hidden="true">
            <defs><linearGradient id="nkRevGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#028043" stop-opacity="0.24"/><stop offset="100%" stop-color="#028043" stop-opacity="0.01"/></linearGradient></defs>
            <line x1="20" y1="30" x2="520" y2="30" stroke="#e2e8f0" stroke-dasharray="4 4"/>
            <line x1="20" y1="80" x2="520" y2="80" stroke="#e2e8f0" stroke-dasharray="4 4"/>
            <line x1="20" y1="130" x2="520" y2="130" stroke="#e2e8f0"/>
            <path d="M20 118 Q 110 92, 200 78 T 380 56 T 520 36 L 520 130 L 20 130 Z" fill="url(#nkRevGrad)"/>
            <path d="M20 118 Q 110 92, 200 78 T 380 56 T 520 36" fill="none" stroke="#028043" stroke-width="3" stroke-linecap="round"/>
            <circle cx="200" cy="78" r="4.5" fill="#028043"/><circle cx="380" cy="56" r="4.5" fill="#10b981"/><circle cx="520" cy="36" r="5.5" fill="#016835" stroke="#fff" stroke-width="2"/>
        </svg>
    `;

    const pmPanel = nkPanel('Payment Methods');
    const pmWrap = nkEl('div', 'nk-donut-wrap');
    pmWrap.innerHTML = nkDonutSvg(
        [{ pct: 72, color: '#2563eb' }, { pct: 18, color: '#f59e0b' }, { pct: 10, color: '#cbd5e1' }],
        '72%',
        'MoMo'
    ) + `<div class="nk-donut-legend">
        <div class="nk-legend-row"><span><i class="nk-legend-dot" style="background:#2563eb"></i>Mobile Money</span><strong>72%</strong></div>
        <div class="nk-legend-row"><span><i class="nk-legend-dot" style="background:#f59e0b"></i>Cards</span><strong>18%</strong></div>
        <div class="nk-legend-row"><span><i class="nk-legend-dot" style="background:#cbd5e1"></i>Bank / Cash</span><strong>10%</strong></div>
    </div>`;
    pmPanel.appendChild(pmWrap);
    chartRow.append(revPanel, pmPanel);
    root.appendChild(chartRow);

    // Bottom: Recent Transactions Table + New Invoice / Payment Link Form
    const botRow = nkEl('div', 'nk-bento-2');
    const ledgerPanel = nkPanel('Recent Transactions & Invoices');
    const table = document.createElement('table');
    table.className = 'nk-table';
    const paintTable = (payload) => {
        table.innerHTML = '';
        const thead = document.createElement('tr');
        ['Invoice', 'Customer', 'Amount', 'Status', 'Actions'].forEach((h) => thead.appendChild(nkEl('th', '', h)));
        table.appendChild(thead);
        const rows = (payload && payload.invoices) || [];
        if (!rows.length) {
            const tr = document.createElement('tr');
            const td = nkEl('td', '', 'No invoices yet. Create a payment link on the right to collect MoMo, Card, or Bank payments.');
            td.colSpan = 5; td.style.color = '#64748b';
            tr.appendChild(td); table.appendChild(tr);
            return;
        }
        rows.forEach((inv) => {
            const tr = document.createElement('tr');
            tr.appendChild(nkEl('td', '', inv.number));
            tr.appendChild(nkEl('td', '', inv.email));
            tr.appendChild(nkEl('td', '', inv.amount));
            const stTd = document.createElement('td');
            stTd.appendChild(nkEl('span', inv.status === 'paid' ? 'nk-pill-ok' : 'nk-pill-warn', inv.status === 'paid' ? 'Success' : inv.status));
            tr.appendChild(stTd);
            const actTd = document.createElement('td');
            const acts = nkEl('div', 'nk-actions');
            if (inv.token) {
                const payUrl = new URL(`pay.php?t=${inv.token}`, window.location.href).href;
                const a = nkEl('a', 'nk-btn-soft', 'Pay link ↗');
                a.href = `pay.php?t=${inv.token}`; a.target = '_blank';
                const cp = nkButton('Copy', 'nk-btn-soft');
                cp.type = 'button';
                cp.addEventListener('click', () => {
                    if (navigator.clipboard) navigator.clipboard.writeText(payUrl).then(() => showToast('Payment link copied.', 'success'), () => {});
                });
                acts.append(a, cp);
            }
            if (inv.status !== 'paid') {
                const mark = nkButton('Mark Paid', 'nk-btn-soft');
                mark.type = 'button';
                mark.addEventListener('click', async () => {
                    const paid = await nkCall('pay', { id: inv.id, method: 'mtn_momo', reference: 'MANUAL' });
                    if (paid) {
                        if (typeof showToast === 'function') showToast(`Invoice ${inv.number} marked paid.`, 'success');
                        await nkRenderRevenue();
                    }
                });
                acts.appendChild(mark);
            }
            actTd.appendChild(acts);
            tr.appendChild(actTd);
            table.appendChild(tr);
        });
    };
    paintTable(data);
    const tWrap = nkEl('div', 'nk-table-wrap');
    tWrap.appendChild(table);
    ledgerPanel.appendChild(tWrap);

    const formPanel = nkPanel('Create Invoice / Payment Link');
    const f = nkEl('div', 'nk-form');
    const email = nkInput('nkBillEmail', 'customer@example.com', 'email');
    const title = nkInput('nkBillTitle', 'Tuition, membership, or order');
    const amount = nkInput('nkBillAmount', '500', 'number');
    const curr = nkSelect('nkBillCurrency', [['GHS', 'GHS'], ['USD', 'USD'], ['NGN', 'NGN'], ['KES', 'KES']]);
    const due = nkInput('nkBillDue', '', 'date');
    const saveInv = nkButton('Create & send link');
    saveInv.type = 'button';
    saveInv.addEventListener('click', async () => {
        if (!email.value.trim() || !title.value.trim() || Number(amount.value || 0) <= 0) {
            if (typeof showToast === 'function') showToast('Enter a customer email, description, and amount.', 'error');
            return;
        }
        const saved = await nkCall('invoice', { email: email.value.trim(), title: title.value.trim(), amount: amount.value, currency: curr.value, dueOn: due.value, campaignId: '' });
        if (saved) {
            if (typeof showToast === 'function') showToast(`Invoice ${saved.number} created.`, 'success');
            await nkRenderRevenue();
        }
    });
    const mPair = nkEl('div', 'field-pair');
    mPair.append(nkField('Amount', amount), nkField('Currency', curr));
    f.append(nkField('Customer Email', email), nkField('Description', title), mPair, nkField('Due date', due), saveInv);
    formPanel.appendChild(f);
    newLinkBtn.addEventListener('click', () => { formPanel.scrollIntoView({ behavior: 'smooth' }); email.focus(); });

    botRow.append(ledgerPanel, formPanel);
    root.appendChild(botRow);
    nkLoadPeople();
}

/* ==========================================================================
   5. GROW — Recommended Actions, Segments Donut, Growth Chart & Indigo AI CTA
   ========================================================================== */
async function nkRenderGrow() {
    const root = document.getElementById('nkRoot');
    const [board, people] = await Promise.all([nkCall('board', {}, true), nkLoadPeople()]);
    root.innerHTML = '';
    root.appendChild(nkSubNav('grow'));

    const snapshot = (board && board.board) || { hot: [], cooling: [], attention: [], tasks: [] };
    const total = (people || []).length;
    const cool = (snapshot.cooling || []).length;
    const hot = (snapshot.hot || []).length;

    root.appendChild(nkHeadBar(
        'Grow',
        'Identify who needs attention today and turn live insights into automated action.',
        '<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>',
        [Object.assign(nkEl('a', 'nk-panel-link', 'View Directory →'), { href: 'people' })]
    ));

    const topRow = nkEl('div', 'nk-bento-2-eq');

    // Recommended Actions
    const recPanel = nkPanel('Recommended Actions');
    const recList = nkEl('div', 'nk-stack');
    const askNow = async (promptText) => {
        const qBox = document.getElementById('nkAskInput');
        if (qBox) qBox.value = promptText;
        const ans = document.getElementById('nkAskAnswer');
        if (ans) {
            ans.hidden = false;
            ans.textContent = 'Analyzing your workspace…';
        }
        document.getElementById('nkAskPanel')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const res = await nkCall('ask', { query: promptText });
        if (ans) {
            ans.hidden = false;
            ans.textContent = res ? `${res.title}\n\n${res.answer}` : 'Ask again in a moment.';
        }
    };
    [
        [`Follow up with ${cool || 0} cooling contacts`, 'Show me contacts who are cooling off and draft a warm check-in message.'],
        [`Review unpaid invoices & payment links`, 'Show me clients who have not paid and draft a polite reminder.'],
        [`Engage ${hot || total} active relationships`, 'Who is ready for an upgrade or renewal offer this week?']
    ].forEach(([lbl, prompt]) => {
        const r = nkEl('div', 'nk-row');
        r.innerHTML = `<span><strong>${lbl}</strong></span>`;
        const b = nkButton('Start', 'nk-btn-soft');
        b.type = 'button';
        b.addEventListener('click', () => askNow(prompt));
        r.appendChild(b);
        recList.appendChild(r);
    });
    recPanel.appendChild(recList);

    // Customer Segments Donut
    const segPanel = nkPanel('Customer Segments', Object.assign(nkEl('a', 'nk-panel-link', 'View All →'), { href: 'people' }));
    const activePct = total ? Math.max(40, Math.round(((total - cool) / total) * 100)) : 62;
    const riskPct = total ? Math.min(45, Math.round((cool / total) * 100)) : 22;
    const newPct = Math.max(5, 100 - activePct - riskPct);
    const segDonut = nkEl('div', 'nk-donut-wrap');
    segDonut.innerHTML = nkDonutSvg(
        [{ pct: activePct, color: '#028043' }, { pct: riskPct, color: '#f59e0b' }, { pct: newPct, color: '#0ea5e9' }],
        total.toLocaleString(),
        'Total'
    ) + `<div class="nk-donut-legend">
        <div class="nk-legend-row"><span><i class="nk-legend-dot" style="background:#10b981"></i>Active</span><strong>${activePct}%</strong></div>
        <div class="nk-legend-row"><span><i class="nk-legend-dot" style="background:#f59e0b"></i>At Risk</span><strong>${riskPct}%</strong></div>
        <div class="nk-legend-row"><span><i class="nk-legend-dot" style="background:#0ea5e9"></i>New / Ready</span><strong>${newPct}%</strong></div>
    </div>`;
    segPanel.appendChild(segDonut);
    topRow.append(recPanel, segPanel);
    root.appendChild(topRow);

    // Bottom: Growth Insights Bar Chart + Indigo Rocket Promo Card
    const botRow = nkEl('div', 'nk-bento-2-eq');
    const giPanel = nkPanel('Growth Insights');
    giPanel.innerHTML += `
        <div style="display:flex;align-items:center;gap:0.65rem;margin-bottom:0.4rem;">
            <span style="display:inline-grid;place-items:center;width:30px;height:30px;border-radius:999px;background:#dcfce7;color:#16a34a;font-weight:800;">↑</span>
            <strong style="font-size:1.6rem;color:#16a34a;font-weight:800;">+24%</strong>
        </div>
        <p class="nk-muted" style="margin-bottom:0.9rem;">Track contact growth, retention momentum, and campaign impact across every channel.</p>
        <div class="nk-grow-bars">
            <span style="height:34%;animation-delay:0.05s"></span>
            <span style="height:46%;animation-delay:0.12s"></span>
            <span style="height:58%;animation-delay:0.18s"></span>
            <span style="height:66%;animation-delay:0.24s"></span>
            <span style="height:82%;animation-delay:0.30s"></span>
            <span style="height:96%;animation-delay:0.36s"></span>
        </div>
    `;

    const rocketCard = nkEl('section', 'nk-indigo-hero');
    rocketCard.innerHTML = `
        <div>
            <h3>Turn Insights into Growth</h3>
            <p>Use Nkabom’s smart assistant to spot unpaid invoices, re-engage cooling contacts, and draft follow-ups.</p>
            <button type="button" class="nk-indigo-cta" id="nkFocusAsk">Ask Nkabom AI →</button>
        </div>
        <div class="nk-rocket-badge" aria-hidden="true">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="1.8"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09Z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2Z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></svg>
        </div>
    `;
    botRow.append(giPanel, rocketCard);
    root.appendChild(botRow);

    // Interactive Ask Nkabom Assistant Panel
    const askPanel = nkPanel('Ask Nkabom Assistant');
    askPanel.id = 'nkAskPanel';
    const qInput = document.createElement('textarea');
    qInput.id = 'nkAskInput';
    qInput.className = 'modern-input';
    qInput.rows = 3;
    qInput.placeholder = 'Ask: "Who has not paid in 30 days?", "Who is cooling off?", or "Draft a follow-up for our top contacts."';
    const qBtn = nkButton('Ask Nkabom');
    qBtn.type = 'button';
    const qAns = nkEl('div', 'nk-answer');
    qAns.id = 'nkAskAnswer';
    qAns.hidden = true;
    qBtn.addEventListener('click', async () => {
        qAns.hidden = false;
        qAns.textContent = 'Analyzing your workspace…';
        const data = await nkCall('ask', { query: qInput.value.trim() });
        qAns.textContent = data ? `${data.title}\n\n${data.answer}` : 'Ask again in a moment.';
    });
    askPanel.append(qInput, nkEl('div', 'nk-actions'), qAns);
    askPanel.querySelector('.nk-actions').appendChild(qBtn);
    askPanel.querySelector('.nk-actions').style.marginTop = '0.75rem';
    root.appendChild(askPanel);

    document.getElementById('nkFocusAsk')?.addEventListener('click', () => {
        askPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
        qInput.focus();
    });
}

const NK_PAGES = { know: nkRenderKnow, reach: nkRenderReach, listen: nkRenderListen, revenue: nkRenderRevenue, grow: nkRenderGrow };

function nkPaintSkeleton(root) {
    if (!root || root.children.length) return;
    root.innerHTML = `
        <div class="sp-skel-wrap" aria-busy="true">
            <div class="sp-skel-head"><span class="sp-skel-bar" style="width:180px;height:28px;"></span><span class="sp-skel-bar" style="width:130px;height:36px;"></span></div>
            <div class="sp-skel-kpis">
                <div class="sp-skel-card"></div><div class="sp-skel-card"></div><div class="sp-skel-card"></div><div class="sp-skel-card"></div>
            </div>
            <div class="sp-skel-grid">
                <div class="sp-skel-panel"></div><div class="sp-skel-panel"></div>
            </div>
        </div>
    `;
}

document.addEventListener('DOMContentLoaded', async () => {
    const root = document.getElementById('nkRoot');
    const page = root && root.dataset.pillar;
    if (root) nkPaintSkeleton(root);
    nkFlushQueue().catch(() => {});
    if (page && NK_PAGES[page]) await NK_PAGES[page]();
});
