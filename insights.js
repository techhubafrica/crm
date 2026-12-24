let lastInsights = null;

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
}

function ringSvg(percent, tone) {
    const value = Math.max(0, Math.min(100, Number(percent) || 0));
    const wrap = el('div', 'rpt-ring');
    wrap.innerHTML = `<svg viewBox="0 0 36 36" aria-hidden="true"><circle class="rpt-ring-track" cx="18" cy="18" r="15.5"></circle><circle class="rpt-ring-fill tone-${tone}" cx="18" cy="18" r="15.5"></circle></svg>`;
    const fill = wrap.querySelector('.rpt-ring-fill');
    const circ = 2 * Math.PI * 15.5;
    fill.style.strokeDasharray = `${circ}`;
    fill.style.strokeDashoffset = String(circ * (1 - value / 100));
    return wrap;
}

function kpiCard(label, value, note, percent, tone) {
    const card = el('article', 'rpt-kpi');
    card.append(
        ringSvg(percent, tone),
        el('span', 'rpt-kpi-label', label),
        el('strong', 'rpt-kpi-value', value),
        el('small', 'rpt-kpi-note', note)
    );
    return card;
}

function paintSpotlight(data) {
    const host = document.getElementById('rptSpotlight');
    if (!host) return;
    host.textContent = '';
    const delivered = Number(data.delivered || 0);
    host.append(
        el('p', 'rpt-spot-label', t('rpt.delivery')),
        el('p', 'rpt-spot-value', delivered.toLocaleString()),
        el('p', 'rpt-spot-note', `${Number(data.pending || 0).toLocaleString()} still pending · ${Number(data.unsubscribed || 0).toLocaleString()} unsubscribed`)
    );
    const flow = el('div', 'rpt-flow');
    [
        ['Opened', Number(data.opened || 0), data.openRate || 0],
        ['Clicked', Number(data.clicked || 0), data.clickRate || 0],
        ['Replied', Number(data.replied || 0), data.replyRate || 0]
    ].forEach(([label, count, rate]) => {
        const step = el('div', 'rpt-flow-step');
        step.append(
            el('strong', '', count.toLocaleString()),
            el('span', '', label),
            el('em', '', `${rate}%`)
        );
        flow.appendChild(step);
    });
    host.appendChild(flow);
}

function paintKpis(data) {
    const host = document.getElementById('rptKpis');
    host.textContent = '';
    const bounce = Number(data.bounceRate || 0);
    host.append(
        kpiCard(t('rpt.opens'), `${data.openRate || 0}%`, `${data.opened || 0} opened`, data.openRate, 'violet'),
        kpiCard(t('rpt.clicks'), `${data.clickRate || 0}%`, `${data.clicked || 0} clicked`, data.clickRate, 'teal'),
        kpiCard(t('rpt.replies'), `${data.replyRate || 0}%`, `${data.replied || 0} replies`, data.replyRate, 'amber'),
        kpiCard(t('rpt.bounces'), `${bounce}%`, `${data.bounced || 0} bounced`, Math.min(100, bounce * 4), bounce >= 5 ? 'rose' : 'slate')
    );
}

function paintFunnel(data) {
    const host = document.getElementById('rptFunnel');
    host.textContent = '';
    const head = el('header', 'rpt-card-head');
    head.appendChild(el('h2', '', t('rpt.funnel')));
    host.appendChild(head);
    const delivered = Number(data.delivered || 0);
    const steps = [
        ['Delivered', delivered, 'indigo'],
        ['Opened', Number(data.opened || 0), 'violet'],
        ['Clicked', Number(data.clicked || 0), 'teal'],
        ['Replied', Number(data.replied || 0), 'amber']
    ];
    const max = Math.max(1, ...steps.map((step) => step[1]));
    const list = el('div', 'rpt-funnel');
    steps.forEach(([label, count, tone], index) => {
        const row = el('div', 'rpt-funnel-row');
        row.style.setProperty('--i', String(index));
        const prior = index === 0 ? count : steps[index - 1][1];
        const kept = prior ? Math.round((count / prior) * 100) : 0;
        const track = el('div', 'rpt-funnel-track');
        const bar = el('div', `rpt-funnel-bar tone-${tone}`);
        bar.style.width = `${Math.max(count ? 8 : 0, (count / max) * 100)}%`;
        track.appendChild(bar);
        const meta = el('div', 'rpt-funnel-meta');
        meta.append(el('span', '', label), el('strong', '', count.toLocaleString()));
        const note = el('small', '', index === 0 ? 'Starting point' : `${kept}% of the previous step`);
        row.append(meta, track, note);
        list.appendChild(row);
    });
    host.appendChild(list);
}

function paintHealth(data) {
    const host = document.getElementById('rptHealth');
    host.textContent = '';
    const bounce = Number(data.bounceRate || 0);
    const tone = bounce >= 5 ? 'is-danger' : bounce >= 2 ? 'is-warn' : 'is-ok';
    const title = el('header', 'rpt-card-head');
    title.appendChild(el('h2', '', t('rpt.health')));
    host.appendChild(title);
    const score = el('div', `rpt-health ${tone}`);
    const gauge = el('div', 'rpt-gauge');
    const calm = Math.max(0, Math.min(100, 100 - bounce));
    gauge.innerHTML = '<svg viewBox="0 0 120 120" aria-hidden="true"><circle class="rpt-gauge-track" cx="60" cy="60" r="48"></circle><circle class="rpt-gauge-value" cx="60" cy="60" r="48"></circle></svg>';
    const ring = gauge.querySelector('.rpt-gauge-value');
    const circ = 2 * Math.PI * 48;
    ring.style.strokeDasharray = String(circ);
    ring.style.strokeDashoffset = String(circ * (1 - calm / 100));
    const center = el('div', 'rpt-gauge-copy');
    center.append(
        el('strong', '', bounce >= 5 ? 'Pause' : bounce >= 2 ? 'Watch' : 'Healthy'),
        el('span', '', `${bounce}% bounced`)
    );
    gauge.appendChild(center);
    const copy = el('p', '', bounce >= 5
        ? 'Bounce rate is high. Pause external sends, remove hard bounces, and recheck domain records in Settings.'
        : bounce >= 2
            ? 'Bounce rate is climbing. Clean the list before the next large external send.'
            : 'Bounce rate is calm. Keep SPF, DKIM and DMARC on the sending domain.');
    score.append(gauge, copy);
    const link = el('a', 'btn-secondary btn-small', 'Review domain records');
    link.href = 'settings#domains';
    host.append(score, link);
}

function paintCampaigns(data) {
    const host = document.getElementById('rptCampaigns');
    host.textContent = '';
    const rows = data.campaigns || [];
    document.getElementById('rptCampaignLead').textContent = rows.length
        ? `${rows.length} recent send${rows.length === 1 ? '' : 's'}.`
        : '';
    if (!rows.length) {
        const empty = el('div', 'rpt-empty');
        empty.append(
            el('p', '', t('rpt.empty')),
            Object.assign(el('a', 'btn-primary', 'Write the first mail'), { href: 'compose' })
        );
        host.appendChild(empty);
        return;
    }
    const wrap = el('div', 'rpt-table-wrap');
    const table = el('table', 'rpt-table');
    table.innerHTML = '<thead><tr><th>Subject</th><th>Delivered</th><th>Open</th><th>Click</th><th>Replies</th><th>Date</th></tr></thead>';
    const body = el('tbody');
    rows.forEach((row) => {
        const tr = el('tr');
        tr.append(
            el('td', 'rpt-subject', row.subject || 'Untitled'),
            el('td', '', Number(row.delivered || 0).toLocaleString()),
            el('td', '', `${row.openRate || 0}%`),
            el('td', '', `${row.clickRate || 0}%`),
            el('td', '', String(row.replied || 0)),
            el('td', 'rpt-when', row.createdAt ? formatStudioDate(row.createdAt) : '—')
        );
        body.appendChild(tr);
    });
    table.appendChild(body);
    wrap.appendChild(table);
    host.appendChild(wrap);
}

function paintReports(data) {
    lastInsights = data;
    paintSpotlight(data);
    paintKpis(data);
    paintFunnel(data);
    paintHealth(data);
    paintCampaigns(data);
    const stamp = document.getElementById('rptUpdated');
    if (stamp) stamp.textContent = 'Updated just now';
}

async function loadInsights() {
    const payload = await studioFetchView('insights');
    paintReports(payload.insights || {});
}

document.addEventListener('DOMContentLoaded', () => {
    loadInsights().catch((err) => showToast(err.message, 'error'));
    const expBtn = document.getElementById('insightsExportCsv');
    if (expBtn) {
        expBtn.addEventListener('click', () => {
            const d = lastInsights || {};
            const rows = [
                ['Summary', 'Delivered', d.delivered || 0, '', '', '', ''],
                ['Summary', 'Pending', d.pending || 0, '', '', '', ''],
                ['Summary', 'Opened', d.opened || 0, `${d.openRate || 0}%`, '', '', ''],
                ['Summary', 'Clicked', d.clicked || 0, `${d.clickRate || 0}%`, '', '', ''],
                ['Summary', 'Replied', d.replied || 0, `${d.replyRate || 0}%`, '', '', ''],
                ['Summary', 'Bounced', d.bounced || 0, `${d.bounceRate || 0}%`, '', '', ''],
                ['Summary', 'Unsubscribed', d.unsubscribed || 0, '', '', '', '']
            ];
            (d.campaigns || []).forEach((c) => {
                rows.push(['Campaign', c.subject || '', c.sent || c.delivered || 0, c.opened || 0, c.clicked || 0, c.replied || 0, c.createdAt ? new Date(Number(c.createdAt)).toISOString() : '']);
            });
            window.studioExportCsv('institution-reports', ['Section', 'Metric / Subject', 'Delivered / Value', 'Opened / Rate', 'Clicked', 'Replied', 'Date'], rows);
        });
    }
});
document.addEventListener('tha-locale', () => {
    if (lastInsights) paintReports(lastInsights);
});
