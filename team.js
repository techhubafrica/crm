const TEAM_ROLE_LABELS = {
    platform: 'Platform admin',
    owner: 'Owner',
    admin: 'Admin',
    member: 'Member',
    user: 'Member',
    standard: 'Member',
    employee: 'Member'
};
const TEAM_RANK = { platform: 3, owner: 2, admin: 1 };

const teamState = { team: null, audit: [], query: '', units: [], importPeople: [] };

function teamEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
}

function teamRank(role) {
    return TEAM_RANK[role] || 0;
}

function teamWhen(ms) {
    if (!ms) return 'Never';
    const days = Math.floor((Date.now() - Number(ms)) / 86400000);
    if (days <= 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 30) return `${days} days ago`;
    return formatStudioDate(ms);
}

function showTemporaryPassword(email, password) {
    const banner = document.getElementById('teamPassword');
    banner.innerHTML = '';
    banner.append(
        teamEl('strong', '', `Temporary password for ${email}: `),
        teamEl('code', 'team-secret', password),
        teamEl('span', '', ' Share it privately. It is shown only once.')
    );
    banner.classList.remove('hidden');
    banner.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

async function teamAction(body, success) {
    const payload = await postLibrary(body, { announce: true });
    if (!payload) return null;
    if (success) showToast(success, 'success');
    await loadTeam();
    return payload;
}

function canManage(person, actorRole) {
    if (person.self) return false;
    if (actorRole === 'platform') return true;
    return teamRank(person.role) < teamRank(actorRole);
}

function roleOptions(actorRole) {
    return actorRole === 'platform' ? ['owner', 'admin', 'member'] : (actorRole === 'owner' ? ['admin', 'member'] : ['member']);
}

function paintTeamRows(team) {
    const body = document.getElementById('teamRows');
    body.innerHTML = '';
    const actorRole = team.actorRole;
    const query = String(teamState.query || '').trim().toLowerCase();
    const people = (team.members || []).filter((person) => {
        if (!query) return true;
        return `${person.name} ${person.email} ${person.department || ''} ${person.jobTitle || ''}`.toLowerCase().includes(query);
    });
    document.getElementById('teamCount').textContent = `${people.length} ${people.length === 1 ? 'person' : 'people'}`;
    people.forEach((person) => {
        const row = teamEl('tr');
        const who = teamEl('td', 'cell-org');
        const box = teamEl('div', 'admin-org');
        box.append(
            teamEl('strong', '', person.name || person.email.split('@')[0]),
            teamEl('span', '', person.email + (person.self ? ' · you' : '') + (person.provider === 'google' ? ' · Google' : '')),
            person.jobTitle ? teamEl('em', 'admin-user-org', person.jobTitle) : teamEl('span', '')
        );
        who.appendChild(box);

        const role = teamEl('td');
        const manageable = canManage(person, actorRole);
        const options = roleOptions(actorRole);
        if (manageable && options.length > 1 && options.includes(person.role === 'user' ? 'member' : person.role)) {
            const select = teamEl('select', 'modern-input admin-plan-pick');
            select.setAttribute('aria-label', `Role for ${person.email}`);
            options.forEach((id) => {
                const option = teamEl('option', '', TEAM_ROLE_LABELS[id]);
                option.value = id;
                if (id === person.role || (id === 'member' && teamRank(person.role) === 0)) option.selected = true;
                select.appendChild(option);
            });
            select.addEventListener('change', () => {
                teamAction({ kind: 'team', action: 'update', item: { id: person.id, role: select.value } }, `${person.email} is now ${TEAM_ROLE_LABELS[select.value]}.`);
            });
            role.appendChild(select);
        } else {
            role.appendChild(teamEl('span', 'cell-nowrap', TEAM_ROLE_LABELS[person.role] || person.role));
        }

        const dept = teamEl('td');
        if (manageable) {
            const select = teamEl('select', 'modern-input admin-plan-pick');
            select.setAttribute('aria-label', `Unit for ${person.email}`);
            fillTeamUnitSelect(select, {
                blank: 'Choose a unit',
                value: person.department || ''
            });
            if (person.department && ![...select.options].some((option) => option.value === person.department)) {
                select.appendChild(new Option(person.department, person.department));
                select.value = person.department;
            }
            select.addEventListener('change', () => {
                teamAction({
                    kind: 'team',
                    action: 'update',
                    item: { id: person.id, department: select.value.trim(), jobTitle: person.jobTitle || '' }
                }, 'Unit saved.');
            });
            dept.appendChild(select);
        } else {
            dept.appendChild(teamEl('span', 'cell-nowrap', person.department || '—'));
        }

        const status = teamEl('td');
        status.appendChild(teamEl('span', `status-pill status-${person.status === 'disabled' ? 'suspended' : 'active'}`, person.status === 'disabled' ? 'turned off' : 'active'));

        const seen = teamEl('td', 'cell-nowrap', teamWhen(person.lastLoginAt));

        const cell = teamEl('td', 'cell-actions');
        const actions = teamEl('div', 'admin-actions');
        cell.appendChild(actions);
        if (manageable) {
            const disabled = person.status === 'disabled';
            const toggle = teamEl('button', `btn-secondary btn-small${disabled ? '' : ' is-danger'}`, disabled ? 'Turn on' : 'Turn off');
            toggle.type = 'button';
            toggle.addEventListener('click', () => {
                if (!disabled && !window.confirm(`Turn off ${person.email}? They are signed out right away.`)) return;
                teamAction({ kind: 'team', action: 'update', item: { id: person.id, status: disabled ? 'active' : 'disabled' } }, disabled ? 'Account turned on.' : 'Account turned off.');
            });
            const reset = teamEl('button', 'btn-secondary btn-small', 'Reset');
            reset.title = 'Give this person a new temporary password';
            reset.type = 'button';
            reset.addEventListener('click', async () => {
                if (!window.confirm(`Give ${person.email} a new temporary password? Their current sessions end.`)) return;
                const payload = await teamAction({ kind: 'team', action: 'reset', id: person.id });
                if (payload && payload.temporaryPassword) showTemporaryPassword(payload.email, payload.temporaryPassword);
            });
            const signout = teamEl('button', 'btn-secondary btn-small', 'Sign out');
            signout.type = 'button';
            signout.addEventListener('click', () => teamAction({ kind: 'team', action: 'signout', id: person.id }, `${person.email} was signed out everywhere.`));
            actions.append(toggle, reset, signout);
            if (person.role !== 'owner' || actorRole === 'platform') {
                const remove = teamEl('button', 'btn-secondary btn-small is-danger', 'Remove');
                remove.type = 'button';
                remove.addEventListener('click', () => {
                    if (!window.confirm(`Remove ${person.email} from this institution? This cannot be undone.`)) return;
                    teamAction({ kind: 'team', action: 'remove', id: person.id }, 'Person removed.');
                });
                actions.appendChild(remove);
            }
        } else if (person.self) {
            const own = teamEl('a', 'btn-secondary btn-small', 'My sign-in');
            own.href = 'settings#security';
            actions.appendChild(own);
        }
        row.append(who, role, dept, status, seen, cell);
        body.appendChild(row);
    });
}

function paintTeamAudit(audit) {
    const host = document.getElementById('teamAudit');
    host.innerHTML = '';
    if (!audit.length) {
        host.appendChild(teamEl('p', 'field-hint', 'Changes appear here after the next sign-in or team update.'));
        return;
    }
    audit.forEach((item) => {
        const row = teamEl('div', 'access-row');
        const copy = teamEl('div');
        const detail = [item.detail, item.email].filter(Boolean).filter((v, i, all) => all.indexOf(v) === i).join(' · ');
        copy.append(teamEl('strong', '', item.action || 'event'), teamEl('span', '', detail));
        row.append(copy, teamEl('span', 'access-when', formatStudioDate(item.at)));
        host.appendChild(row);
    });
}

function paintTeamProfile(org) {
    if (!org) return;
    const title = typeof t === 'function' ? t('team.title') : 'Team & administration';
    document.getElementById('teamTitle').textContent = org.name ? `${org.name}: ${title}` : title;
    const fields = {
        orgProfileName: org.name,
        orgProfileCountry: org.country,
        orgProfileTimezone: org.timezone,
        orgProfileAddress: org.postalAddress
    };
    Object.entries(fields).forEach(([id, value]) => {
        const input = document.getElementById(id);
        if (input && document.activeElement !== input) input.value = value || '';
    });
}

function paintTeam(payload) {
    const team = payload.team || {};
    teamState.team = team;
    teamState.audit = payload.audit || [];
    const meta = document.getElementById('teamMeta');
    meta.innerHTML = '';
    const seats = Number(team.seats || 0);
    meta.append(
        teamEl('span', 'dash-badge', seats ? `${team.activeSeats || 0} of ${seats} seats in use` : `${team.activeSeats || 0} active`),
        teamEl('span', 'dash-badge', `You are ${TEAM_ROLE_LABELS[team.actorRole] || team.actorRole}`)
    );
    const inviteRole = document.getElementById('inviteRole');
    const adminOption = inviteRole.querySelector('option[value="admin"]');
    if (adminOption) adminOption.disabled = teamRank(team.actorRole) < 2;
    paintTeamRows(team);
    paintTeamProfile(team.organization);
    paintTeamAudit(payload.audit || []);
}

function fillTeamUnitSelect(select, options = {}) {
    if (!select) return;
    const opts = {
        blank: options.blank != null ? options.blank : (teamState.units.length ? 'Choose a department, branch, or team' : 'Add units under Departments first'),
        blankValue: '',
        valueMode: 'name',
        preferKinds: ['department', 'team', 'branch', 'campus', 'division'],
        group: true,
        value: options.value != null ? options.value : select.value
    };
    if (typeof fillStudioUnitSelect === 'function') {
        fillStudioUnitSelect(select, teamState.units, opts);
        return;
    }
    const current = opts.value;
    select.innerHTML = '';
    select.appendChild(new Option(opts.blank, ''));
    teamState.units.forEach((unit) => select.appendChild(new Option(unit.name, unit.name)));
    if ([...select.options].some((option) => option.value === current)) select.value = current;
}

function fillTeamUnits() {
    const invite = document.getElementById('inviteDepartment');
    fillTeamUnitSelect(invite);
    if (invite) invite.required = teamState.units.length > 0;
    fillTeamUnitSelect(document.getElementById('teamImportUnit'), {
        blank: 'Leave blank / use each row'
    });
}

async function loadTeam() {
    const [payload, unitsPayload] = await Promise.all([
        studioFetchView('team'),
        studioFetchView('units').catch(() => ({ units: [] }))
    ]);
    teamState.units = unitsPayload.units || [];
    fillTeamUnits();
    paintTeam(payload);
}

function resetTeamImport() {
    teamState.importPeople = [];
    document.getElementById('teamDrop').classList.remove('hidden');
    document.getElementById('teamImportResult').classList.add('hidden');
    document.getElementById('teamFile').value = '';
    document.getElementById('teamImportSample').textContent = '';
}

async function readTeamImportFile(file) {
    if (!file || typeof extractEmailsFromUpload !== 'function') return;
    try {
        const result = await extractEmailsFromUpload(file);
        teamState.importPeople = (result.people || []).filter((person) => person.email);
    } catch (err) {
        showToast(err.message, 'error');
        return;
    }
    if (!teamState.importPeople.length) {
        showToast('No email addresses were found in that file.', 'error');
        return;
    }
    const withDept = teamState.importPeople.filter((person) => String(person.department || '').trim()).length;
    document.getElementById('teamDrop').classList.add('hidden');
    document.getElementById('teamImportResult').classList.remove('hidden');
    document.getElementById('teamImportSummary').textContent =
        `${teamState.importPeople.length.toLocaleString()} ${teamState.importPeople.length === 1 ? 'person' : 'people'} found in ${file.name}`
        + (withDept ? ` · ${withDept} with a department in the file.` : '. Choose a unit below if they all belong to the same one.');
    const sample = document.getElementById('teamImportSample');
    sample.textContent = '';
    teamState.importPeople.slice(0, 6).forEach((person) => {
        const item = teamEl('li');
        const text = teamEl('span', 'dir-person-text');
        const meta = [person.email, person.department].filter(Boolean).join(' · ');
        text.append(teamEl('strong', '', person.name || person.email.split('@')[0]), teamEl('span', '', meta));
        item.appendChild(text);
        sample.appendChild(item);
    });
    document.getElementById('teamImportConfirm').textContent =
        `Add ${teamState.importPeople.length.toLocaleString()} ${teamState.importPeople.length === 1 ? 'person' : 'people'}`;
}

async function confirmTeamImport() {
    const people = teamState.importPeople.slice(0, 200);
    if (!people.length) return;
    const button = document.getElementById('teamImportConfirm');
    const fallbackUnit = (document.getElementById('teamImportUnit').value || '').trim();
    const role = document.getElementById('teamImportRole').value || 'member';
    button.classList.add('is-busy');
    button.disabled = true;
    const passwords = [];
    let saved = 0;
    const errors = [];
    try {
        for (const person of people) {
            const department = String(person.department || '').trim() || fallbackUnit;
            let jobTitle = '';
            Object.entries(person.custom || {}).forEach(([header, value]) => {
                const key = String(header).toLowerCase().replace(/[^a-z0-9]/g, '');
                if (!jobTitle && /^(jobtitle|title|position|role|designation)$/.test(key)) {
                    jobTitle = String(value || '').trim();
                }
            });
            try {
                const payload = await studioAction({
                    kind: 'team',
                    action: 'invite',
                    item: {
                        name: person.name || '',
                        email: person.email,
                        role,
                        department,
                        jobTitle
                    }
                });
                if (payload && payload.temporaryPassword) {
                    saved += 1;
                    passwords.push(`${person.email}\t${payload.temporaryPassword}`);
                }
            } catch (err) {
                errors.push(`${person.email}: ${err.message}`);
            }
        }
        await loadTeam();
        if (passwords.length) {
            const banner = document.getElementById('teamPassword');
            banner.innerHTML = '';
            banner.append(
                teamEl('strong', '', `Temporary passwords for ${passwords.length} new ${passwords.length === 1 ? 'account' : 'accounts'}. `),
                teamEl('span', '', 'Download the list and share each password privately. Shown only once.')
            );
            const download = teamEl('button', 'btn-secondary btn-small', 'Download passwords');
            download.type = 'button';
            download.addEventListener('click', () => {
                downloadFile(
                    'team-temporary-passwords.txt',
                    `email\ttemporary_password\n${passwords.join('\n')}\n`,
                    'text/plain'
                );
            });
            banner.appendChild(download);
            banner.classList.remove('hidden');
            banner.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        if (saved) showToast(`Added ${saved.toLocaleString()} ${saved === 1 ? 'person' : 'people'}.`, 'success');
        if (errors.length) showToast(`${errors.length} could not be added. ${errors[0]}`, 'error');
        if (saved) resetTeamImport();
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        button.classList.remove('is-busy');
        button.disabled = false;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const openInviteBtn = document.getElementById('teamOpenInviteBtn');
    if (openInviteBtn) {
        openInviteBtn.addEventListener('click', () => {
            if (typeof openStudioModal === 'function') openStudioModal('teamInviteModal', '#inviteName');
        });
    }
    if (typeof bindStudioGeoFields === 'function') {
        bindStudioGeoFields({ countryId: 'orgProfileCountry', timezoneId: 'orgProfileTimezone' });
    }
    document.getElementById('teamInviteForm').addEventListener('submit', async (event) => {
        event.preventDefault();
        const department = (document.getElementById('inviteDepartment') || {}).value || '';
        if (teamState.units.length && !String(department).trim()) {
            const unit = document.getElementById('inviteDepartment');
            if (unit) {
                unit.classList.add('is-invalid');
                unit.focus();
            }
            showToast('Choose the department, branch, or team they belong to.', 'error');
            return;
        }
        const payload = await teamAction({
            kind: 'team',
            action: 'invite',
            item: {
                name: document.getElementById('inviteName').value.trim(),
                email: document.getElementById('inviteEmail').value.trim(),
                role: document.getElementById('inviteRole').value,
                department,
                jobTitle: (document.getElementById('inviteTitle') || {}).value || ''
            }
        }, 'Person added.');
        if (payload && payload.temporaryPassword) {
            showTemporaryPassword(payload.member.email, payload.temporaryPassword);
            event.target.reset();
            fillTeamUnits();
            if (typeof closeStudioModal === 'function') closeStudioModal('teamInviteModal');
        }
    });

    document.getElementById('teamOrgForm').addEventListener('submit', async (event) => {
        event.preventDefault();
        const payload = await teamAction({
            kind: 'institution',
            action: 'update',
            item: {
                name: document.getElementById('orgProfileName').value.trim(),
                country: document.getElementById('orgProfileCountry').value.trim(),
                timezone: document.getElementById('orgProfileTimezone').value.trim(),
                postalAddress: document.getElementById('orgProfileAddress').value.trim()
            }
        }, 'Institution profile saved.');
        if (payload && payload.organization && typeof rememberStudioWorkspace === 'function') {
            rememberStudioWorkspace({ organization: payload.organization });
            if (typeof paintWorkspaceChip === 'function') paintWorkspaceChip();
        }
    });

    const search = document.getElementById('teamSearch');
    if (search) {
        search.addEventListener('input', () => {
            teamState.query = search.value;
            if (teamState.team) paintTeamRows(teamState.team);
        });
    }
    document.getElementById('teamRefresh').addEventListener('click', () => {
        loadTeam().then(() => showToast('Team refreshed.', 'success')).catch((err) => showToast(err.message, 'error'));
    });

    const fileInput = document.getElementById('teamFile');
    const drop = document.getElementById('teamDrop');
    if (fileInput && drop) {
        document.getElementById('teamBrowse').addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', () => readTeamImportFile(fileInput.files && fileInput.files[0]));
        ['dragenter', 'dragover'].forEach((type) => drop.addEventListener(type, (event) => {
            event.preventDefault();
            drop.classList.add('is-drag');
        }));
        ['dragleave', 'drop'].forEach((type) => drop.addEventListener(type, () => drop.classList.remove('is-drag')));
        drop.addEventListener('drop', (event) => {
            event.preventDefault();
            readTeamImportFile(event.dataTransfer.files && event.dataTransfer.files[0]);
        });
        document.getElementById('teamImportReset').addEventListener('click', resetTeamImport);
        document.getElementById('teamImportConfirm').addEventListener('click', confirmTeamImport);
    }

    const expTeamBtn = document.getElementById('teamExportCsv');
    if (expTeamBtn) {
        expTeamBtn.addEventListener('click', () => {
            const members = (teamState.team && teamState.team.members) || [];
            window.studioExportCsv(
                'team-members',
                ['Name', 'Email', 'Role', 'Department', 'Job Title', 'Status', 'Last Sign-In'],
                members.map((m) => [m.name || '', m.email || '', TEAM_ROLE_LABELS[m.role] || m.role || '', m.department || '', m.jobTitle || '', m.status || 'active', m.lastLoginAt ? new Date(Number(m.lastLoginAt)).toISOString() : 'Never'])
            );
        });
    }

    loadTeam().catch((err) => showToast(err.message, 'error'));
});

document.addEventListener('tha-locale', () => {
    if (teamState.team) paintTeam({ team: teamState.team, audit: teamState.audit || [] });
    if (typeof applyStudioLocale === 'function') applyStudioLocale(document);
});
