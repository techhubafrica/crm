const NK_QUEUE = 'nkabom_offline_notes';

function nkEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
}

function nkWhen(ms) {
    if (!ms) return '';
    try {
        return new Date(Number(ms)).toLocaleString();
    } catch (e) {
        return '';
    }
}

function nkField(label, node) {
    const wrap = nkEl('label', 'form-section');
    wrap.append(nkEl('span', 'form-label', label), node);
    return wrap;
}

function nkInput(id, placeholder, type) {
    const input = document.createElement('input');
    input.className = 'modern-input';
    input.id = id;
    if (type) input.type = type;
    if (placeholder) input.placeholder = placeholder;
    return input;
}

function nkSelect(id, options) {
    const select = document.createElement('select');
    select.className = 'modern-input';
    select.id = id;
    options.forEach((option) => {
        const node = document.createElement('option');
        node.value = option[0];
        node.textContent = option[1];
        select.appendChild(node);
    });
    return select;
}

function nkButton(label, className) {
    return nkEl('button', className || 'btn-primary', label);
}

async function nkCall(action, item, silent) {
    if (typeof postLibrary !== 'function') return null;
    return postLibrary({ kind: 'nkabom', action, item: item || {} }, { announce: !silent });
}

async function nkLoadPeople() {
    const data = await nkCall('people', {}, true);
    const people = (data && data.people) || [];
    let list = document.getElementById('nkPeopleList');
    if (!list) {
        list = document.createElement('datalist');
        list.id = 'nkPeopleList';
        document.body.appendChild(list);
    }
    list.innerHTML = '';
    people.forEach((person) => {
        const option = document.createElement('option');
        option.value = person.email;
        option.label = person.name || person.email;
        list.appendChild(option);
    });
    document.querySelectorAll('input[type="email"]').forEach((input) => input.setAttribute('list', 'nkPeopleList'));
    return people;
}

function nkReadQueue() {
    try {
        const parsed = JSON.parse(localStorage.getItem(NK_QUEUE) || '[]');
        return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
        return [];
    }
}

async function nkFlushQueue() {
    const queued = nkReadQueue();
    if (!queued.length || typeof postLibrary !== 'function') return;
    const left = [];
    for (const item of queued) {
        const saved = await postLibrary({ kind: 'nkabom', action: 'timeline', item }, { announce: false });
        if (!saved) left.push(item);
    }
    localStorage.setItem(NK_QUEUE, JSON.stringify(left));
}

function nkPeopleList(people, empty) {
    const list = nkEl('div', 'nk-stack');
    if (!people || !people.length) {
        list.appendChild(nkEl('p', 'nk-empty', empty));
        return list;
    }
    people.forEach((person) => {
        const row = nkEl('button', 'nk-person');
        row.type = 'button';
        const copy = nkEl('span');
        copy.append(nkEl('strong', '', person.name), nkEl('span', '', person.action));
        row.append(copy, nkEl('span', 'nk-score', String(person.score)));
        row.addEventListener('click', () => {
            const box = document.getElementById('nkEmail');
            if (box) {
                box.value = person.email;
                box.dispatchEvent(new Event('change'));
            }
            nkOpenBrief(person.email);
        });
        list.appendChild(row);
    });
    return list;
}

async function nkOpenBrief(email) {
    const host = document.getElementById('nkBrief');
    if (!host || !email) return;
    host.innerHTML = '';
    host.appendChild(nkEl('p', 'nk-muted', 'Opening the story…'));
    let data = await nkCall('brief', { email }, true);
    if (!data || !data.person) {
        await nkCall('contact', { email, consent: true }, true);
        data = await nkCall('brief', { email });
    }
    host.innerHTML = '';
    if (!data || !data.person) {
        host.appendChild(nkEl('p', '', 'That email could not be opened. Check the address and try again.'));
        return;
    }
    const person = data.person;
    host.append(
        nkEl('p', 'nk-kicker', person.band),
        nkEl('h3', '', person.name),
        nkEl('p', 'nk-muted', [person.email, person.phone, person.company].filter(Boolean).join(' · '))
    );
    const why = nkEl('ul');
    (person.reasons || []).forEach((reason) => why.appendChild(nkEl('li', '', reason)));
    host.append(nkEl('p', '', person.action), why);
    const story = nkEl('div', 'nk-timeline');
    (data.timeline || []).forEach((item) => {
        const block = nkEl('article', 'nk-event');
        block.append(nkEl('b', '', item.title || item.kind), nkEl('span', 'nk-muted', `${item.channel} · ${nkWhen(item.at)}`));
        if (item.body) block.appendChild(nkEl('p', '', item.body));
        story.appendChild(block);
    });
    host.appendChild(story);
    const links = nkEl('div', 'nk-stack');
    (data.links || []).forEach((link) => {
        const other = link.email === person.email ? link.relatedEmail : link.email;
        links.appendChild(nkEl('p', '', `${link.relation}: ${other}${link.note ? ' — ' + link.note : ''}`));
    });
    if ((data.links || []).length) host.append(nkEl('h3', '', 'Relationships'), links);
}

function nkCard(title, lead) {
    const card = nkEl('article', 'glass-card nk-card');
    card.append(nkEl('h2', '', title));
    if (lead) card.appendChild(nkEl('p', 'nk-muted', lead));
    return card;
}

async function nkRenderKnow() {
    const root = document.getElementById('nkRoot');
    const board = await nkCall('board', {}, true);
    const pipes = await nkCall('pipelines', {}, true);
    root.innerHTML = '';
    const snapshot = board && board.board ? board.board : { hot: [], cooling: [], attention: [], tasks: [], next: [] };
    const grid = nkEl('div', 'nk-grid');
    [
        ['Needs attention', snapshot.attention, 'Nobody is waiting on a call.', 'is-attention'],
        ['Hot', snapshot.hot, 'No hot relationships yet.', 'is-hot'],
        ['Cooling', snapshot.cooling, 'Nobody is drifting right now.', 'is-cool']
    ].forEach(([title, people, empty, tone]) => {
        const card = nkCard(title);
        card.classList.add('nk-board', tone);
        card.appendChild(nkPeopleList(people, empty));
        grid.appendChild(card);
    });
    root.appendChild(grid);

    const split = nkEl('div', 'nk-split');
    const brief = nkCard('60-second brief', 'A new teammate should understand this person without opening another tool.');
    const email = nkInput('nkEmail', 'name@example.com', 'email');
    const open = nkButton('Open story', 'btn-secondary');
    open.type = 'button';
    open.addEventListener('click', () => nkOpenBrief(email.value.trim()));
    email.addEventListener('change', () => nkOpenBrief(email.value.trim()));
    const story = nkEl('div');
    story.id = 'nkBrief';
    brief.append(nkField('Person', email), open, story);
    split.appendChild(brief);

    const forms = nkEl('div', 'nk-stack');
    const note = nkCard('Add to the timeline', 'WhatsApp, call, visit, SMS, or a note. If you are offline, it stays on this device and syncs later.');
    const channel = nkSelect('nkChannel', [['whatsapp', 'WhatsApp'], ['call', 'Call'], ['sms', 'SMS'], ['email', 'Email'], ['visit', 'Visit'], ['voice', 'Voice'], ['note', 'Note']]);
    const title = nkInput('nkTitle', 'What happened');
    const body = document.createElement('textarea');
    body.className = 'modern-input';
    body.rows = 3;
    body.placeholder = 'What should the next person know?';
    const saveNote = nkButton('Save on the timeline');
    saveNote.type = 'button';
    saveNote.addEventListener('click', async () => {
        const item = { email: email.value.trim(), channel: channel.value, title: title.value.trim(), body: body.value.trim() };
        if (!item.email || !item.title) return;
        if (!navigator.onLine) {
            const queued = nkReadQueue();
            queued.push(item);
            localStorage.setItem(NK_QUEUE, JSON.stringify(queued));
            if (typeof showToast === 'function') showToast('Saved on this device until you are back online.', 'info');
            return;
        }
        const saved = await nkCall('timeline', item);
        if (saved) nkOpenBrief(item.email);
    });
    note.append(nkField('Channel', channel), nkField('Title', title), nkField('Detail', body), saveNote);
    forms.appendChild(note);

    const link = nkCard('Relationship', 'Family, company, board, donor, partner, or community.');
    const related = nkInput('nkRelated', 'related@example.com', 'email');
    const relation = nkSelect('nkRelation', [['family', 'Family'], ['company', 'Company'], ['board', 'Board'], ['donor', 'Donor'], ['partner', 'Partner'], ['community', 'Community'], ['guardian', 'Guardian']]);
    const linkNote = nkInput('nkLinkNote', 'How they are connected');
    const saveLink = nkButton('Link people', 'btn-secondary');
    saveLink.type = 'button';
    saveLink.addEventListener('click', async () => {
        const saved = await nkCall('link', { email: email.value.trim(), relatedEmail: related.value.trim(), relation: relation.value, note: linkNote.value.trim() });
        if (saved) nkOpenBrief(email.value.trim());
    });
    link.append(nkField('Related person', related), nkField('Relationship', relation), nkField('Note', linkNote), saveLink);
    forms.appendChild(link);

    const profile = nkCard('Phone, organization, consent');
    const phone = nkInput('nkPhone', 'Mobile number');
    const company = nkInput('nkCompany', 'Company, school, church, or clinic');
    const consent = document.createElement('input');
    consent.type = 'checkbox';
    consent.checked = true;
    const saveProfile = nkButton('Update person', 'btn-secondary');
    saveProfile.type = 'button';
    saveProfile.addEventListener('click', () => nkCall('contact', { email: email.value.trim(), phone: phone.value.trim(), company: company.value.trim(), consent: consent.checked }));
    const consentRow = nkEl('label', 'switch-row');
    consentRow.append(consent, nkEl('span', '', ' Consent to contact is on record'));
    profile.append(nkField('Phone', phone), nkField('Organization', company), consentRow, saveProfile);
    forms.appendChild(profile);
    split.appendChild(forms);
    root.appendChild(split);

    const pipeCard = nkCard('Pipelines', 'Sales, grants, admissions, partnerships, programs, or memberships.');
    const pipeName = nkInput('nkPipe', 'Admissions');
    const pipeKind = nkSelect('nkPipeKind', [['sales', 'Sales'], ['grants', 'Grants'], ['admissions', 'Admissions'], ['partnerships', 'Partnerships'], ['programs', 'Programs'], ['membership', 'Membership']]);
    const addPipe = nkButton('Create pipeline', 'btn-secondary');
    addPipe.type = 'button';
    const pipeHost = nkEl('div', 'nk-stack');
    const paintPipes = (payload) => {
        pipeHost.innerHTML = '';
        ((payload && payload.pipelines) || []).forEach((pipe) => {
            const block = nkEl('section');
            block.appendChild(nkEl('h3', '', `${pipe.name} · ${pipe.kind}`));
            const stages = nkEl('div', 'nk-hours');
            pipe.stages.forEach((stage) => stages.appendChild(nkEl('span', 'nk-hour', stage.name)));
            block.appendChild(stages);
            pipe.deals.forEach((deal) => {
                const row = nkEl('div', 'nk-row');
                const copy = nkEl('span');
                copy.append(nkEl('strong', '', deal.title), nkEl('span', '', `${deal.email} · ${deal.amount}`));
                const move = document.createElement('select');
                move.className = 'modern-input';
                pipe.stages.forEach((stage) => {
                    const option = document.createElement('option');
                    option.value = String(stage.id);
                    option.textContent = stage.name;
                    if (stage.id === deal.stageId) option.selected = true;
                    move.appendChild(option);
                });
                move.addEventListener('change', async () => {
                    const moved = await nkCall('move', { dealId: deal.id, stageId: Number(move.value) });
                    if (moved) paintPipes(moved);
                });
                row.append(copy, move);
                block.appendChild(row);
            });
            const dealTitle = nkInput('', 'Deal title');
            const dealEmail = nkInput('', 'person@example.com', 'email');
            const dealAmount = nkInput('', '1500', 'number');
            const addDeal = nkButton('Add deal', 'btn-secondary');
            addDeal.type = 'button';
            addDeal.addEventListener('click', async () => {
                const saved = await nkCall('deal', { pipelineId: pipe.id, title: dealTitle.value.trim(), email: dealEmail.value.trim(), amount: dealAmount.value, currency: 'GHS' });
                if (saved) paintPipes(saved);
            });
            const row = nkEl('div', 'nk-form');
            row.append(dealTitle, dealEmail, dealAmount, addDeal);
            block.appendChild(row);
            pipeHost.appendChild(block);
        });
    };
    addPipe.addEventListener('click', async () => {
        const saved = await nkCall('pipeline', { name: pipeName.value.trim(), kind: pipeKind.value });
        if (saved) paintPipes(saved);
    });
    const pipePair = nkEl('div', 'field-pair');
    pipePair.append(nkField('Name', pipeName), nkField('Kind', pipeKind));
    pipeCard.append(pipePair, addPipe, pipeHost);
    paintPipes(pipes);
    root.appendChild(pipeCard);

    const ticket = nkCard('Ticket', 'A problem, request, or case stays on this person and opens a task.');
    const ticketTitle = nkInput('nkTicket', 'What they need');
    const ticketDetail = document.createElement('textarea');
    ticketDetail.className = 'modern-input';
    ticketDetail.rows = 2;
    const saveTicket = nkButton('Open ticket', 'btn-secondary');
    saveTicket.type = 'button';
    saveTicket.addEventListener('click', async () => {
        const saved = await nkCall('ticket', { email: email.value.trim(), title: ticketTitle.value.trim(), detail: ticketDetail.value.trim() });
        if (saved) nkOpenBrief(email.value.trim());
    });
    ticket.append(nkField('Subject', ticketTitle), nkField('Detail', ticketDetail), saveTicket);
    forms.appendChild(ticket);

    const importer = nkCard('Import people', 'Paste rows from a spreadsheet or another CRM: name, email, phone, organization.');
    const importBox = document.createElement('textarea');
    importBox.className = 'modern-input';
    importBox.rows = 4;
    importBox.placeholder = 'Ama Mensah, ama@example.com, 0244000000, Harbor School';
    const saveImport = nkButton('Import', 'btn-secondary');
    saveImport.type = 'button';
    saveImport.addEventListener('click', async () => {
        const rows = importBox.value.split(/\n+/).map((line) => line.split(/[,\t]/).map((part) => part.trim())).filter((parts) => parts.some(Boolean)).map((parts) => ({
            name: parts[0] || '',
            email: parts[1] || parts[0] || '',
            phone: parts[2] || '',
            company: parts[3] || ''
        }));
        const saved = await nkCall('import', { rows });
        if (saved && typeof showToast === 'function') showToast(`Imported ${saved.saved} people.`, 'success');
        if (saved) nkLoadPeople();
    });
    importer.append(importBox, saveImport);
    forms.appendChild(importer);

    const tasks = nkCard('Tasks from the relationship', 'Feedback, journeys, tickets, and your own follow-ups live here.');
    if (!(snapshot.tasks || []).length) {
        tasks.appendChild(nkEl('p', 'nk-empty', 'Follow-ups from journeys, tickets, and surveys show up here.'));
    }
    (snapshot.tasks || []).forEach((task) => {
        const row = nkEl('div', 'nk-row');
        const copy = nkEl('span');
        copy.append(nkEl('strong', '', task.title), nkEl('span', '', task.detail));
        const done = nkButton('Done', 'btn-secondary');
        done.type = 'button';
        done.addEventListener('click', async () => {
            await nkCall('task_done', { id: task.id });
            row.remove();
        });
        row.append(copy, done);
        tasks.appendChild(row);
    });
    root.appendChild(tasks);
    nkLoadPeople();
}

async function nkRenderReach() {
    const root = document.getElementById('nkRoot');
    const data = await nkCall('journeys', {}, true);
    root.innerHTML = '';
    const times = data && data.sendTimes ? data.sendTimes : { hours: [], source: '' };
    const when = nkCard('Send when they open', times.source || '');
    const hours = nkEl('div', 'nk-hours');
    const labels = (times.hours || []).map((hour) => hour.label);
    (labels.length ? labels : ['09:00', '12:00', '18:00']).forEach((label) => hours.appendChild(nkEl('span', 'nk-hour', label)));
    when.appendChild(hours);
    root.appendChild(when);

    const compose = nkCard('One campaign, every channel', 'Email still sends from Compose. WhatsApp, SMS, and voice are logged on each contact timeline so the relationship stays in one place.');
    const channel = nkSelect('nkOutChannel', [['whatsapp', 'WhatsApp'], ['sms', 'SMS'], ['voice', 'Voice'], ['email', 'Email']]);
    const subject = nkInput('nkOutSubject', 'Subject or template name');
    const message = document.createElement('textarea');
    message.className = 'modern-input';
    message.rows = 5;
    message.placeholder = 'The message, in the language they actually read.';
    const emails = document.createElement('textarea');
    emails.className = 'modern-input';
    emails.rows = 4;
    emails.placeholder = 'One email per line';
    const send = nkButton('Log on their timeline');
    send.type = 'button';
    send.addEventListener('click', async () => {
        const list = emails.value.split(/[\s,;]+/).map((item) => item.trim()).filter(Boolean);
        const saved = await nkCall('outreach', { channel: channel.value, subject: subject.value.trim(), message: message.value.trim(), emails: list });
        if (saved && typeof showToast === 'function') {
            const problem = (saved.results || []).filter((row) => row.status !== 'sent').map((row) => `${row.email}: ${row.error}`).join(' ');
            const verb = saved.channel === 'email' ? 'Emailed' : 'Saved on the timeline for';
            showToast(problem || `${verb} ${saved.sent} ${saved.sent === 1 ? 'person' : 'people'}.`, problem ? 'error' : 'success');
        }
    });
    compose.append(nkField('Channel', channel), nkField('Subject', subject), nkField('Message', message), nkField('People', emails), send);
    root.appendChild(compose);

    const journeys = nkCard('Journeys', 'Welcome, payment reminder, renewal, donor thank-you, or re-engagement. Running a journey creates the task and the timeline entry.');
    const name = nkInput('nkJourney', 'Payment reminder');
    const trigger = nkSelect('nkTrigger', [['payment_reminder', 'Payment reminder'], ['welcome', 'Welcome'], ['renewal', 'Renewal'], ['stewardship', 'Donor thank-you'], ['reengage', 'Re-engagement']]);
    const jChannel = nkSelect('nkJChannel', [['whatsapp', 'WhatsApp'], ['sms', 'SMS'], ['email', 'Email'], ['voice', 'Voice']]);
    const jMessage = document.createElement('textarea');
    jMessage.className = 'modern-input';
    jMessage.rows = 3;
    jMessage.placeholder = 'What the step should say';
    const host = nkEl('div', 'nk-stack');
    const paint = (payload) => {
        host.innerHTML = '';
        const journeys = (payload && payload.journeys) || [];
        if (!journeys.length) host.appendChild(nkEl('p', 'nk-empty', 'No journeys yet. A welcome or a payment reminder can live here.'));
        journeys.forEach((journey) => {
            const row = nkEl('div', 'nk-row');
            const copy = nkEl('span');
            copy.append(nkEl('strong', '', journey.name), nkEl('span', '', `${journey.trigger} · ${journey.channel}`));
            const run = nkButton('Run', 'btn-secondary');
            run.type = 'button';
            run.addEventListener('click', async () => {
                const ran = await nkCall('journey_run', { id: journey.id });
                if (ran && typeof showToast === 'function') showToast(`${ran.sent} delivered, ${ran.failed} not delivered.`, ran.failed ? 'info' : 'success');
            });
            row.append(copy, run);
            host.appendChild(row);
        });
    };
    const save = nkButton('Save journey', 'btn-secondary');
    save.type = 'button';
    save.addEventListener('click', async () => {
        const saved = await nkCall('journey', { name: name.value.trim(), trigger: trigger.value, channel: jChannel.value, message: jMessage.value.trim(), subject: name.value.trim() });
        if (saved) paint(saved);
    });
    journeys.append(nkField('Name', name), nkField('When', trigger), nkField('Channel', jChannel), nkField('Message', jMessage), save, host);
    paint(data);
    root.appendChild(journeys);
    const pages = nkCard('Landing page', 'A public page for a campaign, event, or appeal. People open it without an account.');
    const pageTitle = nkInput('nkPageTitle', 'Open day at Harbor School');
    const pageBody = document.createElement('textarea');
    pageBody.className = 'modern-input';
    pageBody.rows = 4;
    pageBody.placeholder = 'What this page should say, and how someone can reply or pay.';
    const pageHost = nkEl('div', 'nk-stack');
    const paintPages = (payload) => {
        pageHost.innerHTML = '';
        const orgSlug = payload && payload.organizationSlug ? payload.organizationSlug : '';
        const pages = (payload && payload.pages) || [];
        if (!pages.length) pageHost.appendChild(nkEl('p', 'nk-empty', 'No public pages yet.'));
        pages.forEach((page) => {
            const row = nkEl('div', 'nk-row');
            const href = `page.php?org=${encodeURIComponent(orgSlug)}&page=${encodeURIComponent(page.slug)}`;
            const copy = nkEl('span');
            copy.append(nkEl('strong', '', page.title));
            const open = nkEl('a', 'btn-secondary', 'Open');
            open.href = href;
            open.target = '_blank';
            row.append(copy, open);
            pageHost.appendChild(row);
        });
    };
    const savePage = nkButton('Publish page', 'btn-secondary');
    savePage.type = 'button';
    savePage.addEventListener('click', async () => {
        const saved = await nkCall('page', { title: pageTitle.value.trim(), body: pageBody.value.trim() });
        if (saved) paintPages(saved);
    });
    nkCall('pages', {}, true).then(paintPages);
    pages.append(nkField('Title', pageTitle), nkField('Page', pageBody), savePage, pageHost);
    root.appendChild(pages);

    const events = nkCard('Events', 'Check-in writes attendance onto the contact timeline. Use the event id from Audiences.');
    const link = nkEl('a', 'btn-secondary', 'Open check-in');
    link.href = 'checkin.php';
    events.appendChild(link);
    root.appendChild(events);
    nkLoadPeople();
}

async function nkRenderListen() {
    const root = document.getElementById('nkRoot');
    const data = await nkCall('surveys', {}, true);
    root.innerHTML = '';
    const insight = data && data.insight ? data.insight : { loving: [], breaking: [], fix: '' };
    const decisions = nkEl('div', 'nk-grid nk-decisions');
    [
        ['Loving', (insight.loving || []).join(' ') || 'No praise in the responses yet.', 'is-love'],
        ['Breaking', (insight.breaking || []).join(' ') || 'Nothing is flagged as breaking.', 'is-break'],
        ['Fix this week', insight.fix || 'Publish a survey to see what to fix.', 'is-fix']
    ].forEach(([title, copy, tone]) => {
        const card = nkEl('article', `glass-card nk-card nk-decision ${tone}`);
        card.append(nkEl('p', 'nk-kicker', `${insight.responses || 0} responses`), nkEl('h2', '', title), nkEl('p', '', copy));
        decisions.appendChild(card);
    });
    root.appendChild(decisions);

    const form = nkCard('New survey', 'Write the questions in English, Twi, Ga, Ewe, or French. A score of 6 or below opens a task.');
    const title = nkInput('nkSurveyTitle', 'Student pulse');
    const language = nkSelect('nkLang', [['en', 'English'], ['tw', 'Twi'], ['ga', 'Ga'], ['ee', 'Ewe'], ['fr', 'French']]);
    const channel = nkSelect('nkSurveyChannel', [['link', 'Link'], ['qr', 'QR'], ['whatsapp', 'WhatsApp'], ['sms', 'SMS'], ['kiosk', 'Kiosk'], ['voice', 'Voice']]);
    const q1 = nkInput('nkQ1', 'How likely are you to recommend us, from 0 to 10?');
    const q2 = nkInput('nkQ2', 'What should we fix this week?');
    const save = nkButton('Publish survey');
    save.type = 'button';
    const list = nkEl('div', 'nk-stack');
    const paint = (payload) => {
        list.innerHTML = '';
        const surveys = (payload && payload.surveys) || [];
        if (!surveys.length) list.appendChild(nkEl('p', 'nk-empty', 'No surveys published yet.'));
        surveys.forEach((survey) => {
            const row = nkEl('div', 'nk-row');
            const copy = nkEl('span');
            const href = `survey.php?id=${survey.id}${survey.channel === 'kiosk' ? '&kiosk=1' : ''}`;
            copy.append(nkEl('strong', '', survey.title), nkEl('span', '', `${survey.language} · ${survey.channel} · ${survey.responses} responses`));
            const link = nkEl('a', 'btn-secondary', 'Open');
            link.href = href;
            row.append(copy, link);
            list.appendChild(row);
            if (survey.channel === 'qr' && window.QRCode) {
                const qr = nkEl('div', 'nk-qr');
                list.appendChild(qr);
                const url = new URL(href, window.location.href).href;
                new QRCode(qr, { text: url, width: 136, height: 136 });
            }
        });
    };
    save.addEventListener('click', async () => {
        const questions = [];
        if (q1.value.trim()) questions.push({ id: 'q1', prompt: q1.value.trim(), type: 'score' });
        if (q2.value.trim()) questions.push({ id: 'q2', prompt: q2.value.trim(), type: 'text', showIf: { id: 'q1', lte: 8 } });
        const saved = await nkCall('survey', { title: title.value.trim(), language: language.value, channel: channel.value, questions });
        if (saved) paint(saved);
    });
    form.append(nkField('Title', title), nkField('Language', language), nkField('Where people answer', channel), nkField('Score question', q1), nkField('Follow-up, shown unless the score is high', q2), save);
    const published = nkCard('Published surveys', 'Open the link, or show the QR where people are.');
    published.appendChild(list);
    root.append(form, published);
    paint(data);
    nkLoadPeople();
}

async function nkRenderRevenue() {
    const root = document.getElementById('nkRoot');
    const data = await nkCall('revenue', {}, true);
    root.innerHTML = '';
    const form = nkCard('Invoice or payment link', 'Money stays on the contact. MTN MoMo, Telecel Cash, AirtelTigo Money, card, or bank.');
    const email = nkInput('nkBillEmail', 'person@example.com', 'email');
    const title = nkInput('nkBillTitle', 'School fees, dues, or a donation');
    const amount = nkInput('nkBillAmount', '250', 'number');
    const currency = nkSelect('nkBillCurrency', [['GHS', 'GHS'], ['USD', 'USD'], ['NGN', 'NGN'], ['KES', 'KES']]);
    const due = nkInput('nkBillDue', '', 'date');
    const campaign = nkInput('nkBillCampaign', 'Campaign id, if this payment came from a send');
    const save = nkButton('Create invoice');
    save.type = 'button';
    const table = document.createElement('table');
    table.className = 'nk-table';
    const paint = (payload) => {
        table.innerHTML = '';
        const head = document.createElement('tr');
        ['Number', 'Person', 'Amount', 'Status', ''].forEach((label) => head.appendChild(nkEl('th', '', label)));
        table.appendChild(head);
        const invoices = (payload && payload.invoices) || [];
        if (!invoices.length) {
            const blank = document.createElement('tr');
            const cell = nkEl('td', 'nk-empty-cell', 'No invoices yet. The first one will stay on the person who owes it.');
            cell.colSpan = 5;
            blank.appendChild(cell);
            table.appendChild(blank);
        }
        invoices.forEach((invoice) => {
            const row = document.createElement('tr');
            [invoice.number, invoice.email, invoice.amount, invoice.status].forEach((value) => row.appendChild(nkEl('td', '', value)));
            const cell = document.createElement('td');
            if (invoice.token) {
                const link = nkEl('a', '', 'Payment link');
                link.href = `pay.php?t=${invoice.token}`;
                cell.appendChild(link);
            }
            if (invoice.status !== 'paid') {
                const method = nkSelect('', [['mtn_momo', 'MTN MoMo'], ['telecel', 'Telecel Cash'], ['airteltigo', 'AirtelTigo Money'], ['visa', 'Visa'], ['mastercard', 'Mastercard'], ['bank', 'Bank'], ['paystack', 'Paystack'], ['stripe', 'Stripe'], ['cash', 'Cash']]);
                const ref = nkInput('', 'Reference');
                const mark = nkButton('Reconcile', 'btn-secondary');
                mark.type = 'button';
                mark.addEventListener('click', async () => {
                    const paid = await nkCall('pay', { id: invoice.id, method: method.value, reference: ref.value.trim() });
                    if (paid) paint(paid);
                });
                cell.append(method, ref, mark);
            }
            row.appendChild(cell);
            table.appendChild(row);
        });
    };
    save.addEventListener('click', async () => {
        const saved = await nkCall('invoice', {
            email: email.value.trim(),
            title: title.value.trim(),
            amount: amount.value,
            currency: currency.value,
            dueOn: due.value,
            campaignId: campaign.value.trim()
        });
        if (!saved) return;
        paint(saved);
        if (typeof showToast === 'function' && saved.delivery) {
            const mailed = saved.delivery.status === 'sent';
            showToast(mailed ? `Invoice ${saved.number} was emailed.` : (saved.delivery.error || 'The invoice was saved, but the email was not sent.'), mailed ? 'success' : 'error');
        }
    });
    const money = nkEl('div', 'field-pair');
    money.append(nkField('Amount', amount), nkField('Currency', currency));
    form.append(nkField('Person', email), nkField('What it is for', title), money, nkField('Due', due), nkField('Campaign', campaign), save);
    const ledger = nkCard('Invoices', 'Each invoice stays on the person who owes it.');
    const wrap = nkEl('div', 'nk-table-wrap');
    wrap.appendChild(table);
    ledger.appendChild(wrap);
    const earned = nkCard('Which campaign made money');
    ((data && data.campaigns) || []).forEach((campaignRow) => {
        const row = nkEl('div', 'nk-row');
        row.append(nkEl('strong', '', campaignRow.subject), nkEl('span', 'nk-score', String(campaignRow.amount)));
        earned.appendChild(row);
    });
    if (!data || !data.campaigns || !data.campaigns.length) {
        earned.appendChild(nkEl('p', 'nk-empty', 'Record a payment against a campaign id and it will show up here.'));
    }
    root.append(form, ledger, earned);
    paint(data);
    nkLoadPeople();
}

async function nkRenderGrow() {
    const root = document.getElementById('nkRoot');
    root.innerHTML = '';
    const ask = nkCard('Ask Nkabom', 'Show me clients who have not paid. Summarize a donor. Draft a follow-up. Who is leaving? Which campaign made money?');
    ask.classList.add('nk-ask');
    const query = document.createElement('textarea');
    query.className = 'modern-input';
    query.rows = 3;
    query.placeholder = 'Show me clients who have not paid in 30 days and draft a polite reminder.';
    const button = nkButton('Ask');
    button.type = 'button';
    const answer = nkEl('div', 'nk-answer');
    button.addEventListener('click', async () => {
        const data = await nkCall('ask', { query: query.value.trim() });
        answer.textContent = data ? `${data.title}\n\n${data.answer}` : 'Ask again in a moment.';
    });
    ask.append(query, button, answer);
    root.appendChild(ask);

    const board = await nkCall('board', {}, true);
    const snapshot = board && board.board ? board.board : {};
    const risks = nkCard('Churn and opportunity', 'Cooling relationships and the people who look ready.');
    risks.classList.add('nk-risks');
    risks.appendChild(nkEl('h3', '', 'May leave'));
    risks.appendChild(nkPeopleList(snapshot.cooling, 'Nobody is cooling off.'));
    risks.appendChild(nkEl('h3', '', 'Ready'));
    risks.appendChild(nkPeopleList(snapshot.hot, 'No hot relationships yet.'));
    root.appendChild(risks);

    const trust = nkCard('Security and reach', 'Consent, two-factor sign-in, and the audit trail are already part of this workspace. USSD is for contacts without a smartphone.');
    const links = nkEl('div', 'nk-actions');
    [['settings.html', 'Two-factor and consent'], ['privacy.html', 'Privacy'], ['ussd.html', 'USSD menu'], ['docs.html', 'API notes']].forEach(([href, label]) => {
        const link = nkEl('a', 'btn-secondary', label);
        link.href = href;
        links.appendChild(link);
    });
    trust.appendChild(links);
    root.appendChild(trust);
}

const NK_PAGES = { know: nkRenderKnow, reach: nkRenderReach, listen: nkRenderListen, revenue: nkRenderRevenue, grow: nkRenderGrow };

document.addEventListener('DOMContentLoaded', async () => {
    await nkFlushQueue();
    const root = document.getElementById('nkRoot');
    const page = root && root.dataset.pillar;
    if (page && NK_PAGES[page]) await NK_PAGES[page]();
});
