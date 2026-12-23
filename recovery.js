const BOARD_META = {
    trash: {
        label: 'Trash',
        lead: 'Items stay here for 30 days, then move to the Recovery Vault. Select one or more to delete forever.'
    },
    vault: {
        label: 'Recovery Vault',
        lead: 'Past the trash window. Restore items, or select several and delete them forever.'
    },
    archived: {
        label: 'Archive',
        lead: 'Hidden on purpose. Restore when you need them, or select several and delete them forever.'
    }
};

let activeBoard = 'trash';
let retentionData = { trash: [], vault: [], archived: [] };
let selected = new Set();

function itemKey(item) {
    return `${item.table}::${item.id}`;
}

function parseItemKey(key) {
    const split = String(key || '').indexOf('::');
    if (split < 0) return null;
    return { table: key.slice(0, split), id: key.slice(split + 2) };
}

function tableLabel(table) {
    const labels = {
        campaigns: 'Send',
        templates: 'Template',
        events: 'Audience',
        segments: 'Group',
        contacts: 'Contact'
    };
    return labels[table] || table;
}

function moveTabInk() {
    const active = document.querySelector('.dir-tabs .dir-tab.is-active');
    const ink = document.querySelector('.dir-tabs .dir-tab-ink');
    if (!active || !ink) return;
    ink.style.width = `${active.offsetWidth}px`;
    ink.style.height = `${active.offsetHeight}px`;
    ink.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop}px)`;
}

function updateTabCounts() {
    const set = (id, key) => {
        const node = document.getElementById(id);
        if (node) node.textContent = String((retentionData[key] || []).length);
    };
    set('tabCountTrash', 'trash');
    set('tabCountVault', 'vault');
    set('tabCountArchived', 'archived');
}

function canPurgeBoard(board) {
    return board === 'trash' || board === 'vault' || board === 'archived';
}

function boardRows() {
    return retentionData[activeBoard] || [];
}

function pruneSelection() {
    const valid = new Set(boardRows().map((item) => itemKey(item)));
    selected = new Set([...selected].filter((key) => valid.has(key)));
}

function updateSelectionUi() {
    const rows = boardRows();
    const selectAll = document.getElementById('recoverySelectAll');
    const deleteSelected = document.getElementById('recoveryDeleteSelected');
    const selectedCount = selected.size;
    const visibleSelected = rows.filter((item) => selected.has(itemKey(item))).length;

    if (deleteSelected) {
        deleteSelected.disabled = selectedCount === 0 || !canPurgeBoard(activeBoard);
        deleteSelected.textContent = selectedCount
            ? `Delete selected forever (${selectedCount})`
            : 'Delete selected forever';
        deleteSelected.classList.toggle('hidden', !canPurgeBoard(activeBoard));
    }
    if (selectAll) {
        selectAll.disabled = rows.length === 0 || !canPurgeBoard(activeBoard);
        selectAll.checked = rows.length > 0 && visibleSelected === rows.length;
        selectAll.indeterminate = visibleSelected > 0 && visibleSelected < rows.length;
        const wrap = selectAll.closest('.recovery-select-all');
        if (wrap) wrap.classList.toggle('hidden', !canPurgeBoard(activeBoard));
    }
}

function setActiveBoard(key) {
    if (!BOARD_META[key]) return;
    activeBoard = key;
    selected = new Set();
    document.querySelectorAll('.dir-tabs [data-board]').forEach((button) => {
        const on = button.dataset.board === key;
        button.classList.toggle('is-active', on);
        button.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    const meta = BOARD_META[key];
    const title = document.getElementById('retentionTitle');
    const lead = document.getElementById('retentionLead');
    if (title) title.textContent = meta.label;
    if (lead) lead.textContent = meta.lead;
    renderList();
    moveTabInk();
}

function clearLocalMarkers(item) {
    if (item.table !== 'templates' && item.table !== 'events' && item.table !== 'campaigns') return;
    if (typeof clearLibraryTombstone === 'function') {
        clearLibraryTombstone(item.table === 'campaigns' ? 'history' : item.table, item.id);
    }
    if (item.table === 'campaigns' && typeof historyDeletePending !== 'undefined') {
        historyDeletePending.delete(item.id);
    }
    if (item.table === 'campaigns' && typeof clearHistoryEmailTombstones === 'function') {
        clearHistoryEmailTombstones(item.id);
    }
    if (item.table === 'campaigns' && typeof historyUpsertPending !== 'undefined') {
        historyUpsertPending.delete(item.id);
    }
    if (item.table === 'campaigns' && typeof historySyncState !== 'undefined' && historySyncState.delete) {
        historySyncState.delete(item.id);
    }
}

function renderList() {
    const host = document.getElementById('retentionBoard');
    if (!host) return;
    pruneSelection();
    host.innerHTML = '';
    const rows = boardRows();
    if (!rows.length) {
        const empty = document.createElement('p');
        empty.className = 'field-hint';
        const emptyCopy = {
            trash: 'Trash is empty. Deleted items stay here for 30 days.',
            vault: 'The Recovery Vault is empty.',
            archived: 'Nothing is archived.'
        };
        empty.textContent = emptyCopy[activeBoard] || 'Nothing here.';
        host.appendChild(empty);
        updateSelectionUi();
        return;
    }
    rows.forEach((item) => {
        const key = itemKey(item);
        const card = document.createElement('article');
        card.className = 'board-card recovery-row';
        if (selected.has(key)) card.classList.add('is-selected');

        if (canPurgeBoard(activeBoard)) {
            const pick = document.createElement('label');
            pick.className = 'recovery-row-check';
            const box = document.createElement('input');
            box.type = 'checkbox';
            box.checked = selected.has(key);
            box.addEventListener('change', () => {
                if (box.checked) selected.add(key);
                else selected.delete(key);
                card.classList.toggle('is-selected', box.checked);
                updateSelectionUi();
            });
            pick.appendChild(box);
            card.appendChild(pick);
        }

        const copy = document.createElement('div');
        copy.className = 'recovery-row-copy';
        const name = document.createElement('strong');
        name.textContent = item.label || item.id;
        const meta = document.createElement('p');
        meta.className = 'field-hint';
        const leave = activeBoard === 'trash' && item.purgeAfter
            ? ` · leaves Trash ${new Date(item.purgeAfter).toLocaleDateString()}`
            : '';
        meta.textContent = `${tableLabel(item.table)}${leave}`;
        copy.append(name, meta);

        const actions = document.createElement('div');
        actions.className = 'recovery-row-actions';

        const restore = document.createElement('button');
        restore.type = 'button';
        restore.className = 'btn-secondary btn-small';
        restore.textContent = 'Restore';
        restore.addEventListener('click', () => restoreItem(item, restore));
        actions.appendChild(restore);

        if (canPurgeBoard(activeBoard)) {
            const purge = document.createElement('button');
            purge.type = 'button';
            purge.className = 'btn-secondary btn-small is-danger';
            purge.textContent = 'Delete forever';
            purge.addEventListener('click', () => purgeItems([item]));
            actions.appendChild(purge);
        }

        card.append(copy, actions);
        host.appendChild(card);
    });
    updateSelectionUi();
}

async function restoreItem(item, button) {
    button.disabled = true;
    try {
        const payload = typeof studioAction === 'function'
            ? await studioAction({ kind: 'retention', action: 'restore', table: item.table, id: item.id })
            : await postLibrary({ kind: 'retention', action: 'restore', table: item.table, id: item.id }, { announce: true });
        if (!payload || payload.ok === false) {
            throw new Error((payload && payload.error) || 'Could not restore that item.');
        }
        clearLocalMarkers(item);
        selected.delete(itemKey(item));
        showToast('Restored to the workspace.', 'success');
        if (payload.retention) applyRetention(payload.retention);
        else await loadBoard();
        if (typeof refreshSharedLibrary === 'function') {
            await refreshSharedLibrary();
        }
        if (payload.retention) applyRetention(payload.retention);
        else await loadBoard();
    } catch (err) {
        showToast(err && err.message ? err.message : 'Could not restore that item.', 'error');
        button.disabled = false;
        loadBoard().catch(() => { /* ignore */ });
    }
}

async function purgeItems(items) {
    const list = (items || []).filter((item) => item && item.table && item.id);
    if (!list.length) return;

    const confirmed = window.confirm(
        list.length === 1
            ? `Delete “${list[0].label || tableLabel(list[0].table) || 'this item'}” forever?\n\nThis cannot be undone.`
            : `Delete ${list.length} selected items forever?\n\nThis cannot be undone.`
    );
    if (!confirmed) return;

    const deleteSelected = document.getElementById('recoveryDeleteSelected');
    if (deleteSelected) deleteSelected.disabled = true;
    document.querySelectorAll('#retentionBoard button, #retentionBoard input[type="checkbox"]').forEach((node) => {
        node.disabled = true;
    });

    try {
        const payload = typeof studioAction === 'function'
            ? await studioAction({
                kind: 'retention',
                action: 'purge',
                items: list.map((item) => ({ table: item.table, id: item.id }))
            })
            : await postLibrary({
                kind: 'retention',
                action: 'purge',
                items: list.map((item) => ({ table: item.table, id: item.id }))
            }, { announce: true });
        if (!payload || payload.ok === false) {
            throw new Error((payload && payload.error) || 'Could not delete those items forever.');
        }
        list.forEach((item) => {
            clearLocalMarkers(item);
            selected.delete(itemKey(item));
        });
        const count = Number(payload.purgedCount || list.length);
        showToast(count === 1 ? 'Deleted forever.' : `Deleted ${count} items forever.`, 'info');
        if (payload.retention) applyRetention(payload.retention);
        else await loadBoard();
        if (typeof refreshSharedLibrary === 'function') {
            await refreshSharedLibrary();
        }
        if (payload.retention) applyRetention(payload.retention);
        else await loadBoard();
    } catch (err) {
        showToast(err && err.message ? err.message : 'Could not delete those items forever.', 'error');
        loadBoard().catch(() => { /* ignore */ });
    }
}

function applyRetention(retention) {
    retentionData = {
        trash: (retention && retention.trash) || [],
        vault: (retention && retention.vault) || [],
        archived: (retention && retention.archived) || []
    };
    updateTabCounts();
    renderList();
    moveTabInk();
}

function renderBoard(retention) {
    applyRetention(retention || {});
}

async function loadBoard() {
    const payload = await studioFetchView('retention');
    applyRetention(payload.retention || {});
    return payload;
}

document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.dir-tabs [data-board]').forEach((button) => {
        button.addEventListener('click', () => setActiveBoard(button.dataset.board));
    });

    const selectAll = document.getElementById('recoverySelectAll');
    if (selectAll) {
        selectAll.addEventListener('change', () => {
            const rows = boardRows();
            if (selectAll.checked) rows.forEach((item) => selected.add(itemKey(item)));
            else rows.forEach((item) => selected.delete(itemKey(item)));
            renderList();
        });
    }

    const deleteSelected = document.getElementById('recoveryDeleteSelected');
    if (deleteSelected) {
        deleteSelected.addEventListener('click', () => {
            const targets = [...selected]
                .map(parseItemKey)
                .filter(Boolean)
                .map((ref) => boardRows().find((item) => item.table === ref.table && item.id === ref.id))
                .filter(Boolean);
            purgeItems(targets);
        });
    }

    window.addEventListener('resize', moveTabInk);
    setActiveBoard(activeBoard);
    loadBoard().catch((err) => {
        const host = document.getElementById('retentionBoard');
        if (host) {
            host.innerHTML = '';
            const note = document.createElement('p');
            note.className = 'field-hint';
            note.textContent = err && err.message
                ? err.message
                : 'Could not load Trash and Archive.';
            host.appendChild(note);
        }
        showToast(err.message || 'Could not load Recovery.', 'error');
    });
});

document.addEventListener('tha-locale', () => {
    loadBoard().catch(() => { /* ignore */ });
    if (typeof applyStudioLocale === 'function') applyStudioLocale(document);
});
