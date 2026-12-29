const SETTINGS_ICONS = {
    building: '<path d="M3 21h18"></path><path d="M5 21V7l7-4 7 4v14"></path><path d="M9 9h.01M15 9h.01M9 13h.01M15 13h.01M10 21v-4h4v4"></path>',
    send: '<path d="M22 2 11 13"></path><path d="M22 2 15 22l-4-9-9-4Z"></path>',
    globe: '<circle cx="12" cy="12" r="9"></circle><path d="M3 12h18"></path><path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18Z"></path>',
    server: '<rect x="3" y="3" width="18" height="8" rx="2"></rect><rect x="3" y="13" width="18" height="8" rx="2"></rect><path d="M7 7h.01M7 17h.01"></path>',
    pulse: '<path d="M3 12h4l3-8 4 16 3-8h4"></path>',
    team: '<circle cx="9" cy="8" r="3.5"></circle><path d="M2.5 20a6.5 6.5 0 0 1 13 0"></path><path d="M16 4.5a3.5 3.5 0 0 1 0 7"></path><path d="M18 14.5a6.5 6.5 0 0 1 3.5 5.5"></path>',
    user: '<circle cx="12" cy="8" r="4"></circle><path d="M4 21a8 8 0 0 1 16 0"></path>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"></rect><path d="M8 11V7a4 4 0 0 1 8 0v4"></path>'
};

function settingsInitials(text) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return 'CS';
    return (words[0][0] + (words[1] ? words[1][0] : '')).toUpperCase();
}

function readImageFile(file, maxBytes) {
    return new Promise((resolve, reject) => {
        if (!file || !/^image\/(png|jpe?g|webp|gif)$/i.test(file.type)) {
            reject(new Error('Choose a PNG, JPG, WebP, or GIF image.'));
            return;
        }
        if (file.size > maxBytes) {
            reject(new Error(`That image is larger than ${Math.round(maxBytes / 1048576)} MB.`));
            return;
        }
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('That image could not be read.'));
        reader.readAsDataURL(file);
    });
}

function flashSaved(id) {
    const node = document.getElementById(id);
    if (!node) return;
    node.hidden = false;
    node.classList.remove('is-on');
    void node.offsetWidth;
    node.classList.add('is-on');
    window.clearTimeout(node._timer);
    node._timer = window.setTimeout(() => { node.hidden = true; }, 2600);
}

async function withBusy(button, task) {
    if (!button) return task();
    button.disabled = true;
    button.classList.add('is-busy');
    try {
        return await task();
    } finally {
        button.disabled = false;
        button.classList.remove('is-busy');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    if (typeof isStudioAccessBlocked === 'function' && isStudioAccessBlocked()) return;

    const $ = (id) => document.getElementById(id);
    const workspace = () => (typeof readStudioWorkspace === 'function' ? readStudioWorkspace() : null) || {};
    const role = () => String(workspace().role || '');
    const orgId = () => Number((workspace().organization || {}).id || 0);
    const isPlatform = () => role() === 'platform';
    const isManager = () => isPlatform() || role() === 'owner' || role() === 'admin';
    const isPlatformHome = () => isPlatform() && orgId() <= 1;

    let pendingLogo = null;
    let pendingAvatar = null;
    let currentMode = 'own';
    let orgMailAssistantApi = null;
    let orgMailUiMode = 'gmail';
    let orgMailModeSynced = false;

    const syncOrgMailModeVisibility = (mode) => {
        orgMailUiMode = mode === 'advanced' ? 'advanced' : 'gmail';
        if (orgId() <= 1) return;
        const isGmailMode = orgMailUiMode === 'gmail';
        if ($('senderForm')) $('senderForm').hidden = isGmailMode;
        if ($('smtpBox')) $('smtpBox').hidden = isGmailMode;
        if ($('domainAuthBox')) $('domainAuthBox').hidden = isGmailMode;
        if ($('sendPathNote')) $('sendPathNote').hidden = true;
    };

    /* ---------- Which sections each role sees ---------- */
    const allowed = (scope) => {
        if (scope === 'all') return true;
        if (scope === 'manager') return isManager();
        if (scope === 'institution') return isManager() && orgId() > 1;
        if (scope === 'platform') return isPlatformHome();
        return false;
    };

    const showSetPanel = (id) => {
        const allowedPanels = Array.from(document.querySelectorAll('.set-panel')).filter((panel) => panel.dataset.allowed === '1');
        const match = allowedPanels.find((panel) => panel.id === id) || allowedPanels[0];
        if (!match) return;
        allowedPanels.forEach((panel) => { panel.hidden = panel !== match; });
        document.querySelectorAll('#setRail a').forEach((link) => {
            const on = link.dataset.target === match.id;
            link.classList.toggle('is-active', on);
            link.setAttribute('aria-selected', on ? 'true' : 'false');
            if (on && typeof link.scrollIntoView === 'function') {
                try { link.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: 'smooth' }); } catch (e) { /* ignore */ }
            }
        });
    };

    const SIDEBAR_MOVED_TABS = new Set(['team', 'contacts', 'audiences', 'reports', 'billing', 'org-support', 'integrations', 'api']);

    const buildRail = () => {
        const rail = $('setRail');
        rail.innerHTML = '';
        const panels = Array.from(document.querySelectorAll('.set-panel')).sort((a, b) => Number(a.dataset.order || 99) - Number(b.dataset.order || 99));
        panels.forEach((panel) => {
            const show = allowed(panel.dataset.scope) && !SIDEBAR_MOVED_TABS.has(panel.id);
            panel.dataset.allowed = show ? '1' : '0';
            panel.hidden = true;
            if (!show) return;
            const link = document.createElement('a');
            link.href = `#${panel.id}`;
            link.dataset.target = panel.id;
            link.setAttribute('role', 'tab');
            const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            icon.setAttribute('viewBox', '0 0 24 24');
            icon.setAttribute('width', '18');
            icon.setAttribute('height', '18');
            icon.setAttribute('fill', 'none');
            icon.setAttribute('stroke', 'currentColor');
            icon.setAttribute('stroke-width', '1.8');
            icon.setAttribute('stroke-linecap', 'round');
            icon.setAttribute('stroke-linejoin', 'round');
            icon.setAttribute('aria-hidden', 'true');
            icon.innerHTML = SETTINGS_ICONS[panel.dataset.icon] || SETTINGS_ICONS.user;
            const label = document.createElement('span');
            if (panel.dataset.i18nLabel && typeof t === 'function') {
                label.setAttribute('data-i18n', panel.dataset.i18nLabel);
                label.textContent = t(panel.dataset.i18nLabel);
            } else {
                label.textContent = panel.dataset.label || panel.id;
            }
            link.append(icon, label);
            rail.appendChild(link);
        });
        const hash = (window.location.hash || '').replace(/^#/, '');
        showSetPanel(hash);

        const kicker = $('setKicker');
        const lead = $('setLead');
        const tr = (key, fallback) => (typeof t === 'function' ? t(key) : fallback);
        if (isPlatformHome()) {
            kicker.textContent = tr('set.platformKicker', 'Your account');
            lead.textContent = tr('set.platformLead', 'Your profile and sign-in. Global platform configuration is on Platform settings.');
        } else if (isPlatform()) {
            kicker.textContent = `${tr('set.kicker', 'Settings')} · ${(workspace().organization || {}).name || tr('role.institution', 'Institution')}`;
            lead.textContent = tr('set.viewingLead', 'You are viewing this institution as the platform admin. Changes apply to this institution only.');
        } else if (isManager()) {
            kicker.textContent = tr('set.institutionKicker', 'Organization settings');
            lead.textContent = tr('set.lead', 'Organization, team, security, mail, domain, and the rest of this workspace — one category at a time.');
        } else {
            kicker.textContent = tr('set.yourSettings', 'Your settings');
            lead.textContent = tr('set.memberLead', 'Your profile, language, and sign-in.');
        }
    };

    const watchRail = () => {};

    const secTabs = $('securitySubTabs');
    if (secTabs) {
        secTabs.addEventListener('click', (event) => {
            const btn = event.target.closest('[data-sec-tab]');
            if (!btn) return;
            const target = btn.dataset.secTab;
            secTabs.querySelectorAll('[data-sec-tab]').forEach((b) => {
                const on = b.dataset.secTab === target;
                b.classList.toggle('is-active', on);
                b.setAttribute('aria-selected', on ? 'true' : 'false');
            });
            document.querySelectorAll('#security [data-sec-pane]').forEach((pane) => {
                pane.hidden = pane.dataset.secPane !== target;
            });
        });
    }

    $('setRail').addEventListener('click', (event) => {
        const link = event.target.closest('a[data-target]');
        if (!link) return;
        event.preventDefault();
        const panel = $(link.dataset.target);
        if (!panel) return;
        showSetPanel(panel.id);
        history.replaceState(null, '', `#${panel.id}`);
        panel.classList.remove('is-pulse');
        void panel.offsetWidth;
        panel.classList.add('is-pulse');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    /* ---------- Password visibility ---------- */
    document.querySelectorAll('[data-toggle-password]').forEach((button) => {
        button.addEventListener('click', () => {
            const input = $(button.getAttribute('data-toggle-password'));
            if (!input) return;
            const hidden = input.type === 'password';
            input.type = hidden ? 'text' : 'password';
            button.setAttribute('aria-label', hidden ? 'Hide password' : 'Show password');
            button.classList.toggle('is-on', hidden);
        });
    });

    /* ---------- Organization profile ---------- */
    const fillTimezones = (selected) => {
        const select = $('orgTimezone');
        if (select.options.length) {
            select.value = selected || 'UTC';
            return;
        }
        let zones = [];
        try { zones = Intl.supportedValuesOf('timeZone'); } catch { zones = []; }
        if (!zones.length) zones = ['UTC', 'Africa/Accra', 'Africa/Lagos', 'Africa/Nairobi', 'Africa/Johannesburg', 'Europe/London', 'America/New_York'];
        if (!zones.includes('UTC')) zones.unshift('UTC');
        if (selected && !zones.includes(selected)) zones.unshift(selected);
        zones.forEach((zone) => {
            const option = document.createElement('option');
            option.value = zone;
            option.textContent = zone.replace(/_/g, ' ');
            select.appendChild(option);
        });
        select.value = selected || 'UTC';
    };

    const paintOrgLogo = (src, name) => {
        const img = $('orgLogoImg');
        const initials = $('orgLogoInitials');
        initials.textContent = settingsInitials(name);
        if (src) {
            img.src = src;
            img.hidden = false;
            initials.hidden = true;
        } else {
            img.removeAttribute('src');
            img.hidden = true;
            initials.hidden = false;
        }
    };

    const fillOrg = () => {
        const ws = workspace();
        const org = ws.organization || {};
        const brand = ws.brand || {};
        $('orgName').value = org.name || '';
        $('orgTagline').value = brand.tagline || '';
        if ($('orgType')) $('orgType').value = org.orgType || '';
        if ($('orgDescription')) $('orgDescription').value = org.description || '';
        $('orgWebsite').value = brand.website || org.website || '';
        $('orgContact').value = brand.contactEmail || '';
        $('orgPhone').value = brand.phone || org.phone || '';
        $('orgCountry').value = org.country || '';
        $('orgAddress').value = org.postalAddress || '';
        $('orgLocale').value = org.locale || 'en';
        fillTimezones(org.timezone || 'UTC');
        if (typeof bindStudioGeoFields === 'function') {
            bindStudioGeoFields({ countryId: 'orgCountry', timezoneId: 'orgTimezone', phoneId: 'orgPhone' });
        }
        const color = /^#[0-9a-f]{6}$/i.test(brand.brandColor || '') ? brand.brandColor : '#d76909';
        $('orgColor').value = color;
        $('orgColorCode').textContent = color;
        pendingLogo = null;
        paintOrgLogo(brand.logoUrl || '', org.name);
    };

    $('orgColor').addEventListener('input', () => { $('orgColorCode').textContent = $('orgColor').value; });
    $('orgName').addEventListener('input', () => {
        if ($('orgLogoImg').hidden) $('orgLogoInitials').textContent = settingsInitials($('orgName').value);
    });

    const takeLogo = async (file) => {
        try {
            const data = await readImageFile(file, 3 * 1048576);
            pendingLogo = { logoDataUrl: data };
            paintOrgLogo(data, $('orgName').value);
            $('orgLogoDrop').classList.add('is-fresh');
            showToast('Logo ready. Save the organization to apply it.', 'info');
        } catch (err) {
            showToast(err.message, 'error');
        }
    };
    $('orgLogoPick').addEventListener('click', () => $('orgLogoFile').click());
    $('orgLogoDrop').addEventListener('click', () => $('orgLogoFile').click());
    $('orgLogoFile').addEventListener('change', (event) => {
        if (event.target.files[0]) takeLogo(event.target.files[0]);
        event.target.value = '';
    });
    $('orgLogoRemove').addEventListener('click', () => {
        pendingLogo = { removeLogo: true };
        paintOrgLogo('', $('orgName').value);
    });
    ['dragenter', 'dragover'].forEach((type) => $('orgLogoDrop').closest('.set-logo-row').addEventListener(type, (event) => {
        event.preventDefault();
        $('orgLogoDrop').classList.add('is-drag');
    }));
    ['dragleave', 'drop'].forEach((type) => $('orgLogoDrop').closest('.set-logo-row').addEventListener(type, (event) => {
        event.preventDefault();
        $('orgLogoDrop').classList.remove('is-drag');
        if (type === 'drop' && event.dataTransfer && event.dataTransfer.files[0]) takeLogo(event.dataTransfer.files[0]);
    }));

    const fillPrefs = () => {
        const prefs = workspace().prefs || {};
        document.querySelectorAll('[data-pref-form] [name]').forEach((node) => {
            if (!(node.name in prefs)) return;
            if (node.type === 'checkbox') node.checked = Boolean(prefs[node.name]);
            else node.value = prefs[node.name] == null ? '' : prefs[node.name];
        });
    };

    document.querySelectorAll('[data-pref-form]').forEach((form) => {
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            const item = {};
            form.querySelectorAll('[name]').forEach((node) => {
                item[node.name] = node.type === 'checkbox' ? node.checked : node.value;
            });
            const button = form.querySelector('[type="submit"]');
            withBusy(button, async () => {
                try {
                    const payload = await studioAction({ kind: 'institution', action: 'prefs', item });
                    if (payload && payload.prefs && typeof refreshStudioWorkspace === 'function') {
                        await refreshStudioWorkspace();
                    }
                    fillPrefs();
                    const mark = form.querySelector('.set-saved');
                    if (mark) {
                        mark.hidden = false;
                        window.setTimeout(() => { mark.hidden = true; }, 2200);
                    }
                    showToast('Settings saved.', 'success');
                } catch (err) {
                    showToast(err.message, 'error');
                }
            });
        });
    });

    $('orgForm').addEventListener('submit', (event) => {
        event.preventDefault();
        const name = $('orgName').value.trim();
        if (!name) {
            showToast('Your organization needs a name.', 'error');
            $('orgName').focus();
            return;
        }
        withBusy($('orgSave'), async () => {
            try {
                await studioAction({
                    kind: 'institution',
                    action: 'update',
                    item: {
                        name,
                        country: $('orgCountry').value.trim(),
                        timezone: $('orgTimezone').value,
                        postalAddress: $('orgAddress').value.trim(),
                        locale: $('orgLocale').value,
                        orgType: $('orgType') ? $('orgType').value : '',
                        description: $('orgDescription') ? $('orgDescription').value.trim() : '',
                        phone: $('orgPhone').value.trim(),
                        website: $('orgWebsite').value.trim()
                    }
                });
                await studioAction({
                    kind: 'institution',
                    action: 'brand',
                    item: {
                        tagline: $('orgTagline').value.trim(),
                        website: $('orgWebsite').value.trim(),
                        contactEmail: $('orgContact').value.trim(),
                        phone: $('orgPhone').value.trim(),
                        brandColor: $('orgColor').value,
                        ...(pendingLogo || {})
                    }
                });
                pendingLogo = null;
                $('orgLogoDrop').classList.remove('is-fresh');
                await refreshStudioWorkspace();
                fillOrg();
                paintSender();
                if (typeof mountAppNav === 'function') mountAppNav();
                flashSaved('orgSaved');
                showToast('Organization profile saved.', 'success');
            } catch (err) {
                showToast(err.message, 'error');
            }
        });
    });

    /* ---------- Sender identity and delivery ---------- */
    const PUBLIC_MAILBOX_DOMAINS = [
        'gmail.com', 'googlemail.com',
        'yahoo.com', 'yahoo.co.uk', 'yahoo.fr', 'ymail.com',
        'outlook.com', 'hotmail.com', 'hotmail.co.uk', 'live.com', 'msn.com',
        'icloud.com', 'me.com', 'mac.com',
        'aol.com', 'proton.me', 'protonmail.com', 'pm.me',
        'mail.com', 'gmx.com', 'gmx.net', 'zoho.com',
        'yandex.com', 'yandex.ru', 'qq.com', '163.com', '126.com'
    ];

    const emailDomainOf = (value) => {
        const email = String(value || '').trim().toLowerCase();
        const at = email.lastIndexOf('@');
        return at > 0 ? email.slice(at + 1) : '';
    };

    const isPublicMailboxDomain = (domain) => {
        const host = String(domain || '').trim().toLowerCase().replace(/^www\./, '');
        if (!host) return false;
        return PUBLIC_MAILBOX_DOMAINS.some((blocked) => host === blocked || host.endsWith('.' + blocked));
    };

    const paintSendPathNote = () => {
        const note = $('sendPathNote');
        if (!note) return;
        const title = $('sendPathTitle');
        const body = $('sendPathBody');
        const from = ($('sdFrom') && $('sdFrom').value.trim()) || '';
        const fromIsPublic = from ? isPublicMailboxDomain(emailDomainOf(from)) : false;
        note.classList.remove('is-own', 'is-shared', 'is-platform');
        if (currentMode === 'platform') {
            note.classList.add('is-platform');
            title.textContent = 'Platform relay Sent-from';
            body.textContent = 'Use your verified platform sending address and authenticate your domain with SPF, DKIM, and DMARC.';
        } else if (fromIsPublic || currentMode === 'own') {
            note.classList.add('is-own');
            if (fromIsPublic) {
                title.textContent = 'Sending as Gmail (or similar)';
                body.textContent = `Connect ${from || 'that mailbox'} under Your own mail server — for Gmail use smtp.gmail.com and an App Password. Recipients will see that address as Sent-from.`;
            } else {
                title.textContent = 'Sending from your organization domain';
                body.textContent = 'Connect your mail server (Google Workspace, Microsoft 365, cPanel/Webmail, Zoho, or custom SMTP). Then authenticate the domain under Domain for the best inbox placement.';
            }
        } else {
            note.classList.add('is-shared');
            title.textContent = 'Gmail or your domain';
            body.textContent = 'Enter the address recipients should see as Sent-from — for example you@gmail.com, or news@yourorganization.org if you have your own email domain. Gmail requires Your own mail server; an org-domain address can use Shared sender or your own server.';
        }
    };

    const paintPreview = () => {
        const ws = workspace();
        const sender = ws.sender || {};
        const brand = ws.brand || {};
        const name = $('sdName').value.trim() || sender.fromName || 'Your organization';
        const typedFrom = $('sdFrom').value.trim();
        let address = typedFrom || sender.fromEmail || '';
        if (currentMode === 'shared' && !isPublicMailboxDomain(emailDomainOf(address))) {
            address = sender.effectiveFrom || address;
        }
        if ((currentMode === 'own' || currentMode === 'platform') && typedFrom) {
            address = typedFrom;
        }
        $('pvName').textContent = name;
        $('pvAddress').textContent = address ? `<${address}>` : '';
        const avatar = $('pvAvatar');
        avatar.textContent = '';
        if (brand.logoUrl) {
            const img = document.createElement('img');
            img.src = brand.logoUrl;
            img.alt = '';
            avatar.appendChild(img);
        } else {
            avatar.textContent = settingsInitials(name).slice(0, 1);
        }
        if (brand.brandColor) avatar.style.setProperty('--avatar-tone', brand.brandColor);
        const via = $('pvVia');
        if (currentMode === 'shared') {
            const reply = $('sdReply').value.trim() || sender.replyTo;
            via.hidden = false;
            via.textContent = `Sent through the platform mailer on behalf of ${name}${reply ? ` · replies go to ${reply}` : ''}`;
        } else {
            via.hidden = true;
        }
    };

    const applyModeVisibility = () => {
        const from = ($('sdFrom') && $('sdFrom').value.trim()) || '';
        const fromIsPublic = from ? isPublicMailboxDomain(emailDomainOf(from)) : false;
        currentMode = orgId() <= 1 ? 'platform' : 'own';
        document.querySelectorAll('#senderForm [data-when]').forEach((node) => {
            node.hidden = !node.dataset.when.split(' ').includes(currentMode === 'platform' ? 'platform' : 'own');
        });
        const modes = $('deliveryModes');
        if (modes) modes.hidden = true;
        if (currentMode === 'own') {
            syncOrgMailModeVisibility(orgMailUiMode);
        } else {
            if ($('smtpBox')) $('smtpBox').hidden = true;
            if ($('senderForm')) $('senderForm').hidden = false;
        }
        document.querySelectorAll('input[name="deliveryMode"]').forEach((input) => {
            input.checked = input.value === currentMode;
            input.closest('.mode-card').classList.toggle('is-selected', input.checked);
        });
        $('sdFromHint').textContent = currentMode === 'platform'
            ? 'The verified address the platform workspace sends from. Authenticate this domain with SPF, DKIM, and DMARC.'
            : 'Use an address on your organization’s domain that your mail server is allowed to send as.';
        const noreplyField = $('sdNoreplyField');
        if (noreplyField) {
            noreplyField.hidden = !(currentMode === 'platform' || (currentMode === 'own' && orgMailUiMode === 'advanced'));
        }
        const skipNote = $('domainSkipNote');
        if (skipNote) skipNote.hidden = true;
        paintSendPathNote();
        paintPreview();
    };

    const paintSenderEmails = () => {
        const listEl = $('senderEmailsList');
        const countEl = $('senderEmailsCount');
        if (!listEl) return;
        const ws = workspace();
        const sender = ws.sender || {};
        const primary = String(sender.fromEmail || sender.effectiveFrom || '').trim().toLowerCase();
        const emails = Array.isArray(sender.senderEmails) && sender.senderEmails.length
            ? sender.senderEmails
            : (primary ? [primary] : []);
        if (countEl) countEl.textContent = `${emails.length} ${emails.length === 1 ? 'email' : 'emails'}`;
        listEl.innerHTML = '';
        if (!emails.length) {
            const li = document.createElement('li');
            li.className = 'sender-emails-empty';
            li.textContent = 'No sending email addresses added yet. Connect your mail server above or add your first email here.';
            listEl.appendChild(li);
            return;
        }
        emails.forEach((addr, idx) => {
            const isPrimary = addr.toLowerCase() === primary || (!primary && idx === 0);
            const li = document.createElement('li');
            li.className = 'sender-email-item' + (isPrimary ? ' is-primary' : '');
            const left = document.createElement('div');
            left.className = 'sender-email-copy';
            const strong = document.createElement('strong');
            strong.textContent = addr;
            left.appendChild(strong);
            if (isPrimary) {
                const tag = document.createElement('span');
                tag.className = 'badge ok';
                tag.textContent = 'Primary';
                left.appendChild(tag);
            }
            const actions = document.createElement('div');
            actions.className = 'sender-email-actions';
            if (!isPrimary) {
                const primBtn = document.createElement('button');
                primBtn.type = 'button';
                primBtn.className = 'btn-ghost btn-small';
                primBtn.textContent = 'Set primary';
                primBtn.addEventListener('click', () => {
                    withBusy(primBtn, async () => {
                        try {
                            const reordered = [addr, ...emails.filter((e) => e !== addr)];
                            await studioAction({
                                kind: 'institution',
                                action: 'sender',
                                item: { primaryEmail: addr, senderEmails: reordered }
                            });
                            await refreshStudioWorkspace();
                            paintSender();
                            showToast(`${addr} is now your primary sending email.`, 'success');
                        } catch (err) {
                            showToast(err.message, 'error');
                        }
                    });
                });
                actions.appendChild(primBtn);
            }
            if (emails.length > 1) {
                const delBtn = document.createElement('button');
                delBtn.type = 'button';
                delBtn.className = 'btn-ghost btn-small is-danger';
                delBtn.textContent = 'Remove';
                delBtn.addEventListener('click', () => {
                    withBusy(delBtn, async () => {
                        try {
                            const remaining = emails.filter((e) => e !== addr);
                            await studioAction({
                                kind: 'institution',
                                action: 'sender',
                                item: {
                                    primaryEmail: isPrimary ? remaining[0] : (primary || remaining[0]),
                                    senderEmails: remaining
                                }
                            });
                            await refreshStudioWorkspace();
                            paintSender();
                            showToast(`Removed ${addr}.`, 'success');
                        } catch (err) {
                            showToast(err.message, 'error');
                        }
                    });
                });
                actions.appendChild(delBtn);
            }
            li.append(left, actions);
            listEl.appendChild(li);
        });
    };

    const addSenderEmailAction = () => {
        const input = $('addSenderEmailInput');
        if (!input) return;
        const email = input.value.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            showToast('Enter a valid email address to add.', 'error');
            input.focus();
            return;
        }
        const ws = workspace();
        const sender = ws.sender || {};
        const existing = Array.isArray(sender.senderEmails) ? [...sender.senderEmails] : [];
        if (sender.fromEmail && !existing.includes(sender.fromEmail.toLowerCase())) {
            existing.unshift(sender.fromEmail.toLowerCase());
        }
        if (existing.includes(email)) {
            showToast('That email address is already in your sending list.', 'info');
            input.value = '';
            return;
        }
        existing.push(email);
        withBusy($('addSenderEmailBtn'), async () => {
            try {
                await studioAction({
                    kind: 'institution',
                    action: 'sender',
                    item: { senderEmails: existing }
                });
                input.value = '';
                await refreshStudioWorkspace();
                paintSender();
                showToast(`Added ${email}. You can now select it when sending messages.`, 'success');
            } catch (err) {
                showToast(err.message, 'error');
            }
        });
    };

    if ($('addSenderEmailBtn')) {
        $('addSenderEmailBtn').addEventListener('click', addSenderEmailAction);
    }
    if ($('addSenderEmailInput')) {
        $('addSenderEmailInput').addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                addSenderEmailAction();
            }
        });
    }

    const paintSender = () => {
        const ws = workspace();
        const sender = ws.sender || {};
        const officialName = (ws.organization && ws.organization.name) || sender.fromName || '';
        $('sdName').value = orgId() > 1 ? officialName : (sender.fromName || officialName);
        $('sdName').readOnly = orgId() > 1;
        $('sdReply').value = sender.replyTo || '';
        $('sdFrom').value = sender.fromEmail || '';
        $('sdNoreply').value = sender.noreplyEmail || '';
        currentMode = orgId() <= 1 ? 'platform' : 'own';
        const badge = $('senderBadge');
        badge.textContent = sender.ready ? 'Ready to send' : 'Needs SMTP setup';
        badge.classList.toggle('ok', Boolean(sender.ready));
        badge.classList.toggle('warn', !sender.ready);
        badge.title = sender.problem || '';
        if ($('ownTag')) {
            $('ownTag').textContent = sender.ownReady ? 'Connected' : 'Not connected';
            $('ownTag').classList.toggle('is-on', Boolean(sender.ownReady));
        }
        applyModeVisibility();
        paintSenderEmails();
        mountOrgMailAssistant();
    };

    const mountOrgMailAssistant = () => {
        const host = $('orgMailAssistant');
        if (!host || host.dataset.mailAssistantReady === '1') return;
        if (orgId() <= 1 || typeof mountMailSetupAssistant !== 'function') {
            host.hidden = orgId() <= 1;
            return;
        }
        const ws = workspace();
        const orgName = (ws.organization && ws.organization.name) || 'Your Organization';
        const sender = ws.sender || {};
        orgMailAssistantApi = mountMailSetupAssistant(host, {
            idPrefix: 'orgQg',
            initialMode: orgMailUiMode,
            defaultSenderName: orgName,
            lockSenderName: true,
            onModeChange(mode) {
                syncOrgMailModeVisibility(mode);
            },
            onApplyGuide(guide, meta) {
                syncOrgMailModeVisibility('advanced');
                const sel = $('smtpProviderSelect');
                if (sel && guide.id) {
                    sel.value = guide.id;
                }
                const provider = guide.provider || 'webmail';
                selectSmtpProvider(provider);
                if (guide.host) $('smtpHost').value = guide.host;
                else if (guide.id === 'cpanel-generic') $('smtpHost').value = '';
                if (guide.port) $('smtpPort').value = String(guide.port);
                if (guide.encryption) $('smtpEnc').value = guide.encryption === 'ssl' ? 'ssl' : 'tls';
                if (!meta || !meta.silent) {
                    const box = $('smtpBox');
                    if (box) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    window.setTimeout(() => {
                        if (!guide.host && $('smtpHost')) $('smtpHost').focus();
                        else if ($('smtpUser')) $('smtpUser').focus();
                    }, 260);
                    showToast(`Applied ${guide.name} settings. Enter your username and password below, then click Check and connect.`, 'info');
                }
            },
            async onQuickGmail({ senderName, email, password }) {
                const fromName = senderName || $('sdName').value.trim() || orgName;
                await studioAction({
                    kind: 'institution',
                    action: 'sender',
                    item: {
                        fromName,
                        fromEmail: email,
                        replyTo: email,
                        deliveryMode: 'own'
                    }
                });
                const status = await saveBrevoSmtp({
                    host: 'smtp.gmail.com',
                    port: 587,
                    encryption: 'tls',
                    username: email,
                    password,
                    provider: 'google',
                    activate: true
                });
                $('smtpPass').value = '';
                fillSmtp(status);
                await refreshStudioWorkspace();
                paintSender();
                showToast('Gmail SMTP verified and connected for your workspace!', 'success');
                return `Connected ${email} via smtp.gmail.com (587 STARTTLS).`;
            }
        });
        if (orgMailAssistantApi) {
            orgMailAssistantApi.prefillQuickGmail(sender.fromName || orgName, sender.fromEmail || '');
        }
    };

    document.querySelectorAll('input[name="deliveryMode"]').forEach((input) => {
        input.addEventListener('change', () => {
            currentMode = input.value;
            applyModeVisibility();
        });
    });
    ['sdName', 'sdReply', 'sdFrom'].forEach((id) => $(id).addEventListener('input', () => {
        if (id === 'sdFrom') applyModeVisibility();
        else paintPreview();
    }));

    $('senderForm').addEventListener('submit', (event) => {
        event.preventDefault();
        const item = {
            fromName: $('sdName').value.trim(),
            replyTo: $('sdReply').value.trim(),
            fromEmail: $('sdFrom').value.trim()
        };
        if (!item.fromName) {
            showToast('Add the sender name people will see.', 'error');
            $('sdName').focus();
            return;
        }
        if (!item.replyTo) {
            showToast('Add the Reply-To email so recipient replies reach you.', 'error');
            $('sdReply').focus();
            return;
        }
        const fromIsPublic = item.fromEmail ? isPublicMailboxDomain(emailDomainOf(item.fromEmail)) : false;
        if (fromIsPublic && currentMode === 'shared') {
            currentMode = 'own';
            applyModeVisibility();
        }
        if (currentMode === 'own' || currentMode === 'platform' || fromIsPublic) {
            item.noreplyEmail = $('sdNoreply').value.trim();
            if (!item.fromEmail) {
                showToast('Add the sent-from email — a Gmail address or one on your organization’s domain.', 'error');
                $('sdFrom').focus();
                return;
            }
        }
        if (orgId() > 1) item.deliveryMode = 'own';
        withBusy($('senderSave'), async () => {
            try {
                await studioAction({ kind: 'institution', action: 'sender', item });
                await refreshStudioWorkspace();
                paintSender();
                flashSaved('senderSaved');
                const sender = studioSender();
                if (currentMode === 'own' && !sender.ownReady) {
                    prepareOwnSmtpForFrom(item.fromEmail);
                    showToast('Sender saved. Connect that mailbox below to finish — for Gmail use smtp.gmail.com and an App Password.', 'info');
                    const box = $('smtpBox');
                    if (box) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    window.setTimeout(() => $('smtpPass') && $('smtpPass').focus(), 350);
                } else {
                    showToast(currentMode === 'own' ? 'Sender saved. Mail now goes through your own server.' : 'Sender saved.', 'success');
                }
            } catch (err) {
                showToast(err.message, 'error');
            }
        });
    });

    const prepareOwnSmtpForFrom = (email) => {
        const address = String(email || '').trim().toLowerCase();
        const domain = emailDomainOf(address);
        if (!address) return;
        if (!$('smtpUser').value) $('smtpUser').value = address;
        if (isPublicMailboxDomain(domain) || domain === 'gmail.com') {
            selectSmtpProvider('google', { applyHost: true });
            if (!$('smtpHost').value) {
                $('smtpHost').value = 'smtp.gmail.com';
                $('smtpPort').value = '587';
                $('smtpEnc').value = 'tls';
            }
        } else if (domain.includes('outlook') || domain.includes('hotmail') || domain.includes('live.com')) {
            selectSmtpProvider('microsoft', { applyHost: true });
        }
    };

    /* Own SMTP server */
    const SMTP_PROVIDER_HINTS = {
        webmail: 'Enter the SMTP host from your webmail or hosting panel (often smtp.yourdomain.com), then your full email and password.',
        google: 'Use your Gmail or Google Workspace address. Create an App Password under Google Account → Security if 2-Step Verification is enabled.',
        microsoft: 'Use your Outlook.com or Microsoft 365 work email and password (or an app password if your admin requires it).',
        mailgun: 'Use your Mailgun SMTP credentials from the Sending → Domain settings.',
        zoho: 'Use smtp.zoho.com with your Zoho Mail address and password or app password.'
    };

    const detectSmtpProvider = (host) => {
        const value = String(host || '').toLowerCase();
        if (!value) return 'webmail';
        if (value.includes('gmail.com') || value.includes('google.com')) return 'google';
        if (value.includes('office365.com') || value.includes('outlook.com') || value.includes('microsoft')) return 'microsoft';
        if (value.includes('mailgun')) return 'mailgun';
        if (value.includes('zoho')) return 'zoho';
        return 'webmail';
    };

    const domainProviderGuides = () => (Array.isArray(window.STUDIO_MAIL_GUIDES)
        ? window.STUDIO_MAIL_GUIDES.filter((g) => g.category === 'domain')
        : []);

    const populateSmtpProviderDropdown = () => {
        const sel = $('smtpProviderSelect');
        if (!sel || sel.options.length) return;
        const guides = domainProviderGuides();
        guides.forEach((g) => {
            const opt = document.createElement('option');
            opt.value = g.id;
            opt.textContent = g.host ? `${g.name} — ${g.host}` : g.name;
            sel.appendChild(opt);
        });
    };

    const detectSmtpGuideId = (host) => {
        const value = String(host || '').toLowerCase();
        const guides = domainProviderGuides();
        if (value) {
            const exact = guides.find((g) => g.host && value.includes(g.host.toLowerCase()));
            if (exact) return exact.id;
            if (value.includes('gmail.com') || value.includes('google.com')) return 'google-workspace';
            if (value.includes('office365') || value.includes('outlook')) return 'microsoft-365';
            if (value.includes('secureserver')) return 'godaddy-cpanel';
            if (value.includes('privateemail')) return 'namecheap-private';
            if (value.includes('hostinger')) return 'hostinger-hpanel';
            if (value.includes('titan.email')) return 'hostinger-titan';
            if (value.includes('zoho.eu')) return 'zoho-eu';
            if (value.includes('zoho')) return 'zoho-mail';
            if (value.includes('amazonaws')) return 'amazon-ses';
            if (value.includes('mailgun')) return 'mailgun';
            if (value.includes('postmark')) return 'postmark';
            if (value.includes('sendgrid')) return 'sendgrid';
            if (value.includes('dreamhost')) return 'dreamhost';
            if (value.includes('mail.me.com')) return 'icloud-domain';
            if (value.includes('yahoo')) return 'yahoo-business';
        }
        return 'cpanel-generic';
    };

    const selectSmtpProvider = (provider, options = {}) => {
        const id = String(provider || 'webmail');
        $('smtpProvider').value = id;
        populateSmtpProviderDropdown();
        const hint = $('smtpProviderHint');
        if (hint) hint.textContent = SMTP_PROVIDER_HINTS[id] || SMTP_PROVIDER_HINTS.webmail;
        if (options.guideId && $('smtpProviderSelect')) {
            $('smtpProviderSelect').value = options.guideId;
        }
    };

    populateSmtpProviderDropdown();

    const fillSmtp = (status) => {
        const connected = Boolean(status && status.ownReady);
        $('smtpBadge').textContent = connected ? 'Connected' : 'Not connected';
        $('smtpBadge').classList.toggle('ok', connected);
        $('smtpDisconnect').hidden = !connected;
        $('smtpPassHint').hidden = !connected;
        $('smtpTitle').textContent = connected ? 'Your mail server' : 'Connect your mail server';
        if (status && status.host && !$('smtpHost').matches(':focus')) $('smtpHost').value = status.host;
        if (status && status.port) $('smtpPort').value = status.port;
        if (status && status.encryption) $('smtpEnc').value = status.encryption === 'ssl' || status.encryption === 'smtps' ? 'ssl' : 'tls';
        if (status && status.username && !$('smtpUser').value) $('smtpUser').value = status.username;
        const provider = status && status.provider ? status.provider : detectSmtpProvider(status && status.host);
        selectSmtpProvider(provider, { guideId: detectSmtpGuideId(status && status.host) });
        const qgStatus = $('orgQgStatus');
        if (qgStatus && connected && /gmail\.com/i.test(String(status.host || ''))) {
            qgStatus.textContent = `Connected as ${status.username} via smtp.gmail.com`;
            qgStatus.className = 'mail-quick-status is-ok';
        }
        if (!orgMailModeSynced && orgMailAssistantApi && status) {
            orgMailModeSynced = true;
            const isDomainHost = Boolean(status.ownReady && status.host && !/gmail\.com/i.test(String(status.host)));
            orgMailAssistantApi.setMode(isDomainHost ? 'advanced' : 'gmail');
        }
    };

    if ($('smtpProviderSelect')) {
        $('smtpProviderSelect').addEventListener('change', () => {
            const chosenId = $('smtpProviderSelect').value;
            const guide = domainProviderGuides().find((g) => g.id === chosenId);
            if (!guide) return;
            selectSmtpProvider(guide.provider || 'webmail', { guideId: guide.id });
            $('smtpHost').value = guide.host || '';
            $('smtpPort').value = String(guide.port || 587);
            $('smtpEnc').value = guide.encryption === 'ssl' ? 'ssl' : 'tls';
            const hint = $('smtpProviderHint');
            if (hint) hint.textContent = guide.subtitle + (guide.dnsTip ? ` · ${guide.dnsTip}` : '');
            if (!guide.host) $('smtpHost').focus();
            else $('smtpUser').focus();
        });
    }
    $('smtpPort').addEventListener('change', () => {
        if ($('smtpPort').value.trim() === '465') $('smtpEnc').value = 'ssl';
    });
    $('smtpHost').addEventListener('change', () => {
        selectSmtpProvider(detectSmtpProvider($('smtpHost').value), { guideId: detectSmtpGuideId($('smtpHost').value) });
    });

    $('smtpForm').addEventListener('submit', (event) => {
        event.preventDefault();
        const host = $('smtpHost').value.trim();
        const username = $('smtpUser').value.trim();
        const password = $('smtpPass').value.trim();
        const provider = $('smtpProvider').value || detectSmtpProvider(host);
        if (!host || !username) {
            showToast(provider === 'webmail'
                ? 'Enter your webmail SMTP host and username.'
                : 'Enter the SMTP host and username.', 'error');
            return;
        }
        if (!password && !(mailerStatusCache && mailerStatusCache.ownReady)) {
            showToast('Enter the password or SMTP key.', 'error');
            $('smtpPass').focus();
            return;
        }
        withBusy($('smtpSave'), async () => {
            try {
                const status = await saveBrevoSmtp({
                    host,
                    port: Number($('smtpPort').value) || 587,
                    encryption: $('smtpEnc').value,
                    username,
                    password,
                    provider,
                    activate: true
                });
                $('smtpPass').value = '';
                fillSmtp(status);
                await refreshStudioWorkspace();
                paintSender();
                showToast('Connected. Your mail now goes through your own server.', 'success');
            } catch (err) {
                showToast(err.message || 'That mail server did not accept the login.', 'error');
            }
        });
    });

    $('smtpDisconnect').addEventListener('click', () => {
        if (!window.confirm('Disconnect your mail server? Outgoing email sending will pause until you connect an SMTP server again.')) return;
        withBusy($('smtpDisconnect'), async () => {
            try {
                const status = await disconnectOwnSmtp();
                fillSmtp(status);
                $('smtpUser').value = '';
                await refreshStudioWorkspace();
                paintSender();
                showToast('Mail server disconnected. Connect your SMTP server again whenever you are ready to send.', 'success');
            } catch (err) {
                showToast(err.message, 'error');
            }
        });
    });

    $('testSend').addEventListener('click', () => {
        const to = $('testTo').value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
            showToast('Enter the inbox to send the test to.', 'error');
            $('testTo').focus();
            return;
        }
        withBusy($('testSend'), async () => {
            try {
                const sender = studioSender();
                const message = `This is a test from ${sender.fromName} on Campaign Studio. If it reached you, sending works.`;
                const result = await sendCampaignEmail(to, {
                    action: 'test',
                    to_name: to,
                    from_name: sender.fromName,
                    reply_to: sender.replyTo,
                    subject: `Test from ${sender.fromName}`,
                    message,
                    message_html: buildMessageHtml(message, '')
                });
                const from = result && result.from ? ` from ${result.from}` : '';
                showToast(`Test sent to ${to}${from}. Check the inbox and Spam.`, 'success');
            } catch (err) {
                showToast((err && (err.text || err.message)) || 'The test could not be sent.', 'error');
            }
        });
    });

    /* ---------- Domains ---------- */
    let pendingDomain = '';

    const normalizeDomain = (raw) => String(raw || '')
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\//, '')
        .replace(/\/.*$/, '')
        .replace(/^www\./, '');

    const dnsHostLabel = (fullName, domain) => {
        if (fullName === domain) return '@';
        if (fullName.endsWith('.' + domain)) return fullName.slice(0, -(domain.length + 1));
        return fullName;
    };

    const copyText = async (text, button, label) => {
        try {
            await navigator.clipboard.writeText(text);
            button.textContent = 'Copied';
            window.setTimeout(() => { button.textContent = label; }, 1500);
        } catch {
            showToast('Select the value and copy it manually.', 'info');
        }
    };

    const paintDomainCheck = (host, check) => {
        if (!host) return;
        host.innerHTML = '';
        [['SPF', check.spf], ['DKIM', check.dkim], ['DMARC', check.dmarc]].forEach(([label, ok]) => {
            const pill = document.createElement('span');
            pill.className = `dash-badge ${ok ? 'is-ok' : 'is-warn'}`;
            pill.textContent = `${label} ${ok ? 'verified' : 'not seen'}`;
            host.appendChild(pill);
        });
        if (check.notes) {
            host.appendChild(Object.assign(document.createElement('p'), {
                className: 'field-hint',
                textContent: check.notes
            }));
        }
        if (check.spf && check.dkim && check.dmarc) {
            host.appendChild(Object.assign(document.createElement('p'), {
                className: 'field-hint',
                textContent: 'All three passed. External mail from this domain can authenticate.'
            }));
        } else {
            host.appendChild(Object.assign(document.createElement('p'), {
                className: 'field-hint',
                textContent: 'DNS can take a few minutes to a few hours. If a record stays “not seen”, re-check the host name and value at your DNS host, then try again.'
            }));
        }
    };

    const mailAuthHints = (domain) => {
        const status = mailerStatusCache || {};
        const mailHost = String(status.host || '').toLowerCase();
        let spf = `v=spf1 a mx include:${domain} ~all`;
        let dkim = 'Paste the DKIM value your mail provider shows for this domain';
        let dkimType = 'TXT / CNAME';
        let dkimHint = `In your mail provider or cPanel → Email Deliverability, open domain authentication for ${domain} and publish the DKIM record shown.`;
        let mailLabel = 'your mail provider';

        if (currentMode === 'own' && mailHost) {
            if (mailHost.includes('gmail') || mailHost.includes('google')) {
                spf = 'v=spf1 include:_spf.google.com ~all';
                mailLabel = 'Google Workspace';
                dkimHint = `In Google Admin → Apps → Google Workspace → Gmail → Authenticate email, generate DKIM for ${domain}, then publish the TXT Google shows (often google._domainkey).`;
            } else if (mailHost.includes('office365') || mailHost.includes('outlook')) {
                spf = 'v=spf1 include:spf.protection.outlook.com ~all';
                mailLabel = 'Microsoft 365';
                dkimHint = `In Microsoft 365 Defender / Exchange admin, enable DKIM for ${domain} and publish the two CNAME records Microsoft shows (selector1 and selector2).`;
            } else if (mailHost.includes('mailgun')) {
                spf = 'v=spf1 include:mailgun.org ~all';
                mailLabel = 'Mailgun';
                dkimHint = `In Mailgun → Sending → Domains → ${domain}, copy the DKIM TXT/CNAME records and publish them as shown.`;
            } else if (mailHost.includes('zoho')) {
                spf = 'v=spf1 include:zoho.com ~all';
                mailLabel = 'Zoho Mail';
                dkimHint = `In Zoho Mail → Domains → Email Authentication, copy the DKIM TXT for ${domain} and publish it.`;
            } else {
                spf = `v=spf1 a mx include:${mailHost.replace(/^(smtp|mail)\./, '')} ~all`;
            }
        }
        return { spf, dkim, dkimType, dkimHint, mailLabel };
    };

    const appendStep = (list, heading, body, details) => {
        const li = document.createElement('li');
        const num = document.createElement('span');
        num.className = 'dns-step-num';
        num.textContent = String(list.children.length + 1);
        const block = document.createElement('div');
        block.className = 'dns-step-body';
        block.appendChild(Object.assign(document.createElement('strong'), { textContent: heading }));
        if (typeof body === 'string' && body) {
            block.appendChild(Object.assign(document.createElement('p'), { textContent: body }));
        }
        if (Array.isArray(details) && details.length) {
            const ul = document.createElement('ul');
            details.forEach((line) => {
                const item = document.createElement('li');
                item.innerHTML = line.replace(/`([^`]+)`/g, '<code>$1</code>');
                ul.appendChild(item);
            });
            block.appendChild(ul);
        }
        li.append(num, block);
        list.appendChild(li);
    };

    const renderDomainGuide = (domain, opts) => {
        const guide = $('domainGuide');
        if (!guide) return;
        const detection = opts.detection || null;
        const provider = (detection && detection.provider) || {
            id: 'unknown',
            name: 'Your DNS host',
            color: '#d76909',
            login: '',
            panel: 'DNS management',
            hostHint: `Prefer short hosts (@, _dmarc, mail._domainkey) when the panel already includes ${domain}.`,
            openSteps: [
                `Sign in where ${domain}’s DNS is managed.`,
                'Open the DNS zone or DNS management page.',
                'Add a record for each row below, then save.'
            ]
        };
        const dkimHint = opts.dkimHint || 'Use the exact DKIM host and value your mail provider shows for this domain.';
        const mailLabel = opts.mailLabel || 'your mail provider';
        const nameservers = (detection && detection.nameservers) || [];
        const confidence = (detection && detection.confidence) || 'low';
        const warning = (detection && detection.warning) || '';

        guide.classList.remove('is-loading');
        guide.innerHTML = '';

        const head = document.createElement('div');
        head.className = 'dns-guide-head';
        head.append(
            Object.assign(document.createElement('strong'), { textContent: `Publish SPF, DKIM & DMARC for ${domain}` }),
            Object.assign(document.createElement('p'), {
                textContent: 'We detected where this domain’s DNS is managed and built the steps for that panel. Finish all three required records, then check below.'
            })
        );

        const providerRow = document.createElement('div');
        providerRow.className = 'dns-provider';
        const badge = document.createElement('span');
        badge.className = 'dns-provider-badge';
        badge.style.setProperty('--dns-provider', provider.color || '#d76909');
        badge.append(
            Object.assign(document.createElement('span'), { className: 'dns-provider-dot', 'aria-hidden': 'true' }),
            Object.assign(document.createElement('b'), { textContent: provider.name || 'Your DNS host' })
        );
        providerRow.appendChild(badge);
        const meta = document.createElement('span');
        meta.className = 'dns-provider-meta';
        if (nameservers.length) {
            meta.textContent = confidence === 'high'
                ? `Detected from nameservers · ${provider.panel}`
                : `Best match from nameservers · ${provider.panel}`;
        } else {
            meta.textContent = warning ? 'Could not read nameservers · generic steps' : `Manual DNS · ${provider.panel}`;
        }
        providerRow.appendChild(meta);
        if (provider.login) {
            const link = document.createElement('a');
            link.className = 'dns-provider-link';
            link.href = provider.login;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.textContent = `Open ${provider.name}`;
            providerRow.appendChild(link);
        }
        head.appendChild(providerRow);
        guide.appendChild(head);

        if (warning) {
            guide.appendChild(Object.assign(document.createElement('p'), {
                className: 'dns-warn',
                textContent: warning
            }));
        }

        const steps = document.createElement('ol');
        steps.className = 'dns-steps';
        appendStep(
            steps,
            `Open DNS in ${provider.name}`,
            nameservers.length
                ? `Nameservers point at ${provider.name}: ${nameservers.slice(0, 2).join(', ')}${nameservers.length > 2 ? '…' : ''}.`
                : `Use the DNS panel that controls ${domain}.`,
            provider.openSteps || []
        );
        appendStep(
            steps,
            'Add SPF (TXT on the root)',
            '',
            [
                `Create a TXT record. Host is usually \`@\` (or blank) for ${domain}.`,
                'Paste the SPF value from the table above.',
                'If an SPF TXT already exists, merge the `include:` into that one record — never publish two SPF records.'
            ]
        );
        appendStep(
            steps,
            `Add DKIM from ${mailLabel}`,
            dkimHint,
            [
                'Copy Host and Value separately from the DKIM row (or from your mail provider’s exact values).',
                'Create the TXT or CNAME exactly as shown — do not invent a selector.'
            ]
        );
        appendStep(
            steps,
            'Add DMARC (TXT on _dmarc)',
            '',
            [
                `Create a TXT record for \`_dmarc.${domain}\`.`,
                `If ${provider.name} already appends ${domain}, enter only \`_dmarc\` as the host.`,
                'Paste the DMARC value from the table.'
            ]
        );
        appendStep(
            steps,
            'Save, wait, then verify here',
            'DNS often updates in a few minutes, sometimes longer. Press Check DNS now below. SPF, DKIM, and DMARC all need to pass before external mail is reliable.'
        );
        guide.appendChild(steps);

        const note = document.createElement('p');
        note.className = 'dns-note';
        note.textContent = provider.hostHint
            || `Host name tip: many DNS panels already scope records to ${domain}. Use short hosts (@, _dmarc, mail._domainkey) when the full name is rejected.`;
        guide.appendChild(note);
    };

    const paintDomainRows = (domain, auth) => {
        const rows = [
            ['TXT', domain, auth.spf, 'SPF: who may send for this domain', true],
            [auth.dkimType, `mail._domainkey.${domain}`, auth.dkim, 'DKIM: signs each message', true],
            ['TXT', `_dmarc.${domain}`, `v=DMARC1; p=quarantine; rua=mailto:dmarc@${domain}`, 'DMARC: what inboxes do with failures', true],
            ['TXT', `default._bimi.${domain}`, `v=BIMI1; l=https://${domain}/logo.svg`, 'BIMI: logo in Gmail and Apple Mail (optional)', false]
        ];
        const table = $('domainRecords');
        table.innerHTML = '';
        rows.forEach(([type, name, value, about, required], index) => {
            const row = document.createElement('div');
            row.className = 'dns-row';
            row.style.setProperty('--i', index);
            const meta = document.createElement('div');
            meta.className = 'dns-meta';
            const typeTag = document.createElement('span');
            typeTag.className = 'dns-type';
            typeTag.textContent = type;
            const what = document.createElement('small');
            what.textContent = required ? about : `${about} — optional`;
            meta.append(typeTag, what);
            const hostCode = document.createElement('code');
            hostCode.title = `Short host for many panels: ${dnsHostLabel(name, domain)}`;
            hostCode.textContent = name;
            const val = document.createElement('code');
            val.className = 'dns-value';
            val.textContent = value;
            const actions = document.createElement('div');
            actions.className = 'dns-copy';
            const copyHost = document.createElement('button');
            copyHost.type = 'button';
            copyHost.className = 'btn-ghost btn-small';
            copyHost.textContent = 'Copy host';
            copyHost.addEventListener('click', () => copyText(dnsHostLabel(name, domain), copyHost, 'Copy host'));
            const copyVal = document.createElement('button');
            copyVal.type = 'button';
            copyVal.className = 'btn-ghost btn-small';
            copyVal.textContent = 'Copy value';
            copyVal.addEventListener('click', () => copyText(value, copyVal, 'Copy value'));
            actions.append(copyHost, copyVal);
            row.append(meta, hostCode, val, actions);
            table.appendChild(row);
        });
    };

    const buildDomainRecords = () => {
        const domain = normalizeDomain($('domainName').value);
        if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) {
            showToast('Enter a domain such as yourorganization.org.', 'error');
            return;
        }
        if (isPublicMailboxDomain(domain)) {
            showToast(`You cannot publish DNS for ${domain}. To send from Gmail, connect it under Email & sending → Your own mail server.`, 'error');
            return;
        }
        pendingDomain = domain;
        if ($('orgDomain')) $('orgDomain').value = domain;

        const auth = mailAuthHints(domain);
        paintDomainRows(domain, auth);

        const setup = $('domainSetup');
        if (setup) setup.hidden = false;
        if ($('domainVerifyResult')) $('domainVerifyResult').innerHTML = '';

        const guide = $('domainGuide');
        if (guide) {
            guide.classList.add('is-loading');
            guide.innerHTML = '<div class="dns-guide-head"><strong>Detecting DNS host…</strong><p>Looking up nameservers for this domain so we can tailor the steps.</p></div>';
        }
        if (setup) setup.scrollIntoView({ block: 'nearest', behavior: 'smooth' });

        withBusy($('domainBuild'), async () => {
            let detection = null;
            try {
                detection = await studioAction({ kind: 'institution', action: 'dns_host', item: { domain } });
            } catch (err) {
                detection = {
                    ok: true,
                    domain,
                    provider: {
                        id: 'unknown',
                        name: 'Your DNS host',
                        color: '#d76909',
                        login: '',
                        panel: 'DNS management',
                        hostHint: `Prefer short hosts (@, _dmarc, mail._domainkey) when the panel already includes ${domain}.`,
                        openSteps: [
                            `Sign in where ${domain}’s DNS is managed.`,
                            'Open the DNS zone or DNS management page.',
                            'Add a record for each row below, then save.'
                        ]
                    },
                    providerId: 'unknown',
                    confidence: 'low',
                    nameservers: [],
                    warning: err && err.message
                        ? `Could not auto-detect the DNS host (${err.message}). Use the generic steps below.`
                        : 'Could not auto-detect the DNS host. Use the generic steps below.'
                };
            }
            renderDomainGuide(domain, {
                detection,
                dkimHint: auth.dkimHint,
                mailLabel: auth.mailLabel
            });
            const providerName = detection && detection.provider && detection.provider.name
                ? detection.provider.name
                : 'your DNS host';
            showToast(`Records ready. Steps tailored for ${providerName}.`, 'success');
        });
    };

    $('domainBuild').addEventListener('click', buildDomainRecords);

    if ($('domainVerify')) {
        $('domainVerify').addEventListener('click', () => {
            const domain = pendingDomain || normalizeDomain($('domainName').value);
            if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) {
                showToast('Generate records for a domain first.', 'error');
                return;
            }
            withBusy($('domainVerify'), async () => {
                try {
                    const payload = await studioAction({ kind: 'institution', action: 'domain', item: { domain } });
                    const check = payload.domain || payload;
                    paintDomainCheck($('domainVerifyResult'), check);
                    if ($('orgDomain')) $('orgDomain').value = domain;
                    if ($('orgDomainResult')) paintDomainCheck($('orgDomainResult'), check);
                    const allOk = check.spf && check.dkim && check.dmarc;
                    showToast(
                        allOk
                            ? `${domain} is verified. SPF, DKIM, and DMARC all passed.`
                            : `Checked ${domain}. Publish any record still marked “not seen”, wait, then check again.`,
                        allOk ? 'success' : 'info'
                    );
                } catch (err) {
                    showToast(err.message, 'error');
                }
            });
        });
    }

    /* ---------- Platform relay ---------- */
    const fillRelay = (status) => {
        const ready = Boolean(status && status.ownReady);
        $('relayBadge').textContent = ready ? 'Connected' : 'Not configured';
        $('relayBadge').classList.toggle('ok', ready);
        $('relayBadge').classList.toggle('warn', !ready);
        if (status && status.host) $('relayHost').value = status.host;
        if (status && status.port) $('relayPort').value = status.port;
        if (status && status.encryption) $('relayEnc').value = status.encryption === 'ssl' || status.encryption === 'smtps' ? 'ssl' : 'tls';
        if (status && status.username && !$('relayUser').value) $('relayUser').value = status.username;
    };

    $('relayForm').addEventListener('submit', (event) => {
        event.preventDefault();
        const button = event.submitter || $('relayForm').querySelector('button[type="submit"]');
        withBusy(button, async () => {
            try {
                const status = await saveBrevoSmtp({
                    host: $('relayHost').value.trim(),
                    port: Number($('relayPort').value) || 587,
                    encryption: $('relayEnc').value,
                    username: $('relayUser').value.trim(),
                    password: $('relayPass').value.trim()
                });
                $('relayPass').value = '';
                fillRelay(status);
                await refreshStudioWorkspace();
                paintSender();
                showToast('Relay connected and saved on the server.', 'success');
            } catch (err) {
                showToast(err.message, 'error');
            }
        });
    });

    $('relaySenderForm').addEventListener('submit', (event) => {
        event.preventDefault();
        const button = event.submitter || $('relaySenderForm').querySelector('button[type="submit"]');
        withBusy(button, async () => {
            try {
                const result = await studioAction({
                    kind: 'platform',
                    action: 'relay',
                    item: { fromEmail: $('relayFrom').value.trim(), noreplyEmail: $('relayNoreply').value.trim() }
                });
                if (result.relay) {
                    $('relayFrom').placeholder = result.relay.fromEmail;
                    $('relayNoreply').placeholder = result.relay.noreplyEmail;
                }
                await refreshStudioWorkspace();
                paintSender();
                showToast('Shared sender address saved.', 'success');
            } catch (err) {
                showToast(err.message, 'error');
            }
        });
    });

    /* ---------- Open tracking ---------- */
    const updateOpenTrackStatus = () => {
        const on = typeof isOpenTrackingConfigured === 'function' && isOpenTrackingConfigured();
        $('openTrackStatus').textContent = on ? 'On' : 'Off';
        $('openTrackStatus').classList.toggle('ok', on);
    };
    $('useThisSiteTrackBtn').addEventListener('click', () => {
        const suggested = typeof suggestedOpenTrackUrl === 'function' ? suggestedOpenTrackUrl() : '';
        if (!suggested) {
            showToast('Open Campaign Studio over http(s), then try again.', 'error');
            return;
        }
        $('openTrackUrl').value = suggested;
    });
    $('openTrackForm').addEventListener('submit', (event) => {
        event.preventDefault();
        const url = $('openTrackUrl').value.trim();
        if (url && !/^https?:\/\//i.test(url)) {
            showToast('Use a full http(s) URL to track.php.', 'error');
            return;
        }
        saveCampaignConfig({ openTrackUrl: url });
        updateOpenTrackStatus();
        showToast(url ? 'Tracking saved. New campaigns record opens and clicks.' : 'Tracking address cleared.', 'success');
    });

    /* ---------- Personal profile ---------- */
    const paintAvatar = (src, name, email) => {
        const img = $('avatarImg');
        $('avatarInitials').textContent = settingsInitials(name);
        const resolved = src || (typeof studioAvatarFor === 'function' ? studioAvatarFor(email || name, '', name) : '');
        if (resolved) {
            img.src = resolved;
            img.hidden = false;
            $('avatarInitials').hidden = true;
        } else {
            img.removeAttribute('src');
            img.hidden = true;
            $('avatarInitials').hidden = false;
        }
        const gallery = $('avatarGallery');
        if (gallery) {
            const clean = String(resolved || '').split('?')[0];
            gallery.querySelectorAll('.sp-avatar-choice').forEach((btn) => {
                const on = btn.dataset.preset === clean;
                btn.classList.toggle('is-active', on);
                btn.setAttribute('aria-checked', on ? 'true' : 'false');
            });
        }
    };

    const mountAvatarGallery = () => {
        const gallery = $('avatarGallery');
        if (!gallery || gallery.dataset.ready === '1' || typeof STUDIO_BUILTIN_PORTRAITS === 'undefined') return;
        gallery.dataset.ready = '1';
        gallery.innerHTML = '';
        STUDIO_BUILTIN_PORTRAITS.forEach((p) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'sp-avatar-choice';
            btn.dataset.preset = p.path;
            btn.setAttribute('role', 'radio');
            btn.setAttribute('aria-checked', 'false');
            btn.title = p.label;
            btn.innerHTML = `<img src="${p.path}" alt="${p.label}" loading="lazy"><span>${p.label}</span>`;
            btn.addEventListener('click', () => {
                pendingAvatar = { avatarPreset: p.path };
                const ws = workspace();
                paintAvatar(p.path, $('meName').value || (ws.user && ws.user.name) || '', ws.email);
            });
            gallery.appendChild(btn);
        });
    };

    const fillProfile = () => {
        mountAvatarGallery();
        const ws = workspace();
        const user = ws.user || {};
        $('meName').value = user.name || '';
        $('meLocale').value = (typeof currentStudioLocale === 'function' && currentStudioLocale()) || ws.locale || 'en';
        pendingAvatar = null;
        paintAvatar(user.avatarUrl || '', user.name || ws.email, ws.email || user.email);
        $('workspaceEmail').value = ws.email || user.email || (typeof loadStudioAuth === 'function' ? loadStudioAuth().email : '');
        if (!$('testTo').value) $('testTo').value = ws.email || user.email || '';
    };

    const takeAvatar = async (file) => {
        try {
            const data = await readImageFile(file, 2 * 1048576);
            pendingAvatar = { avatarDataUrl: data };
            paintAvatar(data, $('meName').value, workspace().email);
        } catch (err) {
            showToast(err.message, 'error');
        }
    };
    $('avatarPick').addEventListener('click', () => $('avatarFile').click());
    $('avatarDrop').addEventListener('click', () => $('avatarFile').click());
    $('avatarFile').addEventListener('change', (event) => {
        if (event.target.files[0]) takeAvatar(event.target.files[0]);
        event.target.value = '';
    });
    $('avatarRemove').addEventListener('click', () => {
        pendingAvatar = { removeAvatar: true };
        const ws = workspace();
        paintAvatar('', $('meName').value || (ws.user && ws.user.name) || '', ws.email);
    });

    $('profileForm').addEventListener('submit', (event) => {
        event.preventDefault();
        const button = event.submitter || $('profileForm').querySelector('button[type="submit"]');
        withBusy(button, async () => {
            try {
                const locale = $('meLocale').value;
                await studioAction({
                    kind: 'account',
                    action: 'update',
                    item: { name: $('meName').value.trim(), locale, ...(pendingAvatar || {}) }
                });
                pendingAvatar = null;
                await refreshStudioWorkspace();
                if (typeof setStudioLocale === 'function') setStudioLocale(locale);
                else if (typeof mountAppNav === 'function') mountAppNav();
                fillProfile();
                flashSaved('profileSaved');
                showToast('Profile saved.', 'success');
            } catch (err) {
                showToast(err.message, 'error');
            }
        });
    });

    /* ---------- Sign-in and password ---------- */
    $('newPassword').addEventListener('input', () => {
        const value = $('newPassword').value;
        let score = 0;
        if (value.length >= 8) score += 1;
        if (value.length >= 12) score += 1;
        if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
        if (/\d/.test(value)) score += 1;
        if (/[^A-Za-z0-9]/.test(value)) score += 1;
        const meter = $('pwMeter');
        meter.style.width = `${value ? Math.max(12, score * 20) : 0}%`;
        meter.dataset.level = score <= 2 ? 'weak' : score <= 3 ? 'ok' : 'strong';
    });

    $('loginSettingsForm').addEventListener('submit', async (event) => {
        event.preventDefault();
        const email = $('workspaceEmail').value.trim().toLowerCase();
        const current = $('currentPassword').value;
        const nextPassword = $('newPassword').value;
        const confirm = $('confirmPassword').value;
        if (!email) {
            showToast('Enter your sign-in email.', 'error');
            return;
        }
        if (nextPassword && nextPassword.length < 8) {
            showToast('The new password needs at least 8 characters.', 'error');
            $('newPassword').focus();
            return;
        }
        if (nextPassword !== confirm) {
            showToast('The new password and confirmation do not match.', 'error');
            $('confirmPassword').focus();
            return;
        }
        await withBusy($('saveLoginBtn'), async () => {
            const remote = typeof updateWorkspaceLogin === 'function'
                ? await updateWorkspaceLogin({ email, currentPassword: current, newPassword: nextPassword })
                : null;
            if (remote && remote.ok) {
                saveStudioAuth({ email: remote.email || email }, { skipPublish: true });
                refreshStudioSession(remote.email || email);
                rememberStudioWorkspace({ email: remote.email || email });
                ['currentPassword', 'newPassword', 'confirmPassword'].forEach((id) => { $(id).value = ''; });
                $('pwMeter').style.width = '0';
                try { sessionStorage.removeItem('tha_must_reset'); } catch (e) { /* ignore */ }
                showToast('Sign-in updated.', 'success');
                return;
            }
            showToast((remote && remote.error) || 'The server did not confirm that change. Try again.', 'error');
            if (remote && /current password/i.test(remote.error || '')) $('currentPassword').focus();
        });
    });

    let twoFactorQr = null;

    const guessStudioDeviceName = async () => {
        const ua = navigator.userAgent || '';
        try {
            if (navigator.userAgentData && typeof navigator.userAgentData.getHighEntropyValues === 'function') {
                const info = await navigator.userAgentData.getHighEntropyValues([
                    'model', 'platform', 'platformVersion', 'fullVersionList'
                ]);
                const model = String(info.model || '').trim();
                if (model) return model.slice(0, 80);
                const brands = Array.isArray(info.fullVersionList) && info.fullVersionList.length
                    ? info.fullVersionList
                    : (navigator.userAgentData.brands || []);
                const brand = brands.find((item) => item && item.brand && !/not.?a.?brand/i.test(item.brand));
                const browser = brand ? String(brand.brand).replace(/^Google\s+/i, '') : '';
                const platform = String(info.platform || navigator.userAgentData.platform || '').trim();
                if (browser && platform) return `${browser} on ${platform}`.slice(0, 80);
                if (platform) return platform.slice(0, 80);
                if (browser) return browser.slice(0, 80);
            }
        } catch (err) {
            /* fall through to UA parsing */
        }

        let os = '';
        if (/iPhone/i.test(ua)) os = 'iPhone';
        else if (/iPad/i.test(ua)) os = 'iPad';
        else if (/Android/i.test(ua)) {
            const match = ua.match(/Android[^;]*;\s*([^)]+)\)/i);
            const model = match ? String(match[1]).replace(/\s+Build.*$/i, '').replace(/^Linux\s+/i, '').trim() : '';
            os = model && !/^(wv|Mobile|U)$/i.test(model) ? model : 'Android';
        } else if (/Windows NT/i.test(ua)) os = 'Windows';
        else if (/Mac OS X/i.test(ua)) os = 'Mac';
        else if (/CrOS/i.test(ua)) os = 'ChromeOS';
        else if (/Linux/i.test(ua)) os = 'Linux';

        let browser = '';
        if (/Edg\//i.test(ua)) browser = 'Edge';
        else if (/OPR\/|Opera/i.test(ua)) browser = 'Opera';
        else if (/Firefox\//i.test(ua)) browser = 'Firefox';
        else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) browser = 'Chrome';
        else if (/Safari\//i.test(ua)) browser = 'Safari';

        if (os && !/^(Windows|Mac|Linux|ChromeOS|Android)$/i.test(os)) return os.slice(0, 80);
        if (browser && os) return `${browser} on ${os}`.slice(0, 80);
        return (os || browser || 'Authenticator app').slice(0, 80);
    };

    const clearTwoFactorSetup = () => {
        const setup = $('twoFactorSetup');
        const qr = $('twoFactorQr');
        const code = $('twoFactorCode');
        const secret = $('twoFactorSecret');
        const deviceInput = $('twoFactorDeviceInput');
        if (setup) setup.hidden = true;
        if (qr) qr.innerHTML = '';
        if (secret) secret.textContent = '';
        if (code) code.value = '';
        if (deviceInput) deviceInput.value = '';
        twoFactorQr = null;
    };

    const paintTwoFactor = () => {
        const user = (workspace().user || {});
        const on = Boolean(user.totpEnabled);
        const setupOpen = $('twoFactorSetup') && !$('twoFactorSetup').hidden;
        const badge = $('twoFactorBadge');
        const idle = $('twoFactorIdle');
        const device = $('twoFactorDevice');
        if (on) clearTwoFactorSetup();
        $('twoFactorState').textContent = on
            ? 'Two-factor authentication is on. Your authenticator app is required at sign-in.'
            : (setupOpen
                ? 'Finish setup by scanning the QR code and confirming the 6-digit code from your app.'
                : 'Add an authenticator app so a password alone cannot open this account.');
        if (badge) {
            badge.dataset.state = on ? 'on' : (setupOpen ? 'setup' : 'off');
            badge.textContent = on ? 'On' : (setupOpen ? 'Setting up' : 'Off');
        }
        if (device) {
            device.hidden = !on || setupOpen;
            if (on) {
                const label = (user.totpDevice || 'Authenticator app').trim() || 'Authenticator app';
                $('twoFactorDeviceName').textContent = label;
                const when = Number(user.totpEnabledAt || 0);
                const whenText = when > 0 && typeof formatStudioDate === 'function'
                    ? formatStudioDate(when)
                    : (when > 0 ? new Date(when).toLocaleString() : '');
                $('twoFactorDeviceMeta').textContent = whenText
                    ? `Connected · ${whenText}`
                    : 'Connected to this account';
            }
        }
        if (idle) idle.hidden = setupOpen;
        $('twoFactorBegin').hidden = on || setupOpen;
        $('twoFactorDisable').hidden = !on || setupOpen;
    };

    const renderTwoFactorQr = (otpauth) => {
        const host = $('twoFactorQr');
        if (!host) return;
        host.innerHTML = '';
        twoFactorQr = null;
        if (!otpauth || typeof QRCode === 'undefined') {
            host.innerHTML = '<p class="field-hint">QR unavailable — use the key below.</p>';
            return;
        }
        twoFactorQr = new QRCode(host, {
            text: otpauth,
            width: 160,
            height: 160,
            colorDark: '#1e1a16',
            colorLight: '#ffffff',
            correctLevel: QRCode.CorrectLevel.M
        });
    };

    const paintSessions = async () => {
        const host = $('sessionList');
        if (!host) return;
        try {
            const payload = await studioFetchView('sessions');
            host.innerHTML = '';
            (payload.sessions || []).forEach((item) => {
                const row = document.createElement('div');
                row.className = 'access-row';
                const copy = document.createElement('div');
                const strong = document.createElement('strong');
                strong.textContent = item.current ? 'This device' : (item.ip || 'Session');
                const span = document.createElement('span');
                span.textContent = [item.userAgent, item.ip].filter(Boolean).join(' · ');
                copy.append(strong, span);
                row.appendChild(copy);
                if (!item.current) {
                    const button = document.createElement('button');
                    button.type = 'button';
                    button.className = 'btn-secondary btn-small';
                    button.textContent = 'Revoke';
                    button.addEventListener('click', async () => {
                        await studioAction({ kind: 'account', action: 'revoke', item: { token: item.token } });
                        showToast('Session signed out.', 'success');
                        paintSessions();
                    });
                    row.appendChild(button);
                } else {
                    const when = document.createElement('span');
                    when.className = 'access-when';
                    when.textContent = item.lastSeen ? (typeof formatStudioDate === 'function' ? formatStudioDate(item.lastSeen) : '') : 'Now';
                    row.appendChild(when);
                }
                host.appendChild(row);
            });
            if (!host.children.length) host.appendChild(Object.assign(document.createElement('p'), { className: 'field-hint', textContent: 'Only this device is signed in.' }));
        } catch (err) {
            host.innerHTML = '';
            host.appendChild(Object.assign(document.createElement('p'), { className: 'field-hint', textContent: err.message }));
        }
    };

    $('twoFactorBegin').addEventListener('click', async () => {
        try {
            const payload = await studioAction({ kind: 'account', action: '2fa_begin' });
            $('twoFactorSecret').textContent = payload.secret || '';
            $('twoFactorCode').value = '';
            const guessed = await guessStudioDeviceName();
            if ($('twoFactorDeviceInput')) $('twoFactorDeviceInput').value = guessed;
            $('twoFactorSetup').hidden = false;
            renderTwoFactorQr(payload.otpauth || '');
            paintTwoFactor();
            $('twoFactorCode').focus();
        } catch (err) {
            showToast(err.message, 'error');
        }
    });
    $('twoFactorCancel').addEventListener('click', () => {
        clearTwoFactorSetup();
        paintTwoFactor();
    });
    if (typeof studioBindCopyIconBtn === 'function') {
        studioBindCopyIconBtn($('twoFactorCopy'), () => ($('twoFactorSecret').textContent || '').trim(), 'Copy 2FA secret key');
    }
    $('twoFactorCode').addEventListener('input', () => {
        const input = $('twoFactorCode');
        input.value = input.value.replace(/\D/g, '').slice(0, 6);
    });
    $('twoFactorCode').addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            $('twoFactorConfirm').click();
        }
    });
    $('twoFactorConfirm').addEventListener('click', async () => {
        const code = $('twoFactorCode').value.trim();
        if (code.length < 6) {
            showToast('Enter the 6-digit code from your authenticator app.', 'error');
            $('twoFactorCode').focus();
            return;
        }
        let device = ($('twoFactorDeviceInput') && $('twoFactorDeviceInput').value.trim()) || '';
        if (!device) device = await guessStudioDeviceName();
        try {
            const payload = await studioAction({
                kind: 'account',
                action: '2fa_confirm',
                item: { code, device }
            });
            await refreshStudioWorkspace();
            if (payload && payload.device) {
                const live = workspace();
                if (live && live.user) {
                    live.user.totpDevice = payload.device;
                    live.user.totpEnabled = true;
                    if (payload.enabledAt) live.user.totpEnabledAt = payload.enabledAt;
                }
            }
            clearTwoFactorSetup();
            paintTwoFactor();
            showToast('Two-factor authentication is on.', 'success');
        } catch (err) {
            showToast(err.message, 'error');
        }
    });
    $('twoFactorRename').addEventListener('click', async () => {
        const user = (workspace().user || {});
        let current = (user.totpDevice || 'Authenticator app').trim();
        if (!current || /^authenticator app$/i.test(current)) {
            current = await guessStudioDeviceName();
        }
        const next = window.prompt('Name this authenticator device', current);
        if (next == null) return;
        try {
            const payload = await studioAction({
                kind: 'account',
                action: '2fa_device',
                item: { name: next.trim() }
            });
            await refreshStudioWorkspace();
            if (payload && payload.device) {
                const live = workspace();
                if (live && live.user) live.user.totpDevice = payload.device;
            }
            paintTwoFactor();
            showToast('Device name saved.', 'success');
        } catch (err) {
            showToast(err.message, 'error');
        }
    });
    $('twoFactorDisable').addEventListener('click', async () => {
        const code = window.prompt('Enter a current authenticator code to turn 2FA off.');
        if (code == null) return;
        try {
            await studioAction({ kind: 'account', action: '2fa_disable', item: { code } });
            await refreshStudioWorkspace();
            clearTwoFactorSetup();
            paintTwoFactor();
            showToast('Two-factor authentication is off.', 'success');
        } catch (err) {
            showToast(err.message, 'error');
        }
    });
    $('sessionRevokeAll').addEventListener('click', async () => {
        if (!window.confirm('Sign out every other device? This one stays signed in.')) return;
        try {
            await studioAction({ kind: 'account', action: 'revoke', item: { all: true } });
            paintSessions();
            showToast('Other devices were signed out.', 'success');
        } catch (err) {
            showToast(err.message, 'error');
        }
    });

    if ($('orgDomainForm')) {
        $('orgDomainForm').addEventListener('submit', async (event) => {
            event.preventDefault();
            try {
                const domain = normalizeDomain($('orgDomain').value);
                if (isPublicMailboxDomain(domain)) {
                    showToast(`You cannot publish DNS for ${domain}. Connect Gmail under Email & sending → Your own mail server instead.`, 'error');
                    return;
                }
                const payload = await studioAction({ kind: 'institution', action: 'domain', item: { domain } });
                const check = payload.domain || payload;
                paintDomainCheck($('orgDomainResult'), check);
                if ($('domainName') && domain) $('domainName').value = domain;
            } catch (err) {
                showToast(err.message, 'error');
            }
        });
    }

    try {
        if (sessionStorage.getItem('tha_must_reset') === '1') {
            showToast('Choose a new password before continuing. This temporary one will not work again after you change it.', 'info');
            window.setTimeout(() => {
                const panel = $('security');
                if (panel) panel.scrollIntoView({ block: 'start' });
            }, 200);
        }
    } catch (e) { /* ignore */ }

    /* ---------- Boot ---------- */
    const formBusy = () => {
        const active = document.activeElement;
        return Boolean(active && active.closest && active.closest('.set-form'));
    };

    const paintAll = () => {
        if ($('organization')) fillOrg();
        fillPrefs();
        if ($('sender')) paintSender();
        if ($('openTrackUrl')) {
            const saved = loadCampaignConfig();
            $('openTrackUrl').value = saved.openTrackUrl || (typeof suggestedOpenTrackUrl === 'function' ? suggestedOpenTrackUrl() : '');
            if (typeof updateOpenTrackStatus === 'function') updateOpenTrackStatus();
        }
        fillProfile();
        paintTwoFactor();
    };

    const loadMailStatus = async () => {
        if (!isManager() || typeof refreshMailerStatus !== 'function') return;
        const status = await refreshMailerStatus();
        if (isPlatformHome()) fillRelay(status);
        else fillSmtp(status);
    };

    const focusSettingsHash = () => {
        const id = (location.hash || '').replace(/^#/, '');
        if (!/^[A-Za-z][\w-]*$/.test(id)) return;
        showSetPanel(id);
    };

    if (isPlatformHome()) {
        const hash = (location.hash || '').replace(/^#/, '');
        if (!['profile', 'security', 'relay', 'tracking'].includes(hash)) {
            window.location.replace('admin#settings/general');
            return;
        }
    }

    buildRail();
    paintAll();
    watchRail();
    focusSettingsHash();

    const boot = async () => {
        try {
            await refreshStudioWorkspace();
        } catch {
            /* The cached workspace is still shown. */
        }
        buildRail();
        watchRail();
        paintAll();
        loadMailStatus();
        paintSessions();
        focusSettingsHash();
    };
    boot();
    window.addEventListener('hashchange', () => focusSettingsHash());

    document.addEventListener('tha-workspace', () => {
        if (!formBusy()) paintAll();
    });
    document.addEventListener('tha-locale', () => {
        buildRail();
        watchRail();
        if (typeof applyStudioLocale === 'function') applyStudioLocale(document);
    });
});
