const SUBSCRIBE_PLANS = {
    starter: { name: 'Starter', price: '$49 / year', sends: '2,000 sends / month' },
    institution: { name: 'Institution', price: '$120 / year', sends: '8,000 sends / month' },
    campus: { name: 'Campus', price: '$240 / year', sends: '20,000 sends / month' },
    global: { name: 'Global', price: '$960 / year', sends: '100,000 sends / month' }
};

const selectedPlan = new URLSearchParams(window.location.search).get('plan');

document.addEventListener('DOMContentLoaded', () => {
    const plan = SUBSCRIBE_PLANS[selectedPlan];
    if (!plan) {
        window.location.replace('plans.html');
        return;
    }
    document.getElementById('chosenName').textContent = plan.name;
    document.getElementById('chosenDetail').textContent = `${plan.price} · ${plan.sends}`;

    document.getElementById('subscribeForm').addEventListener('submit', async (event) => {
        event.preventDefault();
        const error = document.getElementById('subError');
        error.classList.add('hidden');
        const button = document.getElementById('subBtn');
        button.disabled = true;
        try {
            const response = await fetch(sharedLibraryUrl(), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Studio-Key': libraryWriteKey()
                },
                body: JSON.stringify({
                    kind: 'subscribe',
                    action: 'create',
                    item: {
                        name: document.getElementById('subName').value.trim(),
                        adminName: document.getElementById('subAdmin').value.trim(),
                        adminEmail: document.getElementById('subEmail').value.trim(),
                        password: document.getElementById('subPassword').value,
                        country: document.getElementById('subCountry').value.trim(),
                        timezone: document.getElementById('subZone').value.trim() || 'UTC',
                        postalAddress: document.getElementById('subAddress').value.trim(),
                        plan: selectedPlan,
                        acceptTerms: document.getElementById('subTerms').checked
                    }
                })
            });
            const payload = await response.json().catch(() => null);
            if (!response.ok || !payload || payload.ok === false) {
                throw new Error((payload && payload.error) || 'Could not open that subscription.');
            }
            document.getElementById('subscribeForm').classList.add('hidden');
            document.getElementById('chosenPlan').classList.add('hidden');
            const done = document.getElementById('subDone');
            done.classList.remove('hidden');
            document.getElementById('subDoneCopy').textContent = `${payload.email} can sign in now. The dashboard is the first screen after sign-in.`;
        } catch (err) {
            error.textContent = err.message || 'Could not open that subscription.';
            error.classList.remove('hidden');
            button.disabled = false;
        }
    });
});
