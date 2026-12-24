const INBOX_VIEWS = ['all', 'action', 'mentions', 'replied', 'resolved', 'starred', 'archived', 'spam'];
const INBOX_LABELS = {
    all: 'All',
    action: 'Needs action',
    mentions: 'Mentions',
    replied: 'Replied',
    resolved: 'Resolved',
    starred: 'Starred',
    archived: 'Archived',
    spam: 'Spam'
};
const STATUS_LABELS = {
    open: 'Open',
    action: 'Needs action',
    replied: 'Replied',
    resolved: 'Resolved',
    spam: 'Spam'
};
const INBOX_COPY = {
    all: {
        lead: 'Every reply that is still in the inbox.',
        title: 'No replies yet',
        body: 'When someone uses the response link in a message, the thread shows up here with their name and email.'
    },
    action: {
        lead: 'Replies a teammate still has to handle.',
        title: 'Nothing needs action',
        body: 'Mark a reply as Needs action when someone on the team should pick it up.'
    },
    mentions: {
        lead: 'Internal notes that name a teammate with @.',
        title: 'No mentions',
        body: 'Write @ and a name in an internal note. The person who replied never sees that note.'
    },
    replied: {
        lead: 'Threads this team has already answered.',
        title: 'No replied threads',
        body: 'Mark a reply as replied once someone has written back.'
    },
    resolved: {
        lead: 'Threads that are finished.',
        title: 'Nothing is resolved',
        body: 'Resolved replies leave the working inbox and stay here for the record.'
    },
    starred: {
        lead: 'Replies you pinned for later.',
        title: 'No starred replies',
        body: 'Star a thread when you want it easy to find again.'
    },
    archived: {
        lead: 'Replies tucked out of the working inbox.',
        title: 'Nothing is archived',
        body: 'Archive a thread when you are done with it but may need it again.'
    },
    spam: {
        lead: 'Replies set aside as unwanted.',
        title: 'Spam is empty',
        body: 'Move a reply here when it should stay out of the working inbox.'
    }
};

let inboxView = 'all';
let inboxReplies = [];

function inboxStoreKey() {
    const workspace = typeof readStudioWorkspace === 'function' ? readStudioWorkspace() : null;
    const org = workspace && workspace.organization && workspace.organization.id ? workspace.organization.id : 'local';
    return `tha_inbox_meta_${org}`;
}

function readInboxMeta() {
    try {
        const parsed = JSON.parse(localStorage.getItem(inboxStoreKey()) || '{}');
        return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
        return {};
    }
}

function writeInboxMeta(meta) {
    localStorage.setItem(inboxStoreKey(), JSON.stringify(meta));
}

function replyRecord(reply) {
    const stored = readInboxMeta()[String(reply.id)] || {};
    const status = stored.status || reply.status || 'open';
    return {
        status: STATUS_LABELS[status] ? status : 'open',
        note: stored.note != null ? stored.note : (reply.notes || ''),
        starred: stored.starred != null ? Boolean(stored.starred) : Boolean(reply.starred),
        archived: stored.archived != null ? Boolean(stored.archived) : Boolean(reply.archived),
        labels: stored.labels != null ? stored.labels : (reply.labels || ''),
        assignedTo: stored.assignedTo != null ? stored.assignedTo : (reply.assignedTo || 0)
    };
}

function saveReplyMeta(id, patch) {
    const meta = readInboxMeta();
    const current = meta[String(id)] || {};
    meta[String(id)] = { ...current, ...patch };
    writeInboxMeta(meta);
}

function replyMatches(reply, view) {
    const state = replyRecord(reply);
    if (view === 'spam') return state.status === 'spam';
    if (view === 'archived') return state.archived && state.status !== 'spam';
    if (state.status === 'spam' || state.archived) return false;
    if (view === 'action') return state.status === 'action';
    if (view === 'replied') return state.status === 'replied';
    if (view === 'resolved') return state.status === 'resolved';
    if (view === 'mentions') return String(state.note || '').includes('@');
    if (view === 'starred') return state.starred;
    return true;
}

function inboxCount(view) {
    return inboxReplies.filter((reply) => replyMatches(reply, view)).length;
}

function paintInboxChrome() {
    const desk = document.getElementById('inboxDesk');
    if (desk) desk.setAttribute('data-view', inboxView);
    INBOX_VIEWS.forEach((view) => {
        const node = document.querySelector(`[data-inbox-count="${view}"]`);
        if (!node) return;
        const count = inboxCount(view);
        node.textContent = String(count);
        node.classList.toggle('is-zero', count === 0);
    });
    document.querySelectorAll('#inboxTabs .inbox-tab').forEach((item) => {
        const on = item.getAttribute('data-view') === inboxView;
        item.classList.toggle('is-active', on);
        item.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    const summary = document.getElementById('inboxSummary');
    const copy = INBOX_COPY[inboxView] || INBOX_COPY.all;
    if (summary) {
        const count = inboxCount(inboxView);
        summary.textContent = `${copy.lead} ${count} ${count === 1 ? 'reply' : 'replies'}.`;
    }
}

function paintInboxEmpty(host) {
    const copy = INBOX_COPY[inboxView] || INBOX_COPY.all;
    const panel = document.createElement('article');
    panel.className = `inbox-empty inbox-empty--${inboxView}`;
    const mark = document.createElement('span');
    mark.className = 'inbox-empty-mark';
    mark.setAttribute('aria-hidden', 'true');
    const icon = document.querySelector(`#inboxTabs [data-view="${inboxView}"] svg`);
    if (icon) mark.appendChild(icon.cloneNode(true));
    const title = document.createElement('h2');
    title.textContent = copy.title;
    const body = document.createElement('p');
    body.textContent = inboxReplies.length
        ? `${copy.body} Switch to All to see the rest of the inbox.`
        : copy.body;
    panel.append(mark, title, body);
    host.appendChild(panel);
}

function setInboxView(view) {
    inboxView = INBOX_VIEWS.includes(view) ? view : 'all';
    const next = `${location.pathname}${location.search}${inboxView === 'all' ? '' : `#${inboxView}`}`;
    const here = `${location.pathname}${location.search}${location.hash}`;
    if (here !== next) history.replaceState(null, '', next);
    renderReplies(inboxReplies);
}

function renderReplies(list) {
    inboxReplies = list || [];
    paintInboxChrome();
    const host = document.getElementById('replyList');
    if (!host) return;
    host.innerHTML = '';
    const visible = inboxReplies.filter((reply) => replyMatches(reply, inboxView));
    if (!visible.length) {
        paintInboxEmpty(host);
        return;
    }
    visible.forEach((reply) => {
        const state = replyRecord(reply);
        const card = document.createElement('article');
        card.className = 'reply-card glass-card thread-card';
        const title = document.createElement('h2');
        title.textContent = reply.subject || 'Reply';
        const status = document.createElement('span');
        status.className = `thread-status thread-status--${state.status || 'open'}`;
        status.textContent = STATUS_LABELS[state.status] || 'Open';
        const metaLine = document.createElement('p');
        metaLine.className = 'field-hint';
        const when = reply.receivedAt ? new Date(reply.receivedAt).toLocaleString() : '';
        metaLine.textContent = `${reply.fromName || ''} ${reply.fromEmail || ''} · ${when}`;
        const body = document.createElement('p');
        body.className = 'thread-body';
        body.textContent = reply.body || '';
        const tags = document.createElement('div');
        tags.className = 'row-actions tight-actions';
        const persist = (patch, message) => {
            const next = { ...state, ...patch };
            saveReplyMeta(reply.id, next);
            if (typeof postLibrary === 'function') {
                postLibrary({
                    kind: 'replies',
                    action: 'update',
                    item: {
                        id: reply.id,
                        starred: next.starred,
                        archived: next.archived,
                        labels: next.labels,
                        assignedTo: next.assignedTo,
                        notes: next.note,
                        status: next.status
                    }
                }, { announce: false });
            }
            Object.assign(reply, {
                starred: next.starred,
                archived: next.archived,
                labels: next.labels,
                assignedTo: next.assignedTo,
                notes: next.note,
                status: next.status
            });
            if (message) showToast(message, 'success');
            renderReplies(inboxReplies);
        };
        [
            ['replied', 'Mark as replied', 'Marked as replied.'],
            ['action', 'Needs action', 'Marked as needs action.'],
            ['resolved', 'Resolved', 'Marked as resolved.'],
            ['spam', 'Spam', 'Moved to Spam.']
        ].forEach(([value, label, message]) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'btn-secondary btn-small';
            button.textContent = label;
            button.setAttribute('aria-pressed', state.status === value ? 'true' : 'false');
            button.addEventListener('click', () => persist({ status: value }, message));
            tags.appendChild(button);
        });
        const noteLabel = document.createElement('label');
        noteLabel.className = 'form-label';
        noteLabel.textContent = 'Internal note';
        const note = document.createElement('textarea');
        note.className = 'modern-input';
        note.rows = 2;
        note.placeholder = '@Sarah, this stays inside the institution.';
        note.value = state.note || '';
        const saveNote = document.createElement('button');
        saveNote.type = 'button';
        saveNote.className = 'btn-secondary btn-small';
        saveNote.textContent = 'Save note';
        saveNote.addEventListener('click', () => persist({ note: note.value }, 'Internal note saved. The sender cannot see it.'));
        const star = document.createElement('button');
        star.type = 'button';
        star.className = 'btn-secondary btn-small';
        star.textContent = state.starred ? 'Unstar' : 'Star';
        star.setAttribute('aria-pressed', state.starred ? 'true' : 'false');
        star.addEventListener('click', () => persist({ starred: !state.starred }, state.starred ? 'Star removed.' : 'Starred.'));
        const archive = document.createElement('button');
        archive.type = 'button';
        archive.className = 'btn-secondary btn-small';
        archive.textContent = state.archived ? 'Unarchive' : 'Archive';
        archive.setAttribute('aria-pressed', state.archived ? 'true' : 'false');
        archive.addEventListener('click', () => persist({ archived: !state.archived }, state.archived ? 'Restored to the inbox.' : 'Archived.'));
        tags.prepend(star, archive);
        const hint = document.createElement('p');
        hint.className = 'field-hint';
        hint.textContent = 'Stars, archive, and notes stay on this institution. They are not sent to the person who replied.';
        card.append(title, status, metaLine, body, tags, noteLabel, note, saveNote, hint);
        host.appendChild(card);
    });
}

async function loadReplies() {
    const payload = await studioFetchView('replies');
    renderReplies(payload.replies || []);
}

function viewFromLocation() {
    const hash = (location.hash || '').replace(/^#/, '');
    return INBOX_VIEWS.includes(hash) ? hash : 'all';
}

document.addEventListener('DOMContentLoaded', () => {
    inboxView = viewFromLocation();
    const tabs = document.getElementById('inboxTabs');
    if (tabs) {
        tabs.addEventListener('click', (event) => {
            const tab = event.target.closest('.inbox-tab');
            if (!tab || !tabs.contains(tab)) return;
            setInboxView(tab.getAttribute('data-view') || 'all');
        });
        tabs.addEventListener('keydown', (event) => {
            if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
            const buttons = [...tabs.querySelectorAll('.inbox-tab')];
            const index = buttons.findIndex((button) => button.getAttribute('data-view') === inboxView);
            if (index < 0) return;
            event.preventDefault();
            const step = event.key === 'ArrowRight' ? 1 : -1;
            const next = buttons[(index + step + buttons.length) % buttons.length];
            setInboxView(next.getAttribute('data-view') || 'all');
            next.focus();
        });
    }
    window.addEventListener('hashchange', () => {
        const next = viewFromLocation();
        if (next !== inboxView) setInboxView(next);
    });
    const form = document.getElementById('manualReply');
    if (form) {
        form.addEventListener('submit', async (event) => {
            event.preventDefault();
            await postLibrary({
                kind: 'replies',
                action: 'create',
                item: {
                    fromEmail: document.getElementById('manualEmail').value.trim(),
                    subject: document.getElementById('manualSubject').value.trim(),
                    body: document.getElementById('manualBody').value.trim()
                }
            }, { announce: true });
            event.target.reset();
            showToast('Reply logged on this institution.', 'success');
            setInboxView('all');
            loadReplies();
        });
    }
    const expBtn = document.getElementById('responsesExportCsv');
    if (expBtn) {
        expBtn.addEventListener('click', () => {
            const list = Array.isArray(inboxReplies) ? inboxReplies : [];
            window.studioExportCsv(
                'responses-inbox',
                ['ID', 'From Name', 'From Email', 'Subject', 'Status', 'Starred', 'Message', 'Received At'],
                list.map((r) => [r.id || '', r.fromName || '', r.fromEmail || '', r.subject || '', r.status || 'open', r.starred ? 'Yes' : 'No', r.body || '', r.createdAt ? new Date(Number(r.createdAt)).toISOString() : ''])
            );
        });
    }
    loadReplies().catch((err) => showToast(err.message, 'error'));
});

document.addEventListener('tha-locale', () => {
    if (inboxReplies) renderReplies(inboxReplies);
    if (typeof applyStudioLocale === 'function') applyStudioLocale(document);
});
