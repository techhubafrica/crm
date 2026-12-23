function aaShowError(message) {
    const error = document.getElementById('aaError');
    error.textContent = message;
    error.classList.remove('hidden', 'is-shaking');
    void error.offsetWidth;
    error.classList.add('is-shaking');
    if (typeof holdNotice === 'function') holdNotice(error, 6500);
}

function aaBusy(busy) {
    const button = document.getElementById('aaSubmit');
    button.disabled = busy;
    button.classList.toggle('is-busy', busy);
}

/** Read institution session even if an older config.js is still cached. */
function aaReadWorkspaceSession() {
    if (typeof hasStudioScopeSession === 'function' && typeof readStudioScopeWorkspace === 'function') {
        if (!hasStudioScopeSession('workspace')) return null;
        return readStudioScopeWorkspace('workspace');
    }
    try {
        const token = localStorage.getItem('tha_studio_token') || '';
        const raw = sessionStorage.getItem('tha_studio_session') || localStorage.getItem('tha_studio_session');
        const session = raw ? JSON.parse(raw) : null;
        if (!token || !session || !session.email) return null;
        const workspace = JSON.parse(localStorage.getItem('tha_studio_workspace') || 'null');
        if (workspace && workspace.role === 'platform') return null;
        return workspace || { email: session.email };
    } catch {
        return null;
    }
}

function aaHasPlatformSession() {
    if (typeof isStudioLoggedIn === 'function') return isStudioLoggedIn('platform');
    try {
        const token = localStorage.getItem('tha_studio_token_platform') || '';
        const raw = sessionStorage.getItem('tha_studio_session_platform') || localStorage.getItem('tha_studio_session_platform');
        const session = raw ? JSON.parse(raw) : null;
        return Boolean(token && session && session.email);
    } catch {
        return false;
    }
}

function aaPaintWorkspaceHint(workspace) {
    const box = document.getElementById('aaSigned');
    const form = document.getElementById('aaForm');
    if (!box || !form) return;
    const email = workspace.email || 'an institution account';
    const org = workspace.organization && workspace.organization.name ? ` at ${workspace.organization.name}` : '';
    document.getElementById('aaSignedCopy').textContent =
        `You also have an institution session open as ${email}${org}. You can sign in here as a platform administrator without signing out — the two sessions stay separate.`;
    const workspaceLink = document.getElementById('aaWorkspace');
    if (workspaceLink) {
        workspaceLink.href = 'dashboard';
        workspaceLink.textContent = 'Open institution workspace';
    }
    const switchBtn = document.getElementById('aaSwitch');
    if (switchBtn) {
        switchBtn.textContent = 'Sign out of institution session';
        switchBtn.hidden = false;
    }
    box.classList.remove('hidden');
    // Never block the admin form just because a subscriber is signed in.
    form.classList.remove('is-dimmed');
}

document.addEventListener('DOMContentLoaded', () => {
    const portal = typeof window !== 'undefined' ? window.__STUDIO_PORTAL : null;
    if (portal && portal.code) {
        const titleEl = document.getElementById('aaTitle');
        const subEl = document.querySelector('.aa-sub');
        if (titleEl) titleEl.textContent = `Welcome back, ${portal.displayName || 'Administrator'}`;
        if (subEl) subEl.textContent = `Private Platform Admin portal (${portal.code}). Only the owner of this unique link may sign in here.`;
    }
    const form = document.getElementById('aaForm');
    if (form) form.classList.remove('is-dimmed');

    if (aaHasPlatformSession()) {
        window.location.replace('admin');
        return;
    }

    const workspaceSession = aaReadWorkspaceSession();
    if (workspaceSession && workspaceSession.role !== 'platform') {
        aaPaintWorkspaceHint(workspaceSession);
    }

    document.getElementById('aaSwitch').addEventListener('click', () => {
        if (typeof logoutStudio === 'function') {
            logoutStudio('workspace');
        } else {
            try {
                localStorage.removeItem('tha_studio_token');
                localStorage.removeItem('tha_studio_session');
                sessionStorage.removeItem('tha_studio_session');
                localStorage.removeItem('tha_studio_workspace');
            } catch (e) { /* ignore */ }
        }
        document.getElementById('aaSigned').classList.add('hidden');
        form.classList.remove('is-dimmed');
        document.getElementById('aaEmail').focus();
    });

    const password = document.getElementById('aaPassword');
    const eye = document.getElementById('aaEye');
    eye.addEventListener('click', () => {
        const hidden = password.type === 'password';
        password.type = hidden ? 'text' : 'password';
        eye.setAttribute('aria-label', hidden ? 'Hide password' : 'Show password');
        eye.classList.toggle('is-on', hidden);
    });

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        document.getElementById('aaError').classList.add('hidden');
        const email = document.getElementById('aaEmail').value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password.value) {
            aaShowError('Enter your administrator email and password.');
            return;
        }
        aaBusy(true);
        const remember = document.getElementById('aaRemember').checked;
        const twoFactor = document.getElementById('aa2faField');
        const code = document.getElementById('aaCode');
        let result;
        if (twoFactor && !twoFactor.hidden && code && code.value && window.__studio2fa) {
            result = typeof verifyStudio2fa === 'function'
                ? await verifyStudio2fa(window.__studio2fa.challenge, code.value, remember, 'platform')
                : { ok: false, error: 'Two-factor authentication is not available.' };
            if (!result.ok) {
                aaBusy(false);
                aaShowError(result.error || 'That authentication code is not valid.');
                code.focus();
                return;
            }
        } else {
            result = await loginStudio(email, password.value, remember, 'platform');
            if (result && result.needs2fa) {
                window.__studio2fa = result;
                if (twoFactor) twoFactor.hidden = false;
                aaBusy(false);
                if (code) {
                    code.required = true;
                    code.focus();
                }
                document.getElementById('aaError').classList.add('hidden');
                return;
            }
            if (result !== true) {
                aaBusy(false);
                aaShowError(typeof result === 'string' && result ? result : 'Those credentials do not match an administrator account.');
                password.select();
                return;
            }
        }
        if (typeof refreshSharedLibrary === 'function') {
            try { sessionStorage.setItem('tha_force_workspace_sync', '1'); } catch (e) { /* ignore */ }
            await refreshSharedLibrary().catch(() => {});
        }
        document.body.classList.add('is-leaving');
        window.setTimeout(() => window.location.replace('admin'), 380);
    });
});
