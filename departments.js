const UNIT_KIND = (typeof STUDIO_UNIT_KIND_LABELS !== 'undefined' && STUDIO_UNIT_KIND_LABELS) || {
    branch: 'Branch',
    campus: 'Campus',
    department: 'Department',
    team: 'Team',
    division: 'Division'
};

const BRANCH_KINDS = ['branch', 'campus'];
const UNIT_KINDS = ['department', 'team', 'division'];

const KIND_ICONS = {
    branch: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 9h.01M15 9h.01M9 13h.01M15 13h.01M10 21v-4h4v4"/></svg>',
    campus: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>',
    department: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/><path d="M2 13h20"/></svg>',
    team: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    division: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>'
};

const ACTION_ICONS = {
    mail: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>',
    people: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    plus: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    edit: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>',
    trash: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>',
    pin: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/></svg>'
};

let units = [];
let pendingUnits = [];
let activeTab = 'branches';
let selectedBranchFilter = 'all';
let selectedTypeFilter = 'all';

function unitEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
}

function isBranchKind(kind) {
    return BRANCH_KINDS.includes(String(kind || '').toLowerCase());
}

function getBranches() {
    return units.filter((u) => isBranchKind(u.kind));
}

function getUnitsOnly() {
    return units.filter((u) => !isBranchKind(u.kind));
}

function getRootBranchId(unit) {
    const byId = new Map(units.map((u) => [Number(u.id), u]));
    let cur = unit;
    let guard = 0;
    while (cur && guard < 10) {
        if (isBranchKind(cur.kind)) return Number(cur.id);
        const pid = Number(cur.parentId || 0);
        if (!pid || !byId.has(pid)) return 0;
        cur = byId.get(pid);
        guard += 1;
    }
    return 0;
}

function getChildUnits(parentId) {
    return units.filter((u) => Number(u.parentId || 0) === Number(parentId));
}

function getDescendantUnits(branchId) {
    const target = Number(branchId);
    return getUnitsOnly().filter((u) => getRootBranchId(u) === target);
}

function preferredParentKinds(kind) {
    const prefs = typeof STUDIO_UNIT_PARENT_PREFS !== 'undefined' ? STUDIO_UNIT_PARENT_PREFS : {};
    return prefs[kind] || [];
}

function switchTab(tab, opts = {}) {
    const next = ['branches', 'units', 'import'].includes(tab) ? tab : 'branches';
    activeTab = next;
    document.querySelectorAll('[data-bu-tab]').forEach((btn) => {
        const on = btn.getAttribute('data-bu-tab') === next;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    const panels = {
        branches: document.getElementById('panelBranches'),
        units: document.getElementById('panelUnits'),
        import: document.getElementById('panelImport')
    };
    Object.entries(panels).forEach(([key, el]) => {
        if (el) el.hidden = key !== next;
    });
    const addLabel = document.getElementById('buPrimaryAddLabel');
    if (addLabel) {
        addLabel.textContent = next === 'branches' ? 'Add branch' : 'Add unit';
    }
    if (!opts.silentHash) {
        try {
            if (window.location.hash !== `#${next}`) {
                history.replaceState(null, '', `#${next}`);
            }
        } catch { /* ignore */ }
    }
}

function paintSummary() {
    const branches = getBranches();
    const unitsOnly = getUnitsOnly();
    const depts = unitsOnly.filter((u) => u.kind === 'department');
    const teamsDivs = unitsOnly.filter((u) => u.kind === 'team' || u.kind === 'division');
    const totalPeople = units.reduce((sum, u) => sum + Number(u.people || 0), 0);

    const set = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = String(val);
    };
    set('kpiBranches', branches.length);
    set('kpiDepartments', depts.length);
    set('kpiTeamsDivs', teamsDivs.length);
    set('kpiPeople', totalPeople);
    set('tabCountBranches', branches.length);
    set('tabCountUnits', unitsOnly.length);

    const meta = document.getElementById('unitMeta');
    if (meta) {
        meta.innerHTML = '';
        meta.appendChild(unitEl('span', 'dash-badge', `${branches.length} ${branches.length === 1 ? 'branch' : 'branches'}`));
        meta.appendChild(unitEl('span', 'dash-badge', `${unitsOnly.length} ${unitsOnly.length === 1 ? 'unit' : 'units'}`));
    }

    const banner = document.getElementById('noBranchBanner');
    if (banner) {
        banner.hidden = branches.length > 0;
    }

    // Update branch filter dropdown on Units subtab
    const filterSel = document.getElementById('unitBranchFilter');
    if (filterSel) {
        const prev = selectedBranchFilter;
        filterSel.innerHTML = '<option value="all">All branches</option><option value="0">Unassigned / Top level</option>';
        branches.forEach((b) => {
            const opt = document.createElement('option');
            opt.value = String(b.id);
            opt.textContent = b.name;
            filterSel.appendChild(opt);
        });
        if ([...filterSel.options].some((o) => o.value === prev)) {
            filterSel.value = prev;
        } else {
            selectedBranchFilter = 'all';
            filterSel.value = 'all';
        }
    }
}

function buildCardActions(unit, opts = {}) {
    const foot = unitEl('div', 'bu-card-foot');

    const primaryGroup = unitEl('div', 'bu-card-foot-main');
    if (opts.onAddChild) {
        const addBtn = unitEl('button', 'bu-act-btn bu-act-btn--accent');
        addBtn.type = 'button';
        addBtn.innerHTML = `${ACTION_ICONS.plus}<span>Add unit</span>`;
        addBtn.addEventListener('click', () => opts.onAddChild(unit));
        primaryGroup.appendChild(addBtn);
    }

    const msgLink = unitEl('a', 'bu-act-btn');
    msgLink.href = `compose?department=${encodeURIComponent(unit.name)}`;
    msgLink.innerHTML = `${ACTION_ICONS.mail}<span>Message</span>`;
    primaryGroup.appendChild(msgLink);

    const membersBtn = unitEl('button', 'bu-act-btn');
    membersBtn.type = 'button';
    membersBtn.innerHTML = `${ACTION_ICONS.people}<span>Members</span>`;
    membersBtn.addEventListener('click', () => openMembersModal(unit));
    primaryGroup.appendChild(membersBtn);

    const iconGroup = unitEl('div', 'bu-card-foot-icons');
    const editBtn = unitEl('button', 'bu-icon-btn');
    editBtn.type = 'button';
    editBtn.title = `Edit ${unit.name}`;
    editBtn.setAttribute('aria-label', `Edit ${unit.name}`);
    editBtn.innerHTML = ACTION_ICONS.edit;
    editBtn.addEventListener('click', () => openUnitModal(isBranchKind(unit.kind) ? 'branch' : 'unit', { unit }));

    const delBtn = unitEl('button', 'bu-icon-btn is-danger');
    delBtn.type = 'button';
    delBtn.title = `Delete ${unit.name}`;
    delBtn.setAttribute('aria-label', `Delete ${unit.name}`);
    delBtn.innerHTML = ACTION_ICONS.trash;
    delBtn.addEventListener('click', () => deleteUnit(unit));

    iconGroup.append(editBtn, delBtn);
    foot.append(primaryGroup, iconGroup);
    return foot;
}

function paintBranches() {
    const host = document.getElementById('branchGrid');
    if (!host) return;
    host.innerHTML = '';
    const q = (document.getElementById('branchSearch')?.value || '').trim().toLowerCase();
    const branches = getBranches().filter((b) => !q || b.name.toLowerCase().includes(q) || (UNIT_KIND[b.kind] || '').toLowerCase().includes(q));

    if (!branches.length) {
        const empty = unitEl('div', 'bu-empty');
        empty.innerHTML = `
            <div class="bu-empty-ico">${KIND_ICONS.branch}</div>
            <h3>${q ? 'No matching branches' : 'No branches created yet'}</h3>
            <p>${q ? 'Try a different search keyword.' : 'Start by adding your first branch or campus. Once added, you can organize departments, teams, and divisions under it.'}</p>
        `;
        if (!q) {
            const btn = unitEl('button', 'btn-primary');
            btn.type = 'button';
            btn.textContent = 'Add your first branch';
            btn.addEventListener('click', () => openUnitModal('branch'));
            empty.appendChild(btn);
        }
        host.appendChild(empty);
        return;
    }

    branches.forEach((branch, idx) => {
        const children = getDescendantUnits(branch.id);
        const branchPeople = Number(branch.people || 0) + children.reduce((s, c) => s + Number(c.people || 0), 0);

        const card = unitEl('article', `bu-card bu-card--${branch.kind || 'branch'}`);
        card.style.setProperty('--bu-delay', `${Math.min(idx * 40, 280)}ms`);

        const head = unitEl('div', 'bu-card-head');
        const ico = unitEl('span', `bu-card-ico bu-ico--${branch.kind || 'branch'}`);
        ico.innerHTML = KIND_ICONS[branch.kind] || KIND_ICONS.branch;
        const badge = unitEl('span', `bu-kind-pill bu-kind--${branch.kind || 'branch'}`, UNIT_KIND[branch.kind] || 'Branch');
        head.append(ico, badge);

        const titleWrap = unitEl('div', 'bu-card-title-wrap');
        titleWrap.appendChild(unitEl('h3', 'bu-card-title', branch.name));
        titleWrap.appendChild(unitEl('p', 'bu-card-sub', branch.parent ? `Part of ${branch.parent}` : 'Top-level location'));

        const stats = unitEl('div', 'bu-card-stats');
        stats.append(
            unitEl('span', 'bu-stat-chip', `${children.length} ${children.length === 1 ? 'unit' : 'units'}`),
            unitEl('span', 'bu-stat-chip', `${branchPeople} ${branchPeople === 1 ? 'person' : 'people'}`)
        );

        const childBox = unitEl('div', 'bu-child-chips');
        if (children.length) {
            children.slice(0, 5).forEach((child) => {
                const chip = unitEl('button', `bu-child-chip bu-child--${child.kind || 'department'}`, child.name);
                chip.type = 'button';
                chip.title = `View ${child.name} in Units`;
                chip.addEventListener('click', () => {
                    selectedBranchFilter = String(branch.id);
                    selectedTypeFilter = 'all';
                    syncTypePills();
                    switchTab('units');
                    paintSummary();
                    paintUnits();
                });
                childBox.appendChild(chip);
            });
            if (children.length > 5) {
                const more = unitEl('button', 'bu-child-chip bu-child--more', `+${children.length - 5} more`);
                more.type = 'button';
                more.addEventListener('click', () => {
                    selectedBranchFilter = String(branch.id);
                    selectedTypeFilter = 'all';
                    syncTypePills();
                    switchTab('units');
                    paintSummary();
                    paintUnits();
                });
                childBox.appendChild(more);
            }
        } else {
            childBox.appendChild(unitEl('span', 'bu-child-empty', 'No units assigned yet — click Add unit to place departments here.'));
        }

        const foot = buildCardActions(branch, {
            onAddChild: (b) => openUnitModal('unit', { presetParentId: b.id })
        });

        card.append(head, titleWrap, stats, childBox, foot);
        host.appendChild(card);
    });
}

function paintUnits() {
    const host = document.getElementById('unitGrid');
    if (!host) return;
    host.innerHTML = '';

    const q = (document.getElementById('unitSearch')?.value || '').trim().toLowerCase();
    const byId = new Map(units.map((u) => [Number(u.id), u]));

    const list = getUnitsOnly().filter((u) => {
        if (selectedTypeFilter !== 'all' && u.kind !== selectedTypeFilter) return false;
        if (selectedBranchFilter !== 'all') {
            const rootId = getRootBranchId(u);
            if (selectedBranchFilter === '0') {
                if (rootId !== 0) return false;
            } else if (String(rootId) !== String(selectedBranchFilter)) {
                return false;
            }
        }
        if (q) {
            const hay = `${u.name} ${UNIT_KIND[u.kind] || u.kind} ${u.parent || ''}`.toLowerCase();
            if (!hay.includes(q)) return false;
        }
        return true;
    });

    if (!list.length) {
        const empty = unitEl('div', 'bu-empty');
        const hasFilters = q || selectedBranchFilter !== 'all' || selectedTypeFilter !== 'all';
        empty.innerHTML = `
            <div class="bu-empty-ico">${KIND_ICONS.department}</div>
            <h3>${hasFilters ? 'No units match your filter' : 'No units added yet'}</h3>
            <p>${hasFilters ? 'Clear or adjust the search and filters above to see your units.' : 'Add departments, teams, or divisions and link them to a branch so your directory and messaging stay organized.'}</p>
        `;
        const btn = unitEl('button', 'btn-primary');
        btn.type = 'button';
        if (hasFilters) {
            btn.textContent = 'Reset filters';
            btn.addEventListener('click', () => {
                const s = document.getElementById('unitSearch');
                if (s) s.value = '';
                selectedBranchFilter = 'all';
                selectedTypeFilter = 'all';
                syncTypePills();
                paintSummary();
                paintUnits();
            });
        } else {
            btn.textContent = 'Add your first unit';
            btn.addEventListener('click', () => openUnitModal('unit'));
        }
        empty.appendChild(btn);
        host.appendChild(empty);
        return;
    }

    list.forEach((unit, idx) => {
        const subUnits = getChildUnits(unit.id);
        const rootBranchId = getRootBranchId(unit);
        const rootBranch = rootBranchId ? byId.get(rootBranchId) : null;

        const card = unitEl('article', `bu-card bu-card--${unit.kind || 'department'}`);
        card.style.setProperty('--bu-delay', `${Math.min(idx * 35, 260)}ms`);

        const head = unitEl('div', 'bu-card-head');
        const ico = unitEl('span', `bu-card-ico bu-ico--${unit.kind || 'department'}`);
        ico.innerHTML = KIND_ICONS[unit.kind] || KIND_ICONS.department;
        const badge = unitEl('span', `bu-kind-pill bu-kind--${unit.kind || 'department'}`, UNIT_KIND[unit.kind] || unit.kind);
        head.append(ico, badge);

        const titleWrap = unitEl('div', 'bu-card-title-wrap');
        titleWrap.appendChild(unitEl('h3', 'bu-card-title', unit.name));

        const hierarchy = unitEl('div', 'bu-parent-row');
        if (unit.parent) {
            const label = rootBranch && rootBranch.name !== unit.parent
                ? `${rootBranch.name} › ${unit.parent}`
                : unit.parent;
            hierarchy.innerHTML = `${ACTION_ICONS.pin}<span>${escapeHtml(label)}</span>`;
        } else {
            hierarchy.innerHTML = `${ACTION_ICONS.pin}<span>Organization-wide</span>`;
        }
        titleWrap.appendChild(hierarchy);

        const stats = unitEl('div', 'bu-card-stats');
        stats.appendChild(unitEl('span', 'bu-stat-chip', `${Number(unit.people || 0)} ${Number(unit.people || 0) === 1 ? 'person' : 'people'}`));
        if (subUnits.length) {
            stats.appendChild(unitEl('span', 'bu-stat-chip', `${subUnits.length} ${subUnits.length === 1 ? 'sub-unit' : 'sub-units'}`));
        }

        const foot = buildCardActions(unit);
        card.append(head, titleWrap, stats, foot);
        host.appendChild(card);
    });
}

function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function syncTypePills() {
    document.querySelectorAll('#unitTypeFilter [data-kind]').forEach((btn) => {
        btn.classList.toggle('is-active', btn.getAttribute('data-kind') === selectedTypeFilter);
    });
}

function paintAll() {
    paintSummary();
    paintBranches();
    paintUnits();
    paintImportParentSelect();
}

function paintImportParentSelect() {
    const sel = document.getElementById('unitImportParent');
    if (!sel || typeof fillStudioUnitSelect !== 'function') return;
    fillStudioUnitSelect(sel, units, {
        blank: 'Top of the organization',
        blankValue: '0',
        valueMode: 'id',
        preferKinds: preferredParentKinds(document.getElementById('unitImportKind')?.value || 'department'),
        group: true
    });
}

function paintModalParentField(exceptId, selectedId) {
    const mode = document.getElementById('unitModalMode').value || 'branch';
    const kind = document.getElementById('unitKind').value || (mode === 'branch' ? 'branch' : 'department');
    const parentWrap = document.getElementById('unitParentWrap');
    const label = document.getElementById('unitParentLabel');
    const hint = document.getElementById('unitParentHint');
    const select = document.getElementById('unitParent');

    if (isBranchKind(kind)) {
        if (parentWrap) parentWrap.hidden = true;
        select.required = false;
        select.innerHTML = '<option value="0">Top of the organization</option>';
        select.value = '0';
        return;
    }

    if (parentWrap) parentWrap.hidden = false;
    const prefer = preferredParentKinds(kind);
    const matching = prefer.length
        ? units.filter((u) => prefer.includes(u.kind) && Number(u.id) !== Number(exceptId || 0))
        : [];
    const requireParent = kind === 'department' && matching.length > 0;
    select.required = requireParent;

    if (label) {
        label.textContent = kind === 'department'
            ? 'Branch it belongs to'
            : (kind === 'team' ? 'Department or branch' : 'Parent branch (optional)');
    }

    const blankText = matching.length
        ? (kind === 'department' ? 'Choose a branch' : 'Top of the organization')
        : (kind === 'department' ? 'No branches yet (organization-wide)' : 'Top of the organization');

    if (typeof fillStudioUnitSelect === 'function') {
        fillStudioUnitSelect(select, units, {
            blank: blankText,
            blankValue: '0',
            valueMode: 'id',
            exceptId: exceptId || 0,
            filterKinds: prefer.length && matching.length ? prefer : null,
            preferKinds: prefer.length ? prefer : undefined,
            value: selectedId != null ? String(selectedId) : '0',
            group: true
        });
    }

    if (hint) {
        if (kind === 'department' && !matching.length) {
            hint.textContent = 'Tip: add a branch on the Branches tab first to nest this department under it.';
            hint.classList.remove('hidden');
        } else if (kind === 'department') {
            hint.textContent = 'Select the branch this department belongs to.';
            hint.classList.remove('hidden');
        } else if (kind === 'team') {
            hint.textContent = 'Place this team under a department or branch.';
            hint.classList.remove('hidden');
        } else {
            hint.textContent = 'Optional — link this division to a branch or keep it organization-wide.';
            hint.classList.remove('hidden');
        }
    }
}

function openUnitModal(mode, opts = {}) {
    const unit = opts.unit || null;
    const resolvedMode = unit ? (isBranchKind(unit.kind) ? 'branch' : 'unit') : (mode === 'unit' ? 'unit' : 'branch');
    const isBranch = resolvedMode === 'branch';

    document.getElementById('unitModalMode').value = resolvedMode;
    document.getElementById('unitId').value = unit ? String(unit.id) : '0';
    document.getElementById('unitName').value = unit ? unit.name : '';

    const titleEl = document.getElementById('unitModalTitle');
    const subEl = document.getElementById('unitModalSub');
    const nameLabel = document.getElementById('unitNameLabel');
    const nameInput = document.getElementById('unitName');
    const saveBtn = document.getElementById('unitSaveBtn');
    const kindSel = document.getElementById('unitKind');

    if (titleEl) {
        titleEl.textContent = unit
            ? `Edit ${unit.name}`
            : (isBranch ? 'Add a branch' : 'Add a unit');
    }
    if (subEl) {
        subEl.textContent = isBranch
            ? 'Branches and campuses sit at the top level. You can attach departments, teams, and divisions to them.'
            : 'Choose Department, Team, or Division and assign it under one of your branches.';
    }
    if (nameLabel) nameLabel.textContent = isBranch ? 'Branch / campus name' : 'Unit name';
    if (nameInput) nameInput.placeholder = isBranch ? 'e.g. Accra Main Branch' : 'e.g. Finance, Engineering, Operations';
    if (saveBtn) saveBtn.textContent = unit ? 'Save changes' : (isBranch ? 'Create branch' : 'Create unit');

    kindSel.innerHTML = '';
    const allowedKinds = isBranch ? BRANCH_KINDS : UNIT_KINDS;
    allowedKinds.forEach((k) => {
        const opt = document.createElement('option');
        opt.value = k;
        opt.textContent = UNIT_KIND[k] || k;
        kindSel.appendChild(opt);
    });
    kindSel.value = unit && allowedKinds.includes(unit.kind) ? unit.kind : allowedKinds[0];

    const presetParent = unit
        ? String(unit.parentId || 0)
        : (opts.presetParentId != null ? String(opts.presetParentId) : (selectedBranchFilter !== 'all' && selectedBranchFilter !== '0' ? selectedBranchFilter : '0'));
    paintModalParentField(unit ? unit.id : 0, presetParent);

    if (typeof openStudioModal === 'function') {
        openStudioModal('unitModal');
    } else {
        document.getElementById('unitModal').hidden = false;
    }
    window.setTimeout(() => nameInput?.focus(), 60);
}

async function deleteUnit(unit) {
    const label = UNIT_KIND[unit.kind] || 'unit';
    const children = getChildUnits(unit.id);
    const warn = children.length
        ? `Remove ${unit.name}? Its ${children.length} linked ${children.length === 1 ? 'unit' : 'units'} will remain unassigned, and people keep their directory tag.`
        : `Remove ${unit.name} (${label.toLowerCase()})? People keep their directory tag.`;
    if (!window.confirm(warn)) return;
    const payload = await postLibrary({ kind: 'units', action: 'delete', id: unit.id }, { announce: true });
    if (payload && payload.units) {
        units = payload.units;
        paintAll();
        showToast(`${unit.name} removed.`, 'success');
    }
}

async function openMembersModal(unit) {
    const title = document.getElementById('unitMembersTitle');
    const sub = document.getElementById('unitMembersSub');
    const list = document.getElementById('unitMembersList');
    const composeLink = document.getElementById('unitMembersCompose');

    if (title) title.textContent = unit.name;
    if (sub) sub.textContent = `${UNIT_KIND[unit.kind] || unit.kind}${unit.parent ? ` · under ${unit.parent}` : ''}`;
    if (composeLink) composeLink.href = `compose?department=${encodeURIComponent(unit.name)}`;
    if (list) list.innerHTML = '<p class="field-hint">Loading members…</p>';

    if (typeof openStudioModal === 'function') {
        openStudioModal('unitMembersModal');
    } else {
        document.getElementById('unitMembersModal').hidden = false;
    }

    try {
        const payload = await studioFetchView('unit_people', { id: unit.id });
        const people = (payload && payload.people) || [];
        list.innerHTML = '';
        if (!people.length) {
            list.innerHTML = '<p class="field-hint">No people are assigned to this group yet. Assign it on an employee or contact record in Directory.</p>';
            return;
        }
        people.slice(0, 60).forEach((person) => {
            const row = unitEl('div', 'bu-member-row');
            const initials = (person.name || person.email || '?').trim().slice(0, 2).toUpperCase();
            row.appendChild(unitEl('span', 'bu-member-av', initials));
            const info = unitEl('div', 'bu-member-info');
            info.append(
                unitEl('strong', '', person.name || person.email),
                unitEl('span', '', person.email || '')
            );
            row.appendChild(info);
            list.appendChild(row);
        });
    } catch (err) {
        if (list) list.innerHTML = `<p class="field-hint">${escapeHtml((err && err.message) || 'Could not load members.')}</p>`;
    }
}

async function loadUnits() {
    const payload = await studioFetchView('units');
    units = (payload && payload.units) || [];
    paintAll();
}

function resetUnitImport() {
    pendingUnits = [];
    document.getElementById('unitDrop').classList.remove('hidden');
    document.getElementById('unitImportResult').classList.add('hidden');
    document.getElementById('unitFile').value = '';
    document.getElementById('unitImportSample').textContent = '';
}

async function readUnitImportFile(file) {
    if (!file || typeof extractUnitsFromUpload !== 'function') return;
    const defaultKind = document.getElementById('unitImportKind').value || 'department';
    try {
        const result = await extractUnitsFromUpload(file, { defaultKind });
        pendingUnits = result.units || [];
    } catch (err) {
        showToast(err.message, 'error');
        return;
    }
    if (!pendingUnits.length) {
        showToast('No names were found in that file.', 'error');
        return;
    }
    const kinds = [...new Set(pendingUnits.map((u) => UNIT_KIND[u.kind] || u.kind))];
    document.getElementById('unitDrop').classList.add('hidden');
    document.getElementById('unitImportResult').classList.remove('hidden');
    document.getElementById('unitImportSummary').textContent =
        `${pendingUnits.length.toLocaleString()} ${pendingUnits.length === 1 ? 'item' : 'items'} found in ${file.name}`
        + (kinds.length === 1 ? ` as ${kinds[0].toLowerCase()}s.` : `. Types: ${kinds.join(', ')}.`);
    const sample = document.getElementById('unitImportSample');
    sample.textContent = '';
    pendingUnits.slice(0, 8).forEach((u) => {
        const item = unitEl('li');
        const text = unitEl('span', 'dir-person-text');
        text.append(
            unitEl('strong', '', u.name),
            unitEl('span', '', `${UNIT_KIND[u.kind] || u.kind}${u.parent ? ` · under ${u.parent}` : ''}`)
        );
        item.appendChild(text);
        sample.appendChild(item);
    });
    document.getElementById('unitImportConfirm').textContent =
        `Import ${pendingUnits.length.toLocaleString()} ${pendingUnits.length === 1 ? 'item' : 'items'}`;
    paintImportParentSelect();
}

async function confirmUnitImport() {
    if (!pendingUnits.length) return;
    const button = document.getElementById('unitImportConfirm');
    const defaultKind = document.getElementById('unitImportKind').value || 'department';
    const defaultParent = Number(document.getElementById('unitImportParent').value || 0);
    const items = pendingUnits.map((u) => ({
        name: u.name,
        kind: u.kind || defaultKind,
        parent: u.parent || '',
        parentId: u.parent ? 0 : defaultParent
    }));
    button.classList.add('is-busy');
    button.disabled = true;
    try {
        const payload = await postLibrary({ kind: 'units', action: 'upsert', items }, { announce: true });
        if (!payload) return;
        units = payload.units || [];
        paintAll();
        const saved = Number(payload.saved || items.length);
        showToast(`Imported ${saved.toLocaleString()} ${saved === 1 ? 'item' : 'items'}.`, 'success');
        resetUnitImport();
        switchTab(isBranchKind(defaultKind) ? 'branches' : 'units');
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        button.classList.remove('is-busy');
        button.disabled = false;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const hashTab = String(window.location.hash || '').replace('#', '').toLowerCase();
    switchTab(['branches', 'units', 'import'].includes(hashTab) ? hashTab : 'branches', { silentHash: true });

    document.querySelectorAll('[data-bu-tab]').forEach((btn) => {
        btn.addEventListener('click', () => switchTab(btn.getAttribute('data-bu-tab')));
    });

    document.getElementById('buPrimaryAdd')?.addEventListener('click', () => {
        openUnitModal(activeTab === 'branches' ? 'branch' : 'unit');
    });
    document.getElementById('btnAddBranch')?.addEventListener('click', () => openUnitModal('branch'));
    document.getElementById('btnAddUnit')?.addEventListener('click', () => openUnitModal('unit'));
    document.getElementById('goCreateBranchBtn')?.addEventListener('click', () => {
        switchTab('branches');
        openUnitModal('branch');
    });

    document.getElementById('branchSearch')?.addEventListener('input', paintBranches);
    document.getElementById('unitSearch')?.addEventListener('input', paintUnits);
    document.getElementById('unitBranchFilter')?.addEventListener('change', (e) => {
        selectedBranchFilter = e.target.value || 'all';
        paintUnits();
    });
    document.querySelectorAll('#unitTypeFilter [data-kind]').forEach((btn) => {
        btn.addEventListener('click', () => {
            selectedTypeFilter = btn.getAttribute('data-kind') || 'all';
            syncTypePills();
            paintUnits();
        });
    });

    document.getElementById('unitKind')?.addEventListener('change', () => {
        paintModalParentField(Number(document.getElementById('unitId').value || 0), '0');
    });

    document.getElementById('unitForm')?.addEventListener('submit', async (event) => {
        event.preventDefault();
        const kind = document.getElementById('unitKind').value;
        const parentId = isBranchKind(kind) ? 0 : Number(document.getElementById('unitParent').value || 0);
        const name = (document.getElementById('unitName').value || '').trim();
        if (!name) {
            showToast('Enter a name first.', 'error');
            document.getElementById('unitName').focus();
            return;
        }
        const prefer = preferredParentKinds(kind);
        const matching = prefer.length ? units.filter((u) => prefer.includes(u.kind)) : [];
        if (kind === 'department' && matching.length && parentId < 1) {
            showToast('Choose the branch this department belongs to.', 'error');
            document.getElementById('unitParent').focus();
            return;
        }
        const saveBtn = document.getElementById('unitSaveBtn');
        if (saveBtn) saveBtn.disabled = true;
        try {
            const payload = await postLibrary({
                kind: 'units',
                action: 'upsert',
                item: {
                    id: Number(document.getElementById('unitId').value || 0),
                    name,
                    kind,
                    parentId
                }
            }, { announce: true });
            if (!payload) return;
            units = payload.units || [];
            paintAll();
            if (typeof closeStudioModal === 'function') {
                closeStudioModal('unitModal');
            } else {
                document.getElementById('unitModal').hidden = true;
            }
            switchTab(isBranchKind(kind) ? 'branches' : 'units');
            showToast(`${UNIT_KIND[kind] || 'Item'} saved.`, 'success');
        } finally {
            if (saveBtn) saveBtn.disabled = false;
        }
    });

    const fileInput = document.getElementById('unitFile');
    const drop = document.getElementById('unitDrop');
    document.getElementById('unitBrowse')?.addEventListener('click', () => fileInput.click());
    fileInput?.addEventListener('change', () => readUnitImportFile(fileInput.files && fileInput.files[0]));
    if (drop) {
        ['dragenter', 'dragover'].forEach((type) => drop.addEventListener(type, (event) => {
            event.preventDefault();
            drop.classList.add('is-drag');
        }));
        ['dragleave', 'drop'].forEach((type) => drop.addEventListener(type, () => drop.classList.remove('is-drag')));
        drop.addEventListener('drop', (event) => {
            event.preventDefault();
            readUnitImportFile(event.dataTransfer.files && event.dataTransfer.files[0]);
        });
    }
    document.getElementById('unitImportKind')?.addEventListener('change', () => {
        const kind = document.getElementById('unitImportKind').value;
        pendingUnits = pendingUnits.map((u) => (u.kindFromFile ? u : { ...u, kind }));
        paintImportParentSelect();
    });
    document.getElementById('unitImportReset')?.addEventListener('click', resetUnitImport);
    document.getElementById('unitImportConfirm')?.addEventListener('click', confirmUnitImport);

    const expUnitsBtn = document.getElementById('departmentsExportCsv');
    if (expUnitsBtn) {
        expUnitsBtn.addEventListener('click', () => {
            const byId = new Map(units.map((u) => [Number(u.id), u.name]));
            window.studioExportCsv(
                'branches-and-units',
                ['ID', 'Name', 'Type', 'Parent Branch / Unit', 'Members'],
                units.map((u) => [u.id || '', u.name || '', UNIT_KIND[u.kind] || u.kind || '', byId.get(Number(u.parentId)) || '', Number(u.people || 0)])
            );
        });
    }

    loadUnits().catch((err) => showToast(err.message, 'error'));
});

document.addEventListener('tha-locale', () => {
    if (typeof applyStudioLocale === 'function') applyStudioLocale(document);
    paintAll();
});
