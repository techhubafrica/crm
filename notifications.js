let noticeItems = [];
let noticeFilter = 'all';
let noticeLoading = false;
let noticeOpenId = 0;
const noticeSelected = new Set();

const NOTICE_KINDS = {
    support: 'Support',
    access: 'Access',
    admin: 'Admin',
    billing: 'Billing',
    mail: 'Mail',
    plan: 'Plan',
    signup: 'Signup'
};

function noticeWhen(ms) {
    const value = Number(ms || 0);
    if (!value) return '';
    const minutes = Math.round((Date.now() - value) / 60000);
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 36) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
    if (typeof formatStudioDate === 'function') return formatStudioDate(value);
    return new Date(value).toLocaleDateString();
}

function noticeKind(item) {
    return NOTICE_KINDS[item && item.kind] || 'Update';
}

function noticeUnread() {
    return noticeItems.filter((item) => !item.readAt).length;
}

function noticeVisible(preview) {
    const source = preview || noticeFilter !== 'unread'
        ? noticeItems
        : noticeItems.filter((item) => !item.readAt);
    return preview ? source.slice(0, 5) : source;
}

function noticeById(id) {
    return noticeItems.find((entry) => Number(entry.id) === Number(id)) || null;
}

function paintNoticeRows(host, items) {
    host.innerHTML = '';
    const preview = Boolean(host.closest('[data-notice-board]') && host.closest('[data-notice-board]').getAttribute('data-notice-board') === 'preview');
    if (!items.length) {
        const empty = document.createElement('p');
        empty.className = 'field-hint notice-empty';
        if (!noticeItems.length && noticeLoading) empty.textContent = 'Loading notifications…';
        else if (preview) empty.textContent = 'No notifications yet.';
        else if (noticeFilter === 'unread') empty.textContent = 'You are caught up.';
        else empty.textContent = 'No notifications yet. Support and workspace changes land here.';
        host.appendChild(empty);
        return;
    }
    items.forEach((item) => {
        const row = document.createElement('div');
        row.className = `notice-row${item.readAt ? '' : ' is-unread'}`;
        const check = document.createElement('input');
        check.type = 'checkbox';
        check.className = 'notice-check';
        check.setAttribute('data-notice-check', String(item.id));
        check.checked = noticeSelected.has(Number(item.id));
        check.setAttribute('aria-label', `Select ${item.title || 'notification'}`);
        const mark = document.createElement('span');
        mark.className = 'notice-mark';
        mark.setAttribute('aria-hidden', 'true');
        const copy = document.createElement('button');
        copy.type = 'button';
        copy.className = 'notice-copy';
        copy.setAttribute('data-notice-open-id', String(item.id));
        const title = document.createElement('strong');
        title.textContent = item.title || 'Update';
        const body = document.createElement('span');
        body.textContent = item.body ? `${noticeKind(item)} · ${item.body}` : noticeKind(item);
        copy.append(title, body);
        const when = document.createElement('time');
        when.className = 'notice-when';
        when.textContent = noticeWhen(item.at);
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'notice-remove';
        remove.setAttribute('data-notice-remove', String(item.id));
        remove.textContent = 'Delete';
        row.append(check, mark, copy, when, remove);
        host.appendChild(row);
    });
}

function syncNoticeTools() {
    const unread = noticeUnread();
    document.querySelectorAll('[data-notice-board]').forEach((board) => {
        const preview = board.getAttribute('data-notice-board') === 'preview';
        const items = noticeVisible(preview);
        const ids = items.map((item) => Number(item.id));
        const picked = ids.filter((id) => noticeSelected.has(id));
        const count = board.querySelector('[data-notice-count]');
        if (count) count.textContent = unread ? `${unread} unread` : 'All caught up';
        const open = board.querySelector('[data-notice-open]');
        if (open) open.textContent = unread ? `${unread} unread` : 'Open';
        const select = board.querySelector('[data-notice-select]');
        if (select) {
            select.checked = ids.length > 0 && picked.length === ids.length;
            select.indeterminate = picked.length > 0 && picked.length < ids.length;
            select.disabled = ids.length === 0;
        }
        const remove = board.querySelector('[data-notice-delete]');
        if (remove) {
            remove.disabled = picked.length === 0;
            remove.textContent = picked.length ? `Delete ${picked.length}` : 'Delete';
        }
    });
    document.querySelectorAll('[data-notice-filter]').forEach((button) => {
        button.classList.toggle('is-on', button.getAttribute('data-notice-filter') === noticeFilter);
    });
}

function paintNoticeBoards() {
    document.querySelectorAll('[data-notice-board]').forEach((board) => {
        const list = board.querySelector('[data-notice-list]');
        if (!list) return;
        const preview = board.getAttribute('data-notice-board') === 'preview';
        paintNoticeRows(list, noticeVisible(preview));
    });
    syncNoticeTools();
}

async function refreshNoticePage() {
    if (typeof studioFetchView !== 'function') return;
    if (!document.querySelector('[data-notice-board]')) return;
    noticeLoading = true;
    try {
        const payload = await studioFetchView('notifications', typeof notificationScopeParams === 'function' ? notificationScopeParams() : {});
        noticeItems = payload && Array.isArray(payload.notifications) ? payload.notifications : [];
    } catch {
        noticeItems = [];
    }
    noticeLoading = false;
    const known = new Set(noticeItems.map((item) => Number(item.id)));
    Array.from(noticeSelected).forEach((id) => {
        if (!known.has(id)) noticeSelected.delete(id);
    });
    if (noticeOpenId && !known.has(noticeOpenId)) {
        noticeOpenId = 0;
        if (typeof closeNoticeModal === 'function') closeNoticeModal();
    }
    paintNoticeBoards();
}

async function openStudioNotice(id) {
    const numeric = Number(id);
    const item = noticeById(numeric);
    if (!item) return;
    noticeOpenId = numeric;
    if (!item.readAt && typeof postLibrary === 'function') {
        const scope = typeof notificationScopeParams === 'function' ? notificationScopeParams() : {};
        await postLibrary({ kind: 'help', action: 'read', item: { id: numeric, ...scope } }, { announce: false });
        item.readAt = Date.now();
        if (typeof refreshNotificationFeed === 'function') refreshNotificationFeed();
        paintNoticeBoards();
    }
    if (typeof noticeIsSupport === 'function' && noticeIsSupport(item)) {
        if (typeof openStudioSupportPage === 'function') openStudioSupportPage();
        return;
    }
    if (typeof showNoticeModal === 'function') showNoticeModal(item);
}

async function deleteNotices(ids) {
    const clean = Array.from(new Set(ids.map(Number).filter((id) => id > 0)));
    if (!clean.length || typeof postLibrary !== 'function') return;
    const label = clean.length === 1
        ? `Delete “${(noticeById(clean[0]) || {}).title || 'this notification'}”?`
        : `Delete ${clean.length} notifications?`;
    if (!window.confirm(`${label} This cannot be undone.`)) return;
    const scope = typeof notificationScopeParams === 'function' ? notificationScopeParams() : {};
    await postLibrary({ kind: 'help', action: 'delete', item: { ids: clean, ...scope } }, { announce: false });
    clean.forEach((id) => noticeSelected.delete(id));
    if (clean.includes(noticeOpenId)) noticeOpenId = 0;
    if (typeof refreshNotificationFeed === 'function') refreshNotificationFeed();
    await refreshNoticePage();
}

window.refreshNoticePage = refreshNoticePage;
window.openStudioNotice = openStudioNotice;

document.addEventListener('change', (event) => {
    const check = event.target.closest('[data-notice-check]');
    if (check) {
        const id = Number(check.getAttribute('data-notice-check'));
        if (check.checked) noticeSelected.add(id);
        else noticeSelected.delete(id);
        syncNoticeTools();
        return;
    }
    const select = event.target.closest('[data-notice-select]');
    if (!select) return;
    const board = select.closest('[data-notice-board]');
    if (!board) return;
    const preview = board.getAttribute('data-notice-board') === 'preview';
    noticeVisible(preview).forEach((item) => {
        const id = Number(item.id);
        if (select.checked) noticeSelected.add(id);
        else noticeSelected.delete(id);
    });
    paintNoticeBoards();
});

document.addEventListener('click', async (event) => {
    const filter = event.target.closest('[data-notice-filter]');
    if (filter) {
        noticeFilter = filter.getAttribute('data-notice-filter') === 'unread' ? 'unread' : 'all';
        paintNoticeBoards();
        return;
    }
    if (event.target.closest('[data-notice-close]')) {
        noticeOpenId = 0;
        if (typeof closeNoticeModal === 'function') closeNoticeModal();
        return;
    }
    const readAll = event.target.closest('[data-notice-read]');
    if (readAll) {
        if (typeof postLibrary !== 'function') return;
        readAll.disabled = true;
        try {
            const scope = typeof notificationScopeParams === 'function' ? notificationScopeParams() : {};
            await postLibrary({ kind: 'help', action: 'read', item: { all: true, ...scope } }, { announce: false });
            if (typeof refreshNotificationFeed === 'function') refreshNotificationFeed();
            await refreshNoticePage();
        } finally {
            readAll.disabled = false;
        }
        return;
    }
    const remove = event.target.closest('[data-notice-remove]');
    if (remove) {
        event.preventDefault();
        await deleteNotices([Number(remove.getAttribute('data-notice-remove'))]);
        return;
    }
    const removeSelected = event.target.closest('[data-notice-delete]');
    if (removeSelected) {
        const board = removeSelected.closest('[data-notice-board]');
        const preview = board && board.getAttribute('data-notice-board') === 'preview';
        const ids = noticeVisible(Boolean(preview))
            .map((item) => Number(item.id))
            .filter((id) => noticeSelected.has(id));
        await deleteNotices(ids);
        return;
    }
    const opener = event.target.closest('[data-notice-open-id]');
    if (!opener) return;
    event.preventDefault();
    await openStudioNotice(Number(opener.getAttribute('data-notice-open-id')));
});

document.addEventListener('DOMContentLoaded', async () => {
    const here = typeof pageFileName === 'function' ? pageFileName(window.location.href) : '';
    const workspace = typeof readStudioWorkspace === 'function' ? readStudioWorkspace() : null;
    const away = typeof platformAwayFromHome === 'function' && platformAwayFromHome();
    if ((here === 'notifications' || here === 'notifications.html') && workspace && workspace.role === 'platform' && !away) {
        window.location.replace('admin#notifications');
        return;
    }
    await refreshNoticePage();
    let pending = 0;
    try { pending = Number(sessionStorage.getItem('tha_notice_open') || 0); } catch (err) { pending = 0; }
    if (pending && noticeById(pending)) {
        try { sessionStorage.removeItem('tha_notice_open'); } catch (err) { /* ignore */ }
        await openStudioNotice(pending);
    }
});
