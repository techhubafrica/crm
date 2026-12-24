const BILLING_PLANS = [
    ['starter', 'Starter', '$49', '2,000 sends / month', 'A single team finding its rhythm.', 4900],
    ['institution', 'Institution', '$120', '8,000 sends / month', 'Departments, events, and a shared audience.', 12000],
    ['campus', 'Campus', '$240', '20,000 sends / month', 'A campus or company sending through the year.', 24000],
    ['global', 'Global', '$960', '100,000 sends / month', 'Networks writing to people in many countries.', 96000]
];
const BILLING_DAY = 86400000;

const billState = { org: null, plans: [], canTrial: false, trial: { days: 14, sends: 500 } };

function billCatalog() {
    if (billState.plans.length) {
        return billState.plans.map((plan) => ({
            id: plan.id,
            name: plan.name,
            price: formatStudioMoney(plan.amountCents),
            sends: Number(plan.sends || 0),
            seats: Number(plan.seats || 5),
            contacts: Number(plan.contactsLimit || 0),
            blurb: plan.blurb || '',
            amountCents: Number(plan.amountCents || 0)
        }));
    }
    return BILLING_PLANS.map(([id, name, price, sendsText, blurb, amountCents]) => ({
        id, name, price,
        sends: Number(String(sendsText).replace(/[^0-9]/g, '')) || 2000,
        seats: id === 'starter' ? 5 : id === 'institution' ? 15 : id === 'campus' ? 50 : 200,
        contacts: id === 'starter' ? 2000 : id === 'institution' ? 10000 : id === 'campus' ? 50000 : 250000,
        blurb, amountCents
    }));
}

function billPlanName(id) {
    const plan = billCatalog().find((p) => p.id === id);
    return plan ? plan.name : id;
}

function planPrice(id) {
    const plan = billCatalog().find((p) => p.id === id);
    return plan ? Number(plan.amountCents || 0) : 0;
}

function needsPurchase(id) {
    const org = billState.org || {};
    if (billState.canTrial || org.status === 'suspended' || !id) return false;
    return true;
}

function openCheckout(id) {
    const note = (document.getElementById('billNote').value || '').trim();
    const params = new URLSearchParams({ plan: id });
    if (note) params.set('note', note);
    if (typeof showAppLoader === 'function') showAppLoader('Opening checkout…', { navigating: true });
    window.location.href = `checkout?${params.toString()}`;
}

function paintPlanCards(selected) {
    const host = document.getElementById('billPlans');
    const field = document.getElementById('billPlan');
    if (!host || !field) return;
    const plans = billCatalog();
    field.value = plans.some((p) => p.id === selected) ? selected : (field.value || (plans[0] ? plans[0].id : 'institution'));
    const current = billState.org && billState.org.plan;
    const checkSvg = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
    host.innerHTML = '';
    plans.forEach((plan) => {
        const isCurrent = plan.id === current;
        const isPopular = plan.id === 'institution';
        const isSelected = plan.id === field.value;
        const card = document.createElement('button');
        card.type = 'button';
        card.dataset.tier = String(plan.id || 'custom').toLowerCase();
        card.className = 'plan-card sp-plan-card'
            + (isSelected ? ' is-selected' : '')
            + (isCurrent ? ' is-current' : '')
            + (isPopular && !isCurrent ? ' is-popular' : '');

        const badgeHtml = isCurrent
            ? `<span class="sp-plan-badge is-current">${billState.org.status === 'trialing' ? 'On trial' : 'Current plan'}</span>`
            : isPopular
                ? '<span class="sp-plan-badge is-popular">Most popular</span>'
                : '';

        const ctaLabel = isCurrent
            ? (billState.org.status === 'trialing' ? 'Upgrade this plan →' : 'Renew / Manage plan')
            : billState.canTrial
                ? `Try ${plan.name} free`
                : `Choose ${plan.name} →`;

        card.innerHTML = `
            <div class="sp-plan-top">
                <div class="sp-plan-title-wrap"><h3>${plan.name}</h3></div>
                ${badgeHtml}
            </div>
            <div class="sp-plan-price-row">
                <strong class="sp-plan-price">${plan.price}</strong>
                <span class="sp-plan-period">/ year</span>
            </div>
            <p class="sp-plan-blurb">${plan.blurb || 'Full CRM, campaigns, analytics, and dedicated SMTP support.'}</p>
            <ul class="sp-plan-features">
                <li>${checkSvg}<span><strong>${plan.sends.toLocaleString()}</strong> sends / month</span></li>
                <li>${checkSvg}<span>Up to <strong>${plan.seats.toLocaleString()}</strong> team seats</span></li>
                <li>${checkSvg}<span>${plan.contacts > 0 ? `<strong>${plan.contacts.toLocaleString()}</strong> contacts` : 'Unlimited contacts'}</span></li>
                <li>${checkSvg}<span>Own SMTP + full Nkabom CRM suite</span></li>
            </ul>
            <div class="sp-plan-foot">
                <span class="sp-plan-cta">${ctaLabel}</span>
            </div>
        `;
        card.addEventListener('click', () => {
            if (needsPurchase(plan.id)) {
                openCheckout(plan.id);
                return;
            }
            paintPlanCards(plan.id);
            paintAction();
        });
        host.appendChild(card);
    });
}

function daysLeft(org) {
    return org && org.subscriptionEnds ? Math.ceil((Number(org.subscriptionEnds) - Date.now()) / BILLING_DAY) : null;
}

function paintAction() {
    const org = billState.org || {};
    const button = document.getElementById('billRenew');
    const chosen = document.getElementById('billPlan').value;
    button.disabled = org.status === 'suspended';
    document.getElementById('billNoteWrap').hidden = billState.canTrial;
    if (billState.canTrial) {
        button.textContent = `Start the ${billState.trial.days}-day free trial`;
        document.getElementById('billHint').textContent = `The trial opens every feature with ${billState.trial.sends} sends. No card is needed. When you are ready, pay for a plan and it becomes active.`;
        return;
    }
    const price = planPrice(chosen);
    button.textContent = price > 0 ? 'Continue to payment' : `Confirm ${billPlanName(chosen)}`;
    document.getElementById('billHint').textContent = 'Every plan opens the purchase page. Paystack or Stripe confirms the payment, and then that plan is active.';
}

function paintRequest() {
    const box = document.getElementById('billRequest');
    if (!box) return;
    box.innerHTML = '';
    box.className = 'dash-banner bill-request hidden';
}

function paintBilling(org) {
    const current = org || {};
    billState.org = current;
    document.getElementById('billTitle').textContent = current.name || 'This institution';
    const needsPlan = current.plan === 'unassigned';
    const left = daysLeft(current);
    const end = current.subscriptionEnds ? formatStudioDate(current.subscriptionEnds) : 'no end date';
    const usage = `${Number(current.sentThisMonth || 0).toLocaleString()} of ${Number(current.monthlyQuota || 0).toLocaleString()} sends this month`;
    const pct = current.monthlyQuota > 0 ? Math.min(100, Math.round((Number(current.sentThisMonth || 0) / Number(current.monthlyQuota)) * 100)) : 0;
    const pctEl = document.getElementById('billUsagePct');
    const fillEl = document.getElementById('billUsageFill');
    if (pctEl) pctEl.textContent = `${pct}% (${Number(current.sentThisMonth || 0).toLocaleString()} / ${Number(current.monthlyQuota || 0).toLocaleString()})`;
    if (fillEl) fillEl.style.width = `${pct}%`;
    let status = `${billPlanName(current.plan || 'plan')} plan · ${current.status || 'unknown'} · ${left != null && left <= 0 ? 'ended' : 'renews'} ${end} · ${usage}.`;
    if (needsPlan) status = 'No plan yet.';
    else if (current.status === 'trialing') status = left > 0 ? `${billPlanName(current.plan)} free trial · ${left} day${left === 1 ? '' : 's'} left · ${usage}.` : `Your ${billPlanName(current.plan)} trial ended on ${end}.`;
    document.getElementById('billStatus').textContent = status;

    let lead = 'Click any plan and pay with Paystack or Stripe. That plan takes effect when the payment is confirmed.';
    if (billState.canTrial) lead = `Pick the plan that fits, then try it free for ${billState.trial.days} days. No card is needed.`;
    else if (needsPlan) lead = 'Your free trial has been used. Choose any plan and pay with Paystack or Stripe. It becomes active when the payment is confirmed.';
    else if (current.status === 'pending') lead = 'Choose a plan and pay with Paystack or Stripe. It becomes active when the payment is confirmed.';
    else if (current.status === 'suspended') lead = 'This institution is suspended. Contact the platform admin to restore it.';
    else if (current.status === 'trialing' && left <= 0) lead = 'Your trial ended. Choose a plan and pay with Paystack or Stripe to start sending again.';
    document.getElementById('billLead').textContent = lead;

    const field = document.getElementById('billPlan');
    paintPlanCards((needsPlan ? field.value : current.plan) || field.value);
    paintRequest(current);
    paintAction();
}

function reloadStudioBilling() {
    return Promise.all([
        studioFetchView('dashboard'),
        studioFetchView('plans')
    ]).then(([payload, plansPayload]) => {
        billState.plans = (plansPayload && plansPayload.plans) || [];
        const board = payload.dashboard || {};
        billState.canTrial = Boolean(board.canTrial);
        if (board.trial) billState.trial = board.trial;
        if (board.organization) {
            rememberStudioWorkspace({ organization: board.organization });
            paintBilling(board.organization);
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    if (typeof isStudioAccessBlocked === 'function' && isStudioAccessBlocked()) return;
    const workspace = readStudioWorkspace();
    paintBilling(workspace && workspace.organization);
    reloadStudioBilling().catch(() => {});
    document.getElementById('billForm').addEventListener('submit', async (event) => {
        event.preventDefault();
        const chosen = document.getElementById('billPlan').value;
        if (needsPurchase(chosen)) {
            openCheckout(chosen);
            return;
        }
        const starting = billState.canTrial;
        const payload = await postLibrary({
            kind: 'billing',
            action: 'request',
            item: { plan: document.getElementById('billPlan').value, note: document.getElementById('billNote').value.trim() }
        }, { announce: true });
        if (!payload || !payload.organization) return;
        billState.canTrial = false;
        rememberStudioWorkspace({ organization: payload.organization });
        paintBilling(payload.organization);
        document.getElementById('billNote').value = '';
        if (starting) {
            showToast(`Your ${billState.trial.days}-day free trial has started.`, 'success');
            if (typeof showAppLoader === 'function') showAppLoader('Opening your dashboard…', { navigating: true });
            window.setTimeout(() => { window.location.href = 'dashboard'; }, 700);
            return;
        }
        showToast('Request sent to the platform admin.', 'success');
    });
});

document.addEventListener('tha-locale', () => {
    if (billState.org) paintBilling(billState.org);
    if (typeof applyStudioLocale === 'function') applyStudioLocale(document);
});
