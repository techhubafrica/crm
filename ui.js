const LOADER_LABEL_KEY = 'tha_loader_label';
const LOADER_NAV_KEY = 'tha_loader_nav';
const APP_PAGE_LABELS = {
    'home.html': 'Opening Campaign Studio…',
    'plans.html': 'Opening plans…',
    'subscribe.html': 'Opening registration…',
    'dashboard.html': 'Opening your dashboard…',
    'admin.html': 'Opening the admin dashboard…',
    'team.html': 'Opening your team…',
    'billing.html': 'Opening your subscription…',
    'checkout.html': 'Opening checkout…',
    'index.html': 'Opening Campaign Studio…',
    'events.html': 'Loading Target Audience…',
    'people.html': 'Loading People…',
    'templates.html': 'Loading Templates…',
    'insights.html': 'Loading Insights…',
    'responses.html': 'Loading Responses…',
    'history.html': 'Loading History…',
    'recovery.html': 'Loading Recovery…',
    'institutions.html': 'Loading Institutions…',
    'settings.html': 'Loading Settings…',
    'departments.html': 'Opening branches & units…',
    'help.html': 'Opening Help & Support…',
    'login.html': 'Returning to sign in…',
    'know.html': 'Opening relationships…',
    'reach.html': 'Opening campaigns…',
    'listen.html': 'Opening feedback…',
    'revenue.html': 'Opening payments…',
    'grow.html': 'Opening the assistant…'
};

let loaderRevealTimer = null;
let loaderNavigating = false;

function pageFileName(href) {
    try {
        const url = new URL(href, window.location.href);
        const trimmed = url.pathname.replace(/\/+$/, '');
        const raw = decodeURIComponent(trimmed.split('/').pop() || '');
        if (!raw || raw === 'home' || raw === 'home.html') return 'home.html';
        if (raw === 'compose' || raw === 'index' || raw === 'index.html') return 'index.html';
        if (raw.endsWith('.html')) return raw;
        if (/\.[a-z0-9]+$/i.test(raw)) return raw;
        return `${raw}.html`;
    } catch {
        return '';
    }
}

function ensureAppLoader() {
    let loader = document.getElementById('app-loader');
    if (loader) return loader;

    loader = document.createElement('div');
    loader.id = 'app-loader';
    loader.className = 'app-loader';
    loader.setAttribute('role', 'status');
    loader.setAttribute('aria-live', 'polite');
    loader.innerHTML = `
        <div class="app-loader-card">
            <div class="logo">
                <img src="assets/studio-mark.svg" alt="">
            </div>
            <div class="app-loader-orbit" aria-hidden="true"><span></span></div>
            <p class="app-loader-title">Campaign Studio</p>
            <p class="app-loader-status">Preparing workspace…</p>
            <div class="app-loader-track"><span class="app-loader-fill"></span></div>
        </div>
    `;
    document.body.prepend(loader);
    return loader;
}

function setAppLoaderStatus(message) {
    const status = ensureAppLoader().querySelector('.app-loader-status');
    if (status && message) status.textContent = message;
}

function setNavLoaderMode(enabled) {
    document.documentElement.classList.toggle('is-nav-loading', enabled);
    const loader = document.getElementById('app-loader');
    if (loader) loader.classList.toggle('is-nav', enabled);
    try {
        if (enabled) sessionStorage.setItem(LOADER_NAV_KEY, '1');
        else sessionStorage.removeItem(LOADER_NAV_KEY);
    } catch {
        /* ignore */
    }
}

function showAppLoader(message, options = {}) {
    const loader = ensureAppLoader();
    const label = message || 'Loading workspace…';
    setAppLoaderStatus(label);
    loader.setAttribute('aria-label', label);
    try {
        sessionStorage.setItem(LOADER_LABEL_KEY, label);
    } catch {
        /* ignore quota / private mode */
    }
    if (options.navigating) {
        loaderNavigating = true;
        setNavLoaderMode(true);
        if (loaderRevealTimer) {
            window.clearTimeout(loaderRevealTimer);
            loaderRevealTimer = null;
        }
    } else {
        setNavLoaderMode(Boolean(options.compact));
    }
    loader.classList.remove('is-hidden', 'is-leaving');
    document.body.classList.add('is-app-loading');
}

function hideAppLoader() {
    if (loaderNavigating) return;
    const loader = document.getElementById('app-loader');
    if (!loader || loader.classList.contains('is-leaving') || loader.classList.contains('is-hidden')) {
        document.body.classList.remove('is-app-loading');
        return;
    }

    loader.classList.add('is-leaving');
    loader.addEventListener('transitionend', () => {
        loader.classList.add('is-hidden');
        document.body.classList.remove('is-app-loading');
        try {
            sessionStorage.removeItem(LOADER_LABEL_KEY);
            sessionStorage.removeItem(LOADER_NAV_KEY);
        } catch {
            /* ignore */
        }
        document.documentElement.classList.remove('is-nav-loading');
    }, { once: true });

    window.setTimeout(() => {
        loader.classList.add('is-hidden');
        document.body.classList.remove('is-app-loading');
    }, 500);
}

function isInternalPageLink(anchor) {
    if (!anchor || anchor.target && anchor.target !== '_self') return false;
    if (anchor.hasAttribute('download')) return false;
    const href = anchor.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('javascript:')) return false;

    try {
        const url = new URL(anchor.href, window.location.href);
        if (url.origin !== window.location.origin) return false;
        if (url.pathname === window.location.pathname && url.search === window.location.search) return false;
        if (/\.(php|css|js|png|jpe?g|gif|svg|webp|ico|pdf|csv|json|xml|txt|zip|docx)$/i.test(url.pathname)) return false;
        return /\.html$/.test(url.pathname) || url.pathname.endsWith('/') || /^\/[A-Za-z0-9/_-]+$/.test(url.pathname);
    } catch {
        return false;
    }
}

const WARM_SESSION_KEY = 'tha_warm';

function studioSessionIsWarm() {
    try {
        return sessionStorage.getItem(WARM_SESSION_KEY) === '1';
    } catch {
        return false;
    }
}

function markStudioSessionWarm() {
    if (document.body.classList.contains('public-page') || document.body.classList.contains('login-page')) return;
    if (typeof isStudioLoggedIn === 'function' && !isStudioLoggedIn()) return;
    try { sessionStorage.setItem(WARM_SESSION_KEY, '1'); } catch { /* ignore */ }
}

/**
 * Pages load in place: the next page's HTML is fetched while the pointer is on a link,
 * and the browser cross-fades between documents, so there is no blank flash or loader.
 */
function navProgressEl() {
    let bar = document.getElementById('navProgress');
    if (bar) return bar;
    bar = document.createElement('div');
    bar.id = 'navProgress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    return bar;
}

function showNavProgress() {
    const bar = navProgressEl();
    bar.classList.remove('is-done');
    bar.classList.add('is-on');
}

function hideNavProgress() {
    const bar = document.getElementById('navProgress');
    if (!bar) return;
    bar.classList.add('is-done');
    window.setTimeout(() => bar.classList.remove('is-on', 'is-done'), 320);
}

function installSoftNav() {
    document.addEventListener('click', (event) => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const anchor = event.target.closest && event.target.closest('a[href]');
        if (!isInternalPageLink(anchor)) return;
        const file = pageFileName(anchor.href);
        const app = /^(dashboard|admin|index|know|reach|listen|revenue|grow|people|events|templates|insights|responses|history|recovery|settings|team|billing|checkout|departments|notifications|help|channels|automate|connect|programs|records|field|members|signals|ussd)\.html$/.test(file);
        if (!app) return;
        markStudioSessionWarm();
        showNavProgress();
    }, true);
}

function installPagePrefetch() {
    const fetched = new Set();
    const prefetch = (href) => {
        if (fetched.has(href)) return;
        fetched.add(href);
        const link = document.createElement('link');
        link.rel = 'prefetch';
        link.href = href;
        link.as = 'document';
        document.head.appendChild(link);
    };
    if (window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules')) {
        const rules = document.createElement('script');
        rules.type = 'speculationrules';
        rules.textContent = JSON.stringify({
            prefetch: [{
                source: 'document',
                where: { and: [{ href_matches: '/*' }, { not: { href_matches: '/*.php*' } }, { selector_matches: 'a[href]' }] },
                eagerness: 'moderate'
            }]
        });
        document.head.appendChild(rules);
        return;
    }
    const onIntent = (event) => {
        const anchor = event.target.closest && event.target.closest('a[href]');
        if (!isInternalPageLink(anchor)) return;
        prefetch(anchor.href.split('#')[0]);
    };
    document.addEventListener('pointerover', onIntent, { passive: true });
    document.addEventListener('focusin', onIntent);
    document.addEventListener('touchstart', onIntent, { passive: true });
}

const STUDIO_ROLE_NAMES = {
    platform: 'Platform admin',
    owner: 'Institution owner',
    admin: 'Institution admin',
    member: 'Member',
    user: 'Member',
    standard: 'Member',
    employee: 'Member'
};

let studioAccessBlocked = false;

function isStudioAccessBlocked() {
    return studioAccessBlocked;
}

function studioSignInUrl(file) {
    if (file === 'admin.html' || file === 'admin') return 'admin-login';
    const clean = file === 'index.html' ? 'compose' : String(file || '').replace(/\.html$/i, '');
    return clean && clean !== 'home' ? `login?next=${encodeURIComponent(clean)}` : 'login';
}

function showPlatformOnlyNotice(workspace) {
    studioAccessBlocked = true;
    document.body.classList.add('is-access-denied');
    document.title = 'Platform admins only | Campaign Studio';
    const host = document.querySelector('.studio-main') || document.querySelector('.app-container');
    if (!host) return;
    const email = workspace && workspace.email ? workspace.email : 'this account';
    const role = STUDIO_ROLE_NAMES[workspace && workspace.role] || 'Institution user';
    const org = workspace && workspace.organization && workspace.organization.name;
    const card = document.createElement('section');
    card.className = 'glass-card dash-panel access-denied';
    card.setAttribute('role', 'alert');
    const icon = document.createElement('div');
    icon.className = 'access-denied-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.innerHTML = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"></rect><path d="M8 11V7a4 4 0 0 1 8 0v4"></path></svg>';
    const kicker = document.createElement('p');
    kicker.className = 'page-kicker';
    kicker.textContent = 'Platform admin';
    const title = document.createElement('h2');
    title.textContent = 'This dashboard is for platform admins only';
    const copy = document.createElement('p');
    copy.className = 'page-lead';
    copy.textContent = `You are signed in as ${email} (${role}${org ? ` at ${org}` : ''}). The admin dashboard manages every institution, user, and subscription on Campaign Studio, so institution accounts cannot open it. Sign in with a platform administrator account — your institution session stays open.`;
    const actions = document.createElement('div');
    actions.className = 'form-actions';
    const switchBtn = document.createElement('button');
    switchBtn.type = 'button';
    switchBtn.className = 'btn-primary';
    switchBtn.textContent = 'Sign in as a platform admin';
    switchBtn.addEventListener('click', () => {
        showAppLoader('Opening administrator sign-in…', { navigating: true });
        window.setTimeout(() => window.location.replace(studioSignInUrl('admin.html')), 80);
    });
    const home = document.createElement('a');
    home.className = 'btn-secondary';
    home.href = typeof studioDestination === 'function' ? studioDestination('workspace') : 'dashboard';
    home.textContent = 'Go to my workspace';
    actions.append(switchBtn, home);
    card.append(icon, kicker, title, copy, actions);
    host.innerHTML = '';
    host.appendChild(card);
}

function requireStudioAuth() {
    if (document.body.classList.contains('login-page') || document.body.classList.contains('public-page')) return;
    const file = pageFileName(window.location.href);
    const authScope = file === 'admin.html' ? 'platform' : undefined;
    // Dual-session guard: if a platform admin is not viewing an institution but
    // hits the institution dashboard, send them back to the admin console instead
    // of the parallel subscriber workspace. settings.html stays reachable for relay.
    if (
        file === 'dashboard.html'
        && typeof hasStudioScopeSession === 'function'
        && hasStudioScopeSession('platform')
        && typeof studioPlatformViewingInstitution === 'function'
        && !studioPlatformViewingInstitution()
        && !hasStudioScopeSession('workspace')
    ) {
        studioAccessBlocked = true;
        showAppLoader('Opening the admin dashboard…', { navigating: true });
        window.location.replace('admin#overview');
        return;
    }
    if (typeof isStudioLoggedIn === 'function' && !isStudioLoggedIn(authScope)) {
        studioAccessBlocked = true;
        showAppLoader(file === 'index.html' ? 'Opening Campaign Studio…' : 'Returning to sign in…', { navigating: true });
        window.location.replace(file === 'index.html' ? './' : studioSignInUrl(file));
        return;
    }
    try {
        const wsCheck = typeof readStudioWorkspace === 'function' ? readStudioWorkspace(authScope) : null;
        if (wsCheck && wsCheck.user && wsCheck.user.mustReset === false) {
            try { sessionStorage.removeItem('tha_must_reset'); } catch { /* ignore */ }
        }
        const needsReset = sessionStorage.getItem('tha_must_reset') === '1'
            || Boolean(wsCheck && wsCheck.user && wsCheck.user.mustReset && wsCheck.role !== 'platform');
        if (needsReset && !(typeof studioPlatformViewingInstitution === 'function' && studioPlatformViewingInstitution())) {
            window.setTimeout(() => mountForcePasswordResetModal(), 60);
        }
        document.addEventListener('tha-workspace', (ev) => {
            const ws = ev && ev.detail;
            if (ws && ws.user && ws.user.mustReset === false) {
                try { sessionStorage.removeItem('tha_must_reset'); } catch { /* ignore */ }
                const modal = document.getElementById('studioForceResetModal');
                if (modal) {
                    modal.remove();
                    if (!document.querySelector('.sp-modal-backdrop:not([hidden])')) {
                        document.body.classList.remove('has-sp-modal');
                    }
                }
            }
        });
    } catch {
        /* ignore */
    }
    const workspace = typeof readStudioWorkspace === 'function' ? readStudioWorkspace(authScope) : null;
    if (file === 'admin.html' && (!workspace || workspace.role !== 'platform')) {
        const institution = typeof readStudioScopeWorkspace === 'function'
            ? readStudioScopeWorkspace('workspace')
            : workspace;
        if (typeof isStudioMember === 'function' && isStudioMember()) document.body.classList.add('is-member');
        showPlatformOnlyNotice(institution || workspace);
        return;
    }
    if (typeof isStudioMember === 'function' && isStudioMember()) {
        document.body.classList.add('is-member');
        const memberPages = new Set(['responses.html', 'index.html', 'people.html', 'settings.html', 'help.html', 'status.html', 'know.html', 'reach.html', 'listen.html', 'revenue.html', 'grow.html', 'notifications.html', 'dashboard.html']);
        if (!memberPages.has(file)) {
            studioAccessBlocked = true;
            window.location.replace('responses');
            return;
        }
        return;
    }
    const exempt = file === 'billing.html'
        || file === 'checkout.html'
        || file === 'dashboard.html'
        || file === 'admin.html'
        || file === 'team.html'
        || file === 'help.html'
        || file === 'status.html';
    const platformAdmin = workspace && workspace.role === 'platform';
    if (!platformAdmin && typeof studioSubscriptionOpen === 'function' && !studioSubscriptionOpen() && !exempt) {
        showAppLoader('Opening your subscription…', { navigating: true });
        window.location.replace('billing');
    }
}

const SIDEBAR_GLYPHS = {
    institutions: '<path d="M3 21h18"></path><path d="M5 21V7l7-4 7 4v14"></path><path d="M9 9h.01M15 9h.01M9 13h.01M15 13h.01M10 21v-4h4v4"></path>',
    signin: '<rect x="4" y="11" width="16" height="10" rx="2"></rect><path d="M8 11V7a4 4 0 0 1 8 0v4"></path>',
    server: '<rect x="3" y="3" width="18" height="8" rx="2"></rect><rect x="3" y="13" width="18" height="8" rx="2"></rect><path d="M7 7h.01M7 17h.01"></path>',
    tracking: '<path d="M3 12h4l3-8 4 16 3-8h4"></path>',
    departments: '<path d="M12 3v18"></path><path d="M5 8h14"></path><path d="M7 8v4h4"></path><path d="M17 8v8H9"></path>',
    dashboard: '<rect x="3" y="3" width="7" height="7" rx="1.5"></rect><rect x="14" y="3" width="7" height="7" rx="1.5"></rect><rect x="3" y="14" width="7" height="7" rx="1.5"></rect><rect x="14" y="14" width="7" height="7" rx="1.5"></rect>',
    admin: '<path d="M12 3l7 3v6c0 4.5-2.8 7.4-7 9-4.2-1.6-7-4.5-7-9V6l7-3z"></path>',
    team: '<path d="M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2"></path><circle cx="10" cy="7" r="3"></circle><path d="M21 21v-2a4 4 0 0 0-3-3.9"></path><path d="M16 4.1a3 3 0 0 1 0 5.8"></path>',
    campaign: '<path d="M4 6h16v12H4z"></path><path d="M4 7l8 6 8-6"></path>',
    events: '<circle cx="12" cy="12" r="8"></circle><circle cx="12" cy="12" r="3"></circle>',
    people: '<path d="M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2"></path><circle cx="9.5" cy="7" r="3"></circle>',
    templates: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"></path><path d="M14 3v5h5"></path>',
    insights: '<path d="M4 19V5"></path><path d="M4 19h16"></path><path d="M8 16v-5"></path><path d="M12 16V8"></path><path d="M16 16v-3"></path>',
    responses: '<path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>',
    history: '<circle cx="12" cy="12" r="8"></circle><path d="M12 8v5l3 2"></path>',
    recovery: '<path d="M3 12a9 9 0 1 0 3-6.7"></path><path d="M3 4v5h5"></path>',
    settings: '<circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>',
    help: '<circle cx="12" cy="12" r="9"></circle><path d="M9.1 9a3 3 0 1 1 4.4 2.7c-.8.4-1.5 1-1.5 2"></path><path d="M12 17h.01"></path>',
    notifications: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path>',
    know: '<circle cx="12" cy="8" r="3"></circle><path d="M5 19a7 7 0 0 1 14 0"></path>',
    reach: '<path d="M4 6h16"></path><path d="M4 12h10"></path><path d="M11 8l5 4-5 4"></path><path d="M4 18h16"></path>',
    listen: '<path d="M4 6h16v9H8l-4 3z"></path>',
    revenue: '<rect x="3" y="6" width="18" height="12" rx="2"></rect><path d="M3 10h18"></path>',
    grow: '<path d="M4 16l5-5 3 3 8-8"></path>',
    programs: '<rect x="3" y="5" width="18" height="16" rx="2"></rect><path d="M3 10h18"></path><path d="M8 3v4"></path><path d="M16 3v4"></path>',
    automate: '<circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="6" r="3"></circle><path d="M6 3v12"></path><path d="M18 9a9 9 0 0 1-9 9"></path>',
    channels: '<path d="M2 8c2.2 2 4.2 2 6.4 0S12.6 6 14.8 8s4.2 2 6.4 0"></path><path d="M2 12c2.2 2 4.2 2 6.4 0s4.2-2 6.4 0 4.2 2 6.4 0"></path><path d="M2 16c2.2 2 4.2 2 6.4 0s4.2-2 6.4 0 4.2 2 6.4 0"></path>',
    members: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="3"></circle><path d="M19 8v6"></path><path d="M22 11h-6"></path>',
    field: '<path d="M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11z"></path><circle cx="12" cy="10" r="2.4"></circle>',
    records: '<rect x="6" y="3" width="12" height="18" rx="2"></rect><path d="M9 3.5h6v3H9z"></path><path d="M9 11h6"></path><path d="M9 15h6"></path><path d="M9 19h4"></path>',
    signals: '<path d="M4 19V5"></path><path d="M4 19h16"></path><path d="M8 15l3.2-4.2 2.8 2.2L19 7"></path>',
    connect: '<path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.2 1.2"></path><path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.2-1.2"></path>',
    signout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line>'
};

const NAV_SCROLL_KEY = 'tha_nav_scroll';

function appendSidebarIcon(parent, id) {
    const wrap = document.createElement('span');
    wrap.className = 'nav-ico';
    wrap.setAttribute('aria-hidden', 'true');
    wrap.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${SIDEBAR_GLYPHS[id] || ''}</svg>`;
    parent.appendChild(wrap);
}

function closeStudioSidebar() {
    document.body.classList.remove('sidebar-open');
    const toggle = document.getElementById('sidebarToggle');
    if (toggle) {
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'Open menu');
    }
}

function ensureSidebarChrome() {
    document.body.classList.add('has-studio-sidebar');
    const main = document.querySelector('.app-container');
    if (!main || document.getElementById('sidebarToggle')) return;

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.id = 'sidebarToggle';
    toggle.className = 'sidebar-toggle';
    toggle.setAttribute('aria-label', 'Open menu');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.innerHTML = '<span></span><span></span><span></span>';

    const backdrop = document.createElement('button');
    backdrop.type = 'button';
    backdrop.id = 'sidebarBackdrop';
    backdrop.className = 'sidebar-backdrop';
    backdrop.setAttribute('aria-label', 'Close menu');

    const header = main.querySelector('.app-header');
    main.insertBefore(toggle, header);
    main.insertBefore(backdrop, header);

    toggle.addEventListener('click', () => {
        const open = document.body.classList.toggle('sidebar-open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    backdrop.addEventListener('click', closeStudioSidebar);
    ensureStudioStage();
    ensureSidebarCollapse();
}

function ensureStudioStage() {
    const main = document.querySelector('.app-container');
    if (!main || document.getElementById('studioStage')) return;
    const stage = document.createElement('div');
    stage.id = 'studioStage';
    stage.className = 'studio-stage';
    const top = document.createElement('header');
    top.className = 'studio-topbar';
    top.innerHTML = [
        '<div class="studio-topbar-search-wrap">',
        '<div class="studio-search-box" role="search">',
        '<svg class="studio-search-ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
        '<input type="search" id="studioGlobalSearch" class="studio-search-input" placeholder="Search contacts, campaigns, or anything..." autocomplete="off" aria-label="Search workspace">',
        '<kbd class="studio-search-kbd">Ctrl + K</kbd>',
        '<div class="studio-search-results" id="studioSearchResults" hidden></div>',
        '</div>',
        '<div class="studio-topbar-title" hidden><p id="studioPageTitle">Dashboard</p></div>',
        '</div>',
        '<div class="studio-topbar-user">',
        '<div class="studio-notify" id="studioNotify" hidden>',
        '<button type="button" class="studio-notify-btn" id="studioNotifyBtn" aria-expanded="false" aria-controls="studioNotifyPanel" aria-label="Notifications" data-i18n-aria="notify.title">',
        '<svg class="studio-notify-icon" width="19" height="19" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">',
        '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>',
        '<path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"></path>',
        '</svg>',
        '<span class="studio-notify-dot" id="studioNotifyDot" hidden></span>',
        '</button>',
        '<div class="studio-notify-panel" id="studioNotifyPanel" hidden>',
        '<header><strong data-i18n="notify.title">Notifications</strong>',
        '<button type="button" class="btn-ghost btn-small" id="studioNotifyRead" data-i18n="notify.readAll">Mark all read</button></header>',
        '<div class="studio-notify-list" id="studioNotifyList"></div>',
        '<a class="studio-notify-foot" href="notifications">See all</a>',
        '</div></div>',
        '<div class="studio-user-menu-wrap" id="studioUserMenuWrap">',
        '<button type="button" class="studio-user-chip" id="studioUserChip" aria-haspopup="menu" aria-expanded="false">',
        '<span class="studio-user-avatar" id="studioUserAvatar" aria-hidden="true">U</span>',
        '<div class="studio-topbar-id"><strong id="studioUserName"></strong><span id="studioUserMeta"></span></div>',
        '<svg class="studio-user-chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
        '</button>',
        '<div class="studio-user-dropdown" id="studioUserDropdown" role="menu" hidden>',
        '<div class="studio-user-dd-head">',
        '<span class="studio-user-dd-avatar" id="studioUserDdAvatar" aria-hidden="true">U</span>',
        '<div class="studio-user-dd-who"><strong id="studioUserDdName"></strong><span id="studioUserDdEmail"></span><em id="studioUserDdRole"></em></div>',
        '</div>',
        '<div class="studio-user-dd-links" id="studioUserDdLinks"></div>',
        '<div class="studio-user-dd-foot">',
        '<button type="button" class="studio-user-dd-item is-danger" id="studioUserDdLogout" role="menuitem">',
        '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
        '<span>Sign out</span></button>',
        '</div></div></div>',
        '</div>'
    ].join('');

    const body = document.createElement('div');
    body.className = 'studio-stage-body';
    [...main.children].forEach((child) => {
        if (child.classList.contains('app-header') || child.id === 'sidebarToggle' || child.id === 'sidebarBackdrop') return;
        body.appendChild(child);
    });
    stage.append(top, body);
    main.appendChild(stage);
    bindStudioGlobalSearch();
    bindStudioUserDropdown();
    mountStudioTopbarLang();
}

function mountStudioTopbarLang() {
    const topUser = document.querySelector('.studio-topbar-user');
    if (!topUser) return;
    let drop = document.getElementById('studioLangDrop');
    if (drop) {
        paintStudioTopbarLang();
        return;
    }
    const locales = typeof studioLocaleList === 'function' ? studioLocaleList() : [
        { code: 'en', name: 'English', flag: '🇬🇧' },
        { code: 'fr', name: 'Français', flag: '🇫🇷' },
        { code: 'es', name: 'Español', flag: '🇪🇸' },
        { code: 'pt', name: 'Português', flag: '🇵🇹' },
        { code: 'ar', name: 'العربية', flag: '🇸🇦' }
    ];
    drop = document.createElement('div');
    drop.id = 'studioLangDrop';
    drop.className = 'hx-drop hx-lang studio-lang-drop';
    drop.setAttribute('data-i18n-skip', '');

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'studioLangBtn';
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', typeof t === 'function' ? t('common.language') : 'Language');
    btn.innerHTML = '<span id="studioLangFlag" aria-hidden="true">🇬🇧</span><span id="studioLangCode">EN</span><svg class="studio-lang-chev" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

    const menu = document.createElement('div');
    menu.className = 'hx-menu';
    menu.id = 'studioLangMenu';
    menu.setAttribute('role', 'listbox');
    locales.forEach((loc) => {
        const opt = document.createElement('button');
        opt.type = 'button';
        opt.setAttribute('data-locale', loc.code);
        opt.setAttribute('role', 'option');
        opt.innerHTML = `<span aria-hidden="true">${loc.flag || '🌐'}</span> ${loc.name}`;
        menu.appendChild(opt);
    });

    btn.addEventListener('click', (event) => {
        event.stopPropagation();
        const open = drop.classList.toggle('is-open');
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    menu.addEventListener('click', (event) => {
        const opt = event.target.closest('[data-locale]');
        if (!opt) return;
        const next = opt.getAttribute('data-locale') || 'en';
        drop.classList.remove('is-open');
        btn.setAttribute('aria-expanded', 'false');
        if (typeof setStudioLocale === 'function') setStudioLocale(next);
        paintStudioTopbarLang();
        if (typeof postLibrary === 'function' && typeof isStudioLoggedIn === 'function' && isStudioLoggedIn()) {
            postLibrary({ kind: 'account', action: 'update', item: { locale: next } }, { announce: false });
        }
    });

    drop.append(btn, menu);
    topUser.prepend(drop);
    if (!window.__studioLangDocBound) {
        window.__studioLangDocBound = true;
        document.addEventListener('click', (e) => {
            const d = document.getElementById('studioLangDrop');
            if (!d || d.contains(e.target)) return;
            d.classList.remove('is-open');
            const b = document.getElementById('studioLangBtn');
            if (b) b.setAttribute('aria-expanded', 'false');
        });
        document.addEventListener('keydown', (e) => {
            if (e.key !== 'Escape') return;
            const d = document.getElementById('studioLangDrop');
            if (d && d.classList.contains('is-open')) {
                d.classList.remove('is-open');
                const b = document.getElementById('studioLangBtn');
                if (b) b.setAttribute('aria-expanded', 'false');
            }
        });
        document.addEventListener('tha-locale', paintStudioTopbarLang);
    }
    paintStudioTopbarLang();
}

function paintStudioTopbarLang() {
    const code = (typeof currentStudioLocale === 'function' && currentStudioLocale()) || 'en';
    const locales = typeof studioLocaleList === 'function' ? studioLocaleList() : [];
    const item = locales.find((l) => l.code === code) || { code: 'en', flag: '🇬🇧' };
    const flagEl = document.getElementById('studioLangFlag');
    const codeEl = document.getElementById('studioLangCode');
    const btn = document.getElementById('studioLangBtn');
    if (flagEl) flagEl.textContent = item.flag || '🌐';
    if (codeEl) codeEl.textContent = String(item.code || 'en').toUpperCase();
    if (btn && typeof t === 'function') btn.setAttribute('aria-label', t('common.language'));
    const menu = document.getElementById('studioLangMenu');
    if (menu) {
        menu.querySelectorAll('[data-locale]').forEach((b) => {
            b.setAttribute('aria-selected', b.getAttribute('data-locale') === code ? 'true' : 'false');
        });
    }
}

function openStudioModal(modalOrId, focusSelector) {
    const modal = typeof modalOrId === 'string' ? document.getElementById(modalOrId) : modalOrId;
    if (!modal) return null;
    if (modal.parentElement !== document.body) document.body.appendChild(modal);
    modal.hidden = false;
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('has-sp-modal');
    if (typeof enhanceAllSelects === 'function') enhanceAllSelects(modal);
    window.setTimeout(() => {
        const target = (focusSelector && modal.querySelector(focusSelector))
            || modal.querySelector('input:not([type="hidden"]):not([readonly]), select, textarea');
        if (target && typeof target.focus === 'function') target.focus();
    }, 60);
    return modal;
}

function closeStudioModal(modalOrId) {
    const modal = typeof modalOrId === 'string' ? document.getElementById(modalOrId) : modalOrId;
    if (modal) {
        modal.hidden = true;
        modal.setAttribute('aria-hidden', 'true');
    } else {
        document.querySelectorAll('.sp-modal-backdrop:not([hidden])').forEach((m) => {
            m.hidden = true;
            m.setAttribute('aria-hidden', 'true');
        });
    }
    if (!document.querySelector('.sp-modal-backdrop:not([hidden])')) {
        document.body.classList.remove('has-sp-modal');
    }
}

window.openStudioModal = openStudioModal;
window.closeStudioModal = closeStudioModal;

function mountForcePasswordResetModal() {
    if (document.getElementById('forceResetModal')) return;
    if (document.body.classList.contains('login-page') || document.body.classList.contains('public-page')) return;
    const backdrop = document.createElement('div');
    backdrop.id = 'forceResetModal';
    backdrop.className = 'sp-modal-backdrop is-forced';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'forceResetTitle');
    backdrop.innerHTML = `
        <div class="sp-modal-dialog" style="width:min(480px,100%);">
            <div class="sp-modal-head">
                <div>
                    <h2 id="forceResetTitle">Update your password</h2>
                    <p class="field-hint">You signed in with credentials created by your administrator. Please enter and confirm a new password before continuing.</p>
                </div>
            </div>
            <div class="sp-modal-body">
                <form id="forceResetForm" autocomplete="off" novalidate>
                    <div class="form-section">
                        <label class="form-label" for="forceNewPw">New password</label>
                        <div class="password-wrap">
                            <input class="modern-input" id="forceNewPw" type="password" minlength="8" autocomplete="new-password" placeholder="At least 8 characters" required>
                            <button type="button" class="login-eye" data-eye-target="forceNewPw" aria-label="Show password">
                                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
                            </button>
                        </div>
                    </div>
                    <div class="form-section">
                        <label class="form-label" for="forceConfirmPw">Confirm new password</label>
                        <div class="password-wrap">
                            <input class="modern-input" id="forceConfirmPw" type="password" minlength="8" autocomplete="new-password" placeholder="Re-enter your new password" required>
                            <button type="button" class="login-eye" data-eye-target="forceConfirmPw" aria-label="Show password">
                                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
                            </button>
                        </div>
                    </div>
                    <p class="field-hint" id="forceResetErr" style="color:#dc2626;font-weight:600;margin:0;" hidden></p>
                    <div class="form-actions">
                        <button type="submit" class="btn-primary" id="forceResetBtn" style="width:100%;">Update password &amp; continue</button>
                    </div>
                </form>
            </div>
        </div>
    `;
    document.body.appendChild(backdrop);
    document.body.classList.add('has-sp-modal');
    backdrop.querySelectorAll('[data-eye-target]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const inp = document.getElementById(btn.getAttribute('data-eye-target'));
            if (inp) inp.type = inp.type === 'password' ? 'text' : 'password';
        });
    });
    const form = backdrop.querySelector('#forceResetForm');
    const errEl = backdrop.querySelector('#forceResetErr');
    const btn = backdrop.querySelector('#forceResetBtn');
    const showErr = (msg) => {
        errEl.textContent = msg;
        errEl.hidden = !msg;
    };
    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        showErr('');
        const newPassword = (backdrop.querySelector('#forceNewPw').value || '');
        const confirmPassword = (backdrop.querySelector('#forceConfirmPw').value || '');
        if (newPassword.length < 8) {
            showErr('New password must be at least 8 characters long.');
            backdrop.querySelector('#forceNewPw').focus();
            return;
        }
        if (newPassword !== confirmPassword) {
            showErr('Passwords do not match. Please confirm the same password.');
            backdrop.querySelector('#forceConfirmPw').focus();
            return;
        }
        btn.disabled = true;
        btn.textContent = 'Updating password…';
        try {
            const res = typeof studioAction === 'function'
                ? await studioAction({ kind: 'account', action: 'complete_reset', item: { newPassword, confirmPassword } })
                : await postLibrary({ kind: 'account', action: 'complete_reset', item: { newPassword, confirmPassword } }, { announce: false });
            if (!res || res.ok === false) {
                throw new Error((res && res.error) || 'Could not update password.');
            }
            try { sessionStorage.removeItem('tha_must_reset'); } catch { /* ignore */ }
            if (res.workspace && typeof rememberStudioWorkspace === 'function') {
                rememberStudioWorkspace(res.workspace);
            } else if (typeof refreshStudioWorkspace === 'function') {
                await refreshStudioWorkspace();
            }
            backdrop.remove();
            if (!document.querySelector('.sp-modal-backdrop:not([hidden])')) {
                document.body.classList.remove('has-sp-modal');
            }
            if (typeof showToast === 'function') showToast('Password updated! Welcome to your workspace.', 'success');
        } catch (err) {
            showErr((err && err.message) || 'Could not update password.');
            btn.disabled = false;
            btn.textContent = 'Update password & continue';
        }
    });
    window.setTimeout(() => backdrop.querySelector('#forceNewPw')?.focus(), 80);
}

window.mountForcePasswordResetModal = mountForcePasswordResetModal;

if (!window.__spModalDocBound) {
    window.__spModalDocBound = true;
    document.addEventListener('click', (event) => {
        const closeBtn = event.target.closest('[data-sp-modal-close]');
        if (closeBtn) {
            const m = closeBtn.closest('.sp-modal-backdrop');
            if (m && !m.classList.contains('is-forced')) closeStudioModal(m);
            return;
        }
        if (event.target.classList && event.target.classList.contains('sp-modal-backdrop') && !event.target.classList.contains('is-forced')) {
            closeStudioModal(event.target);
        }
    });
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            const openModals = Array.from(document.querySelectorAll('.sp-modal-backdrop:not([hidden]):not(.is-forced)'));
            if (openModals.length) closeStudioModal(openModals[openModals.length - 1]);
        }
    });
}

function bindStudioUserDropdown() {
    const wrap = document.getElementById('studioUserMenuWrap');
    const trigger = document.getElementById('studioUserChip');
    const menu = document.getElementById('studioUserDropdown');
    const logoutBtn = document.getElementById('studioUserDdLogout');
    if (!wrap || !trigger || !menu || wrap.dataset.bound === '1') return;
    wrap.dataset.bound = '1';

    let closeTimer = 0;
    const setOpen = (open) => {
        window.clearTimeout(closeTimer);
        wrap.classList.toggle('is-open', open);
        menu.hidden = !open;
        trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    wrap.addEventListener('pointerenter', () => {
        if (window.matchMedia('(hover: hover)').matches) setOpen(true);
    });
    wrap.addEventListener('pointerleave', () => {
        if (window.matchMedia('(hover: hover)').matches) {
            closeTimer = window.setTimeout(() => setOpen(false), 160);
        }
    });
    trigger.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        setOpen(menu.hidden);
    });
    document.addEventListener('click', (e) => {
        if (!wrap.contains(e.target)) setOpen(false);
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !menu.hidden) setOpen(false);
    });
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            const onAdmin = pageFileName(window.location.href) === 'admin.html';
            if (typeof logoutStudio === 'function') logoutStudio(onAdmin ? 'platform' : 'workspace');
            window.location.replace(onAdmin ? 'admin-login' : 'login');
        });
    }
}

function populateStudioUserDropdown(workspace, user, displayName, email, roleLabel, avatarSrc, initials) {
    const ddAvatar = document.getElementById('studioUserDdAvatar');
    const ddName = document.getElementById('studioUserDdName');
    const ddEmail = document.getElementById('studioUserDdEmail');
    const ddRole = document.getElementById('studioUserDdRole');
    const ddLinks = document.getElementById('studioUserDdLinks');
    if (!ddLinks) return;

    if (ddName) ddName.textContent = displayName;
    if (ddEmail) ddEmail.textContent = email || '';
    if (ddRole) ddRole.textContent = roleLabel || '';
    if (ddAvatar) {
        if (avatarSrc) {
            ddAvatar.innerHTML = '';
            const img = document.createElement('img');
            img.src = avatarSrc;
            img.alt = displayName;
            img.onerror = () => { ddAvatar.textContent = initials; };
            ddAvatar.appendChild(img);
        } else {
            ddAvatar.textContent = initials;
        }
    }

    const onAdmin = pageFileName(window.location.href) === 'admin.html';
    const items = onAdmin
        ? [
            ['Platform overview', 'admin#overview', '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'],
            ['Users & testing accounts', 'admin#users', '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>'],
            ['Platform Email & SMTP', 'admin#settings/email', '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4Z"/>'],
            ['Payment methods', 'admin#settings/payments', '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>'],
            ['Platform settings', 'admin#settings/general', '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9c.3.6.9 1 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>']
        ]
        : [
            ['Profile & AI portrait', 'settings#profile', '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2"/>'],
            ['Email & SMTP setup', 'settings#sender', '<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4Z"/>'],
            ['Security & 2FA', 'settings#security', '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'],
            ['Billing & plan', 'billing', '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>'],
            ['Help & support', 'help', '<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>']
        ];

    ddLinks.innerHTML = '';
    items.forEach(([label, href, svg]) => {
        const a = document.createElement('a');
        a.href = href;
        a.className = 'studio-user-dd-item';
        a.setAttribute('role', 'menuitem');
        a.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${svg}</svg><span>${label}</span>`;
        a.addEventListener('click', () => {
            const w = document.getElementById('studioUserMenuWrap');
            const m = document.getElementById('studioUserDropdown');
            if (w) w.classList.remove('is-open');
            if (m) m.hidden = true;
        });
        ddLinks.appendChild(a);
    });

    const portalUrl = user && user.portalUrl ? user.portalUrl : '';
    if (portalUrl) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'studio-user-dd-item';
        btn.setAttribute('role', 'menuitem');
        btn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.1 1"/><path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.1-1"/></svg><span>Copy unique portal link</span>';
        btn.addEventListener('click', async () => {
            try {
                await navigator.clipboard.writeText(window.location.origin + portalUrl);
                if (typeof showToast === 'function') showToast('Your unique portal link was copied.', 'success');
            } catch { /* ignore */ }
            const w = document.getElementById('studioUserMenuWrap');
            const m = document.getElementById('studioUserDropdown');
            if (w) w.classList.remove('is-open');
            if (m) m.hidden = true;
        });
        ddLinks.appendChild(btn);
    }
}

function bindStudioGlobalSearch() {
    const input = document.getElementById('studioGlobalSearch');
    const results = document.getElementById('studioSearchResults');
    if (!input || !results || input.dataset.bound === '1') return;
    input.dataset.bound = '1';
    const here = pageFileName(window.location.href);
    const onAdmin = here === 'admin.html';
    const items = onAdmin
        ? [
            ['Overview', 'Platform metrics, attention items, and growth', 'admin#overview'],
            ['Institutions', 'Provision, edit, suspend, or open institutions', 'admin#institutions'],
            ['Users & Testing Accounts', 'Create standard or timed testing accounts', 'admin#users'],
            ['Plans & Subscriptions', 'Edit plans, pricing, and billing records', 'admin#billing'],
            ['Announcements & Push', 'Publish banners and push notifications', 'admin#announcements'],
            ['Email & SMTP Settings', 'Platform sending email, SMTP, and contact routing', 'admin#settings/email'],
            ['Payment Methods', 'Paystack, Stripe, Mobile Money, and Bank Transfer', 'admin#settings/payments'],
            ['Support & Public Inquiries', 'Contact Us messages and support chat', 'admin#support'],
            ['Security & Login Activity', 'Google sign-in, 2FA policy, and login history', 'admin#signin'],
            ['Audit Log', 'Platform-wide audit history', 'admin#audit']
        ]
        : [
            ['Dashboard', 'Overview, recent campaigns, and workspace health', 'dashboard'],
            ['Know', 'Contacts, profiles, timelines, health scores, and segments', 'know'],
            ['Reach', 'WhatsApp, SMS, voice, email inbox, and journeys', 'reach'],
            ['Listen', 'Surveys, satisfaction rate, feedback, and tasks', 'listen'],
            ['Get Paid', 'Revenue, Mobile Money, cards, and payment links', 'revenue'],
            ['Grow', 'Recommended actions, segments, and growth insights', 'grow'],
            ['Compose Campaign', 'Write and send email campaigns or letters', 'compose'],
            ['Directory & Contacts', 'Import and manage contacts and segments', 'people'],
            ['Templates', 'Manage reusable email templates', 'templates'],
            ['Reports & Insights', 'Delivery, open, click, and reply metrics', 'insights'],
            ['Team & Access', 'Invite teammates and assign roles', 'team'],
            ['Billing & Plans', 'View plan allowance and upgrade subscription', 'billing'],
            ['Settings & SMTP', 'Configure sender email, SMTP, security, and profile', 'settings']
        ];

    const render = (q) => {
        const needle = String(q || '').trim().toLowerCase();
        const matches = needle
            ? items.filter(([t, d]) => t.toLowerCase().includes(needle) || d.toLowerCase().includes(needle))
            : items.slice(0, 7);
        results.innerHTML = '';
        if (!matches.length) {
            results.innerHTML = '<div class="studio-search-empty">No matching destinations.</div>';
        } else {
            matches.slice(0, 8).forEach(([title, desc, href]) => {
                const a = document.createElement('a');
                a.href = href;
                a.className = 'studio-search-item';
                a.innerHTML = `<strong>${title}</strong><span>${desc}</span>`;
                a.addEventListener('click', () => { results.hidden = true; input.value = ''; });
                results.appendChild(a);
            });
        }
        results.hidden = false;
    };

    input.addEventListener('focus', () => render(input.value));
    input.addEventListener('input', () => render(input.value));
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.studio-search-box')) results.hidden = true;
    });
    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            input.focus();
            input.select();
            render(input.value);
        } else if (e.key === 'Escape' && !results.hidden) {
            results.hidden = true;
            input.blur();
        }
    });
}

function ensureSidebarCollapse() {
    const header = document.querySelector('.app-header');
    if (!header || document.getElementById('sidebarCollapse')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'sidebarCollapse';
    button.className = 'sidebar-collapse';
    button.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"></path></svg>';
    const brand = header.querySelector('.header-brand');
    if (brand) brand.insertAdjacentElement('afterend', button);
    else header.prepend(button);
    let stored = false;
    try {
        stored = localStorage.getItem('tha_sidebar_collapsed') === '1';
    } catch (e) { stored = false; }
    const apply = (collapsed) => {
        document.body.classList.toggle('sidebar-collapsed', collapsed);
        document.documentElement.classList.toggle('pre-collapsed', collapsed);
        const label = collapsed ? 'Expand menu' : 'Collapse menu';
        button.setAttribute('aria-label', label);
        button.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
        button.dataset.tip = label;
    };
    apply(stored);
    button.addEventListener('click', () => {
        const collapsed = !document.body.classList.contains('sidebar-collapsed');
        document.body.classList.add('sidebar-animating');
        apply(collapsed);
        hideSidebarTip();
        try { localStorage.setItem('tha_sidebar_collapsed', collapsed ? '1' : '0'); } catch (e) { /* ignore */ }
        window.setTimeout(() => document.body.classList.remove('sidebar-animating'), 420);
    });
    bindSidebarTips();
}

let sidebarTip = null;

function hideSidebarTip() {
    if (sidebarTip) sidebarTip.classList.remove('is-on');
}

/** In the icon-only sidebar, a label floats beside whichever item is hovered or focused. */
function bindSidebarTips() {
    const header = document.querySelector('.app-header');
    if (!header || header.dataset.tips === '1') return;
    header.dataset.tips = '1';
    const show = (target) => {
        if (!document.body.classList.contains('sidebar-collapsed') || window.innerWidth <= 960) return;
        const item = target.closest('.nav-link, .nav-logout, .sidebar-collapse, .header-brand');
        if (!item || !header.contains(item)) return;
        const label = item.dataset.tip
            || (item.querySelector('span:not(.nav-ico)') || {}).textContent
            || item.getAttribute('aria-label')
            || '';
        if (!label.trim()) return;
        if (!sidebarTip) {
            sidebarTip = document.createElement('div');
            sidebarTip.className = 'nav-tip';
            sidebarTip.setAttribute('role', 'tooltip');
            document.body.appendChild(sidebarTip);
        }
        sidebarTip.textContent = label.trim();
        const box = item.getBoundingClientRect();
        const rtl = document.documentElement.dir === 'rtl';
        sidebarTip.style.top = `${Math.round(box.top + box.height / 2)}px`;
        sidebarTip.style.left = rtl ? 'auto' : `${Math.round(box.right + 12)}px`;
        sidebarTip.style.right = rtl ? `${Math.round(window.innerWidth - box.left + 12)}px` : 'auto';
        sidebarTip.classList.add('is-on');
    };
    header.addEventListener('pointerover', (event) => show(event.target));
    header.addEventListener('focusin', (event) => show(event.target));
    header.addEventListener('pointerleave', hideSidebarTip);
    header.addEventListener('focusout', hideSidebarTip);
    header.addEventListener('scroll', hideSidebarTip, true);
}

function platformAwayFromHome() {
    if (typeof studioPlatformViewingInstitution === 'function' && studioPlatformViewingInstitution()) return true;
    const workspace = typeof readStudioWorkspace === 'function' ? readStudioWorkspace('platform') : null;
    if (!workspace || workspace.role !== 'platform' || !workspace.organization) return false;
    return Number(workspace.organization.id) !== Number(workspace.homeOrganizationId || 1);
}

function navLinkOn(id, href, activeAttr) {
    const here = pageFileName(window.location.href);
    const hash = (window.location.hash || '').replace(/^#/, '').toLowerCase();
    if (href && href.indexOf('#') !== -1) {
        try {
            const url = new URL(href, window.location.href);
            if (pageFileName(url.href) !== here) return false;
            const want = url.hash.replace(/^#/, '').toLowerCase();
            if (want === 'overview') return hash === '' || hash === 'overview';
            if (want === 'settings') return hash === 'settings' || hash.indexOf('settings/') === 0;
            return hash === want;
        } catch {
            return false;
        }
    }
    if (id === 'settings' && here === 'settings.html' && (hash === 'relay' || hash === 'tracking')) return false;
    return id === activeAttr;
}

function syncNavActive() {
    const nav = document.querySelector('[data-app-nav]');
    if (nav) {
        const activeAttr = nav.getAttribute('data-app-nav') || '';
        nav.querySelectorAll('a.nav-link[data-nav-id]').forEach((link) => {
            const on = navLinkOn(link.dataset.navId, link.getAttribute('href') || '', activeAttr);
            link.classList.toggle('active', on);
            if (on) link.setAttribute('aria-current', 'page');
            else link.removeAttribute('aria-current');
        });
    }
}

function appendNavLink(parent, item, activeAttr) {
    const link = document.createElement('a');
    link.href = item.href;
    link.dataset.navId = item.id;
    const on = navLinkOn(item.id, item.href, activeAttr);
    link.className = `nav-link${on ? ' active' : ''}`;
    if (on) link.setAttribute('aria-current', 'page');
    appendSidebarIcon(link, item.icon || item.id);
    const text = document.createElement('span');
    const fallback = item.label || item.key;
    const translated = typeof t === 'function' ? t(item.key) : fallback;
    text.textContent = translated && translated !== item.key ? translated : fallback;
    link.appendChild(text);
    link.addEventListener('click', () => {
        const host = link.closest('[data-app-nav]');
        if (host) {
            try { sessionStorage.setItem(NAV_SCROLL_KEY, String(host.scrollTop)); } catch (e) { /* ignore */ }
        }
        closeStudioSidebar();
    });
    parent.appendChild(link);
    return link;
}

function restoreNavScroll(nav) {
    let saved = 0;
    try { saved = Number(sessionStorage.getItem(NAV_SCROLL_KEY)) || 0; } catch (e) { /* ignore */ }
    const apply = () => {
        const max = Math.max(0, nav.scrollHeight - nav.clientHeight);
        nav.scrollTop = Math.min(Math.max(0, saved), max);
        const active = nav.querySelector('.nav-link.active');
        if (!active) return;
        const navTop = nav.getBoundingClientRect().top;
        const navBottom = navTop + nav.clientHeight;
        const box = active.getBoundingClientRect();
        if (box.top >= navTop && box.bottom <= navBottom) return;
        nav.scrollTop += box.top - navTop - (nav.clientHeight - box.height) / 2;
        try { sessionStorage.setItem(NAV_SCROLL_KEY, String(nav.scrollTop)); } catch (e) { /* ignore */ }
    };
    requestAnimationFrame(apply);
    window.addEventListener('load', apply, { once: true });
}

function mountAppNav() {
    const nav = document.querySelector('[data-app-nav]');
    if (!nav) return;
    ensureSidebarChrome();
    let savedNavScroll = 0;
    try { savedNavScroll = Number(sessionStorage.getItem(NAV_SCROLL_KEY)) || 0; } catch (e) { /* ignore */ }

    const active = nav.getAttribute('data-app-nav');
    const onAdminConsole = active === 'admin'
        || (typeof isStudioAdminPage === 'function' && isStudioAdminPage())
        || /admin\.html$/i.test(pageFileName(window.location.href));
    // Always read the platform blob on the admin console so a parallel subscriber
    // session cannot rewrite the sidebar into the institution workspace.
    const workspace = typeof readStudioWorkspace === 'function'
        ? readStudioWorkspace(onAdminConsole ? 'platform' : undefined)
        : null;
    const platform = Boolean(workspace && workspace.role === 'platform')
        || (onAdminConsole && typeof hasStudioScopeSession === 'function' && hasStudioScopeSession('platform'));
    const viewingAs = platformAwayFromHome();
    const member = !onAdminConsole && typeof isStudioMember === 'function' && isStudioMember();
    document.body.classList.toggle('is-member', member);
    document.body.classList.toggle('is-admin-console', onAdminConsole && platform && !viewingAs);
    const workspaceGroups = [
        {
            labelKey: 'nav.group.home',
            label: 'Home',
            items: [
                { id: 'dashboard', href: 'dashboard', key: 'nav.dashboard', label: 'Dashboard' },
                { id: 'notifications', href: 'notifications', icon: 'notifications', key: 'nav.notifications', label: 'Notifications' },
                { id: 'insights', href: 'insights', key: 'nav.insights', label: 'Reports' }
            ]
        },
        {
            labelKey: 'nav.group.directory',
            label: 'Directory',
            items: [
                { id: 'people', href: 'people', key: 'nav.people', label: 'Directory' },
                { id: 'departments', href: 'departments', icon: 'departments', key: 'nav.departments', label: 'Branches & Units' },
                { id: 'events', href: 'events', key: 'nav.audience', label: 'Audiences' }
            ]
        },
        {
            labelKey: 'nav.group.nkabom',
            label: 'Nkabom',
            items: [
                { id: 'know', href: 'know', key: 'nav.know', label: 'Know' },
                { id: 'reach', href: 'reach', key: 'nav.reach', label: 'Reach' },
                { id: 'listen', href: 'listen', key: 'nav.listen', label: 'Listen' },
                { id: 'revenue', href: 'revenue', key: 'nav.revenue', label: 'Get paid' },
                { id: 'grow', href: 'grow', key: 'nav.grow', label: 'Grow' }
            ]
        },
        {
            labelKey: 'nav.group.operate',
            label: 'Operate',
            items: [
                { id: 'programs', href: 'programs', key: 'nav.programs', label: 'Programs' },
                { id: 'automate', href: 'automate', key: 'nav.automate', label: 'Automate' },
                { id: 'channels', href: 'channels', key: 'nav.channels', label: 'Channels' },
                { id: 'members', href: 'members', key: 'nav.members', label: 'Members' },
                { id: 'field', href: 'field', key: 'nav.field', label: 'Field' },
                { id: 'records', href: 'records', key: 'nav.records', label: 'Records' },
                { id: 'signals', href: 'signals', key: 'nav.signals', label: 'Signals' },
                { id: 'connect', href: 'connect', key: 'nav.connect', label: 'Connect' }
            ]
        },
        {
            labelKey: 'nav.group.mail',
            label: 'Mail',
            items: [
                { id: 'campaign', href: 'compose', key: 'nav.campaign', label: 'Compose' },
                { id: 'templates', href: 'templates', key: 'nav.templates', label: 'Templates' },
                { id: 'history', href: 'history', key: 'nav.history', label: 'Sends' },
                { id: 'responses', href: 'responses', key: 'nav.responses', label: 'Inbox' }
            ]
        },
        {
            labelKey: 'nav.group.workspace',
            label: 'Workspace',
            items: [
                { id: 'team', href: 'team', icon: 'team', key: 'nav.team', label: 'Team' },
                { id: 'billing', href: 'billing', icon: 'revenue', key: 'nav.billing', label: 'Billing & plans' },
                { id: 'mail-setup', href: 'settings#sender', icon: 'server', key: 'nav.mailSetup', label: 'Email & SMTP' },
                { id: 'domains-setup', href: 'settings#domains', icon: 'channels', key: 'nav.domains', label: 'Domains' },
                { id: 'recovery', href: 'recovery', icon: 'recovery', key: 'nav.recovery', label: 'Recovery' },
                { id: 'help', href: 'help', icon: 'help', key: 'nav.help', label: 'Help & support' }
            ]
        }
    ];
    const platformGroups = [
        {
            labelKey: 'nav.group.platform',
            label: 'Platform',
            items: [
                { id: 'overview', href: 'admin#overview', icon: 'dashboard', key: 'nav.admin.overview', label: 'Overview' },
                { id: 'activity', href: 'admin#activity', icon: 'grow', key: 'nav.admin.activity', label: 'Activity' },
                { id: 'notifications', href: 'admin#notifications', icon: 'notifications', key: 'nav.notifications', label: 'Notifications' },
                { id: 'institutions', href: 'admin#institutions', icon: 'institutions', key: 'nav.institutions', label: 'Organizations' },
                { id: 'billing-records', href: 'admin#billing', icon: 'insights', key: 'nav.admin.plans', label: 'Plans & billing' },
                { id: 'users', href: 'admin#users', icon: 'team', key: 'nav.admin.users', label: 'Platform users' },
                { id: 'support', href: 'admin#support', icon: 'responses', key: 'nav.admin.support', label: 'Support & Contact' }
            ]
        },
        {
            labelKey: 'nav.group.config',
            label: 'Configuration',
            items: [
                { id: 'plat-email', href: 'admin#settings/email', icon: 'campaign', key: 'nav.admin.email', label: 'Email & SMTP' },
                { id: 'plat-payments', href: 'admin#settings/payments', icon: 'revenue', key: 'nav.admin.payments', label: 'Payment methods' },
                { id: 'infrastructure', href: 'admin#infrastructure', icon: 'server', key: 'nav.admin.infra', label: 'Domains & health' },
                { id: 'monitoring', href: 'admin#monitoring', icon: 'tracking', key: 'nav.admin.monitor', label: 'Email monitoring' }
            ]
        },
        {
            labelKey: 'nav.group.system',
            label: 'System',
            items: [
                { id: 'announcements', href: 'admin#announcements', icon: 'campaign', key: 'nav.admin.notice', label: 'Announcements' },
                { id: 'analytics', href: 'admin#analytics', icon: 'insights', key: 'nav.admin.analytics', label: 'Analytics' },
                { id: 'audit', href: 'admin#audit', icon: 'history', key: 'nav.admin.audit', label: 'Audit log' },
                { id: 'signin', href: 'admin#signin', icon: 'signin', key: 'nav.admin.signin', label: 'Security' },
                { id: 'plat-settings', href: 'admin#settings', icon: 'settings', key: 'nav.admin.settings', label: 'Platform settings' }
            ]
        }
    ];
    const groups = member
        ? [
            {
                labelKey: 'nav.group.workspace',
                label: 'My workspace',
                items: [
                    { id: 'notifications', href: 'notifications', icon: 'notifications', key: 'nav.notifications', label: 'Notifications' },
                    { id: 'responses', href: 'responses', key: 'nav.responses', label: 'Inbox' },
                    { id: 'campaign', href: 'compose', key: 'nav.campaign', label: 'Compose' },
                    { id: 'people', href: 'people', key: 'nav.people', label: 'Directory' },
                    { id: 'know', href: 'know', key: 'nav.know', label: 'Know' },
                    { id: 'grow', href: 'grow', key: 'nav.grow', label: 'Grow' },
                    { id: 'programs', href: 'programs', key: 'nav.programs', label: 'Programs' },
                    { id: 'channels', href: 'channels', key: 'nav.channels', label: 'Channels' },
                    { id: 'field', href: 'field', key: 'nav.field', label: 'Field' }
                ]
            }
        ]
        : (platform
            ? platformGroups.concat(viewingAs ? workspaceGroups : [])
            : workspaceGroups);

    nav.innerHTML = '';
    const scroll = document.createElement('div');
    scroll.className = 'nav-scroll';
    const seenHrefs = new Set();

    groups.forEach((group) => {
        const uniqueItems = (group.items || []).filter((item) => {
            const key = String(item.href || item.id || '').toLowerCase();
            if (!key || seenHrefs.has(key)) return false;
            seenHrefs.add(key);
            return true;
        });
        if (!uniqueItems.length) return;
        const label = document.createElement('p');
        label.className = 'nav-label';
        const groupLabel = typeof t === 'function' && group.labelKey ? t(group.labelKey) : '';
        label.textContent = groupLabel && groupLabel !== group.labelKey ? groupLabel : group.label;
        scroll.appendChild(label);
        const mainGroup = document.createElement('div');
        mainGroup.className = 'nav-group nav-group-main';
        mainGroup.setAttribute('role', 'group');
        mainGroup.setAttribute('aria-label', group.label);
        uniqueItems.forEach((item) => appendNavLink(mainGroup, item, active));
        scroll.appendChild(mainGroup);
    });
    nav.appendChild(scroll);

    const accountLabel = document.createElement('p');
    accountLabel.className = 'nav-label';
    accountLabel.textContent = typeof t === 'function' ? t('nav.group.account') : 'Account';
    nav.appendChild(accountLabel);
    const accountGroup = document.createElement('div');
    accountGroup.className = 'nav-group nav-group-account';
    accountGroup.setAttribute('role', 'group');
    accountGroup.setAttribute('aria-label', accountLabel.textContent);

    if (!platform || viewingAs) {
        if (member && !seenHrefs.has('help')) {
            seenHrefs.add('help');
            appendNavLink(accountGroup, { id: 'help', href: 'help', key: 'nav.help', label: 'Help' }, active);
        }
        if (!seenHrefs.has('settings')) {
            seenHrefs.add('settings');
            appendNavLink(accountGroup, { id: 'settings', href: 'settings', key: 'nav.settings', label: 'Settings' }, active);
        }
    }

    const logout = document.createElement('button');
    logout.type = 'button';
    logout.className = 'nav-link nav-logout';
    const signOutLabel = typeof t === 'function' ? t('nav.signout') : 'Sign out';
    logout.setAttribute('aria-label', signOutLabel);
    appendSidebarIcon(logout, 'signout');
    const logoutLabel = document.createElement('span');
    logoutLabel.textContent = signOutLabel;
    logout.appendChild(logoutLabel);
    logout.addEventListener('click', () => {
        const scope = onAdminConsole || (platform && !viewingAs)
            ? 'platform'
            : (typeof studioActiveScope === 'function' ? studioActiveScope() : 'workspace');
        const wasPlatform = scope === 'platform';
        showAppLoader('Signing out…', { navigating: true });
        if (typeof logoutStudio === 'function') logoutStudio(scope);
        window.setTimeout(() => window.location.replace(wasPlatform ? 'admin-login' : 'login'), 80);
    });
    accountGroup.appendChild(logout);

    document.querySelectorAll('.locale-switch, .studio-locale').forEach((node) => node.remove());
    mountStudioTopbarLang();

    nav.appendChild(accountGroup);
    if (!nav.dataset.scrollMemory) {
        nav.dataset.scrollMemory = '1';
        nav.addEventListener('scroll', () => {
            try { sessionStorage.setItem(NAV_SCROLL_KEY, String(nav.scrollTop)); } catch (e) { /* ignore */ }
        }, { passive: true });
    }
    try { sessionStorage.setItem(NAV_SCROLL_KEY, String(savedNavScroll)); } catch (e) { /* ignore */ }
    restoreNavScroll(nav);
    paintWorkspaceChip();
    paintViewingAsBanner();
    paintStudioNotice();
}

const NOTICE_DISMISS_KEY = 'tha_notice_dismissed';

function paintPlatformMaintenance(platform) {
    const existing = document.getElementById('studioMaintenanceBanner');
    const isAdmin = pageFileName(window.location.href) === 'admin.html';
    const on = Boolean(platform && (platform.maintenanceMode || platform.platformStatus === 'maintenance'));
    const degraded = Boolean(platform && !on && platform.platformStatus === 'degraded');
    if (!on && !degraded) {
        if (existing) existing.remove();
        return;
    }
    const stage = document.querySelector('.studio-stage-body') || document.querySelector('.app-container');
    if (!stage) return;
    const msg = on
        ? (isAdmin
            ? 'Maintenance mode is ON — outgoing institution sends are paused and users see a maintenance notice.'
            : 'Scheduled platform maintenance is active. Outgoing campaign sends are temporarily paused and will resume shortly.')
        : (isAdmin
            ? 'Platform status is set to Degraded.'
            : 'Some platform services are currently experiencing degraded performance.');
    if (existing) {
        existing.className = `studio-notice is-warn`;
        const p = existing.querySelector('p');
        if (p) p.innerHTML = `<strong>${on ? 'Maintenance mode: ' : 'Platform status: '}</strong>${msg}`;
        return;
    }
    const banner = document.createElement('div');
    banner.id = 'studioMaintenanceBanner';
    banner.className = 'studio-notice is-warn';
    banner.setAttribute('role', 'status');
    const p = document.createElement('p');
    const strong = document.createElement('strong');
    strong.textContent = on ? 'Maintenance mode: ' : 'Platform status: ';
    p.append(strong, document.createTextNode(msg));
    banner.appendChild(p);
    stage.prepend(banner);
}

function applyStudioPlatformMeta(platformOverride) {
    const ws = typeof readStudioWorkspace === 'function' ? readStudioWorkspace() : null;
    const plat = platformOverride || (ws && ws.platform);
    if (!plat) return;
    if (plat.currency) window.__STUDIO_CURRENCY = String(plat.currency).toUpperCase();
    if (plat.name) {
        window.__STUDIO_PLATFORM_NAME = String(plat.name);
        document.querySelectorAll('.studio-sidebar-brand strong, .public-brand span, [data-public-brand]').forEach((el) => {
            el.textContent = plat.name;
        });
    }
    if (plat.faviconUrl) {
        let fav = document.querySelector('link[rel="icon"]');
        if (!fav) {
            fav = document.createElement('link');
            fav.rel = 'icon';
            document.head.appendChild(fav);
        }
        fav.href = plat.faviconUrl;
    }
    paintPlatformMaintenance(plat);
}

function paintStudioNotice(noticeOverride) {
    applyStudioPlatformMeta();
    if (studioAccessBlocked || pageFileName(window.location.href) === 'admin.html') return;
    const workspace = typeof readStudioWorkspace === 'function' ? readStudioWorkspace() : null;
    const notice = noticeOverride || (workspace && workspace.notice);
    const existing = document.getElementById('studioNotice');
    if (!notice || !notice.message) {
        if (existing) existing.remove();
        return;
    }
    try {
        if (localStorage.getItem(NOTICE_DISMISS_KEY) === String(notice.id)) {
            if (existing) existing.remove();
            return;
        }
    } catch {
        /* ignore */
    }
    if (existing && existing.dataset.noticeId === String(notice.id)) return;
    if (existing) existing.remove();
    const stage = document.querySelector('.studio-stage-body') || document.querySelector('.app-container');
    if (!stage) return;
    const banner = document.createElement('div');
    banner.id = 'studioNotice';
    banner.dataset.noticeId = String(notice.id || '');
    banner.className = `studio-notice is-${notice.tone || 'info'}`;
    banner.setAttribute('role', 'status');
    const text = document.createElement('p');
    const label = document.createElement('strong');
    label.textContent = notice.title ? `${notice.title}: ` : 'From Campaign Studio: ';
    text.append(label, document.createTextNode(notice.message));
    const close = document.createElement('button');
    close.type = 'button';
    close.setAttribute('aria-label', 'Dismiss announcement');
    close.textContent = '×';
    close.addEventListener('click', () => {
        try {
            localStorage.setItem(NOTICE_DISMISS_KEY, String(notice.id));
        } catch {
            /* ignore */
        }
        banner.remove();
    });
    banner.append(text, close);
    stage.prepend(banner);
}

function paintViewingAsBanner() {
    const stale = document.getElementById('viewingAsBanner');
    if (stale) stale.remove();
    const workspace = typeof readStudioWorkspace === 'function'
        ? readStudioWorkspace(typeof studioPlatformViewingInstitution === 'function' && studioPlatformViewingInstitution() ? 'platform' : undefined)
        : null;
    if (!workspace || workspace.role !== 'platform' || !workspace.organization) return;
    const home = Number(workspace.homeOrganizationId || 1);
    if (Number(workspace.organization.id) === home) return;
    const stage = document.querySelector('.studio-stage-body') || document.querySelector('.app-container');
    if (!stage) return;
    const banner = document.createElement('div');
    banner.id = 'viewingAsBanner';
    banner.className = 'viewing-as-banner';
    banner.setAttribute('role', 'status');
    const text = document.createElement('p');
    const strong = document.createElement('strong');
    strong.textContent = workspace.organization.name;
    text.append('You are viewing ', strong, ' as the platform admin. Changes you make here apply to this institution and are logged.');
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'btn-primary btn-small';
    back.textContent = 'Return to platform';
    back.addEventListener('click', async () => {
        back.disabled = true;
        const isTabAssist = typeof studioTabViewToken === 'function' && Boolean(studioTabViewToken());
        const payload = typeof postLibrary === 'function' ? await postLibrary({ kind: 'orgs', action: 'exit' }, { announce: true }) : null;
        if (typeof studioSetViewingAs === 'function') studioSetViewingAs(false);
        if (!isTabAssist && payload && typeof rememberStudioWorkspace === 'function') {
            rememberStudioWorkspace({ organization: payload.organization, viewingAs: false }, 'platform');
        }
        if (isTabAssist && window.opener && !window.opener.closed) {
            try { window.opener.focus(); } catch { /* ignore */ }
            window.close();
        }
        showAppLoader('Returning to the platform…', { navigating: true });
        window.location.href = 'admin#overview';
    });
    banner.append(text, back);
    stage.prepend(banner);
}

function paintWorkspaceChip() {
    const brand = document.querySelector('.app-header .header-brand');
    if (!brand) return;
    const stale = document.getElementById('workspaceChip');
    if (stale) stale.remove();

    const workspace = typeof readStudioWorkspace === 'function' ? readStudioWorkspace() : null;
    const platform = workspace && workspace.role === 'platform';
    const org = workspace && workspace.organization;
    const name = org && org.name ? org.name : (platform ? 'Platform' : 'Campaign Studio');
    const plan = org && org.plan ? (org.plan === 'unassigned' ? 'No plan yet' : org.plan) : '';

    let title = brand.querySelector('h1');
    let detailEl = brand.querySelector('.sidebar-detail');
    if (!detailEl) {
        const identity = document.createElement('div');
        identity.className = 'sidebar-identity';
        detailEl = document.createElement('p');
        detailEl.className = 'sidebar-detail';
        if (title) {
            title.replaceWith(identity);
            identity.append(title, detailEl);
        } else {
            title = document.createElement('h1');
            identity.append(title, detailEl);
            brand.appendChild(identity);
        }
    }
    title = brand.querySelector('h1');
    if (title) title.textContent = name;
    const roleName = typeof t === 'function'
        ? t(platform ? 'role.platform' : 'role.institution')
        : (platform ? 'Platform admin' : 'Institution');
    detailEl.textContent = platform ? roleName : (plan ? plan.charAt(0).toUpperCase() + plan.slice(1) : roleName);
    brand.dataset.tip = name;
    paintBrandMark(brand, workspace, name);

    const userName = document.getElementById('studioUserName');
    const userMeta = document.getElementById('studioUserMeta');
    const pageTitle = document.getElementById('studioPageTitle');
    const email = workspace && workspace.email ? workspace.email : '';
    const user = workspace && workspace.user ? workspace.user : {};
    if (userName) userName.textContent = user.name || email || name;
    const avatarEl = document.getElementById('studioUserAvatar');
    if (avatarEl) {
        const displayName = user.name || email || name || 'U';
        const parts = String(displayName).trim().split(/\s+/).filter(Boolean);
        const initials = parts.length >= 2 ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase() : String(displayName).slice(0, 2).toUpperCase();
        const src = typeof studioAvatarFor === 'function'
            ? studioAvatarFor(email || displayName, user.avatarUrl, user.name || displayName)
            : (user.avatarUrl || '');
        if (src) {
            avatarEl.innerHTML = '';
            const img = document.createElement('img');
            img.src = src;
            img.alt = displayName;
            img.onerror = () => { avatarEl.textContent = initials; };
            avatarEl.appendChild(img);
        } else {
            avatarEl.textContent = initials;
        }
        const metaText = (userMeta && userMeta.textContent) || roleName || '';
        populateStudioUserDropdown(workspace, user, displayName, email || user.email || '', metaText, src, initials);
    }
    const member = typeof isStudioMember === 'function' && isStudioMember();
    if (userMeta) {
        const roleKey = {
            owner: 'role.owner',
            admin: 'role.admin',
            platform: 'role.platform',
            member: 'role.member',
            user: 'role.member',
            standard: 'role.member',
            employee: 'role.member'
        }[workspace && workspace.role] || '';
        userMeta.textContent = roleKey && typeof t === 'function'
            ? t(roleKey)
            : (STUDIO_ROLE_NAMES[workspace && workspace.role] || (member ? 'Member' : 'Institution manager'));
    }
    paintTopbarAvatar(user.avatarUrl || '', user.name || email || name);
    const active = document.querySelector('.nav-link.active span:not(.nav-ico)');
    const pageName = window.__adminPageTitle || studioPageName(active);
    if (pageTitle) pageTitle.textContent = pageName;
    if (pageName && name) document.title = `${pageName} · ${name}`;
}

const STUDIO_PAGE_NAMES = {
    dashboard: ['nav.dashboard', 'Dashboard'],
    notifications: ['nav.notifications', 'Notifications'],
    insights: ['nav.insights', 'Reports'],
    people: ['nav.people', 'Directory'],
    departments: ['nav.departments', 'Branches & Units'],
    events: ['nav.audience', 'Audiences'],
    campaign: ['nav.campaign', 'Compose'],
    templates: ['nav.templates', 'Templates'],
    history: ['nav.history', 'Sends'],
    responses: ['nav.responses', 'Inbox'],
    team: ['nav.team', 'Team'],
    billing: ['nav.billing', 'Billing'],
    recovery: ['nav.recovery', 'Recovery'],
    help: ['nav.help', 'Help'],
    settings: ['nav.settings', 'Settings'],
    admin: ['nav.admin.overview', 'Overview'],
    know: ['nav.know', 'Know'],
    reach: ['nav.reach', 'Reach'],
    listen: ['nav.listen', 'Listen'],
    revenue: ['nav.revenue', 'Get paid'],
    grow: ['nav.grow', 'Grow'],
    programs: ['nav.programs', 'Programs'],
    automate: ['nav.automate', 'Automate'],
    channels: ['nav.channels', 'Channels'],
    members: ['nav.members', 'Members'],
    field: ['nav.field', 'Field'],
    records: ['nav.records', 'Records'],
    signals: ['nav.signals', 'Signals'],
    connect: ['nav.connect', 'Connect']
};

function studioPageName(active) {
    const file = (window.location.pathname || '').split('/').pop();
    if (file === 'checkout.html') return 'Checkout';
    if (active && active.textContent.trim()) return active.textContent.trim();
    const nav = document.querySelector('[data-app-nav]');
    const pair = STUDIO_PAGE_NAMES[nav ? nav.getAttribute('data-app-nav') : ''];
    if (!pair) return 'Dashboard';
    const translated = typeof t === 'function' ? t(pair[0]) : pair[1];
    return translated && translated !== pair[0] ? translated : pair[1];
}

function studioInitials(text) {
    const words = String(text || '').replace(/@.*/, '').trim().split(/[\s._-]+/).filter(Boolean);
    if (!words.length) return 'CS';
    return (words[0][0] + (words[1] ? words[1][0] : '')).toUpperCase();
}

/** The sidebar shows the institution's own logo, or its initials in its brand colour. */
function paintBrandMark(brand, workspace, name) {
    const holder = brand.querySelector('.logo');
    if (!holder) return;
    const logo = workspace && workspace.brand && workspace.brand.logoUrl ? workspace.brand.logoUrl : '';
    const color = workspace && workspace.brand && /^#[0-9a-f]{6}$/i.test(workspace.brand.brandColor || '') ? workspace.brand.brandColor : '';
    holder.classList.add('brand-mark');
    holder.classList.toggle('has-image', Boolean(logo));
    if (color) holder.style.setProperty('--brand-tone', color);
    else holder.style.removeProperty('--brand-tone');
    let img = holder.querySelector('img');
    let mono = holder.querySelector('.brand-mono');
    if (logo) {
        if (!img) {
            img = document.createElement('img');
            holder.prepend(img);
        }
        if (img.getAttribute('src') !== logo) img.setAttribute('src', logo);
        img.alt = '';
        if (mono) mono.remove();
    } else {
        if (img) img.remove();
        if (!mono) {
            mono = document.createElement('span');
            mono.className = 'brand-mono';
            mono.setAttribute('aria-hidden', 'true');
            holder.appendChild(mono);
        }
        mono.textContent = studioInitials(name);
    }
}

function paintTopbarAvatar() {
    const stale = document.getElementById('studioAvatar');
    if (stale) stale.remove();
}

function askRetentionChoice(label) {
    return new Promise((resolve) => {
        const existing = document.getElementById('retentionModal');
        if (existing) existing.remove();
        const safeLabel = String(label || 'this item').replace(/[&<>"]/g, (char) => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'
        }[char]));
        const modal = document.createElement('div');
        modal.id = 'retentionModal';
        modal.className = 'retention-modal';
        modal.innerHTML = `
            <div class="retention-card" role="dialog" aria-modal="true" aria-labelledby="retentionTitle">
                <p class="page-kicker">Keep or release</p>
                <h2 id="retentionTitle">What should happen to ${safeLabel}?</h2>
                <p>Archive hides it until you restore it. Delete keeps it in Trash for 30 days, then moves it into the Recovery Vault where it can still be brought back.</p>
                <div class="retention-actions">
                    <button type="button" class="btn-secondary" data-choice="cancel">Cancel</button>
                    <button type="button" class="btn-secondary" data-choice="archive">Archive</button>
                    <button type="button" class="btn-primary" data-choice="trash">Delete</button>
                </div>
            </div>`;
        document.body.appendChild(modal);
        modal.addEventListener('click', (event) => {
            const choice = event.target && event.target.dataset ? event.target.dataset.choice : '';
            if (!choice && event.target !== modal) return;
            modal.remove();
            resolve(choice && choice !== 'cancel' ? choice : null);
        });
    });
}

function selectedLabel(selectEl) {
    const option = selectEl.options[selectEl.selectedIndex];
    return option ? option.textContent : 'Select';
}

function enhanceSelect(selectEl) {
    if (!selectEl) return;

    let wrap = selectEl.closest('.pretty-select');
    if (!wrap) {
        wrap = document.createElement('div');
        wrap.className = 'pretty-select';
        selectEl.parentNode.insertBefore(wrap, selectEl);
        wrap.appendChild(selectEl);
        selectEl.classList.add('pretty-select-native');

        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'pretty-select-toggle';
        toggle.setAttribute('aria-haspopup', 'listbox');

        const menu = document.createElement('div');
        menu.className = 'pretty-select-menu';
        menu.setAttribute('role', 'listbox');

        wrap.append(toggle, menu);

        toggle.addEventListener('click', (e) => {
            e.preventDefault();
            document.querySelectorAll('.pretty-select.open').forEach((openWrap) => {
                if (openWrap !== wrap) openWrap.classList.remove('open');
            });
            wrap.classList.toggle('open');
        });

        document.addEventListener('click', (e) => {
            if (!wrap.contains(e.target)) wrap.classList.remove('open');
        });
    }

    const toggle = wrap.querySelector('.pretty-select-toggle');
    const menu = wrap.querySelector('.pretty-select-menu');
    menu.innerHTML = '';

    [...selectEl.options].forEach((option) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'pretty-select-option';
        item.textContent = option.textContent;
        item.dataset.value = option.value;
        if (option.selected) item.classList.add('is-selected');
        item.addEventListener('click', () => {
            selectEl.value = option.value;
            selectEl.dispatchEvent(new Event('change', { bubbles: true }));
            enhanceSelect(selectEl);
            wrap.classList.remove('open');
        });
        menu.appendChild(item);
    });

    toggle.innerHTML = `<span>${selectedLabel(selectEl)}</span><span class="pretty-caret"></span>`;
    toggle.disabled = selectEl.disabled;
    wrap.classList.toggle('is-disabled', selectEl.disabled);
}

function enhanceAllSelects(root = document) {
    root.querySelectorAll('select.modern-input').forEach((selectEl) => enhanceSelect(selectEl));
}

function dismissAppLoaderNow() {
    loaderNavigating = false;
    const loader = document.getElementById('app-loader');
    if (loader) loader.classList.add('is-hidden');
    document.body.classList.remove('is-app-loading');
    document.documentElement.classList.remove('is-nav-loading');
    try {
        sessionStorage.removeItem(LOADER_LABEL_KEY);
        sessionStorage.removeItem(LOADER_NAV_KEY);
    } catch {
        /* ignore */
    }
}

function initAppLoader() {
    window.addEventListener('pageshow', (event) => {
        if (event.persisted) dismissAppLoaderNow();
        hideNavProgress();
    });
    const loginish = document.body.classList.contains('login-page') || document.body.classList.contains('public-page');
    if ((studioSessionIsWarm() || document.documentElement.classList.contains('is-warm')) && !loginish) {
        dismissAppLoaderNow();
        document.body.classList.add('is-warm-load');
        markStudioSessionWarm();
        return;
    }
    const pendingLabel = (() => {
        try {
            return sessionStorage.getItem(LOADER_LABEL_KEY);
        } catch {
            return '';
        }
    })();
    const isNavLoad = (() => {
        try {
            return sessionStorage.getItem(LOADER_NAV_KEY) === '1';
        } catch {
            return false;
        }
    })();

    const existing = document.querySelector('#app-loader .app-loader-status')?.textContent?.trim();
    const fallback = document.body.classList.contains('login-page')
        ? 'Preparing sign in…'
        : 'Preparing workspace…';
    showAppLoader(pendingLabel || existing || fallback, { compact: isNavLoad });

    const startedAt = Date.now();
    const minMs = 0;
    const reveal = () => {
        dismissAppLoaderNow();
        markStudioSessionWarm();
    };
    const revealAfterLibrary = () => {
        const libraryReady = typeof whenSharedLibraryReady === 'function'
            ? whenSharedLibraryReady()
            : Promise.resolve();
        Promise.resolve(libraryReady).then(reveal, reveal);
    };

    if (document.readyState === 'complete') {
        revealAfterLibrary();
    } else {
        window.addEventListener('load', revealAfterLibrary, { once: true });
        window.setTimeout(revealAfterLibrary, 2000);
    }
}

function mountPublicNav() {
    const toggle = document.querySelector('.nav-toggle');
    const links = document.querySelector('.public-links');
    if (!toggle || !links) return;
    toggle.addEventListener('click', () => {
        const open = document.body.classList.toggle('nav-open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    links.addEventListener('click', (event) => {
        if (!event.target.closest('a')) return;
        document.body.classList.remove('nav-open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'Open menu');
    });
}

function ensureAppFooter() {
    if (document.body.classList.contains('public-page') || document.body.classList.contains('login-page') || document.body.classList.contains('register-page')) return;
    let footer = document.querySelector('.app-footer');
    const host = document.querySelector('.studio-stage-body') || document.querySelector('.app-container');
    if (!host) return;
    if (!footer) {
        footer = document.createElement('footer');
        footer.className = 'app-footer';
        host.appendChild(footer);
    } else if (footer.parentElement !== host) {
        host.appendChild(footer);
    }
    footer.innerHTML = '<p>Campaign Studio</p><nav><a href="./">About</a><a href="plans">Plans</a><a href="privacy">Privacy</a><a href="status">Status</a><a href="docs">API notes</a></nav>';
}

let notifyTimer = 0;

function noticeIsSupport(item) {
    if (!item) return false;
    if (String(item.kind || '') === 'support') return true;
    const href = String(item.href || '');
    return href.indexOf('#support') !== -1 || /support\.html/i.test(href);
}

function openStudioSupportPage() {
    const here = pageFileName(window.location.href);
    const workspace = typeof readStudioWorkspace === 'function' ? readStudioWorkspace() : null;
    const platformHome = Boolean(workspace && workspace.role === 'platform' && !platformAwayFromHome());
    if (platformHome) {
        if (here !== 'admin.html' || (window.location.hash || '').replace(/^#/, '').split('/')[0] !== 'support') {
            window.location.href = 'admin#support';
        }
        return;
    }
    if (here === 'help.html') {
        const section = document.getElementById('support');
        if (section && section.scrollIntoView) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (typeof window.openStudioSupportChat === 'function') window.openStudioSupportChat();
        return;
    }
    window.location.href = 'help#support';
}

function resolveNoticeHref(item) {
    const raw = String((item && item.href) || '').trim();
    if (!raw || /^javascript:/i.test(raw) || /^data:/i.test(raw)) return '';
    const workspace = typeof readStudioWorkspace === 'function' ? readStudioWorkspace() : null;
    const platformHome = Boolean(workspace && workspace.role === 'platform' && !platformAwayFromHome());
    if (platformHome && /^help(\.html)?#audit$/i.test(raw)) {
        return 'admin#audit';
    }
    if (platformHome && /^help(\.html)?#support$/i.test(raw)) {
        return 'admin#support';
    }
    if (platformHome && /^billing(\.html)?/i.test(raw)) {
        return 'admin#billing';
    }
    return typeof studioCleanPageUrl === 'function' ? studioCleanPageUrl(raw) : raw;
}

function closeNoticeModal() {
    const modal = document.getElementById('noticeModal');
    if (modal) modal.remove();
    document.body.classList.remove('has-notice-modal');
}

function showNoticeModal(item) {
    if (!item || noticeIsSupport(item)) return;
    closeNoticeModal();
    const modal = document.createElement('div');
    modal.id = 'noticeModal';
    modal.className = 'notice-modal';
    const backdrop = document.createElement('button');
    backdrop.type = 'button';
    backdrop.className = 'notice-modal-backdrop';
    backdrop.setAttribute('data-notice-modal-close', '1');
    backdrop.setAttribute('aria-label', 'Close notification');
    const card = document.createElement('section');
    card.className = 'notice-modal-card glass-card';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-labelledby', 'noticeModalTitle');
    const kicker = document.createElement('p');
    kicker.className = 'notice-kicker';
    const kind = { support: 'Support', access: 'Access', admin: 'Admin', billing: 'Billing', mail: 'Mail', plan: 'Plan', signup: 'Signup' }[item.kind] || 'Update';
    const when = typeof noticeWhen === 'function' ? noticeWhen(item.at) : '';
    kicker.textContent = when ? `${kind} · ${when}` : kind;
    const title = document.createElement('h2');
    title.id = 'noticeModalTitle';
    title.textContent = item.title || 'Update';
    const body = document.createElement('p');
    body.className = 'notice-modal-body';
    body.textContent = item.body || 'No further detail.';
    const actions = document.createElement('div');
    actions.className = 'notice-detail-actions';
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'btn-secondary';
    close.setAttribute('data-notice-modal-close', '1');
    close.textContent = 'Close';
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'btn-ghost';
    remove.setAttribute('data-notice-modal-delete', '1');
    remove.textContent = 'Delete';
    const safeHref = resolveNoticeHref(item);
    if (safeHref) {
        const open = document.createElement('a');
        open.className = 'btn-primary';
        open.href = safeHref;
        open.textContent = 'Open';
        open.addEventListener('click', () => { closeNoticeModal(); });
        actions.appendChild(open);
    }
    actions.append(close, remove);
    card.append(kicker, title, body, actions);
    modal.append(backdrop, card);
    modal.addEventListener('click', async (event) => {
        if (event.target.closest('[data-notice-modal-close]')) {
            closeNoticeModal();
            return;
        }
        if (!event.target.closest('[data-notice-modal-delete]')) return;
        if (!window.confirm(`Delete “${item.title || 'this notification'}”? This cannot be undone.`)) return;
        if (typeof postLibrary !== 'function') return;
        remove.disabled = true;
        const payload = await postLibrary({ kind: 'help', action: 'delete', item: { ids: [Number(item.id)], ...notificationScopeParams() } }, { announce: false });
        if (!payload) {
            remove.disabled = false;
            return;
        }
        closeNoticeModal();
        if (typeof refreshNotificationFeed === 'function') refreshNotificationFeed();
        if (typeof window.refreshNoticePage === 'function') window.refreshNoticePage();
    });
    document.body.appendChild(modal);
    document.body.classList.add('has-notice-modal');
    close.focus();
}

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && document.getElementById('noticeModal')) closeNoticeModal();
});

function notificationScopeParams() {
    const file = typeof pageFileName === 'function' ? pageFileName(window.location.href) : '';
    const workspace = typeof readStudioWorkspace === 'function' ? readStudioWorkspace() : null;
    if (workspace && workspace.role === 'platform' && file === 'admin.html') return { scope: 'platform' };
    return {};
}

function institutionNotifyEligible() {
    if (typeof isStudioLoggedIn === 'function' && !isStudioLoggedIn()) return false;
    const workspace = typeof readStudioWorkspace === 'function' ? readStudioWorkspace() : null;
    if (!workspace) return false;
    if (workspace.role === 'platform') {
        const file = typeof pageFileName === 'function' ? pageFileName(window.location.href) : '';
        if (file === 'admin.html') return true;
        return typeof platformAwayFromHome === 'function' && platformAwayFromHome();
    }
    return true;
}

function paintNotificationFeed(payload) {
    const root = document.getElementById('studioNotify');
    const list = document.getElementById('studioNotifyList');
    const dot = document.getElementById('studioNotifyDot');
    const btn = document.getElementById('studioNotifyBtn');
    if (!root || !list) return;
    root.hidden = !institutionNotifyEligible();
    if (root.hidden) return;
    const items = payload && Array.isArray(payload.notifications) ? payload.notifications : [];
    const unread = Number(payload && payload.unread) || 0;
    if (dot) {
        dot.hidden = unread < 1;
        dot.textContent = unread > 9 ? '9+' : String(unread);
    }
    if (btn) btn.setAttribute('aria-label', unread ? `${unread} unread notifications` : 'Notifications');
    list.innerHTML = '';
    if (!items.length) {
        const empty = document.createElement('p');
        empty.className = 'field-hint';
        empty.textContent = typeof t === 'function' ? t('notify.empty') : 'No notifications yet.';
        list.appendChild(empty);
    } else {
        items.slice(0, 12).forEach((item) => {
            const row = document.createElement('button');
            row.type = 'button';
            row.className = `studio-notify-item${item.readAt ? '' : ' is-unread'}`;
            const title = document.createElement('strong');
            title.textContent = item.title || 'Update';
            const body = document.createElement('span');
            body.textContent = item.body || '';
            row.append(title, body);
            row.addEventListener('click', async () => {
                if (!item.readAt && typeof postLibrary === 'function') {
                    await postLibrary({ kind: 'help', action: 'read', item: { id: item.id, ...notificationScopeParams() } }, { announce: false });
                    item.readAt = Date.now();
                }
                closeNotificationPanel();
                if (noticeIsSupport(item)) {
                    openStudioSupportPage();
                    return;
                }
                showNoticeModal(item);
                if (typeof refreshNotificationFeed === 'function') refreshNotificationFeed();
            });
            list.appendChild(row);
        });
    }
    const foot = root.querySelector('.studio-notify-foot');
    if (foot) foot.href = notificationScopeParams().scope === 'platform' ? 'admin#notifications' : 'notifications';
    if (payload && payload.notice) {
        paintStudioNotice(payload.notice);
    }
    const alerts = payload && Array.isArray(payload.alerts) ? payload.alerts : [];
    if (alerts.length && pageFileName(window.location.href) !== 'help.html') {
        paintAccessBanner(alerts[0]);
    }
}

function paintAccessBanner(alert) {
    if (!alert || document.getElementById('accessLiveBanner')) return;
    const stage = document.getElementById('studioStage');
    if (!stage) return;
    const banner = document.createElement('div');
    banner.id = 'accessLiveBanner';
    banner.className = 'dash-banner is-warn studio-access-banner';
    banner.setAttribute('role', 'status');
    const text = document.createElement('p');
    const strong = document.createElement('strong');
    strong.textContent = `${alert.title}. `;
    text.append(strong, document.createTextNode(alert.body || ''));
    const link = document.createElement('a');
    link.className = 'btn-secondary btn-small';
    link.href = alert.href || 'help#access';
    link.textContent = 'Review access';
    banner.append(text, link);
    stage.prepend(banner);
}

function closeNotificationPanel() {
    const panel = document.getElementById('studioNotifyPanel');
    const btn = document.getElementById('studioNotifyBtn');
    if (panel) panel.hidden = true;
    if (btn) btn.setAttribute('aria-expanded', 'false');
}

async function refreshNotificationFeed() {
    if (typeof studioFetchView !== 'function') return;
    const root = document.getElementById('studioNotify');
    if (!institutionNotifyEligible()) {
        if (root) root.hidden = true;
        return;
    }
    if (root) root.hidden = false;
    try {
        const payload = await studioFetchView('help_feed', notificationScopeParams());
        paintNotificationFeed(payload);
    } catch {
        /* Keep the bell visible even if the feed is briefly unavailable. */
        paintNotificationFeed({ notifications: [], unread: 0 });
    }
}

function mountNotificationCenter() {
    if (document.body.classList.contains('public-page') || document.body.classList.contains('login-page')) return;
    if (typeof isStudioLoggedIn !== 'function' || !isStudioLoggedIn()) return;
    const btn = document.getElementById('studioNotifyBtn');
    const panel = document.getElementById('studioNotifyPanel');
    const readAll = document.getElementById('studioNotifyRead');
    const root = document.getElementById('studioNotify');
    if (!btn || !panel) return;
    if (institutionNotifyEligible() && root) root.hidden = false;
    if (btn.dataset.bound === '1') {
        refreshNotificationFeed();
        return;
    }
    btn.dataset.bound = '1';
    btn.addEventListener('click', (event) => {
        event.stopPropagation();
        const open = panel.hidden;
        panel.hidden = !open;
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open) refreshNotificationFeed();
    });
    if (readAll) {
        readAll.addEventListener('click', async (event) => {
            event.stopPropagation();
            if (typeof postLibrary !== 'function') return;
            const payload = await postLibrary({ kind: 'help', action: 'read', item: { all: true, ...notificationScopeParams() } }, { announce: false });
            if (payload) paintNotificationFeed(payload);
        });
    }
    document.addEventListener('click', (event) => {
        const host = document.getElementById('studioNotify');
        if (!host || host.contains(event.target)) return;
        closeNotificationPanel();
    });
    refreshNotificationFeed();
    window.clearInterval(notifyTimer);
    notifyTimer = window.setInterval(refreshNotificationFeed, 45000);
}

function mountSupportChat() {
    if (document.body.classList.contains('public-page') || document.body.classList.contains('login-page')) return;
    if (pageFileName(window.location.href) === 'admin.html') return;
    if (typeof isStudioLoggedIn !== 'function' || !isStudioLoggedIn()) return;
    const workspace = typeof readStudioWorkspace === 'function' ? readStudioWorkspace() : null;
    if (!workspace) return;
    if (workspace.role === 'platform' && !platformAwayFromHome()) return;
    if (document.getElementById('supportChat')) return;

    const root = document.createElement('div');
    root.id = 'supportChat';
    root.className = 'support-chat';
    root.innerHTML = `
        <section class="support-chat-panel" id="supportPanel" hidden>
            <header class="support-chat-head">
                <div class="support-chat-brand">
                    <span class="support-chat-avatar" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 12.2a3.1 3.1 0 1 0-3.1-3.1 3.1 3.1 0 0 0 3.1 3.1z"></path><path d="M6.4 19a5.6 5.6 0 0 1 11.2 0"></path></svg>
                    </span>
                    <div class="support-chat-titles">
                        <strong id="supportTitle">Ask the platform team</strong>
                        <span class="support-chat-status"><i></i><span id="supportStatus">Replies in this chat</span></span>
                    </div>
                </div>
                <button type="button" class="support-chat-close" id="supportClose" aria-label="Close">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"></path></svg>
                </button>
            </header>
            <div class="support-chat-log" id="supportLog"></div>
            <form id="supportForm" class="support-chat-composer">
                <label class="sr-only" for="supportInput">Message</label>
                <textarea id="supportInput" rows="2" maxlength="2000" placeholder="Describe what you are trying to do…"></textarea>
                <button type="submit" class="support-chat-send" id="supportSend">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 11.5 19 5l-5.2 14-2.3-6.5L4.5 11.5z"></path></svg>
                    <span id="supportSendLabel">Send</span>
                </button>
            </form>
        </section>
        <div class="support-chat-dock">
            <span class="support-chat-hint" id="supportHint">Ask the platform team</span>
            <button type="button" class="support-chat-launch" id="supportLaunch" aria-expanded="false" aria-controls="supportPanel">
                <svg class="is-chat" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 17.5 4.8 20v-3.4A7.2 7.2 0 1 1 12 19a7.4 7.4 0 0 1-4-.5z"></path></svg>
                <svg class="is-close" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"></path></svg>
                <span class="sr-only">Ask the platform team</span>
            </button>
        </div>
    `;
    document.body.appendChild(root);

    const panel = root.querySelector('#supportPanel');
    const launch = root.querySelector('#supportLaunch');
    const log = root.querySelector('#supportLog');
    const input = root.querySelector('#supportInput');
    const title = root.querySelector('#supportTitle');
    const send = root.querySelector('#supportSend');
    const sendLabel = root.querySelector('#supportSendLabel');
    const hint = root.querySelector('#supportHint');
    const status = root.querySelector('#supportStatus');
    let open = false;
    let timer = 0;

    const label = () => {
        const titleText = typeof t === 'function' ? t('support.title') : 'Ask the platform team';
        title.textContent = titleText;
        hint.textContent = titleText;
        input.placeholder = typeof t === 'function' ? t('support.placeholder') : 'Describe what you are trying to do…';
        sendLabel.textContent = typeof t === 'function' ? t('support.send') : 'Send';
        status.textContent = typeof t === 'function' ? t('support.status') : 'Replies in this chat';
        launch.querySelector('.sr-only').textContent = titleText;
    };

    const statusEl = root.querySelector('#supportStatus');
    let lastTypingPing = 0;
    let typingStopTimer = 0;

    const paint = (messages, peerTyping = false) => {
        log.innerHTML = '';
        if (!messages || !messages.length) {
            if (!peerTyping) {
                const empty = document.createElement('div');
                empty.className = 'support-chat-empty';
                const mark = document.createElement('span');
                mark.className = 'support-chat-empty-mark';
                mark.setAttribute('aria-hidden', 'true');
                mark.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 17.5 4.8 20v-3.4A7.2 7.2 0 1 1 12 19a7.4 7.4 0 0 1-4-.5z"></path></svg>';
                const copy = document.createElement('p');
                copy.textContent = typeof t === 'function' ? t('support.empty') : 'No messages yet. Tell us what you need and a platform admin will reply here.';
                empty.append(mark, copy);
                log.appendChild(empty);
            }
        } else {
            messages.forEach((message) => {
                const row = document.createElement('p');
                row.className = `support-bubble is-${message.role === 'platform' ? 'team' : 'mine'}`;
                row.textContent = message.body;
                log.appendChild(row);
            });
        }
        if (peerTyping) {
            const typing = document.createElement('div');
            typing.className = 'support-bubble is-team is-typing';
            typing.setAttribute('role', 'status');
            typing.setAttribute('aria-label', 'Support team is typing');
            typing.innerHTML = '<span class="sp-typing-dots" aria-hidden="true"><span></span><span></span><span></span></span>';
            log.appendChild(typing);
        }
        if (statusEl) {
            statusEl.textContent = peerTyping ? 'Typing…' : (typeof t === 'function' ? t('support.status') : 'Replies in this chat');
        }
        log.scrollTop = log.scrollHeight;
    };

    const pingTyping = (active) => {
        if (typeof postLibrary !== 'function') return;
        const now = Date.now();
        if (active && now - lastTypingPing < 2200) return;
        lastTypingPing = active ? now : 0;
        postLibrary({ kind: 'support', action: 'typing', typing: Boolean(active) }, { announce: false }).catch(() => {});
    };

    input.addEventListener('input', () => {
        const hasText = input.value.trim().length > 0;
        window.clearTimeout(typingStopTimer);
        if (hasText) {
            pingTyping(true);
            typingStopTimer = window.setTimeout(() => pingTyping(false), 4500);
        } else {
            pingTyping(false);
        }
    });
    input.addEventListener('blur', () => {
        window.clearTimeout(typingStopTimer);
        if (lastTypingPing) pingTyping(false);
    });

    const refresh = async () => {
        if (typeof postLibrary !== 'function') return;
        const payload = await postLibrary({ kind: 'support', action: 'thread' }, { announce: false });
        if (payload && Array.isArray(payload.messages)) paint(payload.messages, Boolean(payload.peerTyping));
    };
    window.refreshStudioSupportChat = refresh;

    const setOpen = (next) => {
        open = next;
        panel.hidden = !open;
        root.classList.toggle('is-open', open);
        launch.setAttribute('aria-expanded', open ? 'true' : 'false');
        window.clearInterval(timer);
        if (!open) {
            if (lastTypingPing) pingTyping(false);
            return;
        }
        label();
        refresh();
        timer = window.setInterval(refresh, 3500);
        input.focus();
    };

    launch.addEventListener('click', (event) => {
        event.stopPropagation();
        setOpen(!open);
    });
    root.querySelector('#supportClose').addEventListener('click', (event) => {
        event.stopPropagation();
        setOpen(false);
        launch.focus();
    });
    document.addEventListener('click', (event) => {
        if (!open || root.contains(event.target)) return;
        setOpen(false);
    });
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && open) {
            setOpen(false);
            launch.focus();
        }
    });
    root.querySelector('#supportForm').addEventListener('submit', async (event) => {
        event.preventDefault();
        const body = input.value.trim();
        if (!body || typeof postLibrary !== 'function') return;
        send.disabled = true;
        const payload = await postLibrary({ kind: 'support', action: 'send', item: { body } }, { announce: true });
        send.disabled = false;
        if (!payload) return;
        input.value = '';
        if (Array.isArray(payload.messages)) paint(payload.messages);
    });
    document.addEventListener('tha-locale', label);
    window.openStudioSupportChat = () => setOpen(true);
}

let studioLiveCursor = 0;
let studioLiveBoot = true;
let studioLiveOn = false;
let studioSurfaceTimer = 0;
let studioWorkspaceTimer = 0;
const studioSurfaceTopics = new Set();

function studioLiveTyping() {
    const active = document.activeElement;
    if (!active || active === document.body) return false;
    const tag = active.tagName;
    if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT' && !active.isContentEditable) return false;
    if (tag === 'INPUT' && (active.type === 'search' || active.type === 'checkbox' || active.type === 'radio')) return false;
    return true;
}

function refreshStudioWorkspaceLive() {
    window.clearTimeout(studioWorkspaceTimer);
    studioWorkspaceTimer = window.setTimeout(async () => {
        if (typeof studioFetchView !== 'function' || typeof rememberStudioWorkspace !== 'function') return;
        try {
            const payload = await studioFetchView('workspace');
            if (payload && payload.workspace) {
                rememberStudioWorkspace(payload.workspace);
                paintStudioNotice();
            }
        } catch {
            /* The next live event tries again. */
        }
    }, 200);
}

function runStudioSurfaceLive() {
    const topics = new Set(studioSurfaceTopics);
    studioSurfaceTopics.clear();
    if (!topics.size) return;
    if (studioLiveTyping()) {
        topics.forEach((topic) => studioSurfaceTopics.add(topic));
        studioSurfaceTimer = window.setTimeout(runStudioSurfaceLive, 1500);
        return;
    }
    if (typeof refreshSharedLibrary === 'function') refreshSharedLibrary();
    if ((topics.has('admin') || topics.has('workspace')) && typeof loadAdmin === 'function') {
        loadAdmin().catch(() => {});
        if (typeof loadPlatformEmailStudio === 'function') loadPlatformEmailStudio();
        if (typeof loadPaymentSettings === 'function') loadPaymentSettings();
        if (typeof loadContactMessages === 'function') loadContactMessages();
    }
    const names = [];
    if (topics.has('mail') || topics.has('workspace') || topics.has('admin')) {
        names.push('reloadStudioDashboard', 'loadInsights', 'loadReplies', 'studioLiveRefresh');
    }
    if (topics.has('workspace') || topics.has('admin') || topics.has('notify')) {
        names.push('loadDirectory', 'loadTeam', 'loadUnits', 'loadHelp', 'loadBoard', 'reloadStudioBilling', 'loadCheckout');
        refreshStudioWorkspaceLive();
    }
    names.forEach((name) => {
        const fn = window[name];
        if (typeof fn === 'function') Promise.resolve(fn()).catch(() => {});
    });
}

function scheduleStudioSurfaceLive(topics) {
    topics.forEach((topic) => studioSurfaceTopics.add(topic));
    window.clearTimeout(studioSurfaceTimer);
    studioSurfaceTimer = window.setTimeout(runStudioSurfaceLive, studioLiveTyping() ? 1500 : 200);
}

function onStudioLive(event) {
    const rows = Array.isArray(event.detail) ? event.detail : [];
    const topics = new Set(rows.map((row) => row && row.topic).filter(Boolean));
    if (topics.has('support')) {
        if (typeof paintSupportInbox === 'function') paintSupportInbox();
        if (typeof refreshStudioSupportChat === 'function') refreshStudioSupportChat();
    }
    if (topics.has('notify')) {
        if (typeof refreshNotificationFeed === 'function') refreshNotificationFeed();
        if (typeof window.refreshNoticePage === 'function') window.refreshNoticePage();
        refreshStudioWorkspaceLive();
    }
    const surface = ['admin', 'workspace', 'mail'].filter((topic) => topics.has(topic));
    if (surface.length) scheduleStudioSurfaceLive(surface);
}

async function pumpStudioLive() {
    while (studioLiveOn) {
        if (document.visibilityState !== 'visible') {
            await new Promise((resolve) => window.setTimeout(resolve, 2500));
            continue;
        }
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 8000);
        try {
            const liveUrl = studioLiveBoot
                ? 'live.php?boot=1'
                : `live.php?since=${encodeURIComponent(studioLiveCursor)}`;
            const response = await fetch(liveUrl, {
                headers: studioAuthHeaders(),
                cache: 'no-store',
                signal: controller.signal
            });
            window.clearTimeout(timer);
            if (response.status === 401 || response.status === 403) {
                studioLiveOn = false;
                return;
            }
            if (response.ok) {
                const payload = await response.json();
                if (studioLiveBoot) studioLiveBoot = false;
                if (payload && Number.isFinite(Number(payload.cursor))) studioLiveCursor = Number(payload.cursor);
                if (!studioLiveBoot && payload && Array.isArray(payload.events) && payload.events.length) {
                    document.dispatchEvent(new CustomEvent('tha-live', { detail: payload.events }));
                }
            }
        } catch {
            window.clearTimeout(timer);
        }
        await new Promise((resolve) => window.setTimeout(resolve, 5000));
    }
}

function startStudioLive() {
    if (studioLiveOn) return;
    if (document.body.classList.contains('public-page') || document.body.classList.contains('login-page')) return;
    if (typeof isStudioLoggedIn !== 'function' || !isStudioLoggedIn()) return;
    if (typeof studioAuthHeaders !== 'function') return;
    studioLiveOn = true;
    document.addEventListener('tha-live', onStudioLive);
    window.setTimeout(() => { if (studioLiveOn) pumpStudioLive(); }, 1800);
}

document.addEventListener('DOMContentLoaded', () => {
    initAppLoader();
    requireStudioAuth();
    mountAppNav();
    mountPublicNav();
    installPagePrefetch();
    installSoftNav();
    ensureAppFooter();
    enhanceAllSelects();
    mountNotificationCenter();
    mountSupportChat();
    applyStudioPlatformMeta();
    paintStudioNotice();
    startStudioLive();
    if (typeof applyStudioLocale === 'function') applyStudioLocale(document);
    if (!document.body.classList.contains('login-page') && !document.body.classList.contains('public-page') && typeof postLibrary === 'function') {
        const runReminders = () => {
            if (document.visibilityState === 'visible') {
                postLibrary({ kind: 'reminders', action: 'run' }, { announce: false });
            }
        };
        window.setTimeout(runReminders, 5000);
        window.setInterval(runReminders, 60000);
    }
});

document.addEventListener('tha-workspace', () => {
    paintWorkspaceChip();
    mountAppNav();
    mountNotificationCenter();
    mountSupportChat();
    paintStudioNotice();
    if (typeof applyStudioLocale === 'function') {
        window.setTimeout(() => applyStudioLocale(document), 0);
    }
});

window.addEventListener('hashchange', () => syncNavActive());

window.STUDIO_ICONS = {
    copy: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
    download: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    edit: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    trash: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>'
};

window.studioBindCopyIconBtn = function studioBindCopyIconBtn(btn, getText, label) {
    if (!btn) return;
    const tip = label || btn.getAttribute('aria-label') || 'Copy';
    btn.classList.add('sp-icon-btn');
    btn.setAttribute('aria-label', tip);
    btn.title = tip;
    btn.innerHTML = window.STUDIO_ICONS.copy;
    if (btn.dataset.copyBound === '1') {
        btn._getCopyText = getText;
        return;
    }
    btn.dataset.copyBound = '1';
    btn._getCopyText = getText;
    btn.addEventListener('click', async (event) => {
        event.preventDefault();
        event.stopPropagation();
        const val = typeof btn._getCopyText === 'function' ? String(btn._getCopyText() || '') : String(btn._getCopyText || '');
        if (!val) {
            if (typeof showToast === 'function') showToast('Nothing to copy yet.', 'info');
            return;
        }
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(val);
            } else {
                const ta = document.createElement('textarea');
                ta.value = val;
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                ta.remove();
            }
            btn.classList.add('is-copied');
            btn.innerHTML = window.STUDIO_ICONS.check;
            btn.title = 'Copied!';
            if (typeof showToast === 'function') showToast('Copied to clipboard.', 'success');
            window.clearTimeout(btn._copyTimer);
            btn._copyTimer = window.setTimeout(() => {
                btn.classList.remove('is-copied');
                btn.innerHTML = window.STUDIO_ICONS.copy;
                btn.title = tip;
            }, 1800);
        } catch {
            if (typeof showToast === 'function') showToast('Could not copy automatically. Select and copy manually.', 'error');
        }
    });
};

window.studioExportCsv = function studioExportCsv(filename, headers, rows) {
    const safeCell = (value) => {
        const text = String(value == null ? '' : value).replace(/\r?\n/g, ' ');
        return /[",]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    };
    const list = Array.isArray(rows) ? rows : [];
    const lines = [headers, ...list].map((row) => row.map(safeCell).join(','));
    const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const base = String(filename || 'export').replace(/\.csv$/i, '');
    link.download = `${base}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    if (typeof showToast === 'function') {
        showToast(`Exported ${list.length.toLocaleString()} row${list.length === 1 ? '' : 's'} to CSV.`, 'success');
    }
};

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        document.querySelectorAll('.pretty-select.open').forEach((wrap) => wrap.classList.remove('open'));
        closeStudioSidebar();
    }
});
