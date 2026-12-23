const PAY_METHODS = [
    ['paystack', 'Paystack', 'Mobile money, cards, and bank', ['MTN MoMo', 'Telecel', 'AirtelTigo', 'Card', 'Bank']],
    ['stripe', 'Stripe', 'Visa, Mastercard, and other cards', ['Visa', 'Mastercard', 'Card']]
];

const PAY_MARKS = {
    paystack: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="6" width="16" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M4 10.5h16" stroke="currentColor" stroke-width="1.7"/><circle cx="16" cy="14.5" r="1.1" fill="currentColor"/></svg>',
    stripe: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3 10h18M7 14.5h4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>'
};

const checkoutState = { plans: [], org: null, planId: '', gateways: { paystack: false, stripe: false } };

function selectedPayMethod() {
    const picked = document.querySelector('input[name="payMethod"]:checked');
    return picked ? picked.value : '';
}

function methodReady(id) {
    return Boolean(checkoutState.gateways && checkoutState.gateways[id]);
}

function paintPayMethods() {
    const host = document.getElementById('payMethods');
    host.innerHTML = '';
    const firstReady = PAY_METHODS.find(([id]) => methodReady(id));
    PAY_METHODS.forEach(([id, label, detail, pills]) => {
        const ready = methodReady(id);
        const row = document.createElement('label');
        row.className = 'pay-method' + (ready && firstReady && firstReady[0] === id ? ' is-on' : '') + (ready ? '' : ' is-off');
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = 'payMethod';
        input.value = id;
        input.checked = Boolean(ready && firstReady && firstReady[0] === id);
        input.disabled = !ready;
        input.addEventListener('change', () => {
            host.querySelectorAll('.pay-method').forEach((item) => item.classList.remove('is-on'));
            row.classList.add('is-on');
            paintCheckout();
        });
        const mark = document.createElement('span');
        mark.className = `pay-mark pay-mark--${id}`;
        mark.setAttribute('aria-hidden', 'true');
        mark.innerHTML = PAY_MARKS[id] || '';
        const text = document.createElement('span');
        text.className = 'pay-copy';
        const title = document.createElement('span');
        title.className = 'pay-name';
        const name = document.createElement('strong');
        name.textContent = label;
        const status = document.createElement('em');
        status.className = 'pay-status';
        status.textContent = ready ? 'Ready' : 'Not connected';
        title.append(name, status);
        const note = document.createElement('small');
        note.textContent = detail;
        const chips = document.createElement('span');
        chips.className = 'pay-pills';
        pills.forEach((pill) => {
            const chip = document.createElement('i');
            chip.textContent = pill;
            chips.appendChild(chip);
        });
        text.append(title, note, chips);
        const check = document.createElement('span');
        check.className = 'pay-check';
        check.setAttribute('aria-hidden', 'true');
        row.append(input, mark, text, check);
        host.appendChild(row);
    });
}

function checkoutPlan() {
    return checkoutState.plans.find((plan) => plan.id === checkoutState.planId) || null;
}

function paintCheckout() {
    const plan = checkoutPlan();
    const org = checkoutState.org || {};
    const blocked = document.getElementById('payBlocked');
    const formBits = ['payNote', 'paySubmit'];
    blocked.hidden = true;
    if (!plan) {
        blocked.hidden = false;
        blocked.textContent = 'That plan is not available. Go back and choose one from the list.';
        document.getElementById('payTitle').textContent = 'No plan selected';
        document.getElementById('payPrice').textContent = '';
        document.getElementById('paySubmit').disabled = true;
        return;
    }
    document.getElementById('payTitle').textContent = plan.name;
    const amount = formatStudioMoney(plan.amountCents);
    const free = Number(plan.amountCents || 0) <= 0;
    document.getElementById('payPrice').textContent = free ? 'Free' : amount;
    const cycle = document.getElementById('payCycle');
    if (cycle) cycle.hidden = free;
    document.getElementById('paySends').textContent = `${Number(plan.sends || 0).toLocaleString()} / month`;
    document.getElementById('payBlurb').textContent = plan.blurb || '';
    const currentPlan = checkoutState.plans.find((item) => item.id === org.plan);
    const current = org.plan && org.plan !== 'unassigned' ? (currentPlan ? currentPlan.name : org.plan) : '';
    const same = current && current === plan.name;
    document.getElementById('payCurrent').textContent = current || 'No plan yet';
    document.getElementById('payAfter').textContent = same ? `${plan.name} renewed` : plan.name;
    document.getElementById('payFrom').textContent = same
        ? `This payment renews ${plan.name} for 12 months.`
        : current
            ? `This payment moves ${org.name || 'this institution'} from ${current} to ${plan.name}.`
            : `This payment starts ${plan.name} for ${org.name || 'this institution'}.`;
    document.getElementById('payTerm').textContent = free ? 'No charge' : 'Billed once for 12 months';
    document.getElementById('payMethods').hidden = free;
    const head = document.querySelector('.checkout-pay-head');
    head.hidden = false;
    head.querySelector('h2').textContent = free ? `Confirm ${plan.name}` : 'How would you like to pay?';
    head.querySelector('p').textContent = free
        ? 'This plan has no charge. Confirming it makes the plan active.'
        : 'The charge is completed on Paystack or Stripe. Card numbers are not entered here.';
    const trust = document.getElementById('payTrust');
    trust.hidden = false;
    trust.innerHTML = '';
    const points = free
        ? ['There is nothing to pay for this plan.', 'It becomes the active plan as soon as you confirm.', 'You can choose a paid plan later.']
        : ['The plan changes only after the payment is confirmed.', 'The new term runs for 12 months.', 'Card numbers stay with Paystack or Stripe.'];
    points.forEach((point) => {
        const item = document.createElement('li');
        item.textContent = point;
        trust.appendChild(item);
    });
    const method = selectedPayMethod();
    const ready = free || methodReady(method);
    const providerName = method === 'stripe' ? 'Stripe' : 'Paystack';
    document.getElementById('paySubmit').textContent = free
        ? `Confirm ${plan.name}`
        : method
            ? `Pay ${amount} with ${providerName}`
            : `Pay ${amount}`;
    document.getElementById('paySubmit').disabled = !ready;
    const member = typeof isStudioMember === 'function' && isStudioMember();
    if (member) {
        blocked.hidden = false;
        blocked.textContent = 'Only the institution owner or an admin can pay for a plan.';
        formBits.forEach((id) => {
            const field = document.getElementById(id);
            if (field) field.disabled = true;
        });
        document.getElementById('paySubmit').disabled = true;
        return;
    }
    const gw = checkoutState.gateways || {};
    let manualBox = document.getElementById('payManualMethods');
    if (!manualBox && document.getElementById('payMethods')) {
        manualBox = document.createElement('div');
        manualBox.id = 'payManualMethods';
        manualBox.className = 'pay-manual-methods';
        document.getElementById('payMethods').insertAdjacentElement('afterend', manualBox);
    }
    if (manualBox) {
        manualBox.innerHTML = '';
        manualBox.hidden = free || (!gw.momo && !gw.bank && !gw.manualNote);
        if (!manualBox.hidden) {
            if (gw.momo && gw.momoDetails) {
                const c = document.createElement('div');
                c.className = 'pay-manual-card';
                c.innerHTML = `<strong>Direct Mobile Money (${gw.momoDetails.provider || 'MoMo'})</strong>`
                    + `<p><b>Account:</b> ${gw.momoDetails.accountName || '—'} · <b>Number:</b> <code>${gw.momoDetails.number || ''}</code></p>`
                    + (gw.momoDetails.instructions ? `<small>${gw.momoDetails.instructions}</small>` : '');
                manualBox.appendChild(c);
            }
            if (gw.bank && gw.bankDetails) {
                const c = document.createElement('div');
                c.className = 'pay-manual-card';
                c.innerHTML = `<strong>Bank Transfer (${gw.bankDetails.bankName || 'Bank'})</strong>`
                    + `<p><b>Account name:</b> ${gw.bankDetails.accountName || '—'} · <b>Number:</b> <code>${gw.bankDetails.accountNumber || ''}</code>${gw.bankDetails.branch ? ` · ${gw.bankDetails.branch}` : ''}</p>`
                    + (gw.bankDetails.instructions ? `<small>${gw.bankDetails.instructions}</small>` : '');
                manualBox.appendChild(c);
            }
            if (gw.manualNote) {
                const n = document.createElement('p');
                n.className = 'field-hint';
                n.textContent = gw.manualNote;
                manualBox.appendChild(n);
            }
        }
    }
    if (!free && !gw.paystack && !gw.stripe && !gw.momo && !gw.bank) {
        blocked.hidden = false;
        blocked.textContent = studioWorkspaceRole() === 'platform'
            ? 'Configure Paystack, Stripe, Mobile Money, or Bank Transfer under Platform settings → Payment methods.'
            : 'Online payment methods are not connected yet. The platform admin configures payment options before a plan can be paid online.';
    }
}

function loadCheckout() {
    const params = new URLSearchParams(window.location.search);
    checkoutState.planId = params.get('plan') || '';
    const note = params.get('note') || '';
    if (note) document.getElementById('payNote').value = note;
    return Promise.all([
        studioFetchView('dashboard'),
        studioFetchView('plans'),
        studioFetchView('gateways')
    ]).then(([boardPayload, plansPayload, gatewayPayload]) => {
        const board = boardPayload.dashboard || {};
        checkoutState.org = board.organization || null;
        checkoutState.plans = (plansPayload && plansPayload.plans) || [];
        checkoutState.gateways = (gatewayPayload && gatewayPayload.gateways) || checkoutState.gateways;
        if (checkoutState.org) rememberStudioWorkspace({ organization: checkoutState.org });
        paintPayMethods();
        paintCheckout();
    });
}
window.loadCheckout = loadCheckout;

document.addEventListener('DOMContentLoaded', () => {
    if (typeof isStudioAccessBlocked === 'function' && isStudioAccessBlocked()) return;
    paintPayMethods();
    loadCheckout().catch(() => {
        document.getElementById('payBlocked').hidden = false;
        document.getElementById('payBlocked').textContent = 'The plan list could not be loaded. Go back and try again.';
    });
    document.getElementById('payForm').addEventListener('submit', async (event) => {
        event.preventDefault();
        const plan = checkoutPlan();
        if (!plan) return;
        const free = Number(plan.amountCents || 0) <= 0;
        const button = document.getElementById('paySubmit');
        button.disabled = true;
        if (free) {
            const payload = await postLibrary({
                kind: 'billing',
                action: 'request',
                item: {
                    plan: plan.id,
                    note: document.getElementById('payNote').value.trim()
                }
            }, { announce: true });
            button.disabled = false;
            if (!payload || !payload.organization) return;
            rememberStudioWorkspace({ organization: payload.organization });
            showToast(`${plan.name} is now your plan.`, 'success');
            if (typeof showAppLoader === 'function') showAppLoader('Opening your subscription…', { navigating: true });
            window.setTimeout(() => { window.location.href = 'billing'; }, 700);
            return;
        }
        const provider = selectedPayMethod();
        if (!methodReady(provider)) {
            button.disabled = false;
            showToast('That payment method is not connected yet.', 'error');
            return;
        }
        const payload = await postLibrary({
            kind: 'billing',
            action: 'checkout',
            item: {
                plan: plan.id,
                provider,
                note: document.getElementById('payNote').value.trim()
            }
        }, { announce: true });
        if (!payload || !payload.url) {
            button.disabled = false;
            return;
        }
        if (typeof showAppLoader === 'function') showAppLoader(provider === 'stripe' ? 'Opening Stripe…' : 'Opening Paystack…', { navigating: true });
        window.location.href = payload.url;
    });
});
