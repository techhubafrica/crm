class BulkMailerApp {
    constructor() {
        this.DOM = {
            form: document.getElementById('emailForm'),
            fromName: document.getElementById('fromName'),
            fromEmail: document.getElementById('fromEmail'),
            repliesEnabled: document.getElementById('repliesEnabled'),
            replyToSection: document.getElementById('replyToSection'),
            senderEmail: document.getElementById('senderEmail'),
            eventSelect: document.getElementById('eventSelect'),
            departmentSelect: document.getElementById('departmentSelect'),
            templateSelect: document.getElementById('templateSelect'),
            applyTemplateBtn: document.getElementById('applyTemplateBtn'),
            campaignLogoPreview: document.getElementById('campaignLogoPreview'),
            campaignLogoPreviewWrap: document.getElementById('campaignLogoPreviewWrap'),
            saveTemplateBtn: document.getElementById('saveTemplateBtn'),
            updateTemplateBtn: document.getElementById('updateTemplateBtn'),
            downloadTemplateBtn: document.getElementById('downloadTemplateBtn'),
            savePeopleBtn: document.getElementById('savePeopleBtn'),
            recipients: document.getElementById('recipients'),
            subject: document.getElementById('subject'),
            message: document.getElementById('message'),
            sendBtn: document.getElementById('sendBtn'),
            sendModeImmediate: document.getElementById('sendModeImmediate'),
            sendModeBatch: document.getElementById('sendModeBatch'),
            batchSettings: document.getElementById('batchSettings'),
            batchSize: document.getElementById('batchSize'),
            batchInterval: document.getElementById('batchInterval'),
            batchPreview: document.getElementById('batchPreview'),
            batchSizeHint: document.getElementById('batchSizeHint'),
            batchIntervalHint: document.getElementById('batchIntervalHint'),
            batchGroupsHeading: document.getElementById('batchGroupsHeading'),
            batchGroupCount: document.getElementById('batchGroupCount'),
            pauseBatchBtn: document.getElementById('pauseBatchBtn'),
            stopBatchBtn: document.getElementById('stopBatchBtn'),
            batchProgressActions: document.getElementById('batchProgressActions'),
            batchList: document.getElementById('batchList'),
            statBatchesWrap: document.getElementById('statBatchesWrap'),
            statBatches: document.getElementById('statBatches'),
            progressTrack: document.getElementById('progressTrack'),
            clearBtn: document.getElementById('clearBtn'),
            dropzone: document.getElementById('dropzone'),
            fileInput: document.getElementById('fileInput'),
            browseBtn: document.getElementById('browseBtn'),
            attachmentDropzone: document.getElementById('attachmentDropzone'),
            attachmentInput: document.getElementById('attachmentInput'),
            attachmentBrowseBtn: document.getElementById('attachmentBrowseBtn'),
            attachmentList: document.getElementById('attachmentList'),
            recipientCount: document.getElementById('recipientCount'),
            progressSection: document.getElementById('progressSection'),
            progressFill: document.getElementById('progressFill'),
            progressStatus: document.getElementById('progressStatus'),
            progressPercent: document.getElementById('progressPercent'),
            statSuccess: document.getElementById('statSuccess'),
            statFailed: document.getElementById('statFailed'),
            statPending: document.getElementById('statPending'),
            segmentSelect: document.getElementById('segmentSelect'),
            segmentGender: document.getElementById('segmentGender'),
            segmentEthnicity: document.getElementById('segmentEthnicity'),
            segmentCountry: document.getElementById('segmentCountry'),
            applySegmentBtn: document.getElementById('applySegmentBtn'),
            flyerDropzone: document.getElementById('flyerDropzone'),
            flyerBrowseBtn: document.getElementById('flyerBrowseBtn'),
            flyerInput: document.getElementById('flyerInput'),
            flyerList: document.getElementById('flyerList'),
            reminderEnabled: document.getElementById('reminderEnabled'),
            reminderSettings: document.getElementById('reminderSettings'),
            reminderHours: document.getElementById('reminderHours'),
            reminderDelayValue: document.getElementById('reminderDelayValue'),
            reminderDelayUnit: document.getElementById('reminderDelayUnit'),
            reminderCondition: document.getElementById('reminderCondition'),
            reminderSubject: document.getElementById('reminderSubject'),
            reminderMessage: document.getElementById('reminderMessage'),
            subjectB: document.getElementById('subjectB'),
            holdEnabled: document.getElementById('holdEnabled'),
            holdSettings: document.getElementById('holdSettings'),
            holdUntil: document.getElementById('holdUntil'),
            sendTestBtn: document.getElementById('sendTestBtn'),
            failedList: document.getElementById('failedList'),
            configStatus: document.getElementById('configStatus'),
            settingsLink: document.getElementById('settingsLink')
        };

        this.sending = false;
        this.testing = false;
        this.subjectByEmail = {};
        this.subjectCursor = 0;
        this.attachments = [];
        this.batchPaused = false;
        this.batchCancelled = false;
        this.campaignBatches = [];
        this.flyers = [];
        this.profileByEmail = new Map();
        this.init();
    }

    async init() {
        if (window.location.protocol === 'file:') {
            showToast('Open this app through your web server, not as a local file. SMTP runs on the server.', 'error');
        }
        this.loadCampaignFields();
        this.bindEvents();
        this.updateRecipientCount();
        this.renderAttachments();
        await this.updateConfigStatus();
        document.addEventListener('tha-workspace', () => this.paintSenderHint());
        document.addEventListener('tha-library-changed', () => {
            this.populateSelects();
            this.loadCampaignFieldsIfIdle();
        });
        if (typeof whenSharedLibraryReady === 'function') {
            await whenSharedLibraryReady();
        }
        this.populateSelects();
        this.applyQueryParams();
        this.loadCampaignFieldsIfIdle();
        this.loadSegments();
        this.loadDepartments();
        this.renderFlyers();
        this.refreshDesk();
        if (window.location.hash === '#letterDesk') {
            const desk = document.getElementById('letterDesk');
            if (desk) desk.scrollIntoView({ block: 'start' });
        }
    }

    loadCampaignFieldsIfIdle() {
        const active = document.activeElement;
        const editing = active && (
            active === this.DOM.fromName ||
            active === this.DOM.fromEmail ||
            active === this.DOM.senderEmail ||
            active === this.DOM.repliesEnabled ||
            active === this.DOM.batchSize ||
            active === this.DOM.batchInterval
        );
        if (!editing) this.loadCampaignFields();
    }

    paintSenderHint() {
        const sender = studioSender();
        const hint = document.getElementById('fromEmailHint');
        if (!hint) return;
        hint.textContent = '';
        let copy;
        if (!sender.ready) {
            copy = sender.problem || 'Sending is not set up yet.';
        } else if (sender.onBehalf) {
            copy = `Sent through the platform's verified mailer as "${sender.fromName}". Replies go to your Reply-To address.`;
        } else if (sender.deliveryMode === 'own') {
            copy = 'Sent through your own mail server.';
        } else {
            copy = 'Sent through the platform mail relay.';
        }
        hint.append(document.createTextNode(`${copy} `));
        if (!isStudioMember()) {
            const link = document.createElement('a');
            link.href = 'settings#sender';
            link.textContent = 'Change sender settings';
            hint.appendChild(link);
        }
        hint.classList.toggle('is-warn', !sender.ready);
    }

    officialSenderName() {
        const ws = typeof readStudioWorkspace === 'function' ? readStudioWorkspace() : null;
        const orgName = ws && ws.organization && Number(ws.organization.id) > 1 && ws.organization.name
            ? String(ws.organization.name).trim()
            : '';
        const sender = studioSender();
        return orgName || sender.fromName || '';
    }

    populateFromEmails(sender) {
        const select = this.DOM.fromEmail;
        if (!select) return;
        const previous = select.value || '';
        const list = Array.isArray(sender.senderEmails) && sender.senderEmails.length
            ? sender.senderEmails
            : (sender.fromEmail ? [sender.fromEmail] : []);
        if (select.tagName === 'SELECT') {
            select.innerHTML = '';
            if (!list.length) {
                const opt = document.createElement('option');
                opt.value = '';
                opt.textContent = 'Configure a sending email in Settings';
                select.appendChild(opt);
            } else {
                list.forEach((addr, idx) => {
                    const opt = document.createElement('option');
                    opt.value = addr;
                    opt.textContent = idx === 0 && list.length > 1 ? `${addr} (Primary)` : addr;
                    select.appendChild(opt);
                });
                select.value = list.includes(previous) ? previous : list[0];
            }
            if (typeof enhanceSelect === 'function') enhanceSelect(select);
        } else {
            select.value = sender.fromEmail || '';
        }
    }

    loadCampaignFields() {
        const saved = loadCampaignConfig();
        const sender = studioSender();
        this.DOM.fromName.value = this.officialSenderName();
        this.populateFromEmails(sender);
        this.DOM.senderEmail.value = sender.replyTo;
        this.paintSenderHint();
        this.DOM.repliesEnabled.checked = saved.repliesEnabled !== false;
        if (saved.sendMode === 'batch' && this.DOM.sendModeBatch) {
            this.DOM.sendModeBatch.checked = true;
        } else if (this.DOM.sendModeImmediate) {
            this.DOM.sendModeImmediate.checked = true;
        }
        if (this.DOM.batchSize) {
            const size = Number(saved.batchSize);
            this.DOM.batchSize.value = Number.isFinite(size) && size >= 1
                ? String(Math.min(1000, Math.floor(size)))
                : String(DEFAULT_BATCH_SIZE);
        }
        if (this.DOM.batchInterval) {
            const minutes = Number(saved.batchIntervalMinutes);
            this.DOM.batchInterval.value = Number.isFinite(minutes) && minutes >= 1
                ? String(Math.min(120, Math.floor(minutes)))
                : String(DEFAULT_BATCH_INTERVAL_MINUTES);
        }
        this.syncReplyToField();
        this.syncSendMode();
    }

    persistCampaignFields() {
        saveCampaignConfig({
            repliesEnabled: this.DOM.repliesEnabled.checked,
            sendMode: this.batchModeEnabled() ? 'batch' : 'immediate',
            batchSize: this.readBatchSize(),
            batchIntervalMinutes: this.readBatchIntervalMinutes()
        });
    }

    repliesAreEnabled() {
        return this.DOM.repliesEnabled.checked;
    }

    syncReplyToField() {
        const enabled = this.repliesAreEnabled();
        this.DOM.replyToSection.classList.toggle('hidden', !enabled);
        this.DOM.senderEmail.required = enabled;
        this.DOM.senderEmail.disabled = !enabled;
    }

    campaignSender(fromName, fromEmail, senderEmail) {
        return resolveCampaignSender({
            repliesEnabled: this.repliesAreEnabled(),
            fromName,
            fromEmail,
            replyTo: senderEmail
        });
    }

    populateSelects() {
        const eventValue = this.DOM.eventSelect.value;
        const templateValue = this.DOM.templateSelect.value;

        this.DOM.eventSelect.innerHTML = '<option value="">One-off list (not saved to an event)</option>';
        loadEvents().forEach((event) => {
            const option = document.createElement('option');
            option.value = event.id;
            option.textContent = `${event.name} (${(event.emails || []).length})`;
            this.DOM.eventSelect.appendChild(option);
        });

        this.DOM.templateSelect.innerHTML = '<option value="">Write a new message</option>';
        loadTemplates().forEach((template) => {
            const option = document.createElement('option');
            option.value = template.id;
            option.textContent = template.name;
            this.DOM.templateSelect.appendChild(option);
        });

        if ([...this.DOM.eventSelect.options].some((opt) => opt.value === eventValue)) {
            this.DOM.eventSelect.value = eventValue;
        }
        if ([...this.DOM.templateSelect.options].some((opt) => opt.value === templateValue)) {
            this.DOM.templateSelect.value = templateValue;
        }
        enhanceSelect(this.DOM.eventSelect);
        enhanceSelect(this.DOM.templateSelect);
    }

    applyQueryParams() {
        const params = new URLSearchParams(window.location.search);
        const eventId = params.get('event');
        const templateId = params.get('template');

        if (eventId && getEvent(eventId)) {
            this.DOM.eventSelect.value = eventId;
            this.loadSelectedEvent();
        }
        if (templateId && getTemplate(templateId)) {
            this.DOM.templateSelect.value = templateId;
            this.applySelectedTemplate();
        }
        try {
            const raw = sessionStorage.getItem('tha_compose_recipients');
            if (raw) {
                sessionStorage.removeItem('tha_compose_recipients');
                const parsed = JSON.parse(raw);
                if (parsed && Array.isArray(parsed.people) && parsed.people.length) {
                    this.DOM.recipients.value = formatPeopleList(parsed.people);
                    this.updateRecipientCount();
                    if (typeof showToast === 'function') {
                        showToast(`Loaded ${parsed.people.length.toLocaleString()} recipient${parsed.people.length === 1 ? '' : 's'}${parsed.label ? ` (${parsed.label})` : ''}.`, 'success');
                    }
                }
            }
        } catch { /* ignore */ }
        this.initDirectoryPicker();
    }

    initDirectoryPicker() {
        const picker = document.getElementById('composeDirPicker');
        if (!picker || picker.dataset.bound === '1') return;
        picker.dataset.bound = '1';
        this._dirContacts = [];
        this._dirSelected = new Set();

        const isEmployee = (c) => String(c.tags || '').split(',').some((t) => t.trim().toLowerCase() === 'dir:internal');
        const activeList = (mode) => this._dirContacts.filter((c) => {
            if (!c || !c.email || c.suppressed || c.lifecycle === 'inactive') return false;
            if (mode === 'employees') return isEmployee(c);
            if (mode === 'clients') return !isEmployee(c);
            return true;
        });

        const paintCounts = () => {
            const emp = activeList('employees').length;
            const cli = activeList('clients').length;
            const all = activeList('all').length;
            const eEl = document.getElementById('pickCountEmp');
            const cEl = document.getElementById('pickCountCli');
            const aEl = document.getElementById('pickCountAll');
            if (eEl) eEl.textContent = String(emp);
            if (cEl) cEl.textContent = String(cli);
            if (aEl) aEl.textContent = String(all);
        };

        const renderChecklist = () => {
            const listEl = document.getElementById('composeDirList');
            const selCount = document.getElementById('composeDirSelCount');
            if (!listEl) return;
            const mode = (document.getElementById('composeDirFilter') && document.getElementById('composeDirFilter').value) || 'all';
            const q = ((document.getElementById('composeDirSearch') && document.getElementById('composeDirSearch').value) || '').trim().toLowerCase();
            const items = activeList(mode).filter((c) => {
                if (!q) return true;
                return `${c.name || ''} ${c.email || ''} ${c.department || ''} ${c.tags || ''} ${(c.custom && c.custom.company) || ''}`.toLowerCase().includes(q);
            });
            listEl.innerHTML = '';
            if (!items.length) {
                listEl.innerHTML = '<div style="padding:0.9rem;color:#64748b;font-size:0.84rem;">No matching active people found. Import employees or clients on the People page first.</div>';
            } else {
                items.slice(0, 250).forEach((c) => {
                    const row = document.createElement('label');
                    row.className = 'sp-dir-check-row';
                    const cb = document.createElement('input');
                    cb.type = 'checkbox';
                    const em = String(c.email).toLowerCase();
                    cb.checked = this._dirSelected.has(em);
                    cb.addEventListener('change', () => {
                        if (cb.checked) this._dirSelected.add(em);
                        else this._dirSelected.delete(em);
                        if (selCount) selCount.textContent = `${this._dirSelected.size} selected`;
                    });
                    const emp = isEmployee(c);
                    const info = document.createElement('div');
                    info.style.display = 'flex';
                    info.style.flexDirection = 'column';
                    const st = document.createElement('strong');
                    st.textContent = c.name || c.email;
                    const sp = document.createElement('span');
                    sp.textContent = [c.email, c.department || (c.custom && c.custom.company) || ''].filter(Boolean).join(' · ');
                    info.append(st, sp);
                    const tag = document.createElement('span');
                    tag.className = `sp-dir-check-tag ${emp ? 'is-emp' : 'is-cli'}`;
                    tag.textContent = emp ? 'Employee' : 'Client';
                    row.append(cb, info, tag);
                    listEl.appendChild(row);
                });
            }
            if (selCount) selCount.textContent = `${this._dirSelected.size} selected`;
        };

        const loadContacts = async () => {
            if (typeof studioFetchView !== 'function') return;
            try {
                const payload = await studioFetchView('contacts');
                this._dirContacts = (payload && payload.contacts) || [];
                paintCounts();
                renderChecklist();
            } catch { /* ignore */ }
        };

        picker.querySelectorAll('[data-dir-pick]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const mode = btn.dataset.dirPick;
                const list = activeList(mode);
                if (!list.length) {
                    showToast(`No active ${mode === 'all' ? 'contacts' : mode} yet. Import them under People first.`, 'info');
                    return;
                }
                picker.querySelectorAll('[data-dir-pick]').forEach((b) => b.classList.toggle('is-on', b === btn));
                this.DOM.recipients.value = formatPeopleList(list.map((c) => ({ name: c.name || '', email: c.email })));
                this.updateRecipientCount();
                showToast(`Loaded ${list.length.toLocaleString()} ${mode === 'all' ? 'people' : mode} into Recipients.`, 'success');
            });
        });

        const toggleBtn = document.getElementById('composeToggleChecklist');
        const box = document.getElementById('composeDirChecklist');
        if (toggleBtn && box) {
            toggleBtn.addEventListener('click', () => {
                box.hidden = !box.hidden;
                toggleBtn.classList.toggle('is-on', !box.hidden);
                if (!box.hidden) renderChecklist();
            });
        }
        const searchIn = document.getElementById('composeDirSearch');
        const filterSel = document.getElementById('composeDirFilter');
        if (searchIn) searchIn.addEventListener('input', renderChecklist);
        if (filterSel) filterSel.addEventListener('change', renderChecklist);
        const checkAll = document.getElementById('composeDirCheckAll');
        if (checkAll) {
            checkAll.addEventListener('click', () => {
                const mode = (filterSel && filterSel.value) || 'all';
                const q = ((searchIn && searchIn.value) || '').trim().toLowerCase();
                activeList(mode).filter((c) => !q || `${c.name || ''} ${c.email || ''} ${c.department || ''}`.toLowerCase().includes(q))
                    .forEach((c) => this._dirSelected.add(String(c.email).toLowerCase()));
                renderChecklist();
            });
        }
        const clearAll = document.getElementById('composeDirClearAll');
        if (clearAll) {
            clearAll.addEventListener('click', () => {
                this._dirSelected.clear();
                renderChecklist();
            });
        }
        const applyBtn = document.getElementById('composeDirApply');
        if (applyBtn) {
            applyBtn.addEventListener('click', () => {
                const picked = this._dirContacts.filter((c) => c.email && this._dirSelected.has(String(c.email).toLowerCase()));
                if (!picked.length) {
                    showToast('Select at least one person first.', 'error');
                    return;
                }
                this.DOM.recipients.value = formatPeopleList(picked.map((c) => ({ name: c.name || '', email: c.email })));
                this.updateRecipientCount();
                box.hidden = true;
                if (toggleBtn) toggleBtn.classList.remove('is-on');
                showToast(`Loaded ${picked.length.toLocaleString()} selected ${picked.length === 1 ? 'person' : 'people'} into Recipients.`, 'success');
            });
        }
        loadContacts();
    }

    selectedEvent() {
        return getEvent(this.DOM.eventSelect.value);
    }

    selectedTemplate() {
        return getTemplate(this.DOM.templateSelect.value);
    }

    templateVars() {
        const event = this.selectedEvent();
        return { event_name: event ? event.name : '' };
    }

    loadSelectedEvent() {
        const event = this.selectedEvent();
        if (!event) return;
        this.DOM.recipients.value = formatPeopleList(event.people || event.emails || []);
        this.updateRecipientCount();
        this.reapplyTemplateVars();
    }

    reapplyTemplateVars() {
        const template = this.selectedTemplate();
        if (!template) return;
        this.DOM.subject.value = applyTemplateVars(template.subject, this.templateVars());
        this.DOM.message.value = applyTemplateVars(template.message, this.templateVars());
    }

    applySelectedTemplate() {
        const template = this.selectedTemplate();
        if (!template) {
            showToast('Choose a template first.', 'error');
            return;
        }
        this.DOM.subject.value = applyTemplateVars(template.subject, this.templateVars());
        this.DOM.message.value = applyTemplateVars(template.message, this.templateVars());
        const logo = resolveLogo(template);
        if (this.DOM.campaignLogoPreviewWrap) {
            if (logo) {
                this.DOM.campaignLogoPreview.src = logo;
                this.DOM.campaignLogoPreviewWrap.classList.remove('hidden');
            } else {
                this.DOM.campaignLogoPreviewWrap.classList.add('hidden');
            }
        }
        showToast(`Applied “${template.name}”.`, 'success');
        this.refreshDesk();
    }

    savePeopleToEvent() {
        const event = this.selectedEvent();
        if (!event) {
            showToast('Select an event first, or create one on the Events page.', 'error');
            return;
        }
        const people = parseRecipients(this.DOM.recipients.value);
        upsertEvent({
            id: event.id,
            name: event.name,
            description: event.description || '',
            people,
            emails: people.map((person) => person.email)
        });
        this.populateSelects();
        this.DOM.eventSelect.value = event.id;
        showToast(`Saved ${people.length} people to “${event.name}”.`, 'success');
    }

    saveCurrentAsTemplate(updateExisting) {
        const subject = this.DOM.subject.value.trim();
        const message = this.DOM.message.value.trim();
        if (!subject || !message) {
            showToast('Subject and message are required to save a template.', 'error');
            return;
        }

        if (updateExisting) {
            const current = this.selectedTemplate();
            if (!current) {
                showToast('Select a template to update, or save as a new template.', 'error');
                return;
            }
            const saved = upsertTemplate({
                id: current.id,
                name: current.name,
                subject,
                message
            });
            this.populateSelects();
            this.DOM.templateSelect.value = saved.id;
            showToast(`Updated “${saved.name}”.`, 'success');
            return;
        }

        const name = window.prompt('Name this template:');
        if (!name || !name.trim()) return;
        const saved = upsertTemplate({ name: name.trim(), subject, message });
        this.populateSelects();
        this.DOM.templateSelect.value = saved.id;
        showToast(`Saved “${saved.name}”.`, 'success');
    }

    downloadCurrentTemplate() {
        const current = this.selectedTemplate();
        const payload = current || {
            name: this.DOM.subject.value.trim() || 'campaign-message',
            subject: this.DOM.subject.value.trim(),
            message: this.DOM.message.value.trim()
        };
        if (!payload.subject || !payload.message) {
            showToast('Add a subject and message before downloading.', 'error');
            return;
        }
        downloadTemplate(payload);
        showToast('Template downloaded.', 'success');
    }

    readSendFields() {
        const official = this.officialSenderName();
        if (official && this.DOM.fromName.value.trim() !== official) {
            this.DOM.fromName.value = official;
        }
        return {
            fromName: official || this.DOM.fromName.value.trim(),
            fromEmail: this.DOM.fromEmail.value.trim(),
            senderEmail: this.DOM.senderEmail.value.trim(),
            repliesEnabled: this.repliesAreEnabled()
        };
    }

    async updateConfigStatus() {
        const status = typeof refreshMailerStatus === 'function'
            ? await refreshMailerStatus()
            : { ready: false };
        if (this.DOM.configStatus) {
            this.DOM.configStatus.textContent = status.ready ? 'Configured' : 'Not configured';
            this.DOM.configStatus.classList.toggle('ok', Boolean(status.ready));
        }
        return Boolean(status.ready);
    }

    bindEvents() {
        this.DOM.form.addEventListener('submit', (e) => this.handleSubmit(e));
        this.DOM.clearBtn.addEventListener('click', () => this.clearForm());
        this.DOM.eventSelect.addEventListener('change', () => this.loadSelectedEvent());
        if (this.DOM.departmentSelect) {
            this.DOM.departmentSelect.addEventListener('change', () => this.loadSelectedDepartment());
        }
        this.DOM.templateSelect.addEventListener('change', () => {
            if (this.DOM.templateSelect.value) this.applySelectedTemplate();
        });
        this.DOM.applyTemplateBtn.addEventListener('click', () => this.applySelectedTemplate());
        this.DOM.saveTemplateBtn.addEventListener('click', () => this.saveCurrentAsTemplate(false));
        this.DOM.updateTemplateBtn.addEventListener('click', () => this.saveCurrentAsTemplate(true));
        this.DOM.downloadTemplateBtn.addEventListener('click', () => this.downloadCurrentTemplate());
        this.DOM.savePeopleBtn.addEventListener('click', () => this.savePeopleToEvent());

        this.DOM.browseBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.DOM.fileInput.click();
        });

        this.DOM.dropzone.addEventListener('click', (e) => {
            if (e.target.closest('#browseBtn')) return;
            this.DOM.fileInput.click();
        });

        this.DOM.fileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                this.processFile(e.target.files[0]);
                e.target.value = '';
            }
        });

        this.DOM.dropzone.addEventListener('dragover', (e) => this.handleDragOver(e));
        this.DOM.dropzone.addEventListener('dragleave', () => this.DOM.dropzone.classList.remove('dragover'));
        this.DOM.dropzone.addEventListener('drop', (e) => this.handleDrop(e));
        this.DOM.recipients.addEventListener('input', () => this.updateRecipientCount());
        [this.DOM.subject, this.DOM.message, this.DOM.fromName, this.DOM.subjectB, this.DOM.reminderMessage].forEach((node) => {
            if (!node) return;
            node.addEventListener('input', () => this.refreshDesk());
        });
        if (this.DOM.holdEnabled) {
            this.DOM.holdEnabled.addEventListener('change', () => {
                if (this.DOM.holdSettings) {
                    this.DOM.holdSettings.classList.toggle('hidden', !this.DOM.holdEnabled.checked);
                }
                this.refreshDesk();
            });
        }
        if (this.DOM.holdUntil) {
            this.DOM.holdUntil.addEventListener('input', () => this.refreshDesk());
        }
        if (this.DOM.sendTestBtn) {
            this.DOM.sendTestBtn.addEventListener('click', () => this.sendTest());
        }
        this.bindDeskFrame();
        this.bindAttachmentEvents();
        this.DOM.senderEmail.addEventListener('change', () => this.persistCampaignFields());
        this.DOM.fromEmail.addEventListener('change', () => {
            const nextFrom = this.DOM.fromEmail.value.trim();
            const prevFrom = this.DOM.fromEmail.dataset.prevFrom || '';
            const curReply = this.DOM.senderEmail.value.trim();
            if (nextFrom && (!curReply || curReply.toLowerCase() === prevFrom.toLowerCase())) {
                this.DOM.senderEmail.value = nextFrom;
            }
            this.DOM.fromEmail.dataset.prevFrom = nextFrom;
            this.persistCampaignFields();
        });
        this.DOM.fromEmail.dataset.prevFrom = this.DOM.fromEmail.value.trim();
        this.DOM.fromName.addEventListener('change', () => this.persistCampaignFields());
        this.DOM.repliesEnabled.addEventListener('change', () => {
            this.syncReplyToField();
            this.persistCampaignFields();
            this.refreshDesk();
        });
        [this.DOM.sendModeImmediate, this.DOM.sendModeBatch].forEach((input) => {
            if (!input) return;
            input.addEventListener('change', () => {
                this.syncSendMode();
                this.persistCampaignFields();
            });
        });
        if (this.DOM.batchSize) {
            this.DOM.batchSize.addEventListener('input', () => this.updateBatchPreview());
            this.DOM.batchSize.addEventListener('change', () => {
                this.fillBatchDefaults();
                this.persistCampaignFields();
                this.updateBatchPreview();
            });
            this.DOM.batchSize.addEventListener('blur', () => this.fillBatchDefaults());
        }
        if (this.DOM.batchInterval) {
            this.DOM.batchInterval.addEventListener('input', () => this.updateBatchPreview({ regroup: false }));
            this.DOM.batchInterval.addEventListener('change', () => {
                this.fillBatchDefaults();
                this.persistCampaignFields();
                this.updateBatchPreview({ regroup: false });
            });
            this.DOM.batchInterval.addEventListener('blur', () => this.fillBatchDefaults());
        }
        if (this.DOM.pauseBatchBtn) {
            this.DOM.pauseBatchBtn.addEventListener('click', () => this.toggleBatchPause());
        }
        if (this.DOM.stopBatchBtn) {
            this.DOM.stopBatchBtn.addEventListener('click', () => {
                this.batchCancelled = true;
                this.batchPaused = false;
                this.DOM.progressStatus.textContent = 'Stopping after the messages already in flight…';
            });
        }
        if (this.DOM.applySegmentBtn) {
            this.DOM.applySegmentBtn.addEventListener('click', () => this.applySegment());
        }
        const syncReminderUi = () => {
            this.syncReminderHiddenHours();
            if (this.DOM.reminderDelayUnit && this.DOM.reminderDelayValue) {
                const unit = this.DOM.reminderDelayUnit.value;
                this.DOM.reminderDelayValue.max = unit === 'minutes' ? '20160' : '336';
                this.DOM.reminderDelayValue.min = '1';
            }
        };
        if (this.DOM.reminderDelayValue) {
            this.DOM.reminderDelayValue.addEventListener('input', syncReminderUi);
            this.DOM.reminderDelayValue.addEventListener('change', syncReminderUi);
        }
        if (this.DOM.reminderDelayUnit) {
            this.DOM.reminderDelayUnit.addEventListener('change', syncReminderUi);
        }
        if (this.DOM.reminderEnabled) {
            this.DOM.reminderEnabled.addEventListener('change', () => {
                if (this.DOM.reminderSettings) {
                    this.DOM.reminderSettings.classList.toggle('hidden', !this.DOM.reminderEnabled.checked);
                }
                syncReminderUi();
                this.refreshDesk();
            });
        }
        if (this.DOM.flyerBrowseBtn && this.DOM.flyerInput) {
            this.DOM.flyerBrowseBtn.addEventListener('click', (event) => {
                event.preventDefault();
                event.stopPropagation();
                this.DOM.flyerInput.click();
            });
            this.DOM.flyerInput.addEventListener('change', () => {
                const file = this.DOM.flyerInput.files && this.DOM.flyerInput.files[0];
                if (file) this.addFlyer(file);
                this.DOM.flyerInput.value = '';
            });
        }
        window.addEventListener('beforeunload', (event) => {
            if (!this.sending) return;
            event.preventDefault();
            event.returnValue = '';
        });
    }

    updateRecipientCount() {
        const people = parseRecipients(this.DOM.recipients.value);
        const named = people.filter((person) => person.name).length;
        const audit = this.auditList();
        const notes = [];
        if (audit.duplicates) notes.push(`${audit.duplicates} duplicate${audit.duplicates === 1 ? '' : 's'} folded`);
        if (audit.invalid) notes.push(`${audit.invalid} skipped`);
        const base = named
            ? `${people.length} recipient${people.length !== 1 ? 's' : ''} (${named} named)`
            : `${people.length} valid email${people.length !== 1 ? 's' : ''}`;
        this.DOM.recipientCount.textContent = notes.length ? `${base} · ${notes.join(' · ')}` : base;
        this.fillBatchDefaults();
        this.updateBatchPreview();
        this.refreshDesk();
    }

    auditList() {
        const lines = String(this.DOM.recipients.value || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
        const emails = [];
        let invalid = 0;
        lines.forEach((line) => {
            const found = typeof parseRecipientLine === 'function' ? parseRecipientLine(line) : [];
            if (!found.length) {
                invalid += 1;
                return;
            }
            found.forEach((person) => emails.push(String(person.email || '').toLowerCase()));
        });
        return {
            valid: new Set(emails).size,
            invalid,
            duplicates: Math.max(0, emails.length - new Set(emails).size)
        };
    }

    holdActive() {
        return Boolean(this.DOM.holdEnabled && this.DOM.holdEnabled.checked);
    }

    signedInEmail() {
        const workspace = typeof readStudioWorkspace === 'function' ? readStudioWorkspace() : null;
        const fromUser = workspace && workspace.user && workspace.user.email;
        if (fromUser) return String(fromUser).trim();
        try {
            const scope = typeof studioActiveScope === 'function' ? studioActiveScope() : 'workspace';
            const keys = typeof studioAuthKeys === 'function' ? studioAuthKeys(scope) : null;
            const session = keys && typeof readAuthBlob === 'function' ? readAuthBlob(keys.session) : null;
            return session && session.email ? String(session.email).trim() : '';
        } catch {
            return '';
        }
    }

    bindDeskFrame() {
        const letter = document.getElementById('deskLetter');
        const phone = document.getElementById('deskPhone');
        const frame = document.getElementById('inboxFrame');
        if (!letter || !phone || !frame) return;
        const select = (mode) => {
            frame.classList.toggle('is-phone', mode === 'phone');
            letter.classList.toggle('is-on', mode === 'letter');
            phone.classList.toggle('is-on', mode === 'phone');
            letter.setAttribute('aria-selected', mode === 'letter' ? 'true' : 'false');
            phone.setAttribute('aria-selected', mode === 'phone' ? 'true' : 'false');
        };
        letter.addEventListener('click', () => select('letter'));
        phone.addEventListener('click', () => select('phone'));
    }

    refreshDesk() {
        const frame = document.getElementById('inboxFrame');
        if (!frame || !this.DOM.subject || !this.DOM.message) return;
        const people = parseRecipients(this.DOM.recipients.value);
        const sample = people[0] || { name: 'Amina Diallo', email: 'amina@example.org' };
        const vars = this.templateVars();
        const replies = this.repliesAreEnabled();
        const composed = applyNoReplyInboxCues(
            replies,
            applyTemplateVars(this.DOM.subject.value.trim(), vars),
            applyTemplateVars(this.DOM.message.value.trim(), vars)
        );
        const personal = personalizeCampaignCopy(composed.subject, composed.message, sample);
        const from = document.getElementById('deskFrom');
        const subjectEl = document.getElementById('deskSubject');
        const alt = document.getElementById('deskAlt');
        const body = document.getElementById('deskBody');
        const sampleNote = document.getElementById('deskSample');
        if (from) from.textContent = this.DOM.fromName.value.trim() || 'Sender';
        if (subjectEl) subjectEl.textContent = personal.subject || 'Your subject will appear here';
        const subjectB = this.DOM.subjectB ? this.DOM.subjectB.value.trim() : '';
        if (alt) {
            if (subjectB) {
                const next = applyTemplateVars(subjectB, vars);
                const bPersonal = personalizeCampaignCopy(next, composed.message, sample);
                alt.textContent = `Half the list sees: ${bPersonal.subject}`;
                alt.classList.remove('hidden');
            } else {
                alt.textContent = '';
                alt.classList.add('hidden');
            }
        }
        if (body) {
            body.textContent = '';
            const text = personal.message || 'The letter shows up here as you write.';
            text.split('\n').forEach((line, index) => {
                if (index) body.appendChild(document.createElement('br'));
                body.appendChild(document.createTextNode(line));
            });
            const flyer = this.flyers && this.flyers[0];
            if (flyer && flyer.preview) {
                const img = document.createElement('img');
                img.className = 'desk-flyer';
                img.alt = flyer.name || 'Flyer';
                img.src = flyer.preview;
                body.appendChild(img);
            }
        }
        if (sampleNote) {
            sampleNote.textContent = people.length
                ? `Preview uses ${sample.name || sample.email}, the first person on the list.`
                : 'Add recipients to preview a real name. This sample is Amina Diallo.';
        }
        this.renderSparks();
        this.renderPreflight(people, personal.subject);
    }

    renderSparks() {
        const box = document.getElementById('subjectSparks');
        if (!box || !this.DOM.subject) return;
        const subject = this.DOM.subject.value.trim();
        box.textContent = '';
        if (subject.length < 4) return;
        const ideas = [
            { label: 'Ask it', value: /\?$/.test(subject) ? subject : `${subject.replace(/[.!]+$/, '')}?` },
            { label: 'Name them', value: `{{to_name}}, ${subject.charAt(0).toLowerCase()}${subject.slice(1)}` },
            { label: 'Shorten', value: subject.length > 46 ? subject.slice(0, 46).replace(/\s+\S*$/, '') : '' }
        ];
        ideas.forEach((idea) => {
            if (!idea.value || idea.value === subject) return;
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'btn-secondary btn-small';
            button.textContent = idea.label;
            button.addEventListener('click', () => {
                if (!this.DOM.subjectB) return;
                this.DOM.subjectB.value = idea.value;
                this.refreshDesk();
            });
            box.appendChild(button);
        });
    }

    renderPreflight(people, subject) {
        const list = document.getElementById('preflight');
        if (!list) return;
        const audit = this.auditList();
        const items = [];
        if (!people.length) items.push(['warn', 'No valid recipients yet.']);
        else items.push(['ok', `${people.length} ${people.length === 1 ? 'person' : 'people'} will get this letter.`]);
        if (audit.duplicates) items.push(['warn', `${audit.duplicates} duplicate ${audit.duplicates === 1 ? 'address was' : 'addresses were'} folded into one.`]);
        if (audit.invalid) items.push(['warn', `${audit.invalid} ${audit.invalid === 1 ? 'line is' : 'lines are'} not an email and will be skipped.`]);
        if (!subject) items.push(['bad', 'The subject is still empty.']);
        else if (subject.length > 78) items.push(['warn', 'This subject is long enough to be cut off on a phone.']);
        else if (subject === subject.toUpperCase() && /[A-Z]/.test(subject)) items.push(['warn', 'All-caps subjects are easier for filters to treat as noise.']);
        else items.push(['ok', `${subject.length} characters in the subject.`]);
        const copy = `${subject} ${this.DOM.message.value || ''}`;
        if (/!{2,}/.test(copy) || /\b(act now|free money|click here|guaranteed|winner)\b/i.test(copy)) {
            items.push(['warn', 'A few phrases read like bulk noise. A plainer line usually lands better.']);
        }
        const known = new Set(['event_name', 'to_name', 'recipient_name', 'name']);
        const unknown = [];
        const raw = `${this.DOM.subject.value}\n${this.DOM.subjectB ? this.DOM.subjectB.value : ''}\n${this.DOM.message.value}`;
        raw.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (match, key) => {
            if (!known.has(key) && !unknown.includes(key)) unknown.push(key);
            return match;
        });
        if (unknown.length) items.push(['warn', `These tags stay as written: ${unknown.map((key) => `{{${key}}}`).join(', ')}.`]);
        if (this.DOM.reminderEnabled && this.DOM.reminderEnabled.checked) {
            const note = this.DOM.reminderMessage ? this.DOM.reminderMessage.value.trim() : '';
            if (!note) items.push(['warn', 'The reminder is on, but the follow-up message is empty.']);
            else items.push(['ok', `A reminder goes out after ${this.reminderMinutes()} minutes if they stay quiet.`]);
        }
        if (this.holdActive()) {
            const when = this.DOM.holdUntil && this.DOM.holdUntil.value ? new Date(this.DOM.holdUntil.value) : null;
            if (!when || Number.isNaN(when.getTime())) items.push(['bad', 'Choose a date and time for the hold.']);
            else if (when.getTime() <= Date.now()) items.push(['warn', 'That hold time has already passed, so launch starts immediately.']);
            else items.push(['ok', `Held until ${when.toLocaleString()}. Keep this tab open.`]);
        }
        if (this.DOM.subjectB && this.DOM.subjectB.value.trim()) {
            items.push(['ok', 'Two subjects. Even rows get the first line, odd rows the second.']);
        }
        list.textContent = '';
        items.forEach(([tone, text]) => {
            const item = document.createElement('li');
            item.className = `preflight-${tone}`;
            item.textContent = text;
            list.appendChild(item);
        });
    }

    batchModeEnabled() {
        return Boolean(this.DOM.sendModeBatch && this.DOM.sendModeBatch.checked);
    }

    fillBatchDefaults() {
        if (this.sending) return;
        if (this.DOM.batchSize && !String(this.DOM.batchSize.value || '').trim()) {
            this.DOM.batchSize.value = String(DEFAULT_BATCH_SIZE);
        }
        if (this.DOM.batchInterval && !String(this.DOM.batchInterval.value || '').trim()) {
            this.DOM.batchInterval.value = String(DEFAULT_BATCH_INTERVAL_MINUTES);
        }
    }

    readBatchSize() {
        const value = Number(this.DOM.batchSize && this.DOM.batchSize.value);
        if (!Number.isFinite(value) || value < 1) return DEFAULT_BATCH_SIZE;
        return Math.min(1000, Math.floor(value));
    }

    readBatchIntervalMinutes() {
        const value = Number(this.DOM.batchInterval && this.DOM.batchInterval.value);
        if (!Number.isFinite(value) || value < 1) return DEFAULT_BATCH_INTERVAL_MINUTES;
        return Math.min(120, Math.floor(value));
    }

    syncSendMode() {
        const batch = this.batchModeEnabled();
        if (this.DOM.batchSettings) {
            this.DOM.batchSettings.classList.toggle('hidden', !batch);
        }
        if (this.DOM.batchSize) {
            this.DOM.batchSize.required = false;
            this.DOM.batchSize.readOnly = false;
            this.DOM.batchSize.disabled = this.sending;
        }
        if (this.DOM.batchInterval) {
            this.DOM.batchInterval.required = false;
            this.DOM.batchInterval.readOnly = false;
            this.DOM.batchInterval.disabled = this.sending;
        }
        this.fillBatchDefaults();
        this.updateBatchPreview();
    }

    plannedBatches(people = parseRecipients(this.DOM.recipients.value), size = this.readBatchSize()) {
        return chunkList(people, size).map((group, index) => ({
            number: index + 1,
            status: 'pending',
            recipients: group.map((person) => ({
                email: person.email,
                name: person.name || '',
                status: 'pending',
                reason: ''
            }))
        }));
    }

    updateBatchPreview({ regroup = true } = {}) {
        if (!this.DOM.batchPreview) return;

        const people = parseRecipients(this.DOM.recipients.value);
        const emails = people.map((person) => person.email);
        const size = this.readBatchSize();
        const interval = this.readBatchIntervalMinutes();
        const batchCount = emails.length ? Math.ceil(emails.length / size) : 0;
        const waitCount = Math.max(0, batchCount - 1);
        const waitLabel = waitCount
            ? ` About ${waitCount * interval} minute${waitCount * interval !== 1 ? 's' : ''} of waiting between batches.`
            : '';
        const quotaNote = '';

        if (!this.batchModeEnabled()) {
            if (!this.sending) {
                this.campaignBatches = [];
                this.renderBatchList();
            }
            return;
        }

        if (!emails.length) {
            this.DOM.batchPreview.textContent = `Add recipients, then set emails per batch. Addresses are grouped automatically into Batch 1, Batch 2, and so on. After a batch is sent, the next starts in ${interval} minute${interval !== 1 ? 's' : ''}.${quotaNote}`;
            if (this.DOM.batchSizeHint) {
                this.DOM.batchSizeHint.textContent = `This is how many addresses go in each batch. It fills in after you add recipients. Default is ${DEFAULT_BATCH_SIZE}.`;
            }
            if (this.DOM.batchIntervalHint) {
                this.DOM.batchIntervalHint.textContent = `Wait this many minutes after a batch is sent before the next one starts. You can change this anytime before launch.`;
            }
            if (!this.sending) {
                this.campaignBatches = [];
                this.renderBatchList();
            }
            return;
        }

        this.DOM.batchPreview.textContent = `${emails.length} recipient${emails.length !== 1 ? 's' : ''} grouped into ${batchCount} batch${batchCount !== 1 ? 'es' : ''} of up to ${size}.${waitLabel} Keep this tab open until every batch is marked done.${quotaNote}`;

        if (this.DOM.batchSizeHint) {
            const remainder = emails.length % size;
            const lastCount = remainder === 0 ? size : remainder;
            this.DOM.batchSizeHint.textContent = batchCount === 1
                ? `This list fits in 1 batch of ${emails.length} email${emails.length !== 1 ? 's' : ''}. Change the number above to split it further.`
                : `Each full batch has ${size} emails. The last batch has ${lastCount}.`;
        }
        if (this.DOM.batchIntervalHint) {
            this.DOM.batchIntervalHint.textContent = `After a batch is sent, wait ${interval} minute${interval !== 1 ? 's' : ''} before the next batch. You can change this number.`;
        }

        if (!this.sending && regroup) {
            this.campaignBatches = this.plannedBatches(people, size);
            this.renderBatchList();
        }
    }

    formatWait(ms) {
        const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        return `${minutes}:${String(seconds).padStart(2, '0')}`;
    }

    batchesDoneCount() {
        return this.campaignBatches.filter((batch) => batch.status === 'done').length;
    }

    updateOverallProgress(processed, total) {
        const safeTotal = Math.max(1, total);
        const percent = Math.min(100, Math.round((processed / safeTotal) * 100));
        this.DOM.progressFill.style.width = `${percent}%`;
        this.DOM.progressPercent.textContent = `${percent}%`;
        if (this.DOM.progressTrack) {
            this.DOM.progressTrack.setAttribute('aria-valuenow', String(percent));
        }
        if (this.DOM.statBatches) {
            this.DOM.statBatches.textContent = `${this.batchesDoneCount()}/${this.campaignBatches.length || 0}`;
        }
        if (this.DOM.statPending) {
            const pending = this.campaignBatches.reduce((count, batch) => (
                count + (batch.recipients || []).filter((item) => item.status === 'pending' || item.status === 'waiting').length
            ), 0);
            this.DOM.statPending.textContent = String(pending);
        }
    }

    batchStatusLabel(status) {
        if (status === 'sending') return 'Sending';
        if (status === 'waiting') return 'Waiting';
        if (status === 'done') return 'Done';
        if (status === 'stopped') return 'Stopped';
        return 'Pending';
    }

    recipientStatusLabel(status) {
        if (status === 'sent') return 'Sent';
        if (status === 'failed') return 'Failed';
        if (status === 'sending') return 'Sending';
        return 'Pending';
    }

    renderBatchList() {
        if (!this.DOM.batchList) return;
        const hadCards = this.DOM.batchList.querySelectorAll('details.batch-card').length > 0;
        const previouslyOpen = new Set();
        this.DOM.batchList.querySelectorAll('details.batch-card').forEach((card, index) => {
            if (card.open && this.campaignBatches[index]) {
                previouslyOpen.add(this.campaignBatches[index].number);
            }
        });

        this.DOM.batchList.innerHTML = '';
        if (!this.campaignBatches.length) {
            this.DOM.batchList.classList.add('hidden');
            if (this.DOM.batchGroupsHeading) this.DOM.batchGroupsHeading.classList.add('hidden');
            return;
        }

        this.DOM.batchList.classList.remove('hidden');
        if (this.DOM.batchGroupsHeading) this.DOM.batchGroupsHeading.classList.remove('hidden');
        if (this.DOM.batchGroupCount) {
            const count = this.campaignBatches.length;
            this.DOM.batchGroupCount.textContent = `${count} batch${count !== 1 ? 'es' : ''}`;
        }
        this.campaignBatches.forEach((batch) => {
            const card = document.createElement('details');
            card.className = 'batch-card';
            const openFirstPreview = !this.sending && !hadCards && batch.number === 1;
            if (batch.status === 'sending' || batch.status === 'waiting' || previouslyOpen.has(batch.number) || openFirstPreview) {
                card.open = true;
            }

            const summary = document.createElement('summary');
            const title = document.createElement('span');
            const doneInBatch = batch.recipients.filter((item) => item.status === 'sent' || item.status === 'failed').length;
            title.textContent = `Batch ${batch.number}`;
            const meta = document.createElement('span');
            meta.className = 'batch-card-meta';
            meta.textContent = doneInBatch
                ? `${doneInBatch}/${batch.recipients.length} emails`
                : `${batch.recipients.length} email${batch.recipients.length !== 1 ? 's' : ''}`;
            const badge = document.createElement('span');
            badge.className = `batch-status ${batch.status}`;
            badge.textContent = this.batchStatusLabel(batch.status);
            summary.append(title, meta, badge);

            const list = document.createElement('ul');
            list.className = 'batch-emails';
            batch.recipients.forEach((item) => {
                const row = document.createElement('li');
                row.className = 'batch-email-row';
                const address = document.createElement('span');
                address.className = 'email';
                address.textContent = item.name ? `${item.name} <${item.email}>` : item.email;
                const status = document.createElement('span');
                status.className = `status-badge ${item.status === 'sent' ? 'sent' : item.status === 'failed' ? 'failed' : 'unknown'}`;
                status.textContent = this.recipientStatusLabel(item.status);
                row.append(address, status);
                if (item.reason) {
                    const reason = document.createElement('span');
                    reason.className = 'recipient-reason';
                    reason.textContent = item.reason;
                    row.append(reason);
                }
                list.appendChild(row);
            });

            card.append(summary, list);
            this.DOM.batchList.appendChild(card);
        });
    }

    toggleBatchPause() {
        if (!this.sending || !this.batchModeEnabled()) return;
        this.batchPaused = !this.batchPaused;
        if (this.DOM.pauseBatchBtn) {
            this.DOM.pauseBatchBtn.textContent = this.batchPaused ? 'Resume' : 'Pause';
        }
        this.DOM.progressStatus.textContent = this.batchPaused
            ? 'Paused. Resume to continue remaining batches.'
            : 'Resuming…';
    }

    async waitWhilePaused() {
        while (this.batchPaused && !this.batchCancelled) {
            this.DOM.progressStatus.textContent = 'Paused. Resume to continue remaining batches.';
            await this.sleep(250);
        }
    }

    async waitBetweenBatches(ms, nextBatchNumber) {
        const end = Date.now() + ms;
        while (Date.now() < end) {
            if (this.batchCancelled) return;
            await this.waitWhilePaused();
            if (this.batchCancelled) return;
            const left = end - Date.now();
            if (left <= 0) break;
            this.DOM.progressStatus.textContent = `Batch done. Next batch (${nextBatchNumber}) in ${this.formatWait(left)}. Keep this tab open.`;
            await this.sleep(Math.min(250, left));
        }
    }

    sleep(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }

    async waitUntilHold() {
        if (!this.holdActive() || !this.DOM.holdUntil || !this.DOM.holdUntil.value) return;
        const target = new Date(this.DOM.holdUntil.value).getTime();
        if (!Number.isFinite(target) || target <= Date.now()) return;
        while (Date.now() < target) {
            if (this.batchCancelled) return;
            await this.waitWhilePaused();
            if (this.batchCancelled) return;
            const left = target - Date.now();
            this.DOM.progressStatus.textContent = `Holding the launch. Starts in ${this.formatWait(left)}. Keep this tab open.`;
            await this.sleep(Math.min(500, Math.max(200, left)));
        }
    }

    async sendTest() {
        if (this.sending || this.testing) return;
        const { fromName, fromEmail, senderEmail, repliesEnabled } = this.readSendFields();
        const sender = this.campaignSender(fromName, fromEmail, senderEmail);
        const senderState = studioSender();
        if (!fromName || !senderState.ready || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEmail)) {
            showToast(senderState.problem || 'Sending is not set up yet. Open Settings to choose how your mail is sent.', 'error');
            return;
        }
        const to = this.signedInEmail() || (repliesEnabled ? String(senderEmail || '').trim() : '');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
            showToast('Sign in, or set a Reply-To address, so the test has somewhere to go.', 'error');
            return;
        }
        const people = parseRecipients(this.DOM.recipients.value);
        const sample = people[0] || { name: '', email: to };
        const vars = this.templateVars();
        const composed = applyNoReplyInboxCues(
            repliesEnabled,
            applyTemplateVars(this.DOM.subject.value.trim(), vars),
            applyTemplateVars(this.DOM.message.value.trim(), vars)
        );
        if (!composed.subject || !composed.message) {
            showToast('Write a subject and a message before sending a test.', 'error');
            return;
        }
        const personal = personalizeCampaignCopy(composed.subject, composed.message, sample);
        const button = this.DOM.sendTestBtn;
        this.testing = true;
        if (button) button.disabled = true;
        try {
            const logoUrl = await resolveSendableLogo(this.selectedTemplate());
            await sendCampaignEmail(to, {
                action: 'test',
                parallel: true,
                from_name: sender.from_name,
                from_email: sender.from_email,
                reply_to: sender.reply_to,
                no_reply: sender.no_reply,
                subject: `Test: ${personal.subject}`,
                message: personal.message,
                to_name: sample.name || to,
                logo_url: logoUrl,
                message_html: buildMessageHtml(personal.message, logoUrl),
                open_token: '',
                open_pixel_url: '',
                attachments: [],
                flyers: this.flyers.map((flyer) => ({ id: flyer.id, name: flyer.name }))
            });
            showToast(`Test accepted for ${to}. It uses one send from this month’s allowance.`, 'success');
        } catch (err) {
            showToast(this.mailErrorMessage(err) || 'The test did not send.', 'error');
        } finally {
            this.testing = false;
            if (button) button.disabled = false;
        }
    }

    setLoading(isLoading) {
        this.sending = isLoading;
        const btnText = this.DOM.sendBtn.querySelector('.btn-text');
        const btnLoader = this.DOM.sendBtn.querySelector('.btn-loader');
        this.DOM.sendBtn.disabled = isLoading;
        btnText.classList.toggle('hidden', isLoading);
        btnLoader.classList.toggle('hidden', !isLoading);
        if (this.DOM.batchSize) this.DOM.batchSize.disabled = isLoading;
        if (this.DOM.batchInterval) this.DOM.batchInterval.disabled = isLoading;
        if (this.DOM.sendModeImmediate) this.DOM.sendModeImmediate.disabled = isLoading;
        if (this.DOM.sendModeBatch) this.DOM.sendModeBatch.disabled = isLoading;
        this.DOM.recipients.disabled = isLoading;
    }

    resetProgress() {
        this.batchPaused = false;
        this.batchCancelled = false;
        this.DOM.progressFill.style.width = '0%';
        this.DOM.progressPercent.textContent = '0%';
        this.DOM.progressStatus.textContent = 'Initializing...';
        this.DOM.statSuccess.textContent = '0';
        this.DOM.statFailed.textContent = '0';
        if (this.DOM.statBatches) this.DOM.statBatches.textContent = '0/0';
        if (this.DOM.progressTrack) this.DOM.progressTrack.setAttribute('aria-valuenow', '0');
        this.DOM.failedList.innerHTML = '';
        this.DOM.failedList.classList.add('hidden');
        if (this.DOM.statBatchesWrap) this.DOM.statBatchesWrap.classList.add('hidden');
        if (this.DOM.batchProgressActions) this.DOM.batchProgressActions.classList.add('hidden');
        if (this.DOM.pauseBatchBtn) this.DOM.pauseBatchBtn.textContent = 'Pause';
    }

    clearForm() {
        this.DOM.form.reset();
        this.loadCampaignFields();
        this.populateSelects();
        this.DOM.recipients.value = '';
        this.DOM.subject.value = '';
        this.DOM.message.value = '';
        this.attachments = [];
        this.renderAttachments();
        this.updateRecipientCount();
        this.DOM.progressSection.classList.add('hidden');
        this.resetProgress();
        showToast('Form cleared', 'info');
    }

    handleDragOver(e) {
        e.preventDefault();
        this.DOM.dropzone.classList.add('dragover');
    }

    handleDrop(e) {
        e.preventDefault();
        this.DOM.dropzone.classList.remove('dragover');
        const file = e.dataTransfer.files[0];
        if (file) this.processFile(file);
    }

    async processFile(file) {
        try {
            const result = await extractEmailsFromUpload(file, { nameAndEmailOnly: true });
            const uploadedPeople = (result.people || result.emails.map((email) => ({ name: '', email })))
                .map((person) => ({ name: person.name || '', email: person.email || '' }));
            const people = uniquePeople([
                ...parseRecipients(this.DOM.recipients.value),
                ...uploadedPeople
            ]);
            this.rememberProfiles(people);
            if (typeof captureContacts === 'function') captureContacts(people);
            this.DOM.recipients.value = formatPeopleList(people);
            this.fillBatchDefaults();
            this.updateRecipientCount();
            if (!people.length) {
                showToast(`No email addresses were found in ${file.name}. Use Name and Email columns.`, 'error');
                return;
            }
            const named = people.filter((person) => person.name).length;
            const via = result.columnLabel ? ` from “${result.columnLabel}”` : '';
            showToast(
                `Loaded ${result.emails.length} recipient${result.emails.length !== 1 ? 's' : ''}${via} in ${file.name}${named ? ` (${named} with names)` : ''}.`,
                'success'
            );
        } catch (err) {
            showToast(err && err.message ? err.message : 'Could not read that file.', 'error');
        }
    }

    bindAttachmentEvents() {
        if (!this.DOM.attachmentDropzone || !this.DOM.attachmentInput) return;

        this.DOM.attachmentBrowseBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.DOM.attachmentInput.click();
        });

        this.DOM.attachmentDropzone.addEventListener('click', (e) => {
            if (e.target.closest('#attachmentBrowseBtn')) return;
            this.DOM.attachmentInput.click();
        });

        this.DOM.attachmentInput.addEventListener('change', (e) => {
            this.addAttachments(e.target.files);
            e.target.value = '';
        });

        this.DOM.attachmentDropzone.addEventListener('dragover', (e) => {
            e.preventDefault();
            this.DOM.attachmentDropzone.classList.add('dragover');
        });
        this.DOM.attachmentDropzone.addEventListener('dragleave', () => {
            this.DOM.attachmentDropzone.classList.remove('dragover');
        });
        this.DOM.attachmentDropzone.addEventListener('drop', (e) => {
            e.preventDefault();
            this.DOM.attachmentDropzone.classList.remove('dragover');
            this.addAttachments(e.dataTransfer.files);
        });
    }

    formatFileSize(bytes) {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    }

    addAttachments(fileList) {
        const incoming = [...(fileList || [])];
        if (!incoming.length) return;

        const maxFiles = typeof MAIL_MAX_ATTACHMENTS === 'number' ? MAIL_MAX_ATTACHMENTS : 5;
        const maxBytes = typeof MAIL_ATTACHMENT_MAX_BYTES === 'number'
            ? MAIL_ATTACHMENT_MAX_BYTES
            : 2 * 1024 * 1024;
        let added = 0;

        incoming.forEach((file) => {
            if (this.attachments.length >= maxFiles) return;
            const duplicate = this.attachments.some((item) => (
                item.name === file.name && item.size === file.size && item.lastModified === file.lastModified
            ));
            if (duplicate) return;
            if (file.size > maxBytes) {
                showToast(`${file.name} is larger than 2 MB. Choose a smaller file.`, 'error');
                return;
            }
            this.attachments.push(file);
            added += 1;
        });

        if (incoming.length && this.attachments.length >= maxFiles && added === 0) {
            showToast('You can attach up to 5 files.', 'error');
        } else if (added) {
            showToast(added === 1 ? 'Attachment added.' : `${added} attachments added.`, 'success');
        }
        this.renderAttachments();
    }

    removeAttachment(index) {
        this.attachments.splice(index, 1);
        this.renderAttachments();
    }

    renderAttachments() {
        if (!this.DOM.attachmentList) return;
        this.DOM.attachmentList.innerHTML = '';
        if (!this.attachments.length) {
            const empty = document.createElement('li');
            empty.className = 'field-hint';
            empty.textContent = 'No files attached.';
            this.DOM.attachmentList.appendChild(empty);
            return;
        }

        this.attachments.forEach((file, index) => {
            const item = document.createElement('li');
            item.className = 'attachment-item';
            const name = document.createElement('span');
            name.className = 'attachment-name';
            name.textContent = `${file.name} (${this.formatFileSize(file.size)})`;
            const remove = document.createElement('button');
            remove.type = 'button';
            remove.className = 'btn-secondary btn-small';
            remove.textContent = 'Remove';
            remove.addEventListener('click', () => this.removeAttachment(index));
            item.append(name, remove);
            this.DOM.attachmentList.appendChild(item);
        });
    }

    rememberProfiles(people) {
        (people || []).forEach((person) => {
            if (!person || !person.email) return;
            const prev = this.profileByEmail.get(person.email) || {};
            this.profileByEmail.set(person.email, { ...prev, ...person, email: person.email });
        });
    }

    peopleForSend() {
        return parseRecipients(this.DOM.recipients.value).map((person) => ({
            ...person,
            ...(this.profileByEmail.get(person.email) || {})
        }));
    }

    reminderMinutes() {
        if (!this.DOM.reminderEnabled || !this.DOM.reminderEnabled.checked) return 0;
        const raw = Number(this.DOM.reminderDelayValue && this.DOM.reminderDelayValue.value);
        const amount = Number.isFinite(raw) && raw >= 1 ? Math.floor(raw) : 1;
        const unit = this.DOM.reminderDelayUnit ? this.DOM.reminderDelayUnit.value : 'hours';
        const minutes = unit === 'minutes' ? amount : amount * 60;
        return Math.min(20160, Math.max(1, minutes));
    }

    reminderHours() {
        const minutes = this.reminderMinutes();
        if (!minutes) return 0;
        return Math.max(1, Math.ceil(minutes / 60));
    }

    syncReminderHiddenHours() {
        if (!this.DOM.reminderHours) return;
        this.DOM.reminderHours.value = String(this.reminderHours() || 24);
    }

    async loadDepartments() {
        if (!this.DOM.departmentSelect || typeof studioFetchView !== 'function') return;
        try {
            const payload = await studioFetchView('units');
            const requested = new URLSearchParams(window.location.search).get('department') || '';
            const current = this.DOM.departmentSelect.value || requested;
            const options = ['<option value="">Do not load a department</option>']
                .concat((payload.units || []).map((unit) => {
                    const count = typeof unit.people === 'number' ? ` (${unit.people})` : '';
                    return `<option value="${escapeHtml(unit.name)}">${escapeHtml(unit.name)}${count}</option>`;
                }));
            this.DOM.departmentSelect.innerHTML = options.join('');
            if (current) this.DOM.departmentSelect.value = current;
            if (typeof enhanceSelect === 'function') enhanceSelect(this.DOM.departmentSelect);
            if (requested && this.DOM.departmentSelect.value === requested) this.loadSelectedDepartment();
        } catch {
            /* Departments appear after the next sign-in. */
        }
    }

    async loadSelectedDepartment() {
        const name = this.DOM.departmentSelect ? this.DOM.departmentSelect.value : '';
        if (!name || typeof studioFetchView !== 'function') return;
        try {
            const payload = await studioFetchView('contacts');
            const people = (payload.contacts || []).filter((person) => {
                if (person.suppressed || person.lifecycle === 'inactive') return false;
                return String(person.department || '').toLowerCase() === name.toLowerCase();
            });
            this.rememberProfiles(people);
            this.DOM.recipients.value = formatPeopleList(people);
            this.updateRecipientCount();
            showToast(people.length
                ? `${people.length} people in ${name}.`
                : `Nobody in the directory is tagged ${name} yet.`, people.length ? 'success' : 'info');
        } catch (err) {
            showToast(err.message || 'Could not load that department.', 'error');
        }
    }

    async loadSegments() {
        if (!this.DOM.segmentSelect || typeof studioFetchView !== 'function') return;
        try {
            const payload = await studioFetchView('segments');
            const requested = new URLSearchParams(window.location.search).get('segment') || '';
            const current = this.DOM.segmentSelect.value || requested;
            const options = ['<option value="">All matching people</option>']
                .concat((payload.segments || []).map((segment) => {
                    const count = typeof segment.count === 'number' ? ` (${segment.count})` : '';
                    return `<option value="${escapeHtml(String(segment.id))}">${escapeHtml(segment.name)}${count}</option>`;
                }));
            this.DOM.segmentSelect.innerHTML = options.join('');
            if (current) this.DOM.segmentSelect.value = current;
            if (typeof enhanceSelect === 'function') enhanceSelect(this.DOM.segmentSelect);
            if (requested && this.DOM.segmentSelect.value === requested && !this.segmentDeepLinked) {
                this.segmentDeepLinked = true;
                this.applySegment();
            }
        } catch {
            /* Segments appear after the next sign-in if the API is still waking up. */
        }
    }

    async applySegment() {
        const gender = this.DOM.segmentGender ? this.DOM.segmentGender.value.trim() : '';
        const ethnicity = this.DOM.segmentEthnicity ? this.DOM.segmentEthnicity.value.trim() : '';
        const country = this.DOM.segmentCountry ? this.DOM.segmentCountry.value.trim() : '';
        let people = [];
        try {
            if (this.DOM.segmentSelect && this.DOM.segmentSelect.value && typeof studioFetchView === 'function') {
                const payload = await studioFetchView('segment_people', { id: this.DOM.segmentSelect.value });
                people = payload.people || [];
            } else if (typeof studioFetchView === 'function') {
                const payload = await studioFetchView('contacts');
                people = payload.contacts || [];
            }
        } catch (err) {
            showToast(err.message || 'Could not load people for that segment.', 'error');
            return;
        }
        const filtered = people.filter((person) => {
            if (person.suppressed) return false;
            if (!gender && !ethnicity && !country && !(this.DOM.segmentSelect && this.DOM.segmentSelect.value)) return true;
            const has = (field, value) => String(person[field] || '').toLowerCase().includes(value.toLowerCase());
            if (gender && !has('gender', gender)) return false;
            if (ethnicity && !has('ethnicity', ethnicity)) return false;
            if (country && !has('country', country) && !has('tags', country) && !has('department', country)) return false;
            return true;
        });
        this.rememberProfiles(filtered);
        this.DOM.recipients.value = formatPeopleList(filtered);
        this.updateRecipientCount();
        showToast(filtered.length
            ? `${filtered.length} people match this target audience.`
            : 'No saved people match that segment yet. Import them on People first.', filtered.length ? 'success' : 'info');
    }

    async addFlyer(file) {
        if (!file || !/^image\//.test(file.type)) {
            showToast('Choose a PNG, JPG, GIF, or WebP flyer.', 'error');
            return;
        }
        if (file.size > 1.5 * 1024 * 1024) {
            showToast('Each flyer must be 1.5 MB or smaller.', 'error');
            return;
        }
        if (this.flyers.length >= 4) {
            showToast('A message can carry up to 4 images.', 'info');
            return;
        }
        try {
            const content = await fileToBase64(file);
            const saved = await postMailer({
                action: 'flyer',
                name: file.name,
                type: file.type,
                content
            });
            const flyer = saved.flyer || {};
            const preview = URL.createObjectURL(file);
            this.flyers.push({ id: flyer.id, name: file.name, preview });
            this.renderFlyers();
            showToast('Flyer added to the message body.', 'success');
        } catch (err) {
            showToast(this.mailErrorMessage(err) || 'Could not store that flyer.', 'error');
        }
    }

    renderFlyers() {
        if (!this.DOM.flyerList) return;
        this.DOM.flyerList.innerHTML = '';
        this.flyers.forEach((flyer, index) => {
            const card = document.createElement('figure');
            card.className = 'flyer-card';
            const img = document.createElement('img');
            img.src = flyer.preview;
            img.alt = flyer.name || 'Flyer';
            const caption = document.createElement('figcaption');
            caption.textContent = flyer.name || 'Flyer';
            const remove = document.createElement('button');
            remove.type = 'button';
            remove.className = 'btn-secondary btn-small';
            remove.textContent = 'Remove';
            remove.addEventListener('click', () => {
                this.flyers.splice(index, 1);
                this.renderFlyers();
            });
            card.append(img, caption, remove);
            this.DOM.flyerList.appendChild(card);
        });
        this.refreshDesk();
    }

    mailErrorMessage(err) {
        if (!err) return 'Unknown mail error';
        if (typeof err === 'string') return err;
        if (err.text) return err.text;
        if (err.message) return err.message;
        return JSON.stringify(err);
    }

    async handleSubmit(e) {
        e.preventDefault();
        if (this.sending) return;

        const status = await this.updateConfigStatus();
        if (!status && mailerStatusCache && /smtp login|smtp key|not configured|mail server/i.test(String(mailerStatusCache.error || ''))) {
            showToast(mailerStatusCache.error, 'error');
            return;
        }

        const { fromName, fromEmail, senderEmail, repliesEnabled } = this.readSendFields();
        const sender = this.campaignSender(fromName, fromEmail, senderEmail);
        const people = this.peopleForSend();
        const emails = people.map((person) => person.email);
        const event = this.selectedEvent();
        const vars = this.templateVars();
        const composed = applyNoReplyInboxCues(
            repliesEnabled,
            applyTemplateVars(this.DOM.subject.value.trim(), vars),
            applyTemplateVars(this.DOM.message.value.trim(), vars)
        );
        const subject = composed.subject;
        const message = composed.message;
        let subjectB = this.DOM.subjectB ? this.DOM.subjectB.value.trim() : '';
        if (subjectB) {
            subjectB = applyTemplateVars(subjectB, vars);
        }

        if (!fromName) {
            showToast('Please enter a sender name.', 'error');
            this.DOM.fromName.focus();
            return;
        }

        const senderState = studioSender();
        if (!senderState.ready || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEmail)) {
            showToast(senderState.problem || 'Sending is not set up yet. Open Settings to choose how your mail is sent.', 'error');
            return;
        }

        if (repliesEnabled && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail)) {
            showToast('Please enter a valid Reply-To email.', 'error');
            this.DOM.senderEmail.focus();
            return;
        }

        if (emails.length === 0) {
            showToast('No valid recipient emails found. Please check your list.', 'error');
            return;
        }

        if (!subject || !message) {
            showToast('Subject and message are required.', 'error');
            return;
        }

        this.fillBatchDefaults();
        const batchMode = this.batchModeEnabled();
        const batchSize = this.readBatchSize();
        const batchIntervalMinutes = this.readBatchIntervalMinutes();

        this.persistCampaignFields();
        const logoUrl = await resolveSendableLogo(this.selectedTemplate());
        if (!logoUrl) {
            showToast('No organization logo is saved. Add one on Settings so every email includes it.', 'info');
        }
        if (event) {
            upsertEvent({
                id: event.id,
                name: event.name,
                description: event.description || '',
                people,
                emails
            });
            this.populateSelects();
            this.DOM.eventSelect.value = event.id;
        }

        const payload = {
            from_name: sender.from_name,
            from_email: sender.from_email,
            reply_to: sender.reply_to,
            no_reply: sender.no_reply,
            subject,
            subject_b: subjectB,
            message,
            logo_url: logoUrl,
            message_html: buildMessageHtml(message, logoUrl),
            event_name: vars.event_name,
            attachments: await filesToMailAttachments(this.attachments),
            attachment_names: this.attachments.map((file) => file.name),
            flyers: this.flyers.map((flyer) => ({ id: flyer.id, name: flyer.name }))
        };
        if (typeof captureContacts === 'function') captureContacts(people);
        if (this.attachments.length) {
            showToast(`Sending ${this.attachments.length} attachment${this.attachments.length !== 1 ? 's' : ''}.`, 'info');
        }

        this.setLoading(true);
        this.resetProgress();
        this.DOM.progressSection.classList.remove('hidden');

        const trackOpens = typeof isOpenTrackingConfigured === 'function' && isOpenTrackingConfigured();
        const groups = batchMode ? this.plannedBatches(people, batchSize) : [{
            number: 1,
            status: 'pending',
            recipients: people.map((person) => ({
                email: person.email,
                name: person.name || '',
                status: 'pending',
                reason: ''
            }))
        }];
        groups.forEach((batch) => {
            batch.recipients.forEach((item) => {
                item.openToken = newId();
            });
        });
        this.campaignBatches = groups;
        this.renderBatchList();

        if (this.DOM.pauseBatchBtn) this.DOM.pauseBatchBtn.classList.toggle('hidden', !batchMode);
        if (this.DOM.batchProgressActions) this.DOM.batchProgressActions.classList.remove('hidden');
        if (batchMode) {
            if (this.DOM.statBatchesWrap) this.DOM.statBatchesWrap.classList.remove('hidden');
            showToast(`Sending ${this.campaignBatches.length} batch${this.campaignBatches.length !== 1 ? 'es' : ''}. Keep this tab open.`, 'info');
        } else if (emails.length > 1) {
            showToast(`Sending ${emails.length} emails across several lanes at once. Keep this tab open.`, 'info');
        }

        this.subjectByEmail = {};
        this.subjectCursor = 0;
        if (this.holdActive() && this.DOM.holdUntil && this.DOM.holdUntil.value) {
            const when = new Date(this.DOM.holdUntil.value);
            if (!Number.isNaN(when.getTime()) && when.getTime() > Date.now()) {
                showToast(`Holding until ${when.toLocaleString()}. Keep this tab open.`, 'info');
            }
        }

        const historyId = newId();
        const historyBase = {
            id: historyId,
            eventName: event ? event.name : 'One-off list',
            subject,
            subjectB,
            subjectByEmail: this.subjectByEmail,
            message,
            fromName: sender.from_name,
            fromEmail: sender.from_email,
            replyTo: sender.reply_to,
            logoUrl,
            attachmentNames: this.attachments.map((file) => file.name),
            recipients: emails,
            succeededEmails: [],
            failedEmails: [],
            failedDetails: [],
            success: 0,
            failed: 0,
            sendMode: batchMode ? 'batch' : 'immediate',
            batchSize: batchMode ? batchSize : emails.length,
            batchCount: this.campaignBatches.length,
            batchesDone: 0,
            stopped: false,
            pendingEmails: emails,
            reminderMinutes: this.reminderMinutes(),
            reminderHours: this.reminderHours(),
            reminderCondition: this.DOM.reminderCondition ? this.DOM.reminderCondition.value : 'not_opened',
            reminderSubject: this.DOM.reminderSubject ? this.DOM.reminderSubject.value.trim() : '',
            reminderMessage: this.DOM.reminderMessage ? this.DOM.reminderMessage.value.trim() : ''
        };
        if (typeof upsertHistoryEntry === 'function') upsertHistoryEntry(historyBase);

        let result = null;
        try {
            result = await this.runCampaign(payload, {
                batchMode,
                batchIntervalMinutes
            });
        } catch (err) {
            console.error(err);
            result = this.campaignResultFromState();
            showToast('The campaign stopped early. Messages that already went out were saved.', 'error');
        } finally {
            this.setLoading(false);
            if (this.DOM.batchProgressActions) this.DOM.batchProgressActions.classList.add('hidden');
        }

        const stopped = this.batchCancelled;

        const remaining = this.campaignBatches.reduce((count, batch) => (
            count + batch.recipients.filter((item) => item.status === 'pending' || item.status === 'sending').length
        ), 0);

        this.DOM.progressStatus.textContent = stopped
            ? (event ? `Campaign stopped for ${event.name}` : 'Campaign stopped')
            : (event ? `Campaign complete for ${event.name}` : 'Campaign complete');

        const pendingEmails = [];
        this.campaignBatches.forEach((batch) => {
            (batch.recipients || []).forEach((item) => {
                if (item.status === 'pending' || item.status === 'waiting' || item.status === 'sending') {
                    pendingEmails.push(item.email);
                }
            });
        });
        if (typeof upsertHistoryEntry === 'function') {
            upsertHistoryEntry({
                ...historyBase,
                succeededEmails: result.succeededEmails,
                recipientOpens: this.recipientOpensFromCampaign(result.succeededEmails),
                failedEmails: result.failedEmails,
                success: result.success,
                failed: result.failed,
                failedDetails: result.failedDetails,
                batchesDone: this.batchesDoneCount(),
                pendingEmails,
                subjectByEmail: this.subjectByEmail,
                stopped
            });
        }

        if (result.failedDetails.length) {
            this.DOM.failedList.classList.remove('hidden');
            result.failedDetails.forEach((item) => {
                const li = document.createElement('li');
                li.textContent = item;
                this.DOM.failedList.appendChild(li);
            });
        }

        if (stopped) {
            showToast(`Stopped. ${result.success} sent, ${result.failed} failed, ${remaining} not sent.`, 'info');
        } else if (result.failed === 0) {
            showToast(`The mail service accepted all ${result.success} message${result.success !== 1 ? 's' : ''}.`, 'success');
            showToast('Delivered mail still follows the receiving server’s rules. SPF, DKIM, and DMARC on your domain, plus the unsubscribe link, are what keep wanted mail out of Spam.', 'info');
            if (trackOpens) {
                showToast('Open and click tracking is on. Institution reports update when a recipient loads images or follows a link.', 'info');
            }
        } else {
            showToast(`Finished. ${result.success} sent, ${result.failed} failed.`, 'error');
        }
    }

    noteMailFailure(reason) {
        if (/authentication|535|invalid credentials|smtp login|smtp key/i.test(reason)) {
            showToast('The mail server rejected the SMTP login. Check your SMTP username and password in Settings.', 'error');
        }
        if (/sender|unauthorised|unauthorized|not verified|not allowed/i.test(reason)) {
            showToast('Verify this From address on your mail server under Settings → Email & sending.', 'error');
        }
        if (/attachment/i.test(reason) && this.attachments.length) {
            showToast('The mail server could not send the attachment. Use a smaller file and try again.', 'error');
        }
    }

    async runCampaign(payload, { batchMode, batchIntervalMinutes }) {
        let success = 0;
        let failed = 0;
        let processed = 0;
        const succeededEmails = [];
        const failedEmails = [];
        const failedDetails = [];
        const total = this.campaignBatches.reduce((sum, batch) => sum + batch.recipients.length, 0);
        this.updateOverallProgress(0, total);
        await this.waitUntilHold();
        if (this.batchCancelled) {
            return { success, failed, succeededEmails, failedEmails, failedDetails };
        }

        for (let batchIndex = 0; batchIndex < this.campaignBatches.length; batchIndex++) {
            if (this.batchCancelled) {
                this.campaignBatches.slice(batchIndex).forEach((batch) => {
                    if (batch.status !== 'done') batch.status = 'stopped';
                });
                this.renderBatchList();
                break;
            }

            await this.waitWhilePaused();
            if (this.batchCancelled) {
                this.campaignBatches.slice(batchIndex).forEach((batch) => {
                    if (batch.status !== 'done') batch.status = 'stopped';
                });
                this.renderBatchList();
                break;
            }

            const batch = this.campaignBatches[batchIndex];
            batch.status = 'sending';
            this.renderBatchList();

            const lanes = Math.max(1, Math.min(
                typeof MAIL_SEND_LANES === 'number' ? MAIL_SEND_LANES : 6,
                batch.recipients.length
            ));
            let cursor = 0;
            const sendOne = async () => {
                while (cursor < batch.recipients.length) {
                    if (this.batchCancelled) return;
                    await this.waitWhilePaused();
                    if (this.batchCancelled) return;
                    const index = cursor;
                    cursor += 1;
                    const recipient = batch.recipients[index];
                    if (!recipient || recipient.status === 'sent' || recipient.status === 'failed') continue;
                    const laneIndex = this.subjectCursor;
                    this.subjectCursor += 1;
                    const lane = payload.subject_b && laneIndex % 2 === 1 ? 'B' : 'A';
                    recipient.subjectLane = lane;
                    recipient.status = 'sending';
                    const recipientLabel = recipient.name || recipient.email;
                    processed += 1;
                    const position = processed;
                    this.DOM.progressStatus.textContent = batchMode
                        ? `Batch ${batch.number}/${this.campaignBatches.length} pending the rest: sending ${position} of ${total} (${recipientLabel})…`
                        : `Sending ${position} of ${total} to ${recipientLabel}…`;
                    this.renderBatchList();
                    try {
                        const pixelUrl = recipient.openToken
                            ? openPixelUrlForToken(recipient.openToken)
                            : '';
                        const chosenSubject = lane === 'B' && payload.subject_b ? payload.subject_b : payload.subject;
                        const personalized = personalizeCampaignCopy(chosenSubject, payload.message, recipient);
                        await sendCampaignEmail(recipient.email, {
                            ...payload,
                            parallel: true,
                            subject: personalized.subject,
                            message: personalized.message,
                            to_name: recipient.name || recipient.email,
                            open_token: recipient.openToken || '',
                            open_pixel_url: pixelUrl,
                            message_html: buildMessageHtml(personalized.message, payload.logo_url, pixelUrl)
                        }, {
                            onRetry: (attempt, maxAttempts) => {
                                this.DOM.progressStatus.textContent = `Mail service is busy. Retrying ${recipientLabel}, attempt ${attempt + 1} of ${maxAttempts}…`;
                            }
                        });
                        recipient.status = 'sent';
                        if (payload.subject_b) {
                            this.subjectByEmail[String(recipient.email || '').toLowerCase()] = recipient.subjectLane || 'A';
                        }
                        success += 1;
                        succeededEmails.push(recipient.email);
                        this.DOM.statSuccess.textContent = String(success);
                    } catch (err) {
                        console.error(`Failed to send to ${recipient.email}:`, err);
                        const reason = this.mailErrorMessage(err);
                        recipient.status = 'failed';
                        recipient.reason = reason;
                        failed += 1;
                        failedEmails.push(recipient.email);
                        failedDetails.push(`${recipient.email} — ${reason}`);
                        this.DOM.statFailed.textContent = String(failed);
                        this.noteMailFailure(reason);
                    }
                    this.updateOverallProgress(success + failed, total);
                    this.renderBatchList();
                }
            };
            await Promise.all(Array.from({ length: lanes }, () => sendOne()));
            if (this.batchCancelled) {
                batch.status = 'stopped';
                this.campaignBatches.slice(batchIndex + 1).forEach((item) => {
                    if (item.status !== 'done') item.status = 'pending';
                });
                this.renderBatchList();
                return { success, failed, succeededEmails, failedEmails, failedDetails };
            }

            if (!this.batchCancelled) {
                batch.status = 'done';
                this.updateOverallProgress(processed, total);
                this.renderBatchList();
            }

            if (batchMode && batchIndex < this.campaignBatches.length - 1 && !this.batchCancelled) {
                this.campaignBatches[batchIndex + 1].status = 'waiting';
                this.renderBatchList();
                await this.waitBetweenBatches(batchIntervalMinutes * 60 * 1000, batchIndex + 2);
            }
        }

        return { success, failed, succeededEmails, failedEmails, failedDetails };
    }

    campaignResultFromState() {
        const succeededEmails = [];
        const failedEmails = [];
        const failedDetails = [];
        this.campaignBatches.forEach((batch) => {
            (batch.recipients || []).forEach((item) => {
                if (item.status === 'sent') succeededEmails.push(item.email);
                if (item.status === 'failed') {
                    failedEmails.push(item.email);
                    failedDetails.push(`${item.email} — ${item.reason || 'Failed'}`);
                }
            });
        });
        return {
            success: succeededEmails.length,
            failed: failedEmails.length,
            succeededEmails,
            failedEmails,
            failedDetails
        };
    }

    recipientOpensFromCampaign(succeededEmails) {
        const allowed = new Set((succeededEmails || []).map((email) => String(email).toLowerCase().trim()));
        const recipientOpens = {};
        this.campaignBatches.forEach((batch) => {
            (batch.recipients || []).forEach((item) => {
                const email = String(item.email || '').toLowerCase().trim();
                if (!email || !item.openToken || !allowed.has(email)) return;
                recipientOpens[email] = {
                    token: item.openToken,
                    openedAt: null,
                    lastOpenedAt: null,
                    openCount: 0
                };
            });
        });
        return recipientOpens;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new BulkMailerApp();
});
