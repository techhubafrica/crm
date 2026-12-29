function setLoginBusy(busy) {
    const button = document.getElementById('loginBtn');
    const text = button.querySelector('.btn-text');
    const loader = button.querySelector('.btn-loader');
    button.disabled = busy;
    text.classList.toggle('hidden', busy);
    loader.classList.toggle('hidden', !busy);
}

function showLoginError(message) {
    const error = document.getElementById('loginError');
    error.textContent = message;
    error.classList.remove('hidden');
    error.classList.remove('shake');
    void error.offsetWidth;
    error.classList.add('shake');
    if (typeof holdNotice === 'function') holdNotice(error, 6500);
}

const authPanes = {
    login: {
        kicker: 'The workspace',
        title: 'Mail in, mail out, one directory.',
        points: [
            'Internal staff and external contacts stay in separate lists.',
            'The shared inbox keeps replies with the team that owns them.',
            'Sending stays inside the monthly quota on your plan.'
        ]
    },
    create: {
        kicker: 'Create the account',
        title: 'The organization comes first.',
        points: [
            'Set the admin email and password on this step.',
            'Pick a plan next and try it free for 14 days.',
            'No card is needed.'
        ]
    },
    plan: {
        kicker: 'Then the trial',
        title: 'Pick a plan to try.',
        points: [
            'The account is already saved.',
            'The trial opens every feature with 500 sends for 14 days.',
            'The platform admin activates the yearly plan when you are ready.'
        ]
    }
};

let createdAccount = null;

const RETURNABLE_PAGES = new Set([
    'dashboard', 'compose', 'events', 'people', 'templates',
    'insights', 'responses', 'history', 'recovery', 'settings', 'team', 'billing',
    'departments', 'notifications', 'know', 'reach', 'listen', 'revenue', 'grow',
    'programs', 'automate', 'channels', 'members', 'field', 'records', 'signals', 'connect', 'help'
]);

function requestedPage() {
    const raw = (new URLSearchParams(window.location.search).get('next') || '').trim();
    const clean = raw === 'compose' || raw === 'index' ? 'compose' : raw.replace(/\.html$/i, '');
    return RETURNABLE_PAGES.has(clean) ? clean : '';
}

function afterSignInPage() {
    return requestedPage() || (typeof studioDestination === 'function' ? studioDestination() : 'dashboard');
}

function paintLoginNotice() {
    const notice = document.getElementById('loginNotice');
    const next = requestedPage();
    if (!notice || !next) return;
    notice.textContent = 'Sign in to continue where you left off.';
    notice.classList.remove('hidden');
}

function syncSliderHeight() {
    const track = document.getElementById('authTrack');
    const slider = document.getElementById('authSlider');
    if (!track || !slider) return;
    const name = track.dataset.pane || 'login';
    const pane = track.querySelector('.auth-pane[data-pane="' + name + '"]');
    if (!pane) return;
    slider.style.height = pane.offsetHeight + 'px';
}

function showAuthPane(name, updateHash) {
    const track = document.getElementById('authTrack');
    if (!track) return;
    track.dataset.pane = name;
    const copy = authPanes[name] || authPanes.login;
    const kicker = document.getElementById('asideKicker');
    const title = document.getElementById('asideTitle');
    const list = document.getElementById('asideList');
    if (kicker) kicker.textContent = copy.kicker;
    if (title) title.textContent = copy.title;
    if (list) {
        list.innerHTML = '';
        copy.points.forEach((point) => {
            const item = document.createElement('li');
            item.textContent = point;
            list.appendChild(item);
        });
    }
    if (updateHash) {
        const next = 'login' + window.location.search + (name === 'login' ? '' : '#' + name);
        if ((location.hash || '') !== (name === 'login' ? '' : '#' + name)) {
            history.replaceState(null, '', next);
        }
    }
    const slider = document.getElementById('authSlider');
    if (slider) slider.scrollLeft = 0;
    const steps = document.getElementById('authSteps');
    if (steps) {
        steps.hidden = name === 'login';
        steps.querySelectorAll('[data-step]').forEach((item) => {
            item.classList.toggle('is-current', item.dataset.step === name);
            item.classList.toggle('is-done', name === 'plan' && item.dataset.step === 'create');
        });
    }
    window.requestAnimationFrame(syncSliderHeight);
}

async function postStudio(body) {
    const headers = { 'Content-Type': 'application/json' };
    if (typeof LIBRARY_WRITE_KEY === 'string') headers['X-Studio-Key'] = LIBRARY_WRITE_KEY;
    const response = await fetch('library.php', {
        method: 'POST',
        headers,
        body: JSON.stringify(body)
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok || !payload || payload.ok === false) {
        throw new Error((payload && payload.error) || 'Could not save that account.');
    }
    return payload;
}

function reportGoogleFault(code) {
    const known = ['missing', 'disabled', 'script', 'rejected', 'audience', 'confirm', 'email', 'expired', 'token'];
    if (!known.includes(code)) return;
    const headers = { 'Content-Type': 'application/json' };
    if (typeof LIBRARY_WRITE_KEY === 'string') headers['X-Studio-Key'] = LIBRARY_WRITE_KEY;
    const url = typeof workspaceLibraryUrl === 'function' ? workspaceLibraryUrl() : 'library.php';
    fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({ kind: 'auth', action: 'google_report', code, origin: window.location.origin })
    }).catch(() => {});
}

function googleFaultCode(message) {
    const text = String(message || '').toLowerCase();
    if (text.includes('not set up') || text.includes('before a client id')) return 'missing';
    if (text.includes('turned off')) return 'disabled';
    if (text.includes('could not load') || text.includes('could not be reached')) return 'script';
    if (text.includes('different app')) return 'audience';
    if (text.includes('could not confirm') || text.includes('could not reach')) return 'confirm';
    if (text.includes('verified email')) return 'email';
    if (text.includes('expired')) return 'expired';
    return 'rejected';
}

function showGoogleError(message, code) {
    reportGoogleFault(code || googleFaultCode(message));
    const pane = (document.getElementById('authTrack') || {}).dataset;
    if (pane && pane.pane === 'create') {
        const error = document.getElementById('googleCreateError');
        error.textContent = message;
        error.classList.remove('hidden');
        if (typeof holdNotice === 'function') holdNotice(error, 6500);
        syncSliderHeight();
        return;
    }
    showLoginError(message);
}

function applyGoogleSignup(signup) {
    window.__googleSignup = signup || null;
    const note = document.getElementById('googleSignupNote');
    const clear = document.getElementById('clearGoogleSignup');
    const email = document.getElementById('regEmail');
    const name = document.getElementById('regAdmin');
    const password = document.getElementById('regPassword');
    const passwordField = document.getElementById('regPasswordField');
    if (!signup) {
        if (note) note.classList.add('hidden');
        if (clear) clear.hidden = true;
        if (email) email.readOnly = false;
        if (password) password.required = true;
        if (passwordField) passwordField.hidden = false;
        return;
    }
    if (email) {
        email.value = signup.email || '';
        email.readOnly = true;
    }
    if (name && signup.name && !name.value.trim()) name.value = signup.name;
    if (password) {
        password.required = false;
        password.value = '';
    }
    if (passwordField) passwordField.hidden = true;
    if (note) {
        note.textContent = (signup.email || 'This Google account') + ' is ready. Name the organization, then pick a plan.';
        note.classList.remove('hidden');
    }
    if (clear) clear.hidden = false;
    const error = document.getElementById('googleCreateError');
    if (error) error.classList.add('hidden');
    showAuthPane('create', true);
}

async function finishGoogleSignIn(response) {
    if (typeof showAppLoader === 'function') showAppLoader('Checking your Google account…');
    try {
        const session = await loginStudioWithGoogle(response && response.credential);
        if (session && session.needsSignup) {
            if (typeof hideAppLoader === 'function') hideAppLoader();
            applyGoogleSignup(session.signup || {});
            return;
        }
        if (typeof refreshSharedLibrary === 'function') await refreshSharedLibrary();
        if (typeof showAppLoader === 'function') showAppLoader('Opening your dashboard…', { navigating: true });
        window.location.href = afterSignInPage();
    } catch (err) {
        if (typeof hideAppLoader === 'function') hideAppLoader();
        showGoogleError(err.message || 'Google sign-in did not go through.');
    }
}

function loadGoogleScript() {
    return new Promise((resolve, reject) => {
        if (window.google && window.google.accounts && window.google.accounts.id) return resolve();
        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error('Could not reach Google.'));
        document.head.appendChild(script);
    });
}

async function mountGoogleSignIn() {
    const slots = Array.from(document.querySelectorAll('[data-google-slot]'));
    if (!slots.length) return;
    const fallbackMessage = 'Google sign-in has no client ID yet. Add it in google.config.php, or save it on the admin Sign-in screen.';
    slots.forEach((slot) => {
        const fallback = slot.querySelector('[data-google-fallback]');
        if (fallback) fallback.addEventListener('click', () => showGoogleError(fallbackMessage));
    });
    const config = typeof fetchStudioAuthConfig === 'function' ? await fetchStudioAuthConfig() : {};
    if (!config.googleClientId) return;
    try {
        await loadGoogleScript();
    } catch (err) {
        slots.forEach((slot) => {
            const fallback = slot.querySelector('[data-google-fallback]');
            if (fallback) fallback.onclick = () => showGoogleError('Google could not be reached from this network. Try again, or sign in with email.', 'script');
        });
        return;
    }
    window.google.accounts.id.initialize({
        client_id: config.googleClientId,
        callback: finishGoogleSignIn,
        ux_mode: 'popup',
        context: 'signin'
    });
    slots.forEach((slot) => {
        const width = Math.min(400, Math.max(220, Math.round(slot.getBoundingClientRect().width || 320)));
        slot.innerHTML = '';
        slot.classList.add('is-live');
        window.google.accounts.id.renderButton(slot, {
            type: 'standard',
            theme: 'outline',
            size: 'large',
            shape: 'pill',
            text: slot.dataset.googleSlot === 'signup_with' ? 'signup_with' : 'continue_with',
            width
        });
    });
    window.requestAnimationFrame(syncSliderHeight);
}

document.addEventListener('DOMContentLoaded', () => {
    const nextParam = (new URLSearchParams(window.location.search).get('next') || '').replace(/\.html$/i, '');
    if (nextParam === 'admin') {
        window.location.replace('admin-login');
        return;
    }
    const sharedLoginReady = typeof refreshSharedSettings === 'function'
        ? refreshSharedSettings()
        : Promise.resolve();

    const workspaceLoggedIn = typeof isStudioLoggedIn === 'function' && isStudioLoggedIn('workspace');
    const signedInWorkspace = typeof readStudioScopeWorkspace === 'function'
        ? readStudioScopeWorkspace('workspace')
        : (typeof readStudioWorkspace === 'function' ? readStudioWorkspace('workspace') : null);
    const signedInAsPlatform = !!(signedInWorkspace && signedInWorkspace.role === 'platform');
    if (workspaceLoggedIn && !signedInAsPlatform) {
        if (typeof showAppLoader === 'function') showAppLoader('Opening your dashboard…', { navigating: true });
        window.location.replace(afterSignInPage());
        return;
    }
    paintLoginNotice();

    const activePortal = typeof window !== 'undefined' ? window.__STUDIO_PORTAL : null;
    if (activePortal && activePortal.code) {
        const notice = document.getElementById('loginNotice');
        if (notice) {
            if (activePortal.expired) {
                notice.textContent = `This testing account for ${activePortal.displayName} (${activePortal.orgName}) has expired and been automatically disabled. Contact the platform administrator to extend it.`;
            } else if (activePortal.blocked) {
                notice.textContent = `This account (${activePortal.displayName}) is currently disabled. Contact the administrator for access.`;
            } else {
                const expLine = activePortal.expiresAt ? ` · Testing access auto-disables ${new Date(Number(activePortal.expiresAt)).toLocaleString()}.` : '';
                notice.textContent = activePortal.isOrgPortal
                    ? `${activePortal.orgName} private portal — only members of ${activePortal.orgName} can sign in through this unique link.`
                    : `Private sign-in portal for ${activePortal.displayName} (${activePortal.orgName}) — only this account may sign in through this unique link.${expLine}`;
            }
            notice.classList.remove('hidden');
        }
        const asideKicker = document.getElementById('asideKicker');
        const asideTitle = document.getElementById('asideTitle');
        if (asideKicker) asideKicker.textContent = activePortal.isOrgPortal ? 'Institution portal' : 'Personal unique portal';
        if (asideTitle) asideTitle.textContent = activePortal.isOrgPortal ? activePortal.orgName : `${activePortal.displayName} · ${activePortal.orgName}`;
        // Lock to Sign In pane on private portal links
        document.querySelectorAll('[data-auth-tab="create"], [data-go-pane="create"]').forEach((btn) => { btn.hidden = true; });
    }

    const form = document.getElementById('loginForm');
    const emailInput = document.getElementById('loginEmail');
    const passwordInput = document.getElementById('loginPassword');
    const rememberInput = document.getElementById('rememberMe');
    const zone = document.getElementById('regZone');

    if (zone && !zone.value) {
        try {
            zone.value = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
        } catch (e) { /* ignore */ }
    }

    document.querySelectorAll('.login-eye').forEach((button) => {
        button.addEventListener('click', () => {
            const input = button.parentElement.querySelector('input');
            if (!input) return;
            const hidden = input.type === 'password';
            input.type = hidden ? 'text' : 'password';
            button.setAttribute('aria-label', hidden ? 'Hide password' : 'Show password');
            button.classList.toggle('is-on', hidden);
        });
    });

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        document.getElementById('loginError').classList.add('hidden');
        setLoginBusy(true);

        window.setTimeout(() => {
            sharedLoginReady.then(async () => {
                const twoFactor = document.getElementById('twoFactorFields');
                const codeInput = document.getElementById('loginCode');
                if (twoFactor && !twoFactor.hidden && codeInput && codeInput.value && window.__studio2fa) {
                    const verified = typeof verifyStudio2fa === 'function'
                        ? await verifyStudio2fa(window.__studio2fa.challenge, codeInput.value, rememberInput.checked)
                        : { ok: false, error: 'Two-factor authentication is not available.' };
                    if (!verified.ok) {
                        setLoginBusy(false);
                        showLoginError(verified.error || 'That authentication code is not valid.');
                        codeInput.focus();
                        return;
                    }
                } else {
                    const ok = await loginStudio(emailInput.value, passwordInput.value, rememberInput.checked);
                    if (ok && ok.needs2fa) {
                        window.__studio2fa = ok;
                        if (twoFactor) twoFactor.hidden = false;
                        setLoginBusy(false);
                        if (codeInput) {
                            codeInput.required = true;
                            codeInput.focus();
                        }
                        showLoginError('');
                        document.getElementById('loginError').classList.add('hidden');
                        const notice = document.getElementById('loginNotice');
                        if (notice) {
                            notice.textContent = 'Enter the 6-digit code from your authenticator app.';
                            notice.classList.remove('hidden');
                        }
                        syncSliderHeight();
                        return;
                    }
                    if (ok !== true) {
                        setLoginBusy(false);
                        showLoginError(typeof ok === 'string' && ok ? ok : 'Those credentials do not match this workspace.');
                        passwordInput.focus();
                        passwordInput.select();
                        return;
                    }
                }

                if (typeof refreshSharedLibrary === 'function') {
                    try { sessionStorage.setItem('tha_force_workspace_sync', '1'); } catch (e) { /* ignore */ }
                    await refreshSharedLibrary();
                }
                document.querySelector('.login-card').classList.add('login-success');
                window.setTimeout(() => {
                    const next = afterSignInPage();
                    if (typeof showAppLoader === 'function') {
                        showAppLoader(next === 'admin' || next === 'admin' ? 'Opening the admin dashboard…' : 'Opening your dashboard…', { navigating: true });
                    }
                    window.location.href = next;
                }, 420);
            });
        }, 650);
    });

    document.getElementById('showCreate').addEventListener('click', () => showAuthPane('create', true));
    const clearGoogle = document.getElementById('clearGoogleSignup');
    if (clearGoogle) {
        clearGoogle.addEventListener('click', () => {
            applyGoogleSignup(null);
            const email = document.getElementById('regEmail');
            if (email) email.value = '';
            syncSliderHeight();
        });
    }
    document.getElementById('backToLogin').addEventListener('click', () => showAuthPane('login', true));
    document.getElementById('backToCreate').addEventListener('click', () => showAuthPane('create', true));
    document.getElementById('doneToLogin').addEventListener('click', () => {
        if (createdAccount && createdAccount.email) emailInput.value = createdAccount.email;
        showAuthPane('login', true);
        emailInput.focus();
    });

    if (typeof bindStudioGeoFields === 'function') {
        bindStudioGeoFields({ countryId: 'regCountry', timezoneId: 'regZone' });
    }

    document.getElementById('createForm').addEventListener('submit', async (event) => {
        event.preventDefault();
        const error = document.getElementById('regError');
        const button = document.getElementById('regBtn');
        error.classList.add('hidden');
        button.disabled = true;
        button.textContent = 'Creating account…';
        const detected = typeof studioDetectGeoSync === 'function' ? studioDetectGeoSync() : {};
        const account = {
            name: document.getElementById('regName').value.trim(),
            adminName: document.getElementById('regAdmin').value.trim(),
            adminEmail: document.getElementById('regEmail').value.trim(),
            password: document.getElementById('regPassword').value,
            country: document.getElementById('regCountry').value.trim() || detected.country || '',
            timezone: document.getElementById('regZone').value.trim() || detected.timezone || 'UTC',
            locale: (typeof currentStudioLocale === 'function' && currentStudioLocale()) || detected.locale || 'en',
            postalAddress: document.getElementById('regAddress').value.trim(),
            acceptTerms: document.getElementById('regTerms').checked
        };
        if (window.__googleSignup && window.__googleSignup.token) {
            account.googleToken = window.__googleSignup.token;
            account.adminEmail = window.__googleSignup.email || account.adminEmail;
            delete account.password;
        }
        try {
            await postStudio({ kind: 'subscribe', action: 'create', item: account });
            createdAccount = account;
            const lead = document.getElementById('planLead');
            if (lead) lead.textContent = account.adminEmail + ' is saved. Pick the plan ' + account.name + ' wants to try free for 14 days.';
            showAuthPane('plan', true);
        } catch (err) {
            error.textContent = err.message || 'Could not create that account.';
            error.classList.remove('hidden');
        } finally {
            button.disabled = false;
            button.textContent = 'Create account';
            syncSliderHeight();
        }
    });

    document.getElementById('planPicks').addEventListener('click', async (event) => {
        const button = event.target.closest('[data-plan]');
        if (!button) return;
        const error = document.getElementById('planError');
        error.classList.add('hidden');
        if (!createdAccount) {
            error.textContent = 'Create the account before choosing a plan.';
            error.classList.remove('hidden');
            showAuthPane('create', true);
            return;
        }
        button.disabled = true;
        try {
            const payload = await postStudio({
                kind: 'subscribe',
                action: 'assign',
                item: {
                    adminEmail: createdAccount.adminEmail,
                    password: createdAccount.password || '',
                    googleToken: createdAccount.googleToken || '',
                    plan: button.dataset.plan
                }
            });
            document.getElementById('planPicks').classList.add('hidden');
            document.getElementById('planLead').textContent = 'Your 14-day free trial has started.';
            const done = document.getElementById('planDone');
            done.classList.remove('hidden');
            document.getElementById('planDoneCopy').textContent = (payload.email || createdAccount.adminEmail) + ' can sign in now.';
            syncSliderHeight();
        } catch (err) {
            error.textContent = err.message || 'Could not save that plan.';
            error.classList.remove('hidden');
            button.disabled = false;
        }
    });

    const forgot = document.getElementById('forgotPassword');
    if (forgot) {
        forgot.addEventListener('click', (event) => {
            event.preventDefault();
            showLoginError('Ask your institution admin to set a new password. This page does not email a reset link.');
        });
    }

    mountGoogleSignIn();

    const opening = (location.hash || '').replace('#', '');
    showAuthPane(opening === 'create' || opening === 'plan' ? opening : 'login', false);
    const presetEmail = new URLSearchParams(window.location.search).get('email');
    if (presetEmail) {
        const loginEmail = document.getElementById('loginEmail');
        const regEmail = document.getElementById('regEmail');
        if (loginEmail && !loginEmail.value) loginEmail.value = presetEmail;
        if (regEmail && !regEmail.value) regEmail.value = presetEmail;
    }
    window.addEventListener('hashchange', () => {
        const next = (location.hash || '').replace('#', '');
        if (next === 'create' || next === 'plan' || next === '') {
            showAuthPane(next || 'login', false);
        }
    });
    window.addEventListener('resize', syncSliderHeight);
});
