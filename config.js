/**
 * Public URL of track.php after you upload this folder to cPanel (or another host).
 * Example: https://techhubafrica.org/campaign/track.php
 * Leave empty to set it on the Settings page instead.
 */
const BUILT_IN_OPEN_TRACK_URL = '';

/** Each institution's sender identity comes from its server-side profile (workspace.sender). */
function studioSender() {
    const workspace = typeof readStudioWorkspace === 'function' ? readStudioWorkspace() : null;
    const sender = workspace && workspace.sender ? workspace.sender : {};
    const org = workspace && workspace.organization ? workspace.organization : {};
    const fromName = String(sender.fromName || org.name || 'Campaign Studio');
    const fromEmail = String(sender.effectiveFrom || sender.fromEmail || '');
    const rawList = Array.isArray(sender.senderEmails) ? sender.senderEmails : [];
    const senderEmails = [];
    [fromEmail, ...rawList].forEach((entry) => {
        const clean = String(entry || '').trim().toLowerCase();
        if (clean && clean.includes('@') && !senderEmails.includes(clean)) senderEmails.push(clean);
    });
    return {
        fromName,
        fromEmail,
        senderEmails,
        replyTo: String(sender.replyTo || fromEmail || (workspace && workspace.email) || ''),
        noreplyEmail: String(sender.effectiveNoreply || fromEmail),
        deliveryMode: String(sender.deliveryMode || 'shared'),
        onBehalf: sender.deliveryMode === 'shared',
        ready: sender.ready !== false,
        problem: String(sender.problem || '')
    };
}

const DEFAULT_SENDER = {
    get fromName() { return studioSender().fromName; },
    get senderEmail() { return studioSender().fromEmail; },
    get replyTo() { return studioSender().replyTo; },
    get noreplyEmail() { return studioSender().noreplyEmail; }
};

/** Space each send so later inboxes are less likely to drop a fast burst. */
const MAIL_REQUEST_GAP_MS = 60;
const MAIL_SEND_LANES = 6;
/** Extra pause after this many accepted messages. */
const MAIL_INBOX_PAUSE_EVERY = 10;
const MAIL_INBOX_PAUSE_MS = 8000;
/** Retry when the provider is busy so lists still finish. */
const MAIL_MAX_ATTEMPTS = 8;
const DEFAULT_BATCH_SIZE = 20;
const DEFAULT_BATCH_INTERVAL_MINUTES = 2;
const CAMPAIGN_CONFIG_KEY = 'tha_campaign_studio_config';
const AUTH_SESSION_KEY = 'tha_studio_session';
const AUTH_CREDENTIALS_KEY = 'tha_studio_credentials';
/** Platform admin sessions stay separate from institution workspace sessions. */
const AUTH_SCOPE_KEYS = {
    workspace: {
        session: 'tha_studio_session',
        token: 'tha_studio_token',
        workspace: 'tha_studio_workspace'
    },
    platform: {
        session: 'tha_studio_session_platform',
        token: 'tha_studio_token_platform',
        workspace: 'tha_studio_workspace_platform'
    }
};
/** Must match LIBRARY_WRITE_KEY in library.php and send.php. */
const LIBRARY_WRITE_KEY = 'tha-campaign-library';

function studioPageFileName(href) {
    try {
        const path = new URL(href || window.location.href, window.location.href).pathname;
        const trimmed = path.replace(/\/+$/, '');
        const raw = decodeURIComponent(trimmed.split('/').pop() || '');
        if (!raw || raw === 'home' || raw === 'home.html') return 'home.html';
        if (raw === 'compose' || raw === 'index' || raw === 'index.html') return 'index.html';
        if (/\.[a-z0-9]+$/i.test(raw)) return raw;
        return `${raw}.html`;
    } catch {
        return '';
    }
}

function studioCleanPageUrl(page) {
    const raw = String(page || '').trim();
    if (!raw) return './';
    const [pathAndQuery, hash] = raw.split('#');
    const [pathPart, query] = pathAndQuery.split('?');
    let clean = pathPart;
    if (clean === 'home.html' || clean === '/home.html' || clean === 'home' || clean === '/home') clean = './';
    else if (clean === 'index.html' || clean === '/index.html') clean = 'compose';
    else clean = clean.replace(/\.html$/i, '');
    return clean + (query ? `?${query}` : '') + (hash != null ? `#${hash}` : '');
}

function isStudioAdminPage(href) {
    return /^(admin|admin-login)(\.html)?$/i.test(studioPageFileName(href));
}

function studioAuthKeys(scope) {
    return AUTH_SCOPE_KEYS[scope === 'platform' ? 'platform' : 'workspace'];
}

function readAuthBlob(key) {
    try {
        return JSON.parse(sessionStorage.getItem(key) || localStorage.getItem(key) || 'null');
    } catch {
        return null;
    }
}

function hasStudioScopeSession(scope) {
    if (scope === 'platform' && studioTabViewToken()) return true;
    const keys = studioAuthKeys(scope);
    try {
        const session = readAuthBlob(keys.session);
        const token = localStorage.getItem(keys.token) || '';
        return Boolean(session && session.email && token);
    } catch {
        return false;
    }
}

const STUDIO_VIEWING_AS_KEY = 'tha_studio_viewing_as';
const STUDIO_TAB_VIEW_TOKEN_KEY = 'tha_studio_tab_view_token';
const STUDIO_TAB_VIEW_WORKSPACE_KEY = 'tha_studio_tab_view_workspace';

(function hydrateTabViewToken() {
    try {
        if (typeof window === 'undefined' || !window.location || !window.location.search) return;
        const params = new URLSearchParams(window.location.search);
        const token = String(params.get('view_token') || '').trim();
        if (!token || isStudioAdminPage()) return;
        sessionStorage.setItem(STUDIO_TAB_VIEW_TOKEN_KEY, token);
        sessionStorage.setItem(STUDIO_VIEWING_AS_KEY, '1');
        params.delete('view_token');
        params.delete('view_org');
        const nextQuery = params.toString();
        const nextUrl = window.location.pathname + (nextQuery ? `?${nextQuery}` : '') + (window.location.hash || '');
        window.history.replaceState(null, '', nextUrl);
    } catch {
        /* ignore */
    }
})();

function studioTabViewToken() {
    if (isStudioAdminPage()) return '';
    try {
        return sessionStorage.getItem(STUDIO_TAB_VIEW_TOKEN_KEY) || '';
    } catch {
        return '';
    }
}

function readStudioScopeWorkspace(scope) {
    if (scope === 'platform' && studioTabViewToken()) {
        try {
            const tabWs = JSON.parse(sessionStorage.getItem(STUDIO_TAB_VIEW_WORKSPACE_KEY) || 'null');
            if (tabWs && typeof tabWs === 'object') return tabWs;
        } catch {
            /* fall back */
        }
    }
    const keys = studioAuthKeys(scope);
    try {
        const parsed = JSON.parse(localStorage.getItem(keys.workspace) || 'null');
        return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
        return null;
    }
}

/** True when a platform admin has opened an institution workspace (Open from admin). */
function studioPlatformViewingInstitution() {
    if (isStudioAdminPage()) return false;
    if (studioTabViewToken()) return true;
    try {
        if (sessionStorage.getItem(STUDIO_VIEWING_AS_KEY) === '1') return true;
    } catch {
        /* ignore */
    }
    if (!hasStudioScopeSession('platform')) return false;
    const platform = readStudioScopeWorkspace('platform');
    if (!platform || platform.role !== 'platform' || !platform.organization) return false;
    const home = Number(platform.homeOrganizationId || 1);
    const orgId = Number(platform.organization.id || 0);
    return orgId > 0 && orgId !== home;
}

function studioSetViewingAs(on) {
    try {
        if (on) {
            sessionStorage.setItem(STUDIO_VIEWING_AS_KEY, '1');
        } else {
            sessionStorage.removeItem(STUDIO_VIEWING_AS_KEY);
            sessionStorage.removeItem(STUDIO_TAB_VIEW_TOKEN_KEY);
            sessionStorage.removeItem(STUDIO_TAB_VIEW_WORKSPACE_KEY);
        }
    } catch {
        /* ignore */
    }
}

/** Prefer the session that belongs to this page; keep admin and subscriber logins side by side. */
function studioActiveScope(preferred) {
    if (preferred === 'platform' || preferred === 'workspace') return preferred;
    if (isStudioAdminPage()) return 'platform';
    // Admin "Open institution" must win over a parallel subscriber login.
    if (studioPlatformViewingInstitution()) return 'platform';
    if (hasStudioScopeSession('workspace')) {
        const workspace = readStudioScopeWorkspace('workspace');
        if (!workspace || workspace.role !== 'platform') return 'workspace';
    }
    if (hasStudioScopeSession('platform')) return 'platform';
    if (hasStudioScopeSession('workspace')) return 'workspace';
    return 'workspace';
}

function migrateLegacyStudioSessions() {
    try {
        if (localStorage.getItem('tha_studio_auth_scopes') === '1') return;
        const legacyToken = localStorage.getItem('tha_studio_token') || '';
        const legacyWorkspace = readStudioScopeWorkspace('workspace');
        if (legacyToken && legacyWorkspace && legacyWorkspace.role === 'platform') {
            const platform = AUTH_SCOPE_KEYS.platform;
            localStorage.setItem(platform.token, legacyToken);
            localStorage.setItem(platform.workspace, JSON.stringify(legacyWorkspace));
            const session = sessionStorage.getItem(AUTH_SESSION_KEY) || localStorage.getItem(AUTH_SESSION_KEY);
            if (session) {
                sessionStorage.setItem(platform.session, session);
                if (localStorage.getItem(AUTH_SESSION_KEY)) localStorage.setItem(platform.session, session);
            }
            localStorage.removeItem(AUTH_SCOPE_KEYS.workspace.token);
            localStorage.removeItem(AUTH_SCOPE_KEYS.workspace.workspace);
            sessionStorage.removeItem(AUTH_SCOPE_KEYS.workspace.session);
            localStorage.removeItem(AUTH_SCOPE_KEYS.workspace.session);
        }
        localStorage.setItem('tha_studio_auth_scopes', '1');
    } catch {
        /* Private mode can block storage. */
    }
}

migrateLegacyStudioSessions();

/**
 * The browser keeps the signed-in email only. The password stays on the server.
 */
const STUDIO_AUTH = {
    email: '',
    password: ''
};
const PLACEHOLDER_KEYS = new Set(['']);

function filledValue(value) {
    const trimmed = String(value || '').trim();
    return trimmed && !PLACEHOLDER_KEYS.has(trimmed) ? trimmed : '';
}

function readStoredCampaignConfig() {
    try {
        const parsed = JSON.parse(localStorage.getItem(CAMPAIGN_CONFIG_KEY) || '{}');
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
        localStorage.removeItem(CAMPAIGN_CONFIG_KEY);
        return {};
    }
}

function readStoredStudioAuth() {
    try {
        const parsed = JSON.parse(localStorage.getItem(AUTH_CREDENTIALS_KEY) || 'null');
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || !parsed.email) return null;
        return parsed;
    } catch {
        localStorage.removeItem(AUTH_CREDENTIALS_KEY);
        return null;
    }
}

function loadCampaignConfig() {
    const saved = readStoredCampaignConfig();

    return {
        ...saved,
        openTrackUrl: filledValue(BUILT_IN_OPEN_TRACK_URL) || filledValue(saved.openTrackUrl)
    };
}

function saveCampaignConfig(partial) {
    const current = (() => {
        try {
            return JSON.parse(localStorage.getItem(CAMPAIGN_CONFIG_KEY) || '{}');
        } catch {
            return {};
        }
    })();

    const next = { ...current, ...partial, updatedAt: Date.now() };

    if (filledValue(BUILT_IN_OPEN_TRACK_URL)) {
        delete next.openTrackUrl;
    }

    localStorage.setItem(CAMPAIGN_CONFIG_KEY, JSON.stringify(next));
    publishWorkspaceSettings('config');
    return loadCampaignConfig();
}

function loadStudioAuth() {
    const saved = readStoredStudioAuth() || {};

    return {
        email: filledValue(saved.email) || String(STUDIO_AUTH.email || '').trim().toLowerCase(),
        password: Object.prototype.hasOwnProperty.call(saved, 'password') && saved.password != null
            ? String(saved.password)
            : String(STUDIO_AUTH.password || '')
    };
}

function saveStudioAuth({ email }, options = {}) {
    localStorage.setItem(AUTH_CREDENTIALS_KEY, JSON.stringify({
        email: String(email || '').trim().toLowerCase(),
        updatedAt: Date.now()
    }));
    if (!options.skipPublish) publishWorkspaceSettings('auth');
    return loadStudioAuth();
}

const PHP_BACKEND_KEY = 'tha_php_backend';
const PHP_NOT_RUNNING_ERROR = 'This page is not running PHP, so mail cannot send. Open Campaign Studio at http://localhost:81/bulk-email-sender/ (XAMPP), not Live Preview or a static server.';

function looksLikePhpSource(text) {
    const raw = String(text || '').replace(/^\uFEFF/, '').trim();
    return raw.startsWith('<?php') || raw.startsWith('<?=') || raw.startsWith('<?PHP');
}

function studioPhpBackend() {
    try {
        return String(sessionStorage.getItem(PHP_BACKEND_KEY) || '').trim();
    } catch {
        return '';
    }
}

function setStudioPhpBackend(base) {
    try {
        const next = String(base || '').trim();
        if (next) sessionStorage.setItem(PHP_BACKEND_KEY, next);
        else sessionStorage.removeItem(PHP_BACKEND_KEY);
    } catch {
        /* Ignore private-mode sessionStorage failures. */
    }
}

function studioActivePortalCode() {
    if (typeof window !== 'undefined' && window.__STUDIO_PORTAL && window.__STUDIO_PORTAL.code) {
        return String(window.__STUDIO_PORTAL.code).trim();
    }
    if (typeof window !== 'undefined' && window.location && window.location.pathname) {
        const match = window.location.pathname.match(/^\/portal\/([A-Za-z0-9_-]+)\/?$/i);
        if (match) return match[1];
    }
    return '';
}

function studioScriptUrl(file) {
    const backend = studioPhpBackend();
    if (backend) {
        try { return new URL(file, backend).href; } catch { /* ignore */ }
    }
    if (typeof window !== 'undefined' && window.location && /^https?:$/i.test(window.location.protocol)) {
        const base = /^\/portal\//i.test(window.location.pathname)
            ? `${window.location.origin}/`
            : window.location.href;
        try { return new URL(file, base).href; } catch { /* ignore */ }
    }
    return '';
}

function phpBackendCandidates() {
    const list = [];
    const add = (value) => {
        if (!value) return;
        try {
            const href = new URL('.', value).href;
            if (!list.includes(href)) list.push(href);
        } catch {
            /* Skip invalid candidate URLs. */
        }
    };
    add(studioPhpBackend());
    if (typeof window !== 'undefined' && window.location && /^https?:$/i.test(window.location.protocol)) {
        add(window.location.href);
    }
    add('http://127.0.0.1:81/bulk-email-sender/');
    add('http://localhost:81/bulk-email-sender/');
    add('http://127.0.0.1:8765/');
    add('http://localhost:8765/');
    return list;
}

let phpBackendProbe = null;

async function probePhpBackend(base) {
    const url = new URL('send.php', base).href;
    const response = await fetch(`${url}${url.includes('?') ? '&' : '?'}_=${Date.now()}`, {
        cache: 'no-store',
        headers: studioAuthHeaders()
    });
    const text = await response.text();
    if (looksLikePhpSource(text)) return null;
    const payload = parseMailerPayload(text);
    return payload && payload.ok === true ? base : null;
}

async function ensurePhpBackend() {
    if (typeof window !== 'undefined' && window.location && /^https?:$/i.test(window.location.protocol)) {
        const direct = new URL('/', window.location.href).href;
        if (!/^127\.0\.0\.1$|^localhost$/i.test(window.location.hostname)) {
            setStudioPhpBackend(direct);
            return direct;
        }
        const localDir = new URL('.', window.location.href).href;
        setStudioPhpBackend(localDir);
        return localDir;
    }
    if (!phpBackendProbe) {
        phpBackendProbe = (async () => {
            const candidates = phpBackendCandidates();
            for (let i = 0; i < candidates.length; i += 1) {
                try {
                    const found = await probePhpBackend(candidates[i]);
                    if (found) {
                        setStudioPhpBackend(found);
                        return found;
                    }
                } catch {
                    /* Try the next origin. */
                }
            }
            setStudioPhpBackend('');
            phpBackendProbe = null;
            return '';
        })();
    }
    return phpBackendProbe;
}

function workspaceLibraryUrl() {
    return studioScriptUrl('library.php');
}

function compactLogoForShare(value) {
    const logo = String(value || '').trim();
    return /^data:image\/(jpeg|jpg|png|gif|webp);base64,/i.test(logo) && logo.length < 400000 ? logo : '';
}

function campaignConfigForShare(source) {
    const raw = source || readStoredCampaignConfig();
    const item = { scope: 'config', updatedAt: raw.updatedAt || Date.now() };
    ['openTrackUrl', 'sendMode'].forEach((key) => {
        if (raw[key] != null && String(raw[key]).trim() !== '') item[key] = raw[key];
    });
    if (typeof raw.repliesEnabled === 'boolean') item.repliesEnabled = raw.repliesEnabled;
    if (raw.batchSize != null && raw.batchSize !== '') item.batchSize = raw.batchSize;
    if (raw.batchIntervalMinutes != null && raw.batchIntervalMinutes !== '') {
        item.batchIntervalMinutes = raw.batchIntervalMinutes;
    }
    return item;
}

function studioAuthForShare(source) {
    const raw = source || readStoredStudioAuth();
    if (!raw || !raw.email || raw.password == null || String(raw.password) === '') return null;
    return {
        scope: 'auth',
        email: String(raw.email).trim().toLowerCase(),
        password: String(raw.password),
        updatedAt: raw.updatedAt || Date.now()
    };
}

function sharedSettingsSignature() {
    const config = readStoredCampaignConfig();
    const auth = readStoredStudioAuth() || {};
    return [
        config.updatedAt || 0,
        config.fromName || '',
        config.fromEmail || '',
        config.senderEmail || '',
        config.openTrackUrl || '',
        config.logoUrl || '',
        config.logoDataUrl ? String(config.logoDataUrl).length : 0,
        config.sendMode || '',
        config.batchSize || '',
        config.batchIntervalMinutes || '',
        config.repliesEnabled === false ? 0 : 1,
        auth.updatedAt || 0,
        auth.email || '',
        auth.password ? String(auth.password).length : 0
    ].join(':');
}

function applySharedSettings(settings, options = {}) {
    if (!settings || typeof settings !== 'object') return false;
    const force = Boolean(options.force);
    let changed = false;
    const remoteConfig = settings.config && typeof settings.config === 'object' ? settings.config : null;
    const remoteAuth = settings.auth && typeof settings.auth === 'object' ? settings.auth : null;

    if (remoteConfig && (remoteConfig.updatedAt || 0) > 0) {
        const local = readStoredCampaignConfig();
        const localStamp = local.updatedAt || (Object.keys(local).some((key) => key !== 'updatedAt') ? 1 : 0);
        if (force || (remoteConfig.updatedAt || 0) >= localStamp) {
            const next = { ...remoteConfig };
            delete next.scope;
            if (JSON.stringify(next) !== JSON.stringify(local)) {
                localStorage.setItem(CAMPAIGN_CONFIG_KEY, JSON.stringify(next));
                changed = true;
            }
        }
    }

    if (remoteAuth && remoteAuth.email && (remoteAuth.updatedAt || 0) > 0) {
        const local = readStoredStudioAuth();
        const localStamp = local ? (local.updatedAt || 1) : 0;
        if (force || (remoteAuth.updatedAt || 0) >= localStamp) {
            const next = {
                email: String(remoteAuth.email).trim().toLowerCase(),
                updatedAt: remoteAuth.updatedAt
            };
            if (!local || local.email !== next.email || local.updatedAt !== next.updatedAt || local.password) {
                localStorage.setItem(AUTH_CREDENTIALS_KEY, JSON.stringify(next));
                changed = true;
            }
        }
    }

    return changed;
}

function publishWorkspaceSettings(scope) {
    if (!workspaceLibraryUrl()) return;
    const item = scope === 'auth' ? studioAuthForShare() : campaignConfigForShare();
    if (!item) return;
    const task = () => (
        typeof postLibrary === 'function'
            ? postLibrary({ kind: 'settings', action: 'upsert', item }, { announce: false })
            : null
    );
    if (typeof queueLibraryPush === 'function') queueLibraryPush(task);
    else task();
}

async function refreshSharedSettings() {
    const url = workspaceLibraryUrl();
    if (!url || typeof LIBRARY_WRITE_KEY !== 'string' || !LIBRARY_WRITE_KEY) return;
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 4000) : null;
    try {
        const response = await fetch(`${url}${url.includes('?') ? '&' : '?'}_=${Date.now()}`, {
            cache: 'no-store',
            headers: studioAuthHeaders(),
            signal: controller ? controller.signal : undefined
        });
        if (!response.ok) return;
        const payload = await response.json();
        if (payload && payload.settings) applySharedSettings(payload.settings);
    } catch {
        /* Sign in still works with this browser's saved login. */
    } finally {
        if (timer) clearTimeout(timer);
    }
}

function isStudioLoggedIn(scope) {
    return hasStudioScopeSession(studioActiveScope(scope));
}

function studioSessionExpired(scope) {
    const active = studioActiveScope(scope);
    const keys = studioAuthKeys(active);
    try {
        localStorage.removeItem(keys.token);
        sessionStorage.removeItem(keys.session);
        localStorage.removeItem(keys.session);
        localStorage.removeItem(keys.workspace);
    } catch {
        /* Private mode can block storage. */
    }
    if (!/\/(admin-)?login(\.html)?\/?$/i.test(window.location.pathname)) {
        window.location.replace(active === 'platform' || isStudioAdminPage() ? 'admin-login' : 'login');
    }
}

function writeStudioSession(email, remember, scope) {
    const active = studioActiveScope(scope);
    const keys = studioAuthKeys(active);
    const normalized = String(email || '').trim().toLowerCase();
    const payload = JSON.stringify({
        email: normalized,
        at: Date.now()
    });
    sessionStorage.setItem(keys.session, payload);
    let keepLocal = Boolean(remember);
    const stored = localStorage.getItem(keys.session);
    if (stored) {
        try {
            const existing = JSON.parse(stored);
            if (existing && String(existing.email || '').trim().toLowerCase() === normalized) {
                keepLocal = true;
            }
        } catch {
            /* ignore a damaged session and keep this login */
        }
    }
    if (keepLocal) localStorage.setItem(keys.session, payload);
}

function refreshStudioSession(email, scope) {
    const keys = studioAuthKeys(studioActiveScope(scope));
    const payload = JSON.stringify({
        email: String(email || '').trim().toLowerCase(),
        at: Date.now()
    });
    if (localStorage.getItem(keys.session)) {
        localStorage.setItem(keys.session, payload);
    }
    if (sessionStorage.getItem(keys.session)) {
        sessionStorage.setItem(keys.session, payload);
    }
}

async function requestStudioLogin(email, password, scope = 'workspace') {
    const url = workspaceLibraryUrl();
    if (!url || typeof LIBRARY_WRITE_KEY !== 'string' || !LIBRARY_WRITE_KEY) return null;
    try {
        // Do not attach an existing admin/subscriber session when signing in.
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Studio-Key': LIBRARY_WRITE_KEY
            },
            body: JSON.stringify({
                kind: 'auth',
                action: 'login',
                scope,
                email,
                password: String(password || ''),
                portalCode: studioActivePortalCode()
            })
        });
        if (response.status === 404 || response.status === 405 || response.status >= 500) return null;
        const payload = await response.json().catch(() => null);
        if (!payload) return null;
        if (payload.ok && payload.email) return payload;
        if (response.status === 400 && /unknown library/i.test(String(payload.error || ''))) return null;
        if (response.status === 403 || response.status === 429) return { ok: false, error: payload.error || '' };
        if (payload.error && /too many/i.test(String(payload.error))) return { ok: false, error: payload.error };
        if (payload.ok === false || response.status === 401) return false;
        return null;
    } catch {
        return null;
    }
}

async function updateWorkspaceLogin({ email, currentPassword, newPassword }) {
    const url = workspaceLibraryUrl();
    if (!url || typeof LIBRARY_WRITE_KEY !== 'string' || !LIBRARY_WRITE_KEY) return null;
    const nextPassword = String(newPassword || '');
    const current = String(currentPassword || '');
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: studioAuthHeaders({ 'Content-Type': 'application/json' }),
            body: JSON.stringify({
                kind: 'settings',
                action: 'upsert',
                item: {
                    scope: 'auth',
                    email,
                    currentPassword: current,
                    password: nextPassword || current
                }
            })
        });
        if (response.status === 404 || response.status === 405 || response.status >= 500) return null;
        const payload = await response.json().catch(() => null);
        if (!payload) return null;
        if (response.status === 400 && /unknown library/i.test(String(payload.error || ''))) return null;
        if (payload.ok) {
            const remoteEmail = payload.settings && payload.settings.auth && payload.settings.auth.email;
            return { ok: true, email: remoteEmail || email };
        }
        return { ok: false, error: payload.error || 'Could not update the login.' };
    } catch {
        return null;
    }
}

const WORKSPACE_CACHE_OWNER_KEY = 'tha_cache_owner';
const WORKSPACE_CACHE_KEYS = [
    CAMPAIGN_CONFIG_KEY,
    AUTH_CREDENTIALS_KEY,
    'tha_message_templates',
    'tha_events',
    'tha_campaign_history',
    'tha_library_tombstones',
    'tha_library_seeded',
    'tha_notice_dismissed',
    'tha_studio_workspace',
    'nkabom_offline_notes'
];

/** Workspace data cached in this browser belongs to one institution and must never sync into another. */
function clearWorkspaceCaches() {
    WORKSPACE_CACHE_KEYS.forEach((key) => {
        try { localStorage.removeItem(key); } catch { /* ignore */ }
    });
    try {
        sessionStorage.removeItem('tha_mail_track_url');
        sessionStorage.removeItem('tha_warm');
        sessionStorage.removeItem('tha_compose_recipients');
        localStorage.removeItem(WORKSPACE_CACHE_OWNER_KEY);
    } catch { /* ignore */ }
}

function claimWorkspaceCaches(email, organization) {
    const owner = `${organization && organization.id ? organization.id : 0}:${email}`;
    let previous = '';
    try { previous = localStorage.getItem(WORKSPACE_CACHE_OWNER_KEY) || ''; } catch { /* ignore */ }
    if (previous !== owner) clearWorkspaceCaches();
    try { localStorage.setItem(WORKSPACE_CACHE_OWNER_KEY, owner); } catch { /* ignore */ }
}

function applyStudioSession(remote, remember, scope = 'workspace') {
    const authScope = scope === 'platform' || remote.role === 'platform' ? 'platform' : 'workspace';
    const keys = studioAuthKeys(authScope);
    const normalized = String(remote.email || '').trim().toLowerCase();
    if (authScope === 'workspace') claimWorkspaceCaches(normalized, remote.organization);
    writeStudioSession(normalized, remember, authScope);
    if (authScope === 'workspace') saveStudioAuth({ email: normalized }, { skipPublish: true });
    localStorage.setItem(keys.token, remote.token);
    rememberStudioWorkspace({
        email: normalized,
        role: remote.role || (authScope === 'platform' ? 'platform' : 'owner'),
        organization: remote.organization || null,
        locale: remote.locale || 'en',
        homeOrganizationId: remote.homeOrganizationId || (remote.organization && remote.organization.id) || null
    }, authScope);
    if (remote.locale && typeof setStudioLocale === 'function') setStudioLocale(remote.locale, { silent: true });
    if (typeof sessionStorage !== 'undefined' && authScope === 'workspace') {
        sessionStorage.setItem('tha_force_workspace_sync', '1');
    }
}

/** Resolves to true, false (wrong credentials), or a string explaining why the sign-in was refused. */
async function loginStudio(email, password, remember, scope = 'workspace') {
    const normalized = String(email || '').trim().toLowerCase();
    const remote = await requestStudioLogin(normalized, password, scope);
    if (remote && remote.needs2fa) return remote;
    if (remote && remote.ok && remote.token) {
        applyStudioSession({ ...remote, email: remote.email || normalized }, remember, scope);
        if (remote.mustReset) {
            try { sessionStorage.setItem('tha_must_reset', '1'); } catch (e) { /* ignore */ }
        }
        return true;
    }
    if (remote && remote.error) return remote.error;
    return false;
}

async function verifyStudio2fa(challenge, code, remember, scope = 'workspace') {
    const url = workspaceLibraryUrl();
    if (!url) return { ok: false, error: 'The studio API is not available in this browser.' };
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Studio-Key': LIBRARY_WRITE_KEY
            },
            body: JSON.stringify({
                kind: 'auth',
                action: 'verify2fa',
                scope,
                challenge: String(challenge || ''),
                code: String(code || '')
            })
        });
        const payload = await response.json().catch(() => null);
        if (!payload || !payload.ok || !payload.token) {
            return { ok: false, error: (payload && payload.error) || 'That authentication code is not valid.' };
        }
        applyStudioSession(payload, remember, scope);
        if (payload.mustReset) {
            try { sessionStorage.setItem('tha_must_reset', '1'); } catch (e) { /* ignore */ }
        }
        return { ok: true };
    } catch {
        return { ok: false, error: 'Could not reach the sign-in service.' };
    }
}

async function loginStudioWithGoogle(credential) {
    const response = await fetch(workspaceLibraryUrl(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Studio-Key': LIBRARY_WRITE_KEY },
        body: JSON.stringify({
            kind: 'auth',
            action: 'google',
            credential: String(credential || ''),
            portalCode: studioActivePortalCode()
        })
    });
    const payload = await response.json().catch(() => null);
    if (payload && payload.ok && payload.needsSignup) {
        return payload;
    }
    if (!response.ok || !payload || !payload.ok || !payload.token) {
        throw new Error((payload && payload.error) || 'Google sign-in did not go through.');
    }
    applyStudioSession(payload, true, payload.role === 'platform' ? 'platform' : 'workspace');
    return payload;
}

async function fetchStudioAuthConfig() {
    try {
        const url = workspaceLibraryUrl();
        const response = await fetch(url + (url.includes('?') ? '&' : '?') + 'view=auth_config', {
            headers: { 'X-Studio-Key': LIBRARY_WRITE_KEY }
        });
        const payload = await response.json();
        return payload && payload.ok ? payload : { googleClientId: '' };
    } catch {
        return { googleClientId: '' };
    }
}

function logoutStudio(scope) {
    const active = studioActiveScope(scope);
    const keys = studioAuthKeys(active);
    const url = typeof workspaceLibraryUrl === 'function' ? workspaceLibraryUrl() : '';
    if (url) {
        const headers = { 'Content-Type': 'application/json' };
        try {
            Object.assign(headers, studioAuthHeaders(undefined, active));
        } catch {
            /* The session is cleared either way. */
        }
        fetch(url, {
            method: 'POST',
            headers,
            body: JSON.stringify({ kind: 'auth', action: 'logout' }),
            keepalive: true
        }).catch(() => {});
    }
    try {
        localStorage.removeItem(keys.session);
        sessionStorage.removeItem(keys.session);
        localStorage.removeItem(keys.token);
        localStorage.removeItem(keys.workspace);
        if (active === 'workspace') clearWorkspaceCaches();
    } catch {
        /* Private mode can block storage. */
    }
    if (active === 'workspace') clearWorkspaceCaches();
}

function studioAuthHeaders(extra = {}, scope) {
    const headers = { 'X-Studio-Key': LIBRARY_WRITE_KEY, ...(extra && typeof extra === 'object' ? extra : {}) };
    try {
        const active = studioActiveScope(scope);
        const tabToken = active === 'platform' ? studioTabViewToken() : '';
        if (tabToken) {
            headers['X-Studio-Session'] = tabToken;
            return headers;
        }
        const keys = studioAuthKeys(active);
        const token = localStorage.getItem(keys.token) || '';
        if (token) headers['X-Studio-Session'] = token;
    } catch {
        /* Private mode can block storage. */
    }
    return headers;
}

function readStudioWorkspace(scope) {
    return readStudioScopeWorkspace(studioActiveScope(scope));
}

function studioSubscriptionOpen() {
    const workspace = readStudioWorkspace();
    if (!workspace || !workspace.organization) return true;
    if (workspace.role === 'platform') return true;
    const org = workspace.organization;
    const status = org.status || 'active';
    if (status === 'pending' || status === 'suspended' || status === 'cancelled') return false;
    const openEnded = org.plan === 'global' && status === 'active';
    if (!openEnded && org.subscriptionEnds && Number(org.subscriptionEnds) < Date.now()) return false;
    return true;
}

function studioWorkspaceRole() {
    const workspace = readStudioWorkspace();
    return workspace && workspace.role ? String(workspace.role) : '';
}

function isStudioMember() {
    return ['user', 'member', 'standard', 'employee'].includes(studioWorkspaceRole());
}

function studioViewingInstitution() {
    const workspace = readStudioWorkspace();
    if (!workspace || workspace.role !== 'platform' || !workspace.organization) return false;
    const home = Number(workspace.homeOrganizationId || 1);
    return Number(workspace.organization.id) !== home;
}

function studioDestination(scope) {
    const workspace = readStudioWorkspace(scope);
    if (workspace && workspace.role === 'platform') return 'admin';
    if (isStudioMember()) return 'responses';
    if (!studioSubscriptionOpen()) return 'billing';
    return 'dashboard';
}

function formatStudioDate(ms) {
    const value = Number(ms || 0);
    if (!value) return 'Open term';
    return new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function studioCurrencyCode() {
    if (typeof window !== 'undefined' && window.__STUDIO_CURRENCY) return String(window.__STUDIO_CURRENCY).toUpperCase();
    try {
        const ws = readStudioWorkspace();
        if (ws && ws.platform && ws.platform.currency) return String(ws.platform.currency).toUpperCase();
        const pws = readStudioScopeWorkspace('platform');
        if (pws && pws.platform && pws.platform.currency) return String(pws.platform.currency).toUpperCase();
    } catch { /* ignore */ }
    return 'USD';
}

function studioCurrencySymbol(code) {
    const map = { USD: '$', GHS: 'GH₵', EUR: '€', GBP: '£', NGN: '₦', KES: 'KSh ' };
    const key = String(code || studioCurrencyCode()).toUpperCase();
    return map[key] || `${key} `;
}

const STUDIO_BUILTIN_PORTRAITS = [
    { path: 'assets/portraits/selorm.jpg', label: 'Selorm' },
    { path: 'assets/portraits/ama.jpg', label: 'Ama' },
    { path: 'assets/portraits/kwame.jpg', label: 'Kwame' },
    { path: 'assets/portraits/akosua.jpg', label: 'Akosua' },
    { path: 'assets/portraits/kofi.jpg', label: 'Kofi' },
    { path: 'assets/portraits/abena.jpg', label: 'Abena' },
    { path: 'assets/portraits/yaw.jpg', label: 'Yaw' },
    { path: 'assets/portraits/efua.jpg', label: 'Efua' },
    { path: 'assets/portraits/nana.jpg', label: 'Nana' },
    { path: 'assets/portraits/adwoa.jpg', label: 'Adwoa' },
    { path: 'assets/portraits/kojo.jpg', label: 'Kojo' },
    { path: 'assets/portraits/esi.jpg', label: 'Esi' },
    { path: 'assets/portraits/yaa.jpg', label: 'Yaa' },
    { path: 'assets/portraits/james.jpg', label: 'James' },
    { path: 'assets/portraits/amina.jpg', label: 'Amina' },
    { path: 'assets/portraits/peter.jpg', label: 'Peter' },
    { path: 'assets/portraits/fatuma.jpg', label: 'Fatuma' }
];

function studioAvatarFor(seed, explicitUrl, name) {
    const direct = String(explicitUrl || '').trim();
    if (direct) return direct;
    const lowerName = String(name || '').trim().toLowerCase();
    if (lowerName) {
        const hit = STUDIO_BUILTIN_PORTRAITS.find((p) => lowerName.includes(p.label.toLowerCase()));
        if (hit) return hit.path;
    }
    const key = String(seed || name || 'user').trim().toLowerCase();
    let hash = 0;
    for (let i = 0; i < key.length; i += 1) {
        hash = ((hash * 31) + key.charCodeAt(i)) >>> 0;
    }
    return STUDIO_BUILTIN_PORTRAITS[hash % STUDIO_BUILTIN_PORTRAITS.length].path;
}

function formatStudioMoney(cents, currencyOverride) {
    const sym = studioCurrencySymbol(currencyOverride);
    return `${sym}${Math.round(Number(cents || 0) / 100).toLocaleString()}`;
}

function rememberStudioWorkspace(partial, scope) {
    const active = studioActiveScope(scope);
    const current = readStudioScopeWorkspace(active) || {};
    const next = { ...current, ...(partial || {}) };
    if (partial && partial.organization) next.organization = partial.organization;
    const encoded = JSON.stringify(next);
    if (encoded === JSON.stringify(current)) return next;
    if (active === 'platform' && studioTabViewToken()) {
        try {
            sessionStorage.setItem(STUDIO_TAB_VIEW_WORKSPACE_KEY, encoded);
        } catch {
            /* ignore */
        }
    } else {
        const keys = studioAuthKeys(active);
        localStorage.setItem(keys.workspace, encoded);
    }
    document.dispatchEvent(new CustomEvent('tha-workspace', { detail: next }));
    return next;
}

function mailerUrl() {
    return studioScriptUrl('send.php');
}

let mailerStatusCache = { checked: false, ready: false, error: '', username: '', host: '' };

function isMailerConfigured() {
    return Boolean(mailerStatusCache.ready);
}

function parseMailerPayload(text) {
    const raw = String(text || '').replace(/^\uFEFF/, '').trim();
    if (!raw) return null;
    const asObject = (value) => {
        try {
            const parsed = JSON.parse(value);
            return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
        } catch {
            return null;
        }
    };
    const direct = asObject(raw);
    if (direct) return direct;
    const windowText = raw.length > 12000 ? raw.slice(-12000) : raw;
    const starts = new Set();
    ['"ok"', '"messageId"', '"configured"', '"error"', '"saved"'].forEach((marker) => {
        let from = 0;
        while (from < windowText.length) {
            const at = windowText.indexOf(marker, from);
            if (at < 0) break;
            const brace = windowText.lastIndexOf('{', at);
            if (brace >= 0) starts.add(brace);
            from = at + marker.length;
        }
    });
    const ordered = [...starts].sort((a, b) => a - b);
    for (let i = ordered.length - 1; i >= 0; i -= 1) {
        const start = ordered[i];
        const sliced = windowText.slice(start);
        const parsed = asObject(sliced) || asObject(sliced.slice(0, sliced.lastIndexOf('}') + 1));
        if (parsed && ('ok' in parsed || 'messageId' in parsed || 'error' in parsed || 'configured' in parsed)) {
            return parsed;
        }
    }
    return null;
}

function applyMailerPayload(payload) {
    const data = payload || {};
    mailerStatusCache = {
        checked: true,
        ready: Boolean(data.ok && data.configured),
        username: data.username || '',
        host: data.host || '',
        port: data.port || 587,
        encryption: data.encryption || 'tls',
        provider: data.provider || '',
        mode: data.mode || 'shared',
        ownReady: Boolean(data.ownReady),
        fromEmail: data.fromEmail || '',
        fromName: data.fromName || '',
        replyTo: data.replyTo || '',
        onBehalf: Boolean(data.onBehalf),
        error: data.error || (data.configured ? '' : 'Sending is not set up yet. Open Settings to finish it.')
    };
    return mailerStatusCache;
}

async function refreshMailerStatus() {
    await ensurePhpBackend();
    const url = mailerUrl();
    if (!url) {
        mailerStatusCache = {
            checked: true,
            ready: false,
            username: '',
            host: '',
            error: PHP_NOT_RUNNING_ERROR
        };
        return mailerStatusCache;
    }
    const headers = studioAuthHeaders();
    try {
        const response = await fetch(`${url}${url.includes('?') ? '&' : '?'}_=${Date.now()}`, {
            cache: 'no-store',
            headers
        });
        const text = await response.text();
        if (looksLikePhpSource(text)) {
            setStudioPhpBackend('');
            phpBackendProbe = null;
            await ensurePhpBackend();
            if (mailerUrl() && mailerUrl() !== url) return refreshMailerStatus();
            mailerStatusCache = {
                checked: true,
                ready: false,
                username: '',
                host: '',
                error: PHP_NOT_RUNNING_ERROR
            };
            return mailerStatusCache;
        }
        let payload = parseMailerPayload(text);
        if (!payload) {
            const fallback = await fetch(url, {
                method: 'POST',
                headers: {
                    ...headers,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ action: 'status' })
            });
            const fallbackText = await fallback.text();
            if (looksLikePhpSource(fallbackText)) {
                mailerStatusCache = {
                    checked: true,
                    ready: false,
                    username: '',
                    host: '',
                    error: PHP_NOT_RUNNING_ERROR
                };
                return mailerStatusCache;
            }
            payload = parseMailerPayload(fallbackText);
        }
        if (!payload) {
            mailerStatusCache = {
                checked: true,
                ready: false,
                username: '',
                host: '',
                error: PHP_NOT_RUNNING_ERROR
            };
            return mailerStatusCache;
        }
        return applyMailerPayload(payload);
    } catch {
        mailerStatusCache = {
            checked: true,
            ready: false,
            username: '',
            host: '',
            error: PHP_NOT_RUNNING_ERROR
        };
        return mailerStatusCache;
    }
}

async function postMailer(body) {
    await ensurePhpBackend();
    const url = mailerUrl();
    if (!url) {
        throw Object.assign(new Error(PHP_NOT_RUNNING_ERROR), { status: 0 });
    }
    const response = await fetch(url, {
        method: 'POST',
        headers: studioAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(body)
    });
    const text = await response.text();
    if (looksLikePhpSource(text)) {
        setStudioPhpBackend('');
        phpBackendProbe = null;
        const next = await ensurePhpBackend();
        if (next && mailerUrl() !== url) return postMailer(body);
        throw Object.assign(new Error(PHP_NOT_RUNNING_ERROR), { status: response.status, text: PHP_NOT_RUNNING_ERROR });
    }
    const payload = parseMailerPayload(text);
    if (payload && payload.ok === false) {
        const message = payload.error || `Mail request failed (${response.status})`;
        const error = new Error(message);
        error.status = response.status;
        error.text = message;
        throw error;
    }
    if (payload && (payload.ok === true || payload.messageId || payload.saved || payload.configured)) {
        return payload;
    }
    if (!response.ok) {
        const message = (payload && payload.error) || `Mail request failed (${response.status})`;
        const error = new Error(message);
        error.status = response.status;
        error.text = message;
        throw error;
    }
    if (!payload) {
        const snippet = text.replace(/\s+/g, ' ').trim().slice(0, 140);
        const error = new Error(snippet
            ? `Mail request failed (${response.status}): ${snippet}`
            : `Mail request failed (${response.status})`);
        error.status = response.status;
        error.text = error.message;
        throw error;
    }
    return payload;
}

async function saveBrevoSmtp({ username, password, host, port, encryption, provider, activate }) {
    const body = {
        action: 'save',
        username: String(username || '').trim(),
        password: String(password || '').trim()
    };
    if (host) body.host = String(host).trim();
    if (port) body.port = Number(port);
    if (encryption) body.encryption = String(encryption);
    if (provider) body.provider = String(provider).trim();
    if (activate) body.activate = true;
    return applyMailerPayload(await postMailer(body));
}

async function disconnectOwnSmtp() {
    return applyMailerPayload(await postMailer({ action: 'disconnect' }));
}

function isPublicLogoUrl(value) {
    return /^https?:\/\//i.test(String(value || '').trim());
}

function normalizeOpenTrackUrl(value) {
    return String(value || '').trim().replace(/\/+$/, '');
}

function isLocalTrackHost(url) {
    try {
        const host = new URL(url).hostname.toLowerCase();
        return host === 'localhost' || host === '127.0.0.1' || host === '::1' || host.endsWith('.local');
    } catch {
        return true;
    }
}

function suggestedOpenTrackUrl() {
    return studioScriptUrl('track.php');
}

function getOpenTrackUrl(config = loadCampaignConfig()) {
    const saved = normalizeOpenTrackUrl(config.openTrackUrl);
    const suggested = normalizeOpenTrackUrl(suggestedOpenTrackUrl());
    if (saved && !isLocalTrackHost(saved)) return saved;
    if (suggested && !isLocalTrackHost(suggested)) return suggested;
    return saved || suggested;
}

function isOpenTrackingConfigured(config = loadCampaignConfig()) {
    return /^https?:\/\//i.test(getOpenTrackUrl(config));
}

function openPixelUrlForToken(token, config = loadCampaignConfig()) {
    const base = getOpenTrackUrl(config);
    const id = String(token || '').trim().replace(/[^a-zA-Z0-9_-]/g, '');
    if (!base || !id) return '';
    const sep = base.includes('?') ? '&' : '?';
    return `${base}${sep}t=${encodeURIComponent(id)}`;
}

function backendOpenReportUrl() {
    const base = normalizeOpenTrackUrl(suggestedOpenTrackUrl());
    if (!base) return '';
    const sep = base.includes('?') ? '&' : '?';
    return `${base}${sep}report=1`;
}

function openReportUrl(config = loadCampaignConfig()) {
    const base = getOpenTrackUrl(config);
    if (!base) return '';
    const sep = base.includes('?') ? '&' : '?';
    return `${base}${sep}report=1`;
}

const NOREPLY_SUBJECT_PREFIX = 'NoReply:';
const NOREPLY_INBOX_NOTICE = 'This inbox is not monitored. You will not receive a reply.';

/** The server enforces the real From address; this mirrors it so history and previews match what was sent. */
function resolveCampaignSender({ repliesEnabled = true, fromName = '', fromEmail = '', replyTo = '' } = {}) {
    const sender = studioSender();
    const name = String(fromName || sender.fromName).trim() || sender.fromName;
    const requested = String(fromEmail || '').trim().toLowerCase();
    const allowed = Array.isArray(sender.senderEmails) ? sender.senderEmails : [];
    const chosenFrom = requested && (allowed.includes(requested) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(requested))
        ? requested
        : sender.fromEmail;
    if (repliesEnabled) {
        return {
            from_name: name,
            from_email: chosenFrom,
            reply_to: String(replyTo || sender.replyTo || chosenFrom).trim() || chosenFrom,
            no_reply: false
        };
    }
    return {
        from_name: name,
        from_email: sender.noreplyEmail || chosenFrom,
        reply_to: '',
        no_reply: true
    };
}

function applyNoReplyInboxCues(repliesEnabled, subject, message) {
    let nextSubject = String(subject || '').trim();
    let nextMessage = String(message || '').trim();
    if (repliesEnabled) {
        return { subject: nextSubject, message: nextMessage };
    }

    nextSubject = nextSubject.replace(/^noreply\s*:\s*/i, '');
    nextSubject = `${NOREPLY_SUBJECT_PREFIX} ${nextSubject}`.trim();
    if (!nextMessage.toLowerCase().startsWith(NOREPLY_INBOX_NOTICE.toLowerCase())) {
        nextMessage = `${NOREPLY_INBOX_NOTICE}\n\n${nextMessage}`;
    }
    return { subject: nextSubject, message: nextMessage };
}

const MAIL_ATTACHMENT_MAX_BYTES = 2 * 1024 * 1024;
const MAIL_MAX_ATTACHMENTS = 5;

function mailErrorText(err) {
    if (!err) return '';
    if (typeof err === 'string') return err;
    return String(err.text || err.message || '');
}

function isRetryableMailError(err) {
    const status = Number(err && err.status || 0);
    const text = mailErrorText(err).toLowerCase();
    if (/not running php|live preview|static server/.test(text)) return false;
    if (/not configured|smtp login|smtp key|authentication|535|invalid credentials|unauthorised|unauthorized|sender|not allowed|recipient|required/.test(text)) {
        return false;
    }
    if (status === 429 || status === 408 || status === 425 || status >= 500) return true;
    if (/too many|rate limit|try again|timeout|temporar|421|450|451|452|busy|throttl/.test(text)) return true;
    if (err && err.name === 'TypeError') return true;
    if (!status && /failed to fetch|network|load failed|networkerror/.test(text)) return true;
    return false;
}

function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            const result = String(reader.result || '');
            const comma = result.indexOf(',');
            resolve(comma >= 0 ? result.slice(comma + 1) : result);
        };
        reader.onerror = () => reject(new Error(`Could not read ${file.name}.`));
        reader.readAsDataURL(file);
    });
}

async function filesToMailAttachments(files = []) {
    const list = Array.isArray(files) ? files.filter(Boolean) : [];
    const attachments = [];
    for (const file of list) {
        attachments.push({
            name: file.name,
            type: file.type || 'application/octet-stream',
            content: await fileToBase64(file)
        });
    }
    return attachments;
}

function campaignMailPayload(recipient, extra = {}) {
    const message = extra.message || '';
    const html = extra.message_html || buildMessageHtml(message, extra.logo_url, extra.open_pixel_url);
    const fromEmail = extra.from_email || '';
    const attachments = Array.isArray(extra.attachments) ? extra.attachments : [];
    return {
        action: extra.action || 'send',
        audience: extra.audience || '',
        to_email: recipient,
        to_name: extra.to_name || recipient,
        from_name: extra.from_name || studioSender().fromName,
        from_email: fromEmail,
        reply_to: extra.no_reply ? '' : (extra.reply_to || ''),
        no_reply: Boolean(extra.no_reply),
        subject: extra.subject || '',
        message,
        message_html: html,
        open_token: extra.open_token || '',
        open_pixel_url: extra.open_pixel_url || '',
        attachments,
        flyers: Array.isArray(extra.flyers) ? extra.flyers : []
    };
}

let mailSlot = Promise.resolve();
let mailNextAt = 0;

function waitForMailSlot() {
    const gap = typeof MAIL_REQUEST_GAP_MS === 'number' ? MAIL_REQUEST_GAP_MS : 1100;
    const ticket = mailSlot.then(async () => {
        const wait = Math.max(0, mailNextAt - Date.now());
        if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
        mailNextAt = Date.now() + gap;
    });
    mailSlot = ticket.then(() => {}, () => {});
    return ticket;
}

async function dispatchCampaignEmail(recipient, extra) {
    return postMailer(campaignMailPayload(recipient, extra));
}

async function sendCampaignEmail(recipient, extra = {}, hooks = {}) {
    const maxAttempts = typeof MAIL_MAX_ATTEMPTS === 'number' ? MAIL_MAX_ATTEMPTS : 8;
    let lastError = null;
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
        if (!extra.parallel) await waitForMailSlot();
        try {
            return await dispatchCampaignEmail(recipient, extra);
        } catch (err) {
            lastError = err;
            if (attempt >= maxAttempts || !isRetryableMailError(err)) throw err;
            const waitMs = Math.min(30000, 1500 * attempt);
            if (hooks && typeof hooks.onRetry === 'function') {
                hooks.onRetry(attempt, maxAttempts, waitMs, err);
            }
            await new Promise((resolve) => setTimeout(resolve, waitMs));
        }
    }
    throw lastError || new Error('Mail request failed');
}

function holdNotice(node, ms) {
    if (!node) return;
    const token = String(Date.now()) + Math.random().toString(16).slice(2);
    node.dataset.noticeToken = token;
    window.setTimeout(() => {
        if (node.dataset.noticeToken !== token) return;
        node.classList.add('hidden');
    }, ms || 6500);
}

const STUDIO_GEO_COUNTRIES = [
    ['GH', 'Ghana', 'Africa/Accra', '+233', 'GHS'],
    ['NG', 'Nigeria', 'Africa/Lagos', '+234', 'NGN'],
    ['KE', 'Kenya', 'Africa/Nairobi', '+254', 'KES'],
    ['ZA', 'South Africa', 'Africa/Johannesburg', '+27', 'USD'],
    ['EG', 'Egypt', 'Africa/Cairo', '+20', 'USD'],
    ['CI', 'Côte d’Ivoire', 'Africa/Abidjan', '+225', 'USD'],
    ['SN', 'Senegal', 'Africa/Dakar', '+221', 'USD'],
    ['UG', 'Uganda', 'Africa/Kampala', '+256', 'USD'],
    ['TZ', 'Tanzania', 'Africa/Dar_es_Salaam', '+255', 'USD'],
    ['RW', 'Rwanda', 'Africa/Kigali', '+250', 'USD'],
    ['ET', 'Ethiopia', 'Africa/Addis_Ababa', '+251', 'USD'],
    ['CM', 'Cameroon', 'Africa/Douala', '+237', 'USD'],
    ['TG', 'Togo', 'Africa/Lome', '+228', 'USD'],
    ['BJ', 'Benin', 'Africa/Porto-Novo', '+229', 'USD'],
    ['BF', 'Burkina Faso', 'Africa/Ouagadougou', '+226', 'USD'],
    ['SL', 'Sierra Leone', 'Africa/Freetown', '+232', 'USD'],
    ['LR', 'Liberia', 'Africa/Monrovia', '+231', 'USD'],
    ['GM', 'Gambia', 'Africa/Banjul', '+220', 'USD'],
    ['ZM', 'Zambia', 'Africa/Lusaka', '+260', 'USD'],
    ['ZW', 'Zimbabwe', 'Africa/Harare', '+263', 'USD'],
    ['BW', 'Botswana', 'Africa/Gaborone', '+267', 'USD'],
    ['NA', 'Namibia', 'Africa/Windhoek', '+264', 'USD'],
    ['MW', 'Malawi', 'Africa/Blantyre', '+265', 'USD'],
    ['MZ', 'Mozambique', 'Africa/Maputo', '+258', 'USD'],
    ['AO', 'Angola', 'Africa/Luanda', '+244', 'USD'],
    ['CD', 'DR Congo', 'Africa/Kinshasa', '+243', 'USD'],
    ['MA', 'Morocco', 'Africa/Casablanca', '+212', 'USD'],
    ['TN', 'Tunisia', 'Africa/Tunis', '+216', 'USD'],
    ['DZ', 'Algeria', 'Africa/Algiers', '+213', 'USD'],
    ['MU', 'Mauritius', 'Indian/Mauritius', '+230', 'USD'],
    ['GB', 'United Kingdom', 'Europe/London', '+44', 'GBP'],
    ['US', 'United States', 'America/New_York', '+1', 'USD'],
    ['CA', 'Canada', 'America/Toronto', '+1', 'USD'],
    ['FR', 'France', 'Europe/Paris', '+33', 'EUR'],
    ['DE', 'Germany', 'Europe/Berlin', '+49', 'EUR'],
    ['ES', 'Spain', 'Europe/Madrid', '+34', 'EUR'],
    ['PT', 'Portugal', 'Europe/Lisbon', '+351', 'EUR'],
    ['IT', 'Italy', 'Europe/Rome', '+39', 'EUR'],
    ['NL', 'Netherlands', 'Europe/Amsterdam', '+31', 'EUR'],
    ['BE', 'Belgium', 'Europe/Brussels', '+32', 'EUR'],
    ['CH', 'Switzerland', 'Europe/Zurich', '+41', 'EUR'],
    ['IE', 'Ireland', 'Europe/Dublin', '+353', 'EUR'],
    ['SE', 'Sweden', 'Europe/Stockholm', '+46', 'EUR'],
    ['NO', 'Norway', 'Europe/Oslo', '+47', 'EUR'],
    ['DK', 'Denmark', 'Europe/Copenhagen', '+45', 'EUR'],
    ['PL', 'Poland', 'Europe/Warsaw', '+48', 'EUR'],
    ['RU', 'Russia', 'Europe/Moscow', '+7', 'USD'],
    ['TR', 'Turkey', 'Europe/Istanbul', '+90', 'USD'],
    ['AE', 'United Arab Emirates', 'Asia/Dubai', '+971', 'USD'],
    ['SA', 'Saudi Arabia', 'Asia/Riyadh', '+966', 'USD'],
    ['QA', 'Qatar', 'Asia/Qatar', '+974', 'USD'],
    ['IN', 'India', 'Asia/Kolkata', '+91', 'USD'],
    ['PK', 'Pakistan', 'Asia/Karachi', '+92', 'USD'],
    ['CN', 'China', 'Asia/Shanghai', '+86', 'USD'],
    ['JP', 'Japan', 'Asia/Tokyo', '+81', 'USD'],
    ['KR', 'South Korea', 'Asia/Seoul', '+82', 'USD'],
    ['SG', 'Singapore', 'Asia/Singapore', '+65', 'USD'],
    ['MY', 'Malaysia', 'Asia/Kuala_Lumpur', '+60', 'USD'],
    ['ID', 'Indonesia', 'Asia/Jakarta', '+62', 'USD'],
    ['PH', 'Philippines', 'Asia/Manila', '+63', 'USD'],
    ['AU', 'Australia', 'Australia/Sydney', '+61', 'USD'],
    ['NZ', 'New Zealand', 'Pacific/Auckland', '+64', 'USD'],
    ['BR', 'Brazil', 'America/Sao_Paulo', '+55', 'USD'],
    ['MX', 'Mexico', 'America/Mexico_City', '+52', 'USD'],
    ['CO', 'Colombia', 'America/Bogota', '+57', 'USD'],
    ['AR', 'Argentina', 'America/Argentina/Buenos_Aires', '+54', 'USD'],
    ['JM', 'Jamaica', 'America/Jamaica', '+1', 'USD']
];

const STUDIO_TZ_TO_CODE = {
    'Africa/Accra': 'GH', 'Africa/Lagos': 'NG', 'Africa/Nairobi': 'KE', 'Africa/Johannesburg': 'ZA',
    'Africa/Cairo': 'EG', 'Africa/Abidjan': 'CI', 'Africa/Dakar': 'SN', 'Africa/Kampala': 'UG',
    'Africa/Dar_es_Salaam': 'TZ', 'Africa/Kigali': 'RW', 'Africa/Addis_Ababa': 'ET', 'Africa/Douala': 'CM',
    'Africa/Lome': 'TG', 'Africa/Porto-Novo': 'BJ', 'Africa/Ouagadougou': 'BF', 'Africa/Freetown': 'SL',
    'Africa/Monrovia': 'LR', 'Africa/Banjul': 'GM', 'Africa/Lusaka': 'ZM', 'Africa/Harare': 'ZW',
    'Africa/Gaborone': 'BW', 'Africa/Windhoek': 'NA', 'Africa/Blantyre': 'MW', 'Africa/Maputo': 'MZ',
    'Africa/Luanda': 'AO', 'Africa/Kinshasa': 'CD', 'Africa/Casablanca': 'MA', 'Africa/Tunis': 'TN',
    'Africa/Algiers': 'DZ', 'Indian/Mauritius': 'MU',
    'Europe/London': 'GB', 'Europe/Paris': 'FR', 'Europe/Berlin': 'DE', 'Europe/Madrid': 'ES',
    'Europe/Lisbon': 'PT', 'Europe/Rome': 'IT', 'Europe/Amsterdam': 'NL', 'Europe/Brussels': 'BE',
    'Europe/Zurich': 'CH', 'Europe/Dublin': 'IE', 'Europe/Stockholm': 'SE', 'Europe/Oslo': 'NO',
    'Europe/Copenhagen': 'DK', 'Europe/Warsaw': 'PL', 'Europe/Moscow': 'RU', 'Europe/Istanbul': 'TR',
    'America/New_York': 'US', 'America/Chicago': 'US', 'America/Denver': 'US', 'America/Los_Angeles': 'US',
    'America/Phoenix': 'US', 'America/Detroit': 'US', 'America/Anchorage': 'US', 'Pacific/Honolulu': 'US',
    'America/Toronto': 'CA', 'America/Vancouver': 'CA', 'America/Montreal': 'CA', 'America/Edmonton': 'CA',
    'America/Sao_Paulo': 'BR', 'America/Mexico_City': 'MX', 'America/Bogota': 'CO', 'America/Argentina/Buenos_Aires': 'AR',
    'America/Jamaica': 'JM', 'Asia/Dubai': 'AE', 'Asia/Riyadh': 'SA', 'Asia/Qatar': 'QA',
    'Asia/Kolkata': 'IN', 'Asia/Calcutta': 'IN', 'Asia/Karachi': 'PK', 'Asia/Shanghai': 'CN',
    'Asia/Tokyo': 'JP', 'Asia/Seoul': 'KR', 'Asia/Singapore': 'SG', 'Asia/Kuala_Lumpur': 'MY',
    'Asia/Jakarta': 'ID', 'Asia/Manila': 'PH', 'Australia/Sydney': 'AU', 'Australia/Melbourne': 'AU',
    'Australia/Brisbane': 'AU', 'Australia/Perth': 'AU', 'Pacific/Auckland': 'NZ'
};

function studioGeoLookupCountry(countryNameOrCode) {
    const q = String(countryNameOrCode || '').trim().toLowerCase();
    if (!q) return null;
    const hit = STUDIO_GEO_COUNTRIES.find((row) => row[0].toLowerCase() === q || row[1].toLowerCase() === q);
    if (!hit) return null;
    return { countryCode: hit[0], country: hit[1], timezone: hit[2], dialCode: hit[3], currency: hit[4] };
}

function studioDetectGeoSync() {
    let timezone = '';
    try {
        timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    } catch { /* ignore */ }
    let code = STUDIO_TZ_TO_CODE[timezone] || '';
    if (!code) {
        try {
            const langs = Array.isArray(navigator.languages) && navigator.languages.length ? navigator.languages : [navigator.language || ''];
            for (const tag of langs) {
                const match = String(tag || '').match(/[-_]([A-Za-z]{2})\b/);
                if (match) {
                    const candidate = match[1].toUpperCase();
                    if (studioGeoLookupCountry(candidate)) {
                        code = candidate;
                        break;
                    }
                }
            }
        } catch { /* ignore */ }
    }
    const serverGeo = window.__STUDIO_SERVER_GEO || null;
    if (serverGeo && serverGeo.countryCode && (!code || timezone === 'UTC' || timezone === 'Etc/UTC' || !timezone)) {
        code = serverGeo.countryCode;
    }
    let entry = studioGeoLookupCountry(code);
    let country = entry ? entry.country : (serverGeo && serverGeo.country ? serverGeo.country : '');
    if (!country && code && typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function') {
        try {
            country = new Intl.DisplayNames(['en'], { type: 'region' }).of(code) || '';
        } catch { /* ignore */ }
    }
    let locale = 'en';
    try {
        const rawLang = String((navigator.languages && navigator.languages[0]) || navigator.language || 'en').slice(0, 2).toLowerCase();
        if (/^(en|fr|es|pt|de|it|nl|pl|ru|tr|ar|hi|zh|ja|ko|sw|ha|id)$/.test(rawLang)) locale = rawLang;
    } catch { /* ignore */ }
    return {
        countryCode: code || (serverGeo && serverGeo.countryCode) || '',
        country: country || 'Ghana',
        timezone: (timezone && timezone !== 'UTC' && timezone !== 'Etc/UTC') ? timezone : ((entry && entry.timezone) || (serverGeo && serverGeo.timezone) || 'Africa/Accra'),
        dialCode: (entry && entry.dialCode) || (serverGeo && serverGeo.dialCode) || '+233',
        currency: (entry && entry.currency) || (serverGeo && serverGeo.currency) || 'USD',
        locale
    };
}

let studioServerGeoPromise = null;

async function studioDetectGeo() {
    const local = studioDetectGeoSync();
    if (!window.__STUDIO_SERVER_GEO && !studioServerGeoPromise) {
        studioServerGeoPromise = (async () => {
            try {
                const url = typeof studioScriptUrl === 'function' ? studioScriptUrl('library.php?view=public_config') : 'library.php?view=public_config';
                const res = await fetch(url, { cache: 'no-store', headers: { 'X-Studio-Key': LIBRARY_WRITE_KEY } });
                const data = await res.json().catch(() => null);
                if (data && data.geo) {
                    window.__STUDIO_SERVER_GEO = data.geo;
                }
            } catch { /* ignore */ }
            return window.__STUDIO_SERVER_GEO;
        })();
    }
    try { await studioServerGeoPromise; } catch { /* ignore */ }
    const merged = studioDetectGeoSync();
    return {
        countryCode: merged.countryCode || local.countryCode,
        country: merged.country || local.country,
        timezone: merged.timezone || local.timezone,
        dialCode: merged.dialCode || local.dialCode,
        currency: merged.currency || local.currency,
        locale: merged.locale || local.locale
    };
}

function ensureStudioCountryDatalist() {
    let dl = document.getElementById('studioCountryList');
    if (dl) return dl;
    if (!document.body) return null;
    dl = document.createElement('datalist');
    dl.id = 'studioCountryList';
    STUDIO_GEO_COUNTRIES.forEach((row) => {
        const opt = document.createElement('option');
        opt.value = row[1];
        dl.appendChild(opt);
    });
    document.body.appendChild(dl);
    return dl;
}

function bindStudioGeoFields({ countryId, timezoneId, phoneId, localeId, force = false } = {}) {
    const countryEl = countryId ? document.getElementById(countryId) : null;
    const tzEl = timezoneId ? document.getElementById(timezoneId) : null;
    const phoneEl = phoneId ? document.getElementById(phoneId) : null;
    const localeEl = localeId ? document.getElementById(localeId) : null;

    if (countryEl && countryEl.tagName === 'INPUT') {
        const dl = ensureStudioCountryDatalist();
        if (dl) countryEl.setAttribute('list', dl.id);
    }

    const applyGeo = (geo) => {
        if (!geo) return;
        if (countryEl && (force || !String(countryEl.value || '').trim()) && geo.country) {
            countryEl.value = geo.country;
        }
        if (tzEl && (force || !String(tzEl.value || '').trim() || tzEl.value === 'UTC') && geo.timezone) {
            if (tzEl.tagName === 'SELECT') {
                if (![...tzEl.options].some((o) => o.value === geo.timezone)) {
                    const opt = document.createElement('option');
                    opt.value = geo.timezone;
                    opt.textContent = geo.timezone.replace(/_/g, ' ');
                    tzEl.prepend(opt);
                }
                tzEl.value = geo.timezone;
                if (typeof enhanceSelect === 'function') enhanceSelect(tzEl);
            } else {
                tzEl.value = geo.timezone;
            }
        }
        if (phoneEl && !String(phoneEl.value || '').trim() && geo.dialCode) {
            phoneEl.placeholder = `${geo.dialCode} 20 000 0000`;
        }
        if (localeEl && force && geo.locale && [...(localeEl.options || [])].some((o) => o.value === geo.locale)) {
            localeEl.value = geo.locale;
        }
    };

    // Instant synchronous fill from browser timezone/locale, then refine with Cloudflare server geo if blank
    applyGeo(studioDetectGeoSync());
    studioDetectGeo().then((geo) => {
        if (countryEl && !countryEl.dataset.userEdited && (!countryEl.value || countryEl.value === 'Ghana' && geo.country !== 'Ghana' && window.__STUDIO_SERVER_GEO && window.__STUDIO_SERVER_GEO.country)) {
            countryEl.value = geo.country;
        }
        if (tzEl && !tzEl.dataset.userEdited && (!tzEl.value || tzEl.value === 'UTC')) {
            applyGeo(geo);
        }
    });

    if (countryEl && !countryEl.dataset.geoBound) {
        countryEl.dataset.geoBound = '1';
        countryEl.addEventListener('input', () => {
            countryEl.dataset.userEdited = '1';
            const match = studioGeoLookupCountry(countryEl.value);
            if (!match) return;
            if (tzEl && !tzEl.dataset.userEdited && match.timezone) {
                if (tzEl.tagName === 'SELECT') {
                    if (![...tzEl.options].some((o) => o.value === match.timezone)) {
                        const opt = document.createElement('option');
                        opt.value = match.timezone;
                        opt.textContent = match.timezone.replace(/_/g, ' ');
                        tzEl.prepend(opt);
                    }
                    tzEl.value = match.timezone;
                    if (typeof enhanceSelect === 'function') enhanceSelect(tzEl);
                } else {
                    tzEl.value = match.timezone;
                }
            }
            if (phoneEl && !phoneEl.value && match.dialCode) {
                phoneEl.placeholder = `${match.dialCode} 20 000 0000`;
            }
        });
    }
    if (tzEl && !tzEl.dataset.geoBound) {
        tzEl.dataset.geoBound = '1';
        tzEl.addEventListener('change', () => { tzEl.dataset.userEdited = '1'; });
    }
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const span = document.createElement('span');
    span.textContent = message;
    toast.appendChild(span);
    container.appendChild(toast);

    const life = type === 'error' ? 7000 : 4500;
    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s reverse';
        setTimeout(() => toast.remove(), 300);
    }, life);
}
