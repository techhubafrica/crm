const UNIT_KIND = STUDIO_UNIT_KIND_LABELS || {
    department: 'Department',
    team: 'Team',
    branch: 'Branch',
    campus: 'Campus',
    division: 'Division'
};

let units = [];
let pendingUnits = [];

function unitEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
}

function currentUnitKind() {
    return document.getElementById('unitKind').value || 'department';
}

function preferredParentKinds(kind) {
    const prefs = typeof STUDIO_UNIT_PARENT_PREFS !== 'undefined' ? STUDIO_UNIT_PARENT_PREFS : {};
    return prefs[kind] || [];
}

function paintParentField(exceptId, selectedId) {
    const kind = currentUnitKind();
    const label = document.getElementById('unitParentLabel');
    const hint = document.getElementById('unitParentHint');
    const select = document.getElementById('unitParent');
    const prefer = preferredParentKinds(kind);
    const blank = typeof studioUnitParentBlank === 'function'
        ? studioUnitParentBlank(kind)
        : 'Top of the organization';
    const title = typeof studioUnitParentLabel === 'function'
        ? studioUnitParentLabel(kind)
        : 'Reports to';

    if (label) label.textContent = title;

    const matching = prefer.length
        ? units.filter((unit) => prefer.includes(unit.kind) && Number(unit.id) !== Number(exceptId || 0))
        : [];
    const requireParent = kind === 'department' || kind === 'team';
    select.required = requireParent && matching.length > 0;

    fillStudioUnitSelect(select, units, {
        blank: matching.length || !requireParent ? blank : (kind === 'department' ? 'Add a branch first' : 'Add a department or branch first'),
        blankValue: '0',
        valueMode: 'id',
        exceptId: exceptId || 0,
        filterKinds: prefer.length && matching.length ? prefer : null,
        preferKinds: prefer.length ? prefer : undefined,
        value: selectedId != null ? String(selectedId) : select.value,
        group: true
    });

    if (hint) {
        if (kind === 'department' && !matching.length) {
            hint.textContent = 'Add a branch first, then place this department under it.';
            hint.classList.remove('hidden');
        } else if (kind === 'team' && !matching.length) {
            hint.textContent = 'Add a department or branch first, then place this team under it.';
            hint.classList.remove('hidden');
        } else if (kind === 'department') {
            hint.textContent = 'Each department belongs to one branch.';
            hint.classList.remove('hidden');
        } else if (kind === 'team') {
            hint.textContent = 'Teams usually sit under a department.';
            hint.classList.remove('hidden');
        } else {
            hint.textContent = '';
            hint.classList.add('hidden');
        }
    }

    fillStudioUnitSelect(document.getElementById('unitImportParent'), units, {
        blank: 'Top of the organization',
        blankValue: '0',
        valueMode: 'id',
        preferKinds: preferredParentKinds(document.getElementById('unitImportKind').value || 'department'),
        group: true
    });
}

function fillParents(exceptId) {
    paintParentField(exceptId, document.getElementById('unitParent').value || '0');
}

function paintTree() {
    const host = document.getElementById('unitTree');
    host.innerHTML = '';
    document.getElementById('unitCount').textContent = `${units.length} ${units.length === 1 ? 'unit' : 'units'}`;
    document.getElementById('unitMeta').innerHTML = '';
    document.getElementById('unitMeta').appendChild(unitEl('span', 'dash-badge', `${units.length} in the tree`));
    if (!units.length) {
        host.appendChild(unitEl('p', 'field-hint', 'Start with a branch or campus, then add departments under it. Compose can write to everyone in a unit.'));
        return;
    }
    const byParent = new Map();
    units.forEach((unit) => {
        const key = Number(unit.parentId || 0);
        if (!byParent.has(key)) byParent.set(key, []);
        byParent.get(key).push(unit);
    });
    const walk = (parentId, depth) => {
        (byParent.get(parentId) || []).forEach((unit) => {
            const row = unitEl('div', 'unit-row');
            row.style.paddingLeft = `${depth * 18}px`;
            const copy = unitEl('div');
            copy.append(
                unitEl('strong', '', unit.name),
                unitEl('span', '', `${UNIT_KIND[unit.kind] || unit.kind}${unit.parent ? ` · under ${unit.parent}` : ''} · ${unit.people || 0} people`)
            );
            const actions = unitEl('div', 'admin-actions');
            actions.append(
                unitEl('button', 'btn-secondary btn-small', 'Edit'),
                unitEl('a', 'btn-secondary btn-small', 'Write to unit'),
                unitEl('button', 'btn-secondary btn-small is-danger', 'Delete')
            );
            actions.children[0].type = 'button';
            actions.children[0].addEventListener('click', () => fillForm(unit));
            actions.children[1].href = `index.html?department=${encodeURIComponent(unit.name)}`;
            actions.children[2].type = 'button';
            actions.children[2].addEventListener('click', async () => {
                if (!window.confirm(`Remove ${unit.name}? People keep their department tag.`)) return;
                const payload = await postLibrary({ kind: 'units', action: 'delete', id: unit.id }, { announce: true });
                if (payload && payload.units) {
                    units = payload.units;
                    paintTree();
                    fillParents(0);
                    showToast('Unit removed.', 'success');
                }
            });
            row.append(copy, actions);
            host.appendChild(row);
            walk(Number(unit.id), depth + 1);
        });
    };
    walk(0, 0);
    units.filter((unit) => unit.parentId && !units.some((item) => Number(item.id) === Number(unit.parentId)))
        .forEach((unit) => {
            if (!host.querySelector(`[data-orphan="${unit.id}"]`)) {
                const row = unitEl('div', 'unit-row');
                row.dataset.orphan = String(unit.id);
                row.appendChild(unitEl('strong', '', unit.name));
                host.appendChild(row);
            }
        });
}

function fillForm(unit) {
    document.getElementById('unitId').value = unit ? unit.id : 0;
    document.getElementById('unitName').value = unit ? unit.name : '';
    document.getElementById('unitKind').value = unit ? unit.kind : 'department';
    paintParentField(unit ? unit.id : 0, unit ? String(unit.parentId || 0) : '0');
    document.getElementById('unitFormTitle').textContent = unit ? `Edit ${unit.name}` : 'Add a unit';
    const host = document.getElementById('unitPeople');
    host.innerHTML = '';
    if (!unit) return;
    studioFetchView('unit_people', { id: unit.id }).then((payload) => {
        const people = payload.people || [];
        host.appendChild(unitEl('h3', '', `${people.length} ${people.length === 1 ? 'person' : 'people'} in ${unit.name}`));
        people.slice(0, 40).forEach((person) => {
            host.appendChild(unitEl('p', 'field-hint', `${person.name || person.email} · ${person.email}`));
        });
        if (!people.length) host.appendChild(unitEl('p', 'field-hint', 'Nobody in the directory has this unit yet. Assign it on an employee or team record.'));
    }).catch((err) => showToast(err.message, 'error'));
}

async function loadUnits() {
    const payload = await studioFetchView('units');
    units = payload.units || [];
    paintTree();
    paintParentField(Number(document.getElementById('unitId').value || 0), document.getElementById('unitParent').value || '0');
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
        showToast('No unit names were found in that file.', 'error');
        return;
    }
    const kinds = [...new Set(pendingUnits.map((unit) => UNIT_KIND[unit.kind] || unit.kind))];
    document.getElementById('unitDrop').classList.add('hidden');
    document.getElementById('unitImportResult').classList.remove('hidden');
    document.getElementById('unitImportSummary').textContent =
        `${pendingUnits.length.toLocaleString()} ${pendingUnits.length === 1 ? 'unit' : 'units'} found in ${file.name}`
        + (kinds.length === 1 ? ` as ${kinds[0].toLowerCase()}s.` : `. Types: ${kinds.join(', ')}.`);
    const sample = document.getElementById('unitImportSample');
    sample.textContent = '';
    pendingUnits.slice(0, 8).forEach((unit) => {
        const item = unitEl('li');
        const text = unitEl('span', 'dir-person-text');
        text.append(
            unitEl('strong', '', unit.name),
            unitEl('span', '', `${UNIT_KIND[unit.kind] || unit.kind}${unit.parent ? ` · under ${unit.parent}` : ''}`)
        );
        item.appendChild(text);
        sample.appendChild(item);
    });
    document.getElementById('unitImportConfirm').textContent =
        `Import ${pendingUnits.length.toLocaleString()} ${pendingUnits.length === 1 ? 'unit' : 'units'}`;
    paintParentField(0, document.getElementById('unitParent').value || '0');
}

async function confirmUnitImport() {
    if (!pendingUnits.length) return;
    const button = document.getElementById('unitImportConfirm');
    const defaultKind = document.getElementById('unitImportKind').value || 'department';
    const defaultParent = Number(document.getElementById('unitImportParent').value || 0);
    const items = pendingUnits.map((unit) => ({
        name: unit.name,
        kind: unit.kind || defaultKind,
        parent: unit.parent || '',
        parentId: unit.parent ? 0 : defaultParent
    }));
    button.classList.add('is-busy');
    button.disabled = true;
    try {
        const payload = await postLibrary({ kind: 'units', action: 'upsert', items }, { announce: true });
        if (!payload) return;
        units = payload.units || [];
        paintTree();
        fillParents(0);
        const saved = Number(payload.saved || items.length);
        showToast(`Imported ${saved.toLocaleString()} ${saved === 1 ? 'unit' : 'units'}.`, 'success');
        resetUnitImport();
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        button.classList.remove('is-busy');
        button.disabled = false;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('unitKind').addEventListener('change', () => {
        paintParentField(Number(document.getElementById('unitId').value || 0), '0');
    });
    document.getElementById('unitForm').addEventListener('submit', async (event) => {
        event.preventDefault();
        const kind = document.getElementById('unitKind').value;
        const parentId = Number(document.getElementById('unitParent').value || 0);
        const prefer = preferredParentKinds(kind);
        const matching = prefer.length
            ? units.filter((unit) => prefer.includes(unit.kind))
            : [];
        if ((kind === 'department' || kind === 'team') && matching.length && parentId < 1) {
            showToast(kind === 'department' ? 'Choose the branch this department belongs to.' : 'Choose the department or branch this team belongs to.', 'error');
            document.getElementById('unitParent').focus();
            return;
        }
        const payload = await postLibrary({
            kind: 'units',
            action: 'upsert',
            item: {
                id: Number(document.getElementById('unitId').value || 0),
                name: document.getElementById('unitName').value.trim(),
                kind,
                parentId
            }
        }, { announce: true });
        if (!payload) return;
        units = payload.units || [];
        paintTree();
        event.target.reset();
        document.getElementById('unitId').value = '0';
        document.getElementById('unitKind').value = 'department';
        paintParentField(0, '0');
        document.getElementById('unitFormTitle').textContent = 'Add a unit';
        document.getElementById('unitPeople').innerHTML = '';
        showToast('Unit saved.', 'success');
    });
    document.getElementById('unitReset').addEventListener('click', () => {
        document.getElementById('unitForm').reset();
        document.getElementById('unitId').value = '0';
        document.getElementById('unitKind').value = 'department';
        paintParentField(0, '0');
        document.getElementById('unitFormTitle').textContent = 'Add a unit';
        document.getElementById('unitPeople').innerHTML = '';
    });

    const fileInput = document.getElementById('unitFile');
    const drop = document.getElementById('unitDrop');
    document.getElementById('unitBrowse').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => readUnitImportFile(fileInput.files && fileInput.files[0]));
    ['dragenter', 'dragover'].forEach((type) => drop.addEventListener(type, (event) => {
        event.preventDefault();
        drop.classList.add('is-drag');
    }));
    ['dragleave', 'drop'].forEach((type) => drop.addEventListener(type, () => drop.classList.remove('is-drag')));
    drop.addEventListener('drop', (event) => {
        event.preventDefault();
        readUnitImportFile(event.dataTransfer.files && event.dataTransfer.files[0]);
    });
    document.getElementById('unitImportKind').addEventListener('change', () => {
        const kind = document.getElementById('unitImportKind').value;
        pendingUnits = pendingUnits.map((unit) => (
            unit.kindFromFile ? unit : { ...unit, kind }
        ));
        paintParentField(0, document.getElementById('unitParent').value || '0');
    });
    document.getElementById('unitImportReset').addEventListener('click', resetUnitImport);
    document.getElementById('unitImportConfirm').addEventListener('click', confirmUnitImport);

    const expUnitsBtn = document.getElementById('departmentsExportCsv');
    if (expUnitsBtn) {
        expUnitsBtn.addEventListener('click', () => {
            const byId = new Map(units.map((u) => [Number(u.id), u.name]));
            window.studioExportCsv(
                'departments-units',
                ['ID', 'Name', 'Type', 'Parent Unit', 'Members'],
                units.map((u) => [u.id || '', u.name || '', UNIT_KIND[u.kind] || u.kind || '', byId.get(Number(u.parentId)) || '', u.memberCount || u.peopleCount || 0])
            );
        });
    }

    loadUnits().catch((err) => showToast(err.message, 'error'));
});

document.addEventListener('tha-locale', () => {
    if (typeof applyStudioLocale === 'function') applyStudioLocale(document);
    loadUnits().catch(() => { /* ignore */ });
});
