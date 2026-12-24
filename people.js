const DIR_STATUSES = ['lead', 'client', 'partner', 'supplier', 'media', 'churned'];
const DIR_STATUS_LABELS = { lead: 'Lead', client: 'Client', partner: 'Partner', supplier: 'Supplier', media: 'Media', churned: 'Former' };
const DIR_SOURCE_LABELS = { event: 'Event', website: 'Website', referral: 'Referral', social: 'Social media', partner: 'Partner intro', other: 'Other' };
const DIR_PAGE = 60;

const DIR_COPY = {
    internal: {
        title: 'Internal employees',
        lead: 'Staff inside your institution. Internal mail skips the unsubscribe footer, so keep this list to real colleagues.',
        add: 'Add employee',
        kicker: 'Internal employee',
        filterLabel: 'All departments',
        empty: 'No employees yet. Add your first colleague or import a staff spreadsheet.',
        importHint: 'Columns like Name, Email, Department, Branch, Team, Job title and Employee ID are recognized. You can also assign one unit to everyone after upload.'
    },
    external: {
        title: 'External contacts',
        lead: 'Clients, partners, leads and anyone outside your institution. External mail always carries an unsubscribe link.',
        add: 'Add contact',
        kicker: 'External contact',
        filterLabel: 'All relationships',
        empty: 'No external contacts yet. Add one, or import a list from a spreadsheet.',
        importHint: 'Columns like Name, Email, Company, Phone and Country are recognized. Department or team columns are kept when present.'
    },
    unsubscribed: {
        title: 'Unsubscribed',
        lead: 'People who asked to stop receiving external mail, or bounced. Restore someone only if they asked to come back.',
        add: '',
        kicker: 'Unsubscribed',
        filterLabel: 'Everyone unsubscribed',
        empty: 'Nobody is unsubscribed. When someone opts out or hard-bounces, they land here.',
        importHint: ''
    }
};

/** Spreadsheet headers that map onto the directory's own fields. */
const IMPORT_HEADER_MAP = {
    jobtitle: 'jobTitle', title: 'jobTitle', position: 'jobTitle', role: 'jobTitle', designation: 'jobTitle',
    company: 'company', organization: 'company', organisation: 'company', employer: 'company', business: 'company',
    phone: 'phone', mobile: 'phone', phonenumber: 'phone', telephone: 'phone', tel: 'phone', whatsapp: 'phone',
    employeeid: 'employeeId', staffid: 'employeeId', employeenumber: 'employeeId', staffnumber: 'employeeId',
    manager: 'manager', linemanager: 'manager', reportsto: 'manager', supervisor: 'manager',
    website: 'website', url: 'website', site: 'website',
    startdate: 'startDate', hiredate: 'startDate', joined: 'startDate',
    source: 'source', leadsource: 'source'
};

const dir = {
    tab: 'external',
    people: [],
    segments: [],
    units: [],
    search: '',
    filter: '',
    shown: DIR_PAGE,
    editing: null,
    selectedEmails: new Set(),
    importPeople: [],
    importHasUnits: false,
    importUnitNames: [],
    groupEditing: null,
    previewTimer: 0,
    previewSeq: 0
};

function dirTokens(person) {
    return String(person && person.tags || '')
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean);
}

function personDirectory(person) {
    return dirTokens(person).some((tag) => tag.toLowerCase() === 'dir:internal') ? 'internal' : 'external';
}

function personStatus(person) {
    const tag = dirTokens(person).find((item) => /^status:/i.test(item));
    return tag ? tag.slice(7).toLowerCase() : '';
}

/** Tags a person shows: the system dir:/status: markers are kept out of sight. */
function visibleTags(person) {
    return dirTokens(person).filter((tag) => !/^(dir|status):/i.test(tag));
}

function customValue(person, key) {
    const custom = person && person.custom && typeof person.custom === 'object' ? person.custom : {};
    const found = Object.keys(custom).find((name) => name.toLowerCase() === key.toLowerCase());
    return found ? String(custom[found] || '') : '';
}

function isManager() {
    return typeof isStudioMember === 'function' ? !isStudioMember() : true;
}

function initialsOf(person) {
    const source = String(person.name || person.email || '?').replace(/@.*/, '').trim();
    const words = source.split(/[\s._-]+/).filter(Boolean);
    return ((words[0] || '?')[0] + (words[1] ? words[1][0] : '')).toUpperCase();
}

function toneOf(text) {
    let hash = 0;
    String(text || '').split('').forEach((char) => { hash = (hash * 31 + char.charCodeAt(0)) >>> 0; });
    return hash % 6;
}

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
}

/* ---------- Totals and tabs ---------- */

function dirCopy(tab) {
    const base = DIR_COPY[tab] || DIR_COPY.external;
    if (typeof t !== 'function') return base;
    if (tab === 'internal') return Object.assign({}, base, { title: t('dir.internal'), lead: t('dir.internalLead'), add: t('dir.addEmployee') });
    if (tab === 'external') return Object.assign({}, base, { title: t('dir.external'), lead: t('dir.externalLead'), add: t('dir.addContact') });
    if (tab === 'unsubscribed') return Object.assign({}, base, { title: t('dir.unsubscribed'), lead: t('dir.unsubLead') });
    return Object.assign({}, base, { title: t('dir.groups'), lead: t('dir.groupsLead') });
}

function paintTotals() {
    const internal = dir.people.filter((person) => personDirectory(person) === 'internal').length;
    const external = dir.people.length - internal;
    const suppressed = dir.people.filter((person) => person.suppressed).length;
    const set = (id, value) => {
        const node = document.getElementById(id);
        if (node) node.textContent = String(value);
    };
    set('statInternal', internal);
    set('statExternal', external);
    set('statGroups', dir.segments.length);
    set('statSuppressed', suppressed);
    set('tabCountInternal', internal);
    set('tabCountExternal', external);
    set('tabCountGroups', dir.segments.length);
    set('tabCountUnsub', suppressed);
}

function moveTabInk() {
    const active = document.querySelector('.dir-tab.is-active');
    const ink = document.querySelector('.dir-tab-ink');
    if (!active || !ink) return;
    ink.style.width = `${active.offsetWidth}px`;
    ink.style.height = `${active.offsetHeight}px`;
    ink.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop}px)`;
}

function selectTab(tab, options = {}) {
    dir.tab = ['internal', 'external', 'groups', 'unsubscribed'].includes(tab) ? tab : 'external';
    document.querySelectorAll('.dir-tab').forEach((item) => {
        const on = item.dataset.dir === dir.tab;
        item.classList.toggle('is-active', on);
        item.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    moveTabInk();
    const groups = dir.tab === 'groups';
    const list = document.getElementById('dirListPanel');
    const groupPanel = document.getElementById('dirGroupsPanel');
    list.classList.toggle('hidden', groups);
    list.className = `dir-panel${groups ? ' hidden' : ''} dir-panel--${dir.tab}`;
    groupPanel.classList.toggle('hidden', !groups);
    const addBtn = document.getElementById('dirAdd');
    const importBtn = document.getElementById('dirImport');
    const unsub = dir.tab === 'unsubscribed';
    if (addBtn) addBtn.hidden = unsub || groups;
    if (importBtn) importBtn.hidden = unsub || groups;
    const shown = groups ? groupPanel : list;
    shown.classList.remove('is-entering');
    void shown.offsetWidth;
    shown.classList.add('is-entering');
    if (!options.keepHash) history.replaceState(null, '', `#${dir.tab}`);
    if (groups) {
        renderGroups();
        schedulePreview();
        return;
    }
    dir.search = '';
    dir.filter = '';
    dir.shown = DIR_PAGE;
    document.getElementById('dirSearch').value = '';
    const copy = dirCopy(dir.tab);
    document.getElementById('dirListTitle').textContent = copy.title;
    document.getElementById('dirListLead').textContent = copy.lead;
    document.getElementById('dirAddLabel').textContent = copy.add;
    paintFilter();
    renderList();
}

function paintFilter() {
    const select = document.getElementById('dirFilter');
    const copy = dirCopy(dir.tab);
    select.textContent = '';
    select.appendChild(new Option(typeof t === 'function' ? t('dir.filterAll') : copy.filterLabel, ''));
    if (dir.tab === 'internal') {
        const departments = new Set(dir.people
            .filter((person) => personDirectory(person) === 'internal' && person.department)
            .map((person) => person.department.trim()));
        dir.units.forEach((unit) => {
            if (unit.name) departments.add(unit.name);
        });
        [...departments].sort((a, b) => a.localeCompare(b))
            .forEach((name) => select.appendChild(new Option(name, `dept:${name}`)));
        select.appendChild(new Option('Inactive', 'inactive'));
        select.appendChild(new Option(typeof t === 'function' ? t('dir.filterUnsub') : 'Unsubscribed only', 'suppressed'));
    } else if (dir.tab === 'unsubscribed') {
        select.appendChild(new Option(typeof t === 'function' ? t('dir.filterInternal') : 'Internal employees', 'kind:internal'));
        select.appendChild(new Option(typeof t === 'function' ? t('dir.filterExternal') : 'External contacts', 'kind:external'));
    } else {
        DIR_STATUSES.forEach((status) => select.appendChild(new Option(DIR_STATUS_LABELS[status], `status:${status}`)));
        select.appendChild(new Option(typeof t === 'function' ? t('dir.filterNoStatus') : 'No relationship set', 'status:'));
        select.appendChild(new Option('Inactive', 'inactive'));
        select.appendChild(new Option(typeof t === 'function' ? t('dir.filterUnsub') : 'Unsubscribed only', 'suppressed'));
    }
    select.value = dir.filter;
}

/* ---------- The list ---------- */

function listMatches(person) {
    if (dir.tab === 'unsubscribed') {
        if (!person.suppressed) return false;
        if (dir.filter === 'kind:internal' && personDirectory(person) !== 'internal') return false;
        if (dir.filter === 'kind:external' && personDirectory(person) !== 'external') return false;
    } else if (personDirectory(person) !== dir.tab) return false;
    if (dir.filter === 'suppressed' && !person.suppressed) return false;
    if (dir.filter === 'inactive' && person.lifecycle !== 'inactive') return false;
    if (dir.filter.startsWith('dept:') && String(person.department || '').trim() !== dir.filter.slice(5)) return false;
    if (dir.filter.startsWith('status:') && personStatus(person) !== dir.filter.slice(7)) return false;
    if (!dir.search) return true;
    const haystack = [
        person.name, person.email, person.department, person.country, person.city, person.tags,
        customValue(person, 'company'), customValue(person, 'jobTitle'), customValue(person, 'employeeId')
    ].join(' ').toLowerCase();
    return dir.search.split(/\s+/).every((word) => haystack.includes(word));
}

function personCell(person) {
    const cell = el('td', 'dir-person');
    const avatar = el('span', `dir-avatar tone-${toneOf(person.email)}`, initialsOf(person));
    const text = el('span', 'dir-person-text');
    const name = el('strong', '', person.name || person.email.split('@')[0]);
    const email = el('span', '', person.email);
    text.append(name, email);
    cell.append(avatar, text);
    if (person.suppressed) cell.appendChild(el('span', 'dir-pill is-muted', 'Unsubscribed'));
    if (person.lifecycle === 'inactive') cell.appendChild(el('span', 'dir-pill is-muted', 'Inactive'));
    return cell;
}

function tagsCell(person) {
    const cell = el('td', 'dir-tags');
    const tags = visibleTags(person);
    tags.slice(0, 3).forEach((tag) => cell.appendChild(el('span', 'dir-tag', tag)));
    if (tags.length > 3) cell.appendChild(el('span', 'dir-tag is-more', `+${tags.length - 3}`));
    if (!tags.length) cell.appendChild(el('span', 'dir-dim', '—'));
    return cell;
}

function textCell(value, sub) {
    const cell = el('td');
    if (!value && !sub) {
        cell.appendChild(el('span', 'dir-dim', '—'));
        return cell;
    }
    cell.appendChild(el('span', 'dir-main', value || sub));
    if (value && sub) cell.appendChild(el('span', 'dir-sub', sub));
    return cell;
}

function iconButton(label, svg, handler, extra = '') {
    const button = el('button', `dir-icon-btn ${extra}`.trim());
    button.type = 'button';
    button.setAttribute('aria-label', label);
    button.title = label;
    button.innerHTML = svg;
    button.addEventListener('click', (event) => {
        event.stopPropagation();
        handler();
    });
    return button;
}

const ICON_EDIT = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
const ICON_MOVE = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7h11l-3-3M17 17H6l3 3"/></svg>';
const ICON_TRASH = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>';

function updateDirSelectionBar() {
    const bar = document.getElementById('dirSelBar');
    const countEl = document.getElementById('dirSelCount');
    if (!bar || !countEl) return;
    const n = dir.selectedEmails.size;
    bar.classList.toggle('hidden', n === 0);
    countEl.textContent = `${n.toLocaleString()} ${n === 1 ? 'person' : 'people'} selected`;
}

function openComposeWithPeople(peopleList, label) {
    const valid = (peopleList || []).filter((p) => p && p.email && !p.suppressed && p.lifecycle !== 'inactive');
    if (!valid.length) {
        showToast('No active people with email addresses in that selection.', 'info');
        return;
    }
    const payload = valid.map((p) => ({ name: p.name || '', email: p.email }));
    try {
        sessionStorage.setItem('tha_compose_recipients', JSON.stringify({ label: label || '', people: payload }));
    } catch { /* ignore */ }
    window.location.href = 'compose?from=people';
}

function renderList() {
    const head = document.getElementById('dirHead');
    const body = document.getElementById('dirBody');
    const internal = dir.tab === 'internal';
    const unsub = dir.tab === 'unsubscribed';
    const manager = isManager();
    const msgAllBtn = document.getElementById('dirMessageAll');
    const msgAllLbl = document.getElementById('dirMessageAllLabel');
    const impLbl = document.getElementById('dirImportLabel');
    if (msgAllBtn) msgAllBtn.classList.toggle('hidden', unsub);
    if (msgAllLbl) msgAllLbl.textContent = internal ? 'Message all employees' : 'Message all clients';
    if (impLbl) impLbl.textContent = internal ? 'Import employees' : 'Import clients';

    const visible = dir.people.filter(listMatches);
    const total = dir.people.filter((person) => personDirectory(person) === dir.tab).length;
    document.getElementById('dirCount').textContent = visible.length === total
        ? `${total.toLocaleString()} ${total === 1 ? 'person' : 'people'}`
        : `${visible.length.toLocaleString()} of ${total.toLocaleString()}`;

    const labels = unsub
        ? ['Person', 'List', 'Tags', '']
        : internal
            ? ['Employee', 'Role', 'Office', 'Tags', '']
            : ['Contact', 'Company', 'Relationship', 'Location', 'Tags', ''];
    head.textContent = '';
    if (!unsub) {
        const thCheck = el('th', 'row-check');
        const allBox = document.createElement('input');
        allBox.type = 'checkbox';
        allBox.setAttribute('aria-label', 'Select all visible people');
        const selectable = visible.slice(0, dir.shown).filter((p) => p.email);
        allBox.checked = selectable.length > 0 && selectable.every((p) => dir.selectedEmails.has(p.email.toLowerCase()));
        allBox.addEventListener('change', () => {
            selectable.forEach((p) => {
                const em = p.email.toLowerCase();
                if (allBox.checked) dir.selectedEmails.add(em);
                else dir.selectedEmails.delete(em);
            });
            updateDirSelectionBar();
            renderList();
        });
        thCheck.appendChild(allBox);
        head.appendChild(thCheck);
    }
    labels.forEach((label) => head.appendChild(el('th', '', label)));
    updateDirSelectionBar();

    body.textContent = '';
    if (!visible.length) {
        const row = el('tr', 'dir-empty-row');
        const cell = el('td');
        cell.colSpan = labels.length + (unsub ? 0 : 1);
        const empty = el('div', 'dir-empty');
        empty.innerHTML = '<svg viewBox="0 0 64 64" width="56" height="56" fill="none"><circle cx="28" cy="28" r="16" stroke="currentColor" stroke-width="3"/><path d="M40 40l12 12" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
        empty.appendChild(el('p', '', dir.search || dir.filter ? 'Nobody matches that search.' : dirCopy(dir.tab).empty));
        if (!dir.search && !dir.filter && manager && dirCopy(dir.tab).add) {
            const add = el('button', 'btn-primary btn-small', dirCopy(dir.tab).add);
            add.type = 'button';
            add.addEventListener('click', () => openForm(null));
            empty.appendChild(add);
        }
        cell.appendChild(empty);
        row.appendChild(cell);
        body.appendChild(row);
    }

    visible.slice(0, dir.shown).forEach((person, index) => {
        const row = el('tr', 'dir-row');
        row.style.setProperty('--i', String(Math.min(index, 12)));
        if (!unsub) {
            const checkTd = el('td', 'row-check');
            const cb = document.createElement('input');
            cb.type = 'checkbox';
            const emKey = String(person.email || '').toLowerCase();
            cb.checked = dir.selectedEmails.has(emKey);
            cb.setAttribute('aria-label', `Select ${person.name || person.email}`);
            cb.addEventListener('click', (event) => event.stopPropagation());
            cb.addEventListener('change', () => {
                if (cb.checked) dir.selectedEmails.add(emKey);
                else dir.selectedEmails.delete(emKey);
                updateDirSelectionBar();
            });
            checkTd.appendChild(cb);
            row.appendChild(checkTd);
        }
        row.appendChild(personCell(person));
        if (unsub) {
            row.appendChild(textCell(personDirectory(person) === 'internal' ? 'Internal employee' : 'External contact', person.suppressReason || ''));
        } else if (internal) {
            row.appendChild(textCell(customValue(person, 'jobTitle'), person.department));
            row.appendChild(textCell(person.city, person.country));
        } else {
            row.appendChild(textCell(customValue(person, 'company'), customValue(person, 'jobTitle')));
            const status = personStatus(person);
            const statusCell = el('td');
            if (status) statusCell.appendChild(el('span', `dir-pill status-${status}`, DIR_STATUS_LABELS[status] || status));
            else statusCell.appendChild(el('span', 'dir-dim', '—'));
            row.appendChild(statusCell);
            row.appendChild(textCell(person.city, person.country));
        }
        row.appendChild(tagsCell(person));
        const actions = el('td', 'dir-actions');
        if (manager && unsub) {
            const restore = el('button', 'btn-secondary btn-small', 'Restore');
            restore.type = 'button';
            restore.addEventListener('click', (event) => {
                event.stopPropagation();
                restorePerson(person);
            });
            actions.appendChild(restore);
        } else if (manager) {
            actions.appendChild(iconButton('Edit', ICON_EDIT, () => openForm(person)));
            actions.appendChild(iconButton(internal ? 'Move to external contacts' : 'Move to internal employees', ICON_MOVE, () => movePerson(person)));
            const inactive = person.lifecycle === 'inactive';
            const toggle = el('button', 'btn-secondary btn-small', inactive ? 'Activate' : 'Deactivate');
            toggle.type = 'button';
            toggle.addEventListener('click', (event) => {
                event.stopPropagation();
                setPersonActive(person, inactive);
            });
            actions.appendChild(toggle);
            actions.appendChild(iconButton('Remove', ICON_TRASH, () => removePerson(person), 'is-danger'));
            row.tabIndex = 0;
            row.addEventListener('click', () => openForm(person));
            row.addEventListener('keydown', (event) => {
                if (event.key === 'Enter') openForm(person);
            });
        }
        row.appendChild(actions);
        body.appendChild(row);
    });

    document.getElementById('dirMoreWrap').classList.toggle('hidden', visible.length <= dir.shown);
}

function directoryTagsFor(person, kind, status) {
    const keep = dirTokens(person).filter((tag) => !/^dir:/i.test(tag) && (status === undefined || !/^status:/i.test(tag)));
    keep.push(kind === 'internal' ? 'dir:internal' : 'dir:external');
    if (status) keep.push(`status:${status}`);
    return keep.join(', ');
}

function personPayload(person, overrides = {}) {
    return {
        id: person.id,
        email: person.email,
        name: person.name || '',
        gender: person.gender || '',
        ethnicity: person.ethnicity || '',
        language: person.language || '',
        country: person.country || '',
        city: person.city || '',
        department: person.department || '',
        tags: person.tags || '',
        custom: { ...(person.custom || {}) },
        ...overrides
    };
}

async function movePerson(person) {
    const target = personDirectory(person) === 'internal' ? 'external' : 'internal';
    try {
        await studioAction({
            kind: 'contacts',
            action: 'update',
            item: personPayload(person, { tags: directoryTagsFor(person, target, target === 'internal' ? '' : undefined) })
        });
        showToast(`${person.name || person.email} moved to ${target === 'internal' ? 'internal employees' : 'external contacts'}.`, 'success');
        await loadDirectory();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function setPersonActive(person, active) {
    try {
        await studioAction({ kind: 'contacts', action: 'status', id: person.id, item: { inactive: !active } });
        showToast(`${person.name || person.email} is ${active ? 'active' : 'inactive'}.`, 'success');
        await loadDirectory();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function restorePerson(person) {
    try {
        await studioAction({ kind: 'contacts', action: 'unsuppress', item: { email: person.email } });
        showToast(`${person.name || person.email} can receive mail again.`, 'success');
        await loadDirectory();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function removePerson(person) {
    const choice = await askRetentionChoice(person.name || person.email);
    if (!choice) return;
    try {
        await studioAction({ kind: 'contacts', action: 'delete', id: person.id, mode: choice });
        showToast(choice === 'archive' ? 'Archived. Restore it any time from Recovery.' : 'Moved to Trash for 30 days.', 'success');
        await loadDirectory();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function exportCsv() {
    const internal = dir.tab === 'internal';
    const rows = dir.people.filter(listMatches);
    if (!rows.length) {
        showToast('Nothing to export in this view.', 'info');
        return;
    }
    const columns = internal
        ? [['Name', (p) => p.name], ['Email', (p) => p.email], ['Job title', (p) => customValue(p, 'jobTitle')],
            ['Department', (p) => p.department], ['Employee ID', (p) => customValue(p, 'employeeId')],
            ['Manager', (p) => customValue(p, 'manager')], ['Office', (p) => p.city], ['Country', (p) => p.country],
            ['Phone', (p) => customValue(p, 'phone')], ['Start date', (p) => customValue(p, 'startDate')],
            ['Language', (p) => p.language], ['Tags', (p) => visibleTags(p).join('; ')]]
        : [['Name', (p) => p.name], ['Email', (p) => p.email], ['Company', (p) => customValue(p, 'company')],
            ['Job title', (p) => customValue(p, 'jobTitle')], ['Relationship', (p) => DIR_STATUS_LABELS[personStatus(p)] || ''],
            ['City', (p) => p.city], ['Country', (p) => p.country], ['Phone', (p) => customValue(p, 'phone')],
            ['Website', (p) => customValue(p, 'website')], ['Source', (p) => DIR_SOURCE_LABELS[customValue(p, 'source')] || customValue(p, 'source')],
            ['Consent', (p) => customValue(p, 'consent')], ['Language', (p) => p.language],
            ['Tags', (p) => visibleTags(p).join('; ')], ['Unsubscribed', (p) => (p.suppressed ? 'yes' : '')]];
    const quote = (value) => {
        const text = String(value == null ? '' : value);
        const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
        return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
    };
    const csv = [columns.map(([label]) => quote(label)).join(',')]
        .concat(rows.map((person) => columns.map(([, read]) => quote(read(person))).join(',')))
        .join('\n');
    const blob = new Blob([`\ufeff${csv}`], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${internal ? 'employees' : 'contacts'}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}

/* ---------- Drawer: add, edit, import ---------- */

function openDrawer(mode) {
    const drawer = document.getElementById('dirDrawer');
    const kind = dir.tab === 'internal' ? 'internal' : 'external';
    document.getElementById('internalForm').classList.toggle('hidden', mode !== 'form' || kind !== 'internal');
    document.getElementById('externalForm').classList.toggle('hidden', mode !== 'form' || kind !== 'external');
    document.getElementById('dirImportPane').classList.toggle('hidden', mode !== 'import');
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    document.body.classList.add('dir-drawer-open');
    window.setTimeout(() => {
        const first = drawer.querySelector('.dir-form:not(.hidden) input[name="name"], #dirBrowse');
        if (first && mode === 'form') first.focus();
    }, 260);
}

function closeDrawer() {
    const drawer = document.getElementById('dirDrawer');
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('dir-drawer-open');
    dir.editing = null;
}

function formFor(kind) {
    return document.getElementById(kind === 'internal' ? 'internalForm' : 'externalForm');
}

function openForm(person) {
    const kind = dir.tab === 'internal' ? 'internal' : 'external';
    const form = formFor(kind);
    form.reset();
    dir.editing = person || null;
    const copy = DIR_COPY[kind];
    document.getElementById('drawerKicker').textContent = copy.kicker;
    document.getElementById('drawerTitle').textContent = person ? `Edit ${person.name || person.email}` : copy.add;
    form.querySelector('[type="submit"]').textContent = person ? 'Save changes' : (kind === 'internal' ? 'Save employee' : 'Save contact');
    if (kind === 'internal') {
        fillPersonUnitSelects(person && person.department ? person.department : '');
        // Keep a free-text fallback if the saved department is not yet in the unit tree.
        const unitSelect = document.getElementById('personUnitSelect');
        if (unitSelect && person && person.department
            && ![...unitSelect.options].some((option) => option.value === person.department)) {
            unitSelect.appendChild(new Option(person.department, person.department));
            unitSelect.value = person.department;
        }
        if (unitSelect) unitSelect.required = dir.units.length > 0;
    }
    if (person) {
        form.querySelectorAll('[name]').forEach((field) => {
            const name = field.name;
            if (name === 'status') {
                field.checked = field.value === personStatus(person);
            } else if (name === 'tags') {
                field.value = visibleTags(person).join(', ');
            } else if (name.startsWith('custom.')) {
                const value = customValue(person, name.slice(7));
                if (field.type === 'checkbox') field.checked = value === 'yes';
                else field.value = value;
            } else if (name === 'department' && field.tagName === 'SELECT') {
                if (person.department) field.value = person.department;
            } else {
                field.value = person[name] || '';
            }
        });
        const more = form.querySelector('.dir-form-more');
        if (more) more.open = Boolean(person.gender || person.ethnicity);
    }
    openDrawer('form');
}

function readForm(form) {
    const kind = form.dataset.kind;
    const base = dir.editing ? personPayload(dir.editing) : { custom: {} };
    const custom = { ...(base.custom || {}) };
    const item = { ...base, custom };
    let status;
    form.querySelectorAll('[name]').forEach((field) => {
        const name = field.name;
        if (name === 'status') {
            if (field.checked) status = field.value;
            return;
        }
        if (name.startsWith('custom.')) {
            const key = name.slice(7);
            const value = field.type === 'checkbox' ? (field.checked ? 'yes' : '') : field.value.trim();
            const existing = Object.keys(custom).find((k) => k.toLowerCase() === key.toLowerCase());
            if (existing && existing !== key) delete custom[existing];
            if (value) custom[key] = value;
            else delete custom[key];
            return;
        }
        if (name === 'tags') return;
        item[name] = field.value.trim();
    });
    if (kind === 'external' && custom.consent === 'yes' && !customValue(dir.editing, 'consentAt')) {
        custom.consentAt = new Date().toISOString().slice(0, 10);
    }
    if (custom.consent !== 'yes') delete custom.consentAt;
    const userTags = String(form.querySelector('[name="tags"]').value || '')
        .split(',').map((tag) => tag.trim()).filter((tag) => tag && !/^(dir|status):/i.test(tag));
    const tags = [...new Set(userTags)];
    tags.push(kind === 'internal' ? 'dir:internal' : 'dir:external');
    if (kind === 'external' && status) tags.push(`status:${status}`);
    item.tags = tags.join(', ');
    item.email = String(item.email || '').toLowerCase();
    item.source = 'profile';
    return item;
}

async function submitForm(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const item = readForm(form);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(item.email)) {
        const email = form.querySelector('[name="email"]');
        email.classList.add('is-invalid');
        email.focus();
        showToast('Enter a valid email address.', 'error');
        return;
    }
    if (form.dataset.kind === 'internal' && dir.units.length && !String(item.department || '').trim()) {
        const unit = form.querySelector('[name="department"]');
        if (unit) {
            unit.classList.add('is-invalid');
            unit.focus();
        }
        showToast('Choose the department, branch, or team they belong to.', 'error');
        return;
    }
    const button = form.querySelector('[type="submit"]');
    button.classList.add('is-busy');
    button.disabled = true;
    try {
        if (dir.editing) {
            await studioAction({ kind: 'contacts', action: 'update', item });
        } else {
            delete item.id;
            const exists = dir.people.find((person) => person.email.toLowerCase() === item.email);
            await studioAction({ kind: 'contacts', action: 'upsert', item });
            if (exists) showToast(`${item.email} was already saved, so that record was updated.`, 'info');
        }
        showToast(dir.editing ? 'Changes saved.' : `${item.name || item.email} added.`, 'success');
        closeDrawer();
        await loadDirectory();
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        button.classList.remove('is-busy');
        button.disabled = false;
    }
}

function normalizeImported(person, kind) {
    const out = {
        email: person.email,
        name: person.name || '',
        gender: person.gender || '',
        ethnicity: person.ethnicity || '',
        language: person.language || '',
        country: person.country || '',
        city: person.city || '',
        department: person.department || '',
        custom: {},
        source: 'import'
    };
    let status = '';
    Object.entries(person.custom || {}).forEach(([header, value]) => {
        const key = String(header).toLowerCase().replace(/[^a-z0-9]/g, '');
        if (key === 'status' || key === 'relationship' || key === 'type') {
            const wanted = String(value).toLowerCase().trim();
            if (DIR_STATUSES.includes(wanted)) {
                status = wanted;
                return;
            }
        }
        out.custom[IMPORT_HEADER_MAP[key] || header] = value;
    });
    const tags = String(person.tags || '').split(/[,;]/).map((tag) => tag.trim()).filter((tag) => tag && !/^(dir|status):/i.test(tag));
    tags.push(kind === 'internal' ? 'dir:internal' : 'dir:external');
    if (kind === 'external') tags.push(`status:${status || 'client'}`);
    out.tags = tags.join(', ');
    return out;
}

function fillPersonUnitSelects(selectedName) {
    const options = {
        blank: dir.units.length ? 'Choose a department, branch, or team' : 'Add units under Departments first',
        blankValue: '',
        valueMode: 'name',
        preferKinds: ['department', 'team', 'branch', 'campus', 'division'],
        group: true,
        value: selectedName || ''
    };
    if (typeof fillStudioUnitSelect === 'function') {
        fillStudioUnitSelect(document.getElementById('personUnitSelect'), dir.units, options);
        fillStudioUnitSelect(document.getElementById('importUnitSelect'), dir.units, {
            ...options,
            blank: 'Choose a department, team, or branch'
        });
        return;
    }
    ['personUnitSelect', 'importUnitSelect'].forEach((id) => {
        const select = document.getElementById(id);
        if (!select) return;
        const current = selectedName || select.value;
        select.innerHTML = '';
        select.appendChild(new Option(options.blank, ''));
        dir.units.forEach((unit) => select.appendChild(new Option(unit.name, unit.name)));
        if ([...select.options].some((option) => option.value === current)) select.value = current;
    });
}

function fillImportUnitSelect() {
    fillPersonUnitSelects(document.getElementById('importUnitSelect') && document.getElementById('importUnitSelect').value);
}

function importUnitMode() {
    const checked = document.querySelector('input[name="importUnitMode"]:checked');
    return checked ? checked.value : 'file';
}

function paintImportAssign() {
    const pane = document.getElementById('importAssign');
    if (!pane) return;
    const kind = dir.tab === 'internal' ? 'internal' : 'external';
    const show = kind === 'internal' || dir.importHasUnits || dir.units.length > 0;
    pane.classList.toggle('hidden', !show);
    if (!show) return;

    fillImportUnitSelect();
    const uniqueDepts = dir.importUnitNames;
    const fileRadio = document.querySelector('input[name="importUnitMode"][value="file"]');
    const assignRadio = document.querySelector('input[name="importUnitMode"][value="assign"]');
    const wrap = document.getElementById('importUnitWrap');
    const createRow = document.getElementById('importCreateUnitsRow');
    const hint = document.getElementById('importAssignHint');

    if (fileRadio) {
        fileRadio.disabled = !dir.importHasUnits;
        const fileLabel = fileRadio.closest('label');
        if (fileLabel) {
            fileLabel.querySelector('span').textContent = dir.importHasUnits
                ? (uniqueDepts.length === 1
                    ? `Use “${uniqueDepts[0]}” from the file`
                    : `Use department / branch from the file (${uniqueDepts.length} values)`)
                : 'Use department from the file (none found)';
        }
    }
    if (!dir.importHasUnits && assignRadio) {
        assignRadio.checked = true;
    } else if (dir.importHasUnits && uniqueDepts.length > 1 && fileRadio) {
        fileRadio.checked = true;
    } else if (dir.importHasUnits && uniqueDepts.length === 1 && assignRadio && dir.units.length) {
        // Same-unit file: default to file value, but offer one-click assign too.
        fileRadio.checked = true;
    }

    const mode = importUnitMode();
    wrap.classList.toggle('hidden', mode !== 'assign');
    const canCreate = canManageUnits();
    createRow.classList.toggle('hidden', mode !== 'file' || !dir.importHasUnits || !canCreate);
    if (!canCreate) document.getElementById('importCreateUnits').checked = false;
    if (mode === 'assign') {
        hint.textContent = dir.units.length
            ? 'Everyone in this file will be placed in the unit you choose.'
            : 'Add departments under Departments first, or type a new unit name after creating one there.';
        if (uniqueDepts.length === 1) {
            const match = dir.units.find((unit) => unit.name.toLowerCase() === uniqueDepts[0].toLowerCase());
            if (match) document.getElementById('importUnitSelect').value = match.name;
        }
    } else if (dir.importHasUnits) {
        const known = new Set(dir.units.map((unit) => unit.name.toLowerCase()));
        const missing = uniqueDepts.filter((name) => !known.has(name.toLowerCase()));
        hint.textContent = missing.length
            ? `${missing.length} unit ${missing.length === 1 ? 'name is' : 'names are'} not in your tree yet${document.getElementById('importCreateUnits').checked ? ' and will be created.' : '. Turn on “Create missing units” or add them under Departments.'}`
            : 'Each person keeps the department or branch named beside them in the file.';
    } else {
        hint.textContent = '';
    }
}

function applyImportUnitAssignment(items) {
    const mode = importUnitMode();
    if (mode === 'assign') {
        const unit = (document.getElementById('importUnitSelect').value || '').trim();
        if (!unit) {
            throw new Error('Choose a department, team, or branch for everyone in this file.');
        }
        return items.map((person) => ({ ...person, department: unit }));
    }
    return items;
}

async function ensureImportUnits(items) {
    if (importUnitMode() !== 'file') return;
    if (!canManageUnits() || !document.getElementById('importCreateUnits').checked) return;
    const known = new Set(dir.units.map((unit) => unit.name.toLowerCase()));
    const missing = [...new Set(items.map((person) => String(person.department || '').trim()).filter(Boolean))]
        .filter((name) => !known.has(name.toLowerCase()));
    if (!missing.length) return;
    const payload = await studioAction({
        kind: 'units',
        action: 'upsert',
        items: missing.map((name) => ({ name, kind: 'department', parentId: 0 }))
    });
    if (payload && payload.units) dir.units = payload.units;
}

async function readImportFile(file) {
    if (!file) return;
    const kind = dir.tab === 'internal' ? 'internal' : 'external';
    try {
        const result = await extractEmailsFromUpload(file);
        dir.importPeople = (result.people || []).map((person) => normalizeImported(person, kind));
    } catch (err) {
        showToast(err.message, 'error');
        return;
    }
    const count = dir.importPeople.length;
    if (!count) {
        showToast('No email addresses were found in that file.', 'error');
        return;
    }
    dir.importUnitNames = [...new Set(
        dir.importPeople.map((person) => String(person.department || '').trim()).filter(Boolean)
    )].sort((a, b) => a.localeCompare(b));
    dir.importHasUnits = dir.importUnitNames.length > 0;
    const known = new Set(dir.people.map((person) => person.email.toLowerCase()));
    const updates = dir.importPeople.filter((person) => known.has(person.email.toLowerCase())).length;
    document.getElementById('dirDrop').classList.add('hidden');
    document.getElementById('importResult').classList.remove('hidden');
    let summary = `${count.toLocaleString()} ${count === 1 ? 'person' : 'people'} found in ${file.name}. ${(count - updates).toLocaleString()} new, ${updates.toLocaleString()} already saved and will be updated.`;
    if (dir.importHasUnits) {
        summary += dir.importUnitNames.length === 1
            ? ` Department/unit in file: ${dir.importUnitNames[0]}.`
            : ` ${dir.importUnitNames.length} departments/units found in the file.`;
    }
    document.getElementById('importSummary').textContent = summary;
    paintImportAssign();
    const sample = document.getElementById('importSample');
    sample.textContent = '';
    dir.importPeople.slice(0, 6).forEach((person) => sample.appendChild(sampleItem(person)));
    document.getElementById('importConfirm').textContent = `Import as ${kind === 'internal' ? 'employees' : 'external contacts'}`;
}

function resetImport() {
    dir.importPeople = [];
    dir.importHasUnits = false;
    dir.importUnitNames = [];
    document.getElementById('dirDrop').classList.remove('hidden');
    const pasteWrap = document.getElementById('dirQuickPasteWrap');
    if (pasteWrap) pasteWrap.classList.remove('hidden');
    const pasteBox = document.getElementById('dirQuickPaste');
    if (pasteBox) pasteBox.value = '';
    document.getElementById('importResult').classList.add('hidden');
    document.getElementById('dirFile').value = '';
    const assign = document.getElementById('importAssign');
    if (assign) assign.classList.add('hidden');
}

function previewPastedImport() {
    const box = document.getElementById('dirQuickPaste');
    const raw = (box && box.value || '').trim();
    if (!raw) {
        showToast('Paste at least one email address first.', 'error');
        return;
    }
    const kind = dir.tab === 'internal' ? 'internal' : 'external';
    const parsed = typeof parseRecipients === 'function'
        ? parseRecipients(raw)
        : raw.split(/\n+/).map((line) => {
            const parts = line.split(/[,\t;]+/).map((s) => s.trim()).filter(Boolean);
            const email = parts.find((p) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p)) || '';
            const name = parts.find((p) => p !== email) || '';
            return email ? { name, email } : null;
        }).filter(Boolean);
    if (!parsed.length) {
        showToast('No valid email addresses found in the pasted text.', 'error');
        return;
    }
    dir.importPeople = parsed.map((person) => normalizeImported(person, kind));
    dir.importUnitNames = [];
    dir.importHasUnits = false;
    const known = new Set(dir.people.map((person) => person.email.toLowerCase()));
    const updates = dir.importPeople.filter((person) => known.has(person.email.toLowerCase())).length;
    document.getElementById('dirDrop').classList.add('hidden');
    const pasteWrap = document.getElementById('dirQuickPasteWrap');
    if (pasteWrap) pasteWrap.classList.add('hidden');
    document.getElementById('importResult').classList.remove('hidden');
    document.getElementById('importSummary').textContent = `${dir.importPeople.length.toLocaleString()} ${dir.importPeople.length === 1 ? 'person' : 'people'} ready from pasted list. ${(dir.importPeople.length - updates).toLocaleString()} new, ${updates.toLocaleString()} existing will be updated.`;
    paintImportAssign();
    const sample = document.getElementById('importSample');
    sample.textContent = '';
    dir.importPeople.slice(0, 6).forEach((person) => sample.appendChild(sampleItem(person)));
    document.getElementById('importConfirm').textContent = `Import as ${kind === 'internal' ? 'employees' : 'clients'}`;
}

async function confirmImport() {
    const button = document.getElementById('importConfirm');
    let items = dir.importPeople.slice(0, 5000);
    if (!items.length) return;
    button.classList.add('is-busy');
    button.disabled = true;
    try {
        items = applyImportUnitAssignment(items);
        await ensureImportUnits(items);
        for (let i = 0; i < items.length; i += 500) {
            await studioAction({ kind: 'contacts', action: 'upsert', items: items.slice(i, i + 500) });
        }
        showToast(`Imported ${items.length.toLocaleString()} ${items.length === 1 ? 'person' : 'people'}.`, 'success');
        closeDrawer();
        resetImport();
        await loadDirectory();
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        button.classList.remove('is-busy');
        button.disabled = false;
    }
}

function sampleItem(person) {
    const item = el('li');
    item.appendChild(el('span', `dir-avatar is-small tone-${toneOf(person.email)}`, initialsOf(person)));
    const text = el('span', 'dir-person-text');
    const meta = [person.email, person.department].filter(Boolean).join(' · ');
    text.append(el('strong', '', person.name || person.email.split('@')[0]), el('span', '', meta));
    item.appendChild(text);
    return item;
}

/* ---------- Groups: rule builder with live preview ---------- */

const RULE_FIELDS = [
    { value: 'directory', label: 'Directory', kind: 'choice', choices: [['internal', 'Internal employees'], ['external', 'External contacts']] },
    { value: 'status', label: 'Relationship', kind: 'choice', choices: DIR_STATUSES.map((s) => [s, DIR_STATUS_LABELS[s]]) },
    { value: 'tags', label: 'Tags', kind: 'tags' },
    { value: 'department', label: 'Department', kind: 'text' },
    { value: 'custom.jobTitle', label: 'Job title', kind: 'text' },
    { value: 'custom.company', label: 'Company', kind: 'text' },
    { value: 'country', label: 'Country', kind: 'text' },
    { value: 'city', label: 'City or office', kind: 'text' },
    { value: 'language', label: 'Language', kind: 'text' },
    { value: 'gender', label: 'Gender', kind: 'text' },
    { value: 'ethnicity', label: 'Ethnicity', kind: 'text' },
    { value: 'custom.source', label: 'How you met', kind: 'choice', choices: Object.entries(DIR_SOURCE_LABELS) },
    { value: 'custom.consent', label: 'Consent', kind: 'choice', choices: [['yes', 'Agreed']] },
    { value: 'name', label: 'Name', kind: 'text' },
    { value: 'email', label: 'Email', kind: 'text' }
];

const RULE_OPS = {
    text: [['contains', 'contains'], ['eq', 'is'], ['neq', 'is not'], ['starts', 'starts with'], ['not_contains', 'does not contain'], ['not_empty', 'is filled in'], ['empty', 'is empty']],
    tags: [['has', 'has tag'], ['not_has', 'does not have tag'], ['contains', 'contains']],
    choice: [['eq', 'is'], ['neq', 'is not']]
};

function ruleField(value) {
    return RULE_FIELDS.find((field) => field.value === value) || RULE_FIELDS[2];
}

function suggestionsFor(field) {
    const values = new Set();
    dir.people.forEach((person) => {
        if (field === 'tags') visibleTags(person).forEach((tag) => values.add(tag));
        else if (field.startsWith('custom.')) {
            const value = customValue(person, field.slice(7));
            if (value) values.add(value);
        } else if (person[field]) values.add(String(person[field]).trim());
    });
    return [...values].sort((a, b) => a.localeCompare(b)).slice(0, 80);
}

function ruleRow(rule = {}) {
    const row = el('div', 'grp-rule');
    const fieldSelect = el('select', 'modern-input');
    fieldSelect.setAttribute('aria-label', 'Field');
    RULE_FIELDS.forEach((field) => fieldSelect.appendChild(new Option(field.label, field.value)));
    fieldSelect.value = rule.field && RULE_FIELDS.some((f) => f.value === rule.field) ? rule.field : 'tags';
    const opSelect = el('select', 'modern-input');
    opSelect.setAttribute('aria-label', 'Condition');
    const valueHost = el('div', 'grp-value');
    const remove = iconButton('Remove rule', '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>', () => {
        row.classList.add('is-leaving');
        window.setTimeout(() => {
            row.remove();
            schedulePreview();
        }, 200);
    });

    const paintValue = (value) => {
        const field = ruleField(fieldSelect.value);
        valueHost.textContent = '';
        if (['empty', 'not_empty'].includes(opSelect.value)) return;
        if (field.kind === 'choice') {
            const select = el('select', 'modern-input');
            field.choices.forEach(([v, label]) => select.appendChild(new Option(label, v)));
            if (value) select.value = value;
            select.addEventListener('change', schedulePreview);
            valueHost.appendChild(select);
            return;
        }
        const input = el('input', 'modern-input');
        input.placeholder = field.kind === 'tags' ? 'tag name' : 'value';
        input.value = value || '';
        const listId = `dl-rule-${Math.random().toString(36).slice(2, 8)}`;
        const list = el('datalist');
        list.id = listId;
        suggestionsFor(field.value).forEach((suggestion) => list.appendChild(new Option(suggestion)));
        input.setAttribute('list', listId);
        input.addEventListener('input', schedulePreview);
        valueHost.append(input, list);
    };
    const paintOps = (op) => {
        const field = ruleField(fieldSelect.value);
        opSelect.textContent = '';
        RULE_OPS[field.kind].forEach(([value, label]) => opSelect.appendChild(new Option(label, value)));
        if (op && RULE_OPS[field.kind].some(([value]) => value === op)) opSelect.value = op;
    };
    fieldSelect.addEventListener('change', () => {
        paintOps();
        paintValue('');
        schedulePreview();
    });
    opSelect.addEventListener('change', () => {
        const current = valueHost.querySelector('input, select');
        paintValue(current ? current.value : '');
        schedulePreview();
    });
    paintOps(rule.op);
    paintValue(rule.value);
    row.append(fieldSelect, opSelect, valueHost, remove);
    return row;
}

function addRule(rule) {
    const host = document.getElementById('grpRules');
    const row = ruleRow(rule);
    host.appendChild(row);
    schedulePreview();
    return row;
}

function readRules() {
    const rules = [...document.querySelectorAll('#grpRules .grp-rule:not(.is-leaving)')].map((row) => {
        const [field, op] = row.querySelectorAll(':scope > select');
        const value = row.querySelector('.grp-value input, .grp-value select');
        return { field: field.value, op: op.value, value: value ? value.value.trim() : '' };
    }).filter((rule) => ['empty', 'not_empty'].includes(rule.op) || rule.value);
    const match = (document.querySelector('input[name="grpMatch"]:checked') || {}).value === 'any' ? 'any' : 'all';
    return { match, rules };
}

function schedulePreview() {
    window.clearTimeout(dir.previewTimer);
    dir.previewTimer = window.setTimeout(runPreview, 260);
}

async function runPreview() {
    if (dir.tab !== 'groups' || !isManager()) return;
    const seq = ++dir.previewSeq;
    const rules = readRules();
    let result;
    try {
        result = await studioAction({ kind: 'segments', action: 'preview', rules });
    } catch {
        return;
    }
    if (seq !== dir.previewSeq) return;
    const total = Number(result.total || 0);
    const count = Number(result.count || 0);
    const ring = document.getElementById('grpRing');
    ring.style.setProperty('--pct', String(total ? Math.round((count / total) * 100) : 0));
    ring.classList.remove('is-bump');
    void ring.offsetWidth;
    ring.classList.add('is-bump');
    document.getElementById('grpCount').textContent = count.toLocaleString();
    document.getElementById('grpOf').textContent = `of ${total.toLocaleString()} people`;
    const note = [];
    if (!rules.rules.length) note.push('No rules yet, so everyone is included.');
    if (result.suppressed) note.push(`${result.suppressed} unsubscribed ${result.suppressed === 1 ? 'person is' : 'people are'} left out.`);
    document.getElementById('grpNote').textContent = note.join(' ') || 'Updates as you edit the rules.';
    const sample = document.getElementById('grpSample');
    sample.textContent = '';
    (result.sample || []).forEach((person, index) => {
        const item = sampleItem(person);
        item.style.setProperty('--i', String(index));
        sample.appendChild(item);
    });
    if (count > (result.sample || []).length) sample.appendChild(el('li', 'grp-sample-more', `and ${(count - result.sample.length).toLocaleString()} more`));
}

function paintQuickChips() {
    const host = document.getElementById('grpQuick');
    host.textContent = '';
    const chips = [
        ['All employees', { field: 'directory', op: 'eq', value: 'internal' }],
        ['All external', { field: 'directory', op: 'eq', value: 'external' }],
        ['Clients', { field: 'status', op: 'eq', value: 'client' }],
        ['Partners', { field: 'status', op: 'eq', value: 'partner' }],
        ['Consented', { field: 'custom.consent', op: 'eq', value: 'yes' }]
    ];
    const tagCounts = {};
    dir.people.forEach((person) => visibleTags(person).forEach((tag) => { tagCounts[tag] = (tagCounts[tag] || 0) + 1; }));
    Object.entries(tagCounts).sort((a, b) => b[1] - a[1]).slice(0, 8)
        .forEach(([tag, n]) => chips.push([`#${tag} · ${n}`, { field: 'tags', op: 'has', value: tag }]));
    chips.forEach(([label, rule]) => {
        const chip = el('button', 'grp-chip', label);
        chip.type = 'button';
        chip.addEventListener('click', () => {
            const row = addRule(rule);
            row.classList.add('is-new');
        });
        host.appendChild(chip);
    });
}

function resetBuilder() {
    dir.groupEditing = null;
    document.getElementById('grpName').value = '';
    document.getElementById('grpDescription').value = '';
    document.querySelector('input[name="grpMatch"][value="all"]').checked = true;
    document.getElementById('grpRules').textContent = '';
    document.getElementById('grpTitle').textContent = 'Build a group';
    document.getElementById('grpSave').textContent = 'Save group';
    document.getElementById('grpCancel').classList.add('hidden');
    schedulePreview();
}

function editGroup(segment) {
    resetBuilder();
    dir.groupEditing = segment;
    document.getElementById('grpName').value = segment.name || '';
    document.getElementById('grpDescription').value = segment.description || '';
    const rules = segment.rules || {};
    document.querySelector(`input[name="grpMatch"][value="${rules.match === 'any' ? 'any' : 'all'}"]`).checked = true;
    (rules.rules || []).forEach((rule) => addRule(rule));
    document.getElementById('grpTitle').textContent = `Edit ${segment.name}`;
    document.getElementById('grpSave').textContent = 'Save changes';
    document.getElementById('grpCancel').classList.remove('hidden');
    document.getElementById('grpBuilder').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function saveGroup() {
    const name = document.getElementById('grpName').value.trim();
    const rules = readRules();
    if (!name) {
        document.getElementById('grpName').focus();
        showToast('Give the group a name.', 'error');
        return;
    }
    if (!rules.rules.length) {
        showToast('Add at least one rule so the group is not simply everyone.', 'error');
        return;
    }
    const button = document.getElementById('grpSave');
    button.classList.add('is-busy');
    button.disabled = true;
    try {
        await studioAction({
            kind: 'segments',
            action: 'upsert',
            item: {
                id: dir.groupEditing ? dir.groupEditing.id : '',
                name,
                description: document.getElementById('grpDescription').value.trim(),
                rules
            }
        });
        showToast(dir.groupEditing ? 'Group updated.' : 'Group saved. Choose it in Compose.', 'success');
        resetBuilder();
        await loadDirectory();
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        button.classList.remove('is-busy');
        button.disabled = false;
    }
}

function describeRule(rule) {
    const field = ruleField(rule.field);
    const op = (RULE_OPS[field.kind].find(([value]) => value === rule.op) || RULE_OPS.text.find(([value]) => value === rule.op) || ['', rule.op])[1];
    let value = rule.value || '';
    if (field.kind === 'choice') {
        const choice = field.choices.find(([v]) => v === value);
        if (choice) value = choice[1];
    }
    return `${field.label} ${op}${value ? ` ${value}` : ''}`;
}

function renderGroups() {
    const host = document.getElementById('grpCards');
    host.textContent = '';
    paintQuickChips();
    if (!dir.segments.length) {
        const empty = el('div', 'dir-empty');
        empty.appendChild(el('p', '', isManager()
            ? 'No groups yet. Build one above: for example everyone tagged "alumni" in Ghana.'
            : 'Your institution has not saved any groups yet.'));
        host.appendChild(empty);
        return;
    }
    dir.segments.forEach((segment, index) => {
        const card = el('article', 'grp-card');
        card.style.setProperty('--i', String(Math.min(index, 10)));
        const top = el('div', 'grp-card-top');
        const count = el('span', 'grp-card-count');
        count.append(el('strong', '', Number(segment.count || 0).toLocaleString()), el('span', '', 'people'));
        const title = el('div');
        title.appendChild(el('h3', '', segment.name));
        if (segment.description) title.appendChild(el('p', '', segment.description));
        top.append(title, count);
        const rules = el('div', 'grp-card-rules');
        const list = (segment.rules && segment.rules.rules) || [];
        list.slice(0, 4).forEach((rule, i) => {
            if (i > 0) rules.appendChild(el('span', 'grp-joiner', segment.rules.match === 'any' ? 'or' : 'and'));
            rules.appendChild(el('span', 'grp-rule-chip', describeRule(rule)));
        });
        if (list.length > 4) rules.appendChild(el('span', 'grp-rule-chip is-more', `+${list.length - 4} more`));
        if (!list.length) rules.appendChild(el('span', 'grp-rule-chip', 'Everyone'));
        const actions = el('div', 'grp-card-actions');
        const use = el('a', 'btn-secondary btn-small', 'Use in Compose');
        use.href = `index.html?segment=${encodeURIComponent(segment.id)}`;
        actions.appendChild(use);
        if (isManager()) {
            actions.appendChild(iconButton('Edit group', ICON_EDIT, () => editGroup(segment)));
            actions.appendChild(iconButton('Delete group', ICON_TRASH, async () => {
                const choice = await askRetentionChoice(segment.name);
                if (!choice) return;
                try {
                    await studioAction({ kind: 'segments', action: 'delete', id: segment.id, mode: choice });
                    showToast('Group removed.', 'success');
                    if (dir.groupEditing && dir.groupEditing.id === segment.id) resetBuilder();
                    await loadDirectory();
                } catch (err) {
                    showToast(err.message, 'error');
                }
            }, 'is-danger'));
        }
        card.append(top, rules, actions);
        host.appendChild(card);
    });
}

/* ---------- Data ---------- */

function canManageUnits() {
    const workspace = typeof readStudioWorkspace === 'function' ? readStudioWorkspace() : null;
    const role = String(workspace && workspace.role || '').toLowerCase();
    return role === 'owner' || role === 'admin' || role === 'platform';
}

function fillDatalists() {
    const fill = (id, field) => {
        const list = document.getElementById(id);
        if (!list) return;
        list.textContent = '';
        const values = new Set(suggestionsFor(field));
        if (field === 'department') {
            dir.units.forEach((unit) => {
                if (unit.name) values.add(unit.name);
            });
        }
        [...values].sort((a, b) => a.localeCompare(b)).forEach((value) => list.appendChild(new Option(value)));
    };
    fill('dlDepartment', 'department');
    fill('dlCity', 'city');
    fill('dlCountry', 'country');
    fill('dlLanguage', 'language');
    fill('dlCompany', 'custom.company');
}

async function loadDirectory() {
    const [contacts, segments, unitsPayload] = await Promise.all([
        studioFetchView('contacts'),
        studioFetchView('segments'),
        studioFetchView('units').catch(() => ({ units: [] }))
    ]);
    dir.people = contacts.contacts || [];
    dir.segments = segments.segments || [];
    dir.units = unitsPayload.units || [];
    paintTotals();
    fillDatalists();
    fillPersonUnitSelects(document.getElementById('personUnitSelect') && document.getElementById('personUnitSelect').value);
    if (dir.tab === 'groups') {
        renderGroups();
        schedulePreview();
    } else {
        paintFilter();
        renderList();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const fromHash = window.location.hash.replace('#', '');
    document.querySelectorAll('.dir-tab').forEach((tab) => {
        tab.addEventListener('click', () => selectTab(tab.dataset.dir));
    });
    document.querySelectorAll('.dir-stat[data-goto]').forEach((stat) => {
        stat.addEventListener('click', () => selectTab(stat.dataset.goto));
    });
    window.addEventListener('resize', moveTabInk);

    let searchTimer = 0;
    document.getElementById('dirSearch').addEventListener('input', (event) => {
        window.clearTimeout(searchTimer);
        searchTimer = window.setTimeout(() => {
            dir.search = event.target.value.trim().toLowerCase();
            dir.shown = DIR_PAGE;
            renderList();
        }, 120);
    });
    document.getElementById('dirFilter').addEventListener('change', (event) => {
        dir.filter = event.target.value;
        dir.shown = DIR_PAGE;
        renderList();
    });
    document.getElementById('dirMore').addEventListener('click', () => {
        dir.shown += DIR_PAGE;
        renderList();
    });
    document.getElementById('dirExport').addEventListener('click', exportCsv);
    const msgAllBtn = document.getElementById('dirMessageAll');
    if (msgAllBtn) {
        msgAllBtn.addEventListener('click', () => {
            const list = dir.people.filter(listMatches);
            openComposeWithPeople(list, dir.tab === 'internal' ? 'All Employees' : 'All Clients');
        });
    }
    const msgSelBtn = document.getElementById('dirMessageSelected');
    if (msgSelBtn) {
        msgSelBtn.addEventListener('click', () => {
            const list = dir.people.filter((p) => p.email && dir.selectedEmails.has(p.email.toLowerCase()));
            openComposeWithPeople(list, `${list.length} selected`);
        });
    }
    const clearSelBtn = document.getElementById('dirClearSelected');
    if (clearSelBtn) {
        clearSelBtn.addEventListener('click', () => {
            dir.selectedEmails.clear();
            updateDirSelectionBar();
            renderList();
        });
    }
    const sampleCsvBtn = document.getElementById('dirSampleCsv');
    if (sampleCsvBtn) {
        sampleCsvBtn.addEventListener('click', () => {
            const internal = dir.tab === 'internal';
            if (internal) {
                window.studioExportCsv('sample-employees', ['Name', 'Email', 'Department', 'Job Title', 'Phone', 'Employee ID'], [
                    ['Ama Mensah', 'ama.mensah@yourcompany.com', 'Finance', 'Accountant', '+233240000001', 'EMP-001'],
                    ['Kwame Boateng', 'kwame.boateng@yourcompany.com', 'Operations', 'Coordinator', '+233240000002', 'EMP-002']
                ]);
            } else {
                window.studioExportCsv('sample-clients', ['Name', 'Email', 'Company', 'Phone', 'Country', 'Relationship'], [
                    ['Esi Adjei', 'esi@partnercorp.com', 'Partner Corp', '+233200000011', 'Ghana', 'client'],
                    ['Daniel Osei', 'daniel@clientorg.org', 'Client Org', '+233200000012', 'Ghana', 'client']
                ]);
            }
        });
    }
    const pasteBtn = document.getElementById('dirQuickPasteBtn');
    if (pasteBtn) pasteBtn.addEventListener('click', previewPastedImport);
    document.getElementById('dirAdd').addEventListener('click', () => openForm(null));
    document.getElementById('dirImport').addEventListener('click', () => {
        resetImport();
        const kind = dir.tab === 'internal' ? 'internal' : 'external';
        document.getElementById('drawerKicker').textContent = 'Import';
        document.getElementById('drawerTitle').textContent = kind === 'internal' ? 'Import employees' : 'Import clients & contacts';
        document.getElementById('importHint').textContent = DIR_COPY[kind].importHint;
        openDrawer('import');
    });

    const drawer = document.getElementById('dirDrawer');
    drawer.addEventListener('click', (event) => {
        if (event.target.closest('[data-close]')) closeDrawer();
    });
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && drawer.classList.contains('is-open')) closeDrawer();
    });
    ['internalForm', 'externalForm'].forEach((id) => {
        const form = document.getElementById(id);
        form.addEventListener('submit', submitForm);
        form.addEventListener('input', (event) => event.target.classList && event.target.classList.remove('is-invalid'));
    });

    const fileInput = document.getElementById('dirFile');
    const drop = document.getElementById('dirDrop');
    document.getElementById('dirBrowse').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => readImportFile(fileInput.files && fileInput.files[0]));
    ['dragenter', 'dragover'].forEach((type) => drop.addEventListener(type, (event) => {
        event.preventDefault();
        drop.classList.add('is-drag');
    }));
    ['dragleave', 'drop'].forEach((type) => drop.addEventListener(type, () => drop.classList.remove('is-drag')));
    drop.addEventListener('drop', (event) => {
        event.preventDefault();
        readImportFile(event.dataTransfer.files && event.dataTransfer.files[0]);
    });
    document.getElementById('importReset').addEventListener('click', resetImport);
    document.getElementById('importConfirm').addEventListener('click', confirmImport);
    document.querySelectorAll('input[name="importUnitMode"]').forEach((radio) => {
        radio.addEventListener('change', paintImportAssign);
    });
    const createUnits = document.getElementById('importCreateUnits');
    if (createUnits) createUnits.addEventListener('change', paintImportAssign);

    document.getElementById('grpAddRule').addEventListener('click', () => addRule({}).classList.add('is-new'));
    document.getElementById('grpSave').addEventListener('click', saveGroup);
    document.getElementById('grpCancel').addEventListener('click', resetBuilder);
    document.querySelectorAll('input[name="grpMatch"]').forEach((radio) => radio.addEventListener('change', schedulePreview));

    selectTab(['internal', 'external', 'groups', 'unsubscribed'].includes(fromHash) ? fromHash : 'external', { keepHash: true });
    document.addEventListener('tha-locale', () => selectTab(dir.tab, { keepHash: true }));
    window.requestAnimationFrame(moveTabInk);
    loadDirectory().catch((err) => showToast(err.message, 'error'));
});
