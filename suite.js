function sxEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
}

function sxWhen(ms) {
    if (!ms) return '';
    try {
        return new Date(Number(ms)).toLocaleString();
    } catch (e) {
        return '';
    }
}

function sxStamp(value) {
    if (!value) return 0;
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
}

function sxCard(title, lead) {
    const card = sxEl('article', 'glass-card nk-card sx-panel');
    const head = sxEl('header', 'sx-panel-head');
    head.appendChild(sxEl('h2', '', title));
    if (lead) head.appendChild(sxEl('p', '', lead));
    card.appendChild(head);
    return card;
}

function sxStats(items) {
    const row = sxEl('div', 'sx-stats');
    items.forEach(([value, label]) => {
        const stat = sxEl('div', 'sx-stat');
        stat.append(sxEl('b', '', String(value)), sxEl('span', '', label));
        row.appendChild(stat);
    });
    return row;
}

function sxPill(text, tone) {
    const pill = sxEl('span', 'sx-pill' + (tone ? ' is-' + tone : ''), text);
    return pill;
}

function sxEmpty(text) {
    return sxEl('p', 'sx-empty', text);
}

function sxField(label, node) {
    const wrap = sxEl('label', 'form-section');
    wrap.append(sxEl('span', 'form-label', label), node);
    return wrap;
}

function sxInput(id, placeholder, type) {
    const input = document.createElement('input');
    input.className = 'modern-input';
    input.id = id;
    if (type) input.type = type;
    if (placeholder) input.placeholder = placeholder;
    return input;
}

function sxSelect(id, options) {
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

function sxButton(label, className) {
    const button = sxEl('button', className || 'btn-primary', label);
    button.type = 'button';
    return button;
}

async function sxCall(action, item) {
    if (typeof postLibrary !== 'function') return null;
    return postLibrary({ kind: 'suite', action, item: item || {} });
}

function sxReload(page) {
    const root = document.getElementById('sxRoot');
    if (root && SX_PAGES[page]) SX_PAGES[page](root);
}

function sxLink(href, label) {
    const link = sxEl('a', 'btn-secondary', label);
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener';
    return link;
}

async function sxRenderPrograms(root) {
    const data = await sxCall('programs', {});
    const pack = data || { programs: [], sessions: [], registrations: [] };
    root.innerHTML = '';
    const openCount = pack.programs.filter((program) => program.status === 'open').length;
    const seats = pack.programs.reduce((sum, program) => sum + Number(program.taken || 0), 0);
    const unpaid = pack.registrations.filter((reg) => !reg.paid && reg.status !== 'cancelled').length;
    root.appendChild(sxStats([
        [pack.programs.length, 'Programs'],
        [openCount, 'Open'],
        [seats, 'Seats taken'],
        [unpaid, 'Unpaid']
    ]));
    const split = sxEl('div', 'nk-split');
    const form = sxCard('Open a program', 'A dated program with a venue, a price, and a public registration page.');
    const name = sxInput('sxProgName', 'Pitch night');
    const venue = sxInput('sxProgVenue', 'Accra campus');
    const starts = sxInput('sxProgStart', '', 'datetime-local');
    const capacity = sxInput('sxProgCap', '80', 'number');
    const price = sxInput('sxProgPrice', '0', 'number');
    const status = sxSelect('sxProgStatus', [['draft', 'Draft'], ['open', 'Open for registration'], ['closed', 'Closed']]);
    const summary = document.createElement('textarea');
    summary.className = 'modern-input';
    summary.rows = 3;
    summary.placeholder = 'Who it is for and what they leave with.';
    const save = sxButton('Save program');
    save.addEventListener('click', async () => {
        const saved = await sxCall('program_save', {
            name: name.value.trim(),
            venue: venue.value.trim(),
            summary: summary.value.trim(),
            startsAt: sxStamp(starts.value),
            capacity: Number(capacity.value || 0),
            price: price.value,
            status: status.value,
            currency: 'GHS'
        });
        if (saved) sxRenderPrograms(root);
    });
    form.append(sxField('Name', name), sxField('Venue', venue), sxField('Starts', starts), sxEl('div', 'field-pair'));
    const pair = form.querySelector('.field-pair');
    pair.append(sxField('Capacity', capacity), sxField('Price (GHS)', price));
    summary.classList.add('is-wide');
    const summaryField = sxField('Summary', summary);
    summaryField.classList.add('is-wide');
    form.append(sxField('Status', status), summaryField, save);
    const list = sxCard('Programs', 'Registration and the door desk use these links.');
    const programList = sxEl('div', 'sx-list');
    if (!pack.programs.length) programList.appendChild(sxEmpty('No programs yet.'));
    pack.programs.forEach((program) => {
        const row = sxEl('div', 'sx-tile');
        const copy = sxEl('div');
        const meta = sxEl('span');
        meta.append(sxPill(program.status, program.status), document.createTextNode(`${program.taken}${program.capacity ? ' / ' + program.capacity : ''} seats${program.startsAt ? ' · ' + sxWhen(program.startsAt) : ''}`));
        copy.append(sxEl('strong', '', program.name), meta);
        const links = sxEl('div', 'nk-actions');
        links.append(sxLink(program.registerUrl, 'Register'), sxLink(program.kioskUrl, 'Kiosk'));
        const remove = sxButton('Remove', 'btn-ghost btn-small');
        remove.addEventListener('click', async () => {
            const saved = await sxCall('program_delete', { id: program.id });
            if (saved) sxRenderPrograms(root);
        });
        links.appendChild(remove);
        row.append(copy, links);
        programList.appendChild(row);
    });
    list.appendChild(programList);
    split.append(form, list);
    root.appendChild(split);

    const boardCard = sxCard('Cohort board', 'Drag a person into the next stage. Graduated issues a certificate.');
    const programPick = sxSelect('sxBoardProgram', [['', 'Choose a program']].concat(pack.programs.map((program) => [String(program.id), program.name])));
    const pickField = sxField('Program', programPick);
    pickField.classList.add('is-wide');
    boardCard.appendChild(pickField);
    const board = sxEl('div', 'sx-kanban');
    const stages = [['applied', 'Applied'], ['accepted', 'Accepted'], ['waitlist', 'Waitlist'], ['active', 'Active'], ['graduated', 'Graduated']];
    function paintBoard() {
        board.innerHTML = '';
        const programId = Number(programPick.value || 0);
        stages.forEach(([status, label]) => {
            const people = pack.registrations.filter((reg) => reg.programId === programId && reg.status === status);
            const col = sxEl('div', 'sx-col');
            const heading = sxEl('h3');
            heading.append(document.createTextNode(label), sxEl('span', '', String(people.length)));
            col.appendChild(heading);
            col.addEventListener('dragover', (event) => event.preventDefault());
            col.addEventListener('drop', async (event) => {
                event.preventDefault();
                const id = Number(event.dataTransfer.getData('text/plain'));
                if (!id) return;
                const moved = await sxCall('registration_move', { id, status });
                if (moved) sxRenderPrograms(root);
            });
            people.forEach((reg) => {
                const card = sxEl('button', 'sx-card');
                card.draggable = true;
                card.addEventListener('dragstart', (event) => event.dataTransfer.setData('text/plain', String(reg.id)));
                card.append(sxEl('strong', '', reg.name || reg.email), sxEl('span', '', `${reg.ticket}${reg.paid ? ' · paid' : ' · unpaid'}`));
                const actions = sxEl('span', 'nk-actions');
                if (!reg.paid) {
                    const pay = sxButton('Mark paid', 'btn-secondary btn-small');
                    pay.addEventListener('click', async (event) => {
                        event.stopPropagation();
                        const paid = await sxCall('registration_pay', { id: reg.id, method: 'cash' });
                        if (paid) sxRenderPrograms(root);
                    });
                    actions.appendChild(pay);
                }
                const cert = sxButton('Certificate', 'btn-ghost btn-small');
                cert.addEventListener('click', async (event) => {
                    event.stopPropagation();
                    const issued = await sxCall('certificate', { id: reg.id });
                    if (issued && issued.url) window.open(issued.url, '_blank', 'noopener');
                });
                actions.appendChild(cert);
                card.appendChild(actions);
                col.appendChild(card);
            });
            board.appendChild(col);
        });
    }
    programPick.addEventListener('change', paintBoard);
    boardCard.appendChild(board);
    paintBoard();
    root.appendChild(boardCard);

    const tools = sxEl('div', 'nk-split');
    const enroll = sxCard('Add someone', 'Staff can register a person without sending them to the public page.');
    const programOptions = pack.programs.length ? pack.programs.map((program) => [String(program.id), program.name]) : [['', 'Add a program first']];
    const enrollProgram = sxSelect('sxEnrollProgram', programOptions);
    const enrollName = sxInput('sxEnrollName', 'Ama Mensah');
    const enrollEmail = sxInput('sxEnrollEmail', 'ama@example.com', 'email');
    const enrollPhone = sxInput('sxEnrollPhone', '0240000000');
    const enrollBtn = sxButton('Register');
    enrollBtn.addEventListener('click', async () => {
        const saved = await sxCall('register', { programId: Number(enrollProgram.value), name: enrollName.value.trim(), email: enrollEmail.value.trim(), phone: enrollPhone.value.trim() });
        if (saved) sxRenderPrograms(root);
    });
    enroll.append(sxField('Program', enrollProgram), sxField('Name', enrollName), sxField('Email', enrollEmail), sxField('Phone', enrollPhone), enrollBtn);
    const session = sxCard('Session', 'A program can have more than one sitting.');
    const sessionProgram = sxSelect('sxSessionProgram', programOptions);
    const sessionName = sxInput('sxSessionName', 'Morning lab');
    const sessionRoom = sxInput('sxSessionRoom', 'Room 2');
    const sessionStart = sxInput('sxSessionStart', '', 'datetime-local');
    const sessionBtn = sxButton('Add session', 'btn-secondary');
    sessionBtn.addEventListener('click', async () => {
        const saved = await sxCall('session_save', { programId: Number(sessionProgram.value), name: sessionName.value.trim(), room: sessionRoom.value.trim(), startsAt: sxStamp(sessionStart.value) });
        if (saved) sxRenderPrograms(root);
    });
    session.append(sxField('Program', sessionProgram), sxField('Name', sessionName), sxField('Room', sessionRoom), sxField('Starts', sessionStart), sessionBtn);
    if (pack.sessions.length) {
        pack.sessions.forEach((item) => session.appendChild(sxEl('p', 'nk-muted', `${item.name} · ${item.room} · ${sxWhen(item.startsAt)}`)));
    }
    tools.append(enroll, session);
    root.appendChild(tools);
}

const SX_TRIGGERS = [['registered', 'Registered'], ['registered_unpaid', 'Registered and unpaid'], ['paid', 'Paid'], ['checked_in', 'Checked in'], ['membership_expiring', 'Membership expiring'], ['form_submitted', 'Form submitted'], ['manual', 'Manual']];

async function sxRenderAutomate(root) {
    const data = await sxCall('flows', {});
    const pack = data || { flows: [], runs: [] };
    root.innerHTML = '';
    const activeFlows = pack.flows.filter((flow) => flow.active).length;
    const waiting = pack.runs.filter((run) => run.status === 'waiting').length;
    root.appendChild(sxStats([
        [pack.flows.length, 'Flows'],
        [activeFlows, 'Active'],
        [waiting, 'Waiting'],
        [pack.runs.length, 'Recent runs']
    ]));
    let draft = pack.flows[0] ? JSON.parse(JSON.stringify(pack.flows[0])) : { id: 0, name: 'New flow', trigger: 'manual', active: true, nodes: [{ key: 'start', type: 'trigger', trigger: 'manual', next: 'stop' }, { key: 'stop', type: 'stop' }] };
    const split = sxEl('div', 'nk-split');
    const editor = sxCard('Flow', 'Each step waits, branches, writes, or opens a task. The unpaid-registration flow is installed for you.');
    const picker = sxSelect('sxFlowPick', [['0', 'New flow']].concat(pack.flows.map((flow) => [String(flow.id), flow.name])));
    if (draft.id) picker.value = String(draft.id);
    const name = sxInput('sxFlowName', 'Flow name');
    name.value = draft.name;
    const trigger = sxSelect('sxFlowTrigger', SX_TRIGGERS);
    trigger.value = draft.trigger;
    const active = sxSelect('sxFlowActive', [['1', 'Active'], ['0', 'Paused']]);
    active.value = draft.active ? '1' : '0';
    const nodes = sxEl('div', 'sx-flow');
    function paintNodes() {
        nodes.innerHTML = '';
        draft.nodes.forEach((node, index) => {
            const card = sxEl('div', 'sx-node is-' + node.type);
            const line = node.type === 'message' ? `${node.channel}: ${node.subject || node.body || ''}` : node.type === 'wait' ? `${node.hours || 0} hours` : node.type === 'branch' ? `if ${node.if || 'always'}` : node.title || node.trigger || '';
            const copy = sxEl('div');
            copy.append(sxEl('b', '', `${node.type} · ${node.key}`), sxEl('span', '', line));
            card.append(sxEl('span', 'sx-step', String(index + 1)), copy);
            const remove = sxButton('Remove', 'btn-ghost btn-small');
            remove.addEventListener('click', () => {
                draft.nodes.splice(index, 1);
                paintNodes();
            });
            card.appendChild(remove);
            nodes.appendChild(card);
        });
    }
    picker.addEventListener('change', () => {
        const found = pack.flows.find((flow) => String(flow.id) === picker.value);
        draft = found ? JSON.parse(JSON.stringify(found)) : { id: 0, name: 'New flow', trigger: 'manual', active: true, nodes: [] };
        name.value = draft.name;
        trigger.value = draft.trigger;
        active.value = draft.active ? '1' : '0';
        paintNodes();
    });
    const type = sxSelect('sxNodeType', [['message', 'Message'], ['wait', 'Wait'], ['branch', 'Branch'], ['task', 'Task'], ['stop', 'Stop']]);
    const nodeKey = sxInput('sxNodeKey', 'step key');
    const nodeNext = sxInput('sxNodeNext', 'next key');
    const nodeBody = sxInput('sxNodeBody', 'Subject, task title, hours, or condition');
    const add = sxButton('Add step', 'btn-secondary');
    add.addEventListener('click', () => {
        const key = nodeKey.value.trim().toLowerCase().replace(/[^a-z0-9_]/g, '') || ('step_' + (draft.nodes.length + 1));
        const node = { key, type: type.value, next: nodeNext.value.trim() };
        if (type.value === 'wait') node.hours = Number(nodeBody.value || 24);
        if (type.value === 'branch') {
            node.if = nodeBody.value.trim() || 'unpaid';
            node.yes = nodeNext.value.trim();
            node.no = 'stop';
        }
        if (type.value === 'message') {
            node.channel = 'email';
            node.subject = nodeBody.value.trim();
            node.body = nodeBody.value.trim();
        }
        if (type.value === 'task') node.title = nodeBody.value.trim() || 'Follow up';
        draft.nodes.push(node);
        paintNodes();
    });
    const save = sxButton('Save flow');
    save.addEventListener('click', async () => {
        const saved = await sxCall('flow_save', { id: draft.id, name: name.value.trim(), trigger: trigger.value, active: active.value === '1', nodes: draft.nodes });
        if (saved) sxRenderAutomate(root);
    });
    editor.append(sxField('Flow', picker), sxField('Name', name), sxField('Trigger', trigger), sxField('State', active), nodes, sxField('Step type', type), sxField('Key', nodeKey), sxField('Next key', nodeNext), sxField('Detail', nodeBody), add, save);
    paintNodes();
    const side = sxCard('Run and history', 'Use {{name}}, {{program}}, and {{ticket}} inside a message.');
    const runEmail = sxInput('sxRunEmail', 'person@example.com', 'email');
    const runTrigger = sxSelect('sxRunTrigger', SX_TRIGGERS);
    const run = sxButton('Run now', 'btn-secondary');
    run.addEventListener('click', async () => {
        const saved = await sxCall('flow_run', { email: runEmail.value.trim(), trigger: runTrigger.value, name: runEmail.value.trim() });
        if (saved) sxRenderAutomate(root);
    });
    side.append(sxField('Person', runEmail), sxField('Trigger', runTrigger), run);
    const runList = sxEl('div', 'sx-list');
    if (!pack.runs.length) runList.appendChild(sxEmpty('No runs yet.'));
    pack.runs.forEach((item) => {
        const row = sxEl('div', 'sx-tile');
        const copy = sxEl('div');
        const meta = sxEl('span');
        meta.append(sxPill(item.status, item.status), document.createTextNode(`${item.node} · ${sxWhen(item.updatedAt)}`));
        copy.append(sxEl('strong', '', item.email), meta);
        row.appendChild(copy);
        runList.appendChild(row);
    });
    side.appendChild(runList);
    split.append(editor, side);
    root.appendChild(split);
}

async function sxRenderChannels(root) {
    const data = await sxCall('inbox', {});
    const pack = data || { messages: [] };
    root.innerHTML = '';
    const inbound = pack.messages.filter((message) => message.direction === 'in').length;
    const held = pack.messages.filter((message) => message.status === 'held').length;
    const channels = new Set(pack.messages.map((message) => message.channel)).size;
    root.appendChild(sxStats([
        [pack.messages.length, 'Messages'],
        [inbound, 'Inbound'],
        [held, 'Held'],
        [channels, 'Channels']
    ]));
    const split = sxEl('div', 'nk-split');
    const compose = sxCard('Send or log', 'Email goes out through the institution mailbox. SMS and WhatsApp use the gateway saved in Connect, and they wait during quiet hours.');
    const email = sxInput('sxMsgEmail', 'person@example.com', 'email');
    const channel = sxSelect('sxMsgChannel', [['email', 'Email'], ['whatsapp', 'WhatsApp'], ['sms', 'SMS'], ['voice', 'Voice']]);
    const direction = sxSelect('sxMsgDir', [['out', 'Outbound'], ['in', 'Log an inbound reply']]);
    const subject = sxInput('sxMsgSubject', 'Subject');
    const body = document.createElement('textarea');
    body.className = 'modern-input';
    body.rows = 4;
    const send = sxButton('Save to inbox');
    send.addEventListener('click', async () => {
        const saved = await sxCall('message_send', { email: email.value.trim(), channel: channel.value, direction: direction.value, subject: subject.value.trim(), body: body.value.trim() });
        if (saved) sxRenderChannels(root);
    });
    const pref = sxButton('Remember this channel', 'btn-secondary');
    pref.addEventListener('click', async () => {
        await sxCall('preference', { email: email.value.trim(), channel: channel.value });
    });
    const messageField = sxField('Message', body);
    const actions = sxEl('div', 'nk-actions');
    actions.append(send, pref);
    compose.append(sxField('Person', email), sxField('Channel', channel), sxField('Direction', direction), sxField('Subject', subject), messageField, actions);
    const inbox = sxCard('Shared inbox', 'Assign a thread to a teammate.');
    const threadList = sxEl('div', 'sx-list');
    if (!pack.messages.length) threadList.appendChild(sxEmpty('No channel messages yet.'));
    pack.messages.slice(0, 40).forEach((message) => {
        const row = sxEl('div', 'sx-tile');
        const copy = sxEl('div');
        const meta = sxEl('span');
        meta.append(sxPill(message.direction === 'in' ? 'In' : 'Out', message.direction === 'in' ? 'in' : 'out'), sxPill(message.channel, message.status), document.createTextNode(message.body));
        copy.append(sxEl('strong', '', message.email), meta);
        const assign = sxInput('sxAssign' + message.id, 'teammate@example.com', 'email');
        const button = sxButton('Assign', 'btn-ghost btn-small');
        button.addEventListener('click', async () => {
            const saved = await sxCall('message_assign', { id: message.id, assignee: assign.value.trim() });
            if (saved) sxRenderChannels(root);
        });
        row.append(copy, assign, button);
        threadList.appendChild(row);
    });
    inbox.appendChild(threadList);
    split.append(compose, inbox);
    root.appendChild(split);
}

async function sxRenderMembers(root) {
    const data = await sxCall('memberships', {});
    const pack = data || { plans: [], memberships: [] };
    root.innerHTML = '';
    const activeMembers = pack.memberships.filter((item) => item.status === 'active').length;
    const dueSoon = pack.memberships.filter((item) => item.renewsAt && item.renewsAt <= Date.now() + 7 * 86400000).length;
    root.appendChild(sxStats([
        [pack.plans.length, 'Plans'],
        [pack.memberships.length, 'Members'],
        [activeMembers, 'Active'],
        [dueSoon, 'Due soon']
    ]));
    const split = sxEl('div', 'nk-split');
    const plan = sxCard('Plan', 'Student, alumni, partner, or sponsor. Renewal invoices use the same payment desk.');
    const planName = sxInput('sxPlanName', 'Alumni');
    const planAmount = sxInput('sxPlanAmount', '50', 'number');
    const planDays = sxInput('sxPlanDays', '365', 'number');
    const benefits = document.createElement('textarea');
    benefits.className = 'modern-input';
    benefits.rows = 3;
    benefits.placeholder = 'Event access, a listing on the public page, a renewal reminder.';
    const planBtn = sxButton('Save plan');
    planBtn.addEventListener('click', async () => {
        const saved = await sxCall('plan_save', { name: planName.value.trim(), amount: planAmount.value, intervalDays: Number(planDays.value || 30), benefits: benefits.value.trim(), currency: 'GHS' });
        if (saved) sxRenderMembers(root);
    });
    const benefitsField = sxField('Benefits', benefits);
    benefitsField.classList.add('is-wide');
    plan.append(sxField('Name', planName), sxField('Amount (GHS)', planAmount), sxField('Renews every (days)', planDays), benefitsField, planBtn);
    const planList = sxEl('div', 'sx-list');
    if (!pack.plans.length) planList.appendChild(sxEmpty('No plans yet.'));
    pack.plans.forEach((item) => {
        const row = sxEl('div', 'sx-tile');
        const copy = sxEl('div');
        copy.append(sxEl('strong', '', item.name), sxEl('span', '', `GHS ${item.amount} · every ${item.intervalDays} days`));
        row.appendChild(copy);
        planList.appendChild(row);
    });
    plan.appendChild(planList);
    const member = sxCard('Members', 'Each person gets a portal link for their plan, invoices, and tickets.');
    const memberPlan = sxSelect('sxMemberPlan', pack.plans.length ? pack.plans.map((item) => [String(item.id), item.name]) : [['', 'Add a plan first']]);
    const memberEmail = sxInput('sxMemberEmail', 'person@example.com', 'email');
    const memberName = sxInput('sxMemberName', 'Name');
    const memberBtn = sxButton('Add member', 'btn-secondary');
    memberBtn.addEventListener('click', async () => {
        const saved = await sxCall('member_save', { planId: Number(memberPlan.value), email: memberEmail.value.trim(), name: memberName.value.trim() });
        if (saved) sxRenderMembers(root);
    });
    member.append(sxField('Plan', memberPlan), sxField('Email', memberEmail), sxField('Name', memberName), memberBtn);
    const memberList = sxEl('div', 'sx-list');
    if (!pack.memberships.length) memberList.appendChild(sxEmpty('No members yet.'));
    pack.memberships.forEach((item) => {
        const row = sxEl('div', 'sx-tile');
        const copy = sxEl('div');
        const meta = sxEl('span');
        meta.append(sxPill(item.status, item.status), document.createTextNode(`${item.plan} · renews ${sxWhen(item.renewsAt)}`));
        copy.append(sxEl('strong', '', item.email), meta);
        const actions = sxEl('div', 'nk-actions');
        actions.appendChild(sxLink(item.portalUrl, 'Portal'));
        const invoice = sxButton('Renewal invoice', 'btn-ghost btn-small');
        invoice.addEventListener('click', async () => {
            const saved = await sxCall('member_invoice', { id: item.id });
            if (saved && saved.payUrl) window.open(saved.payUrl, '_blank', 'noopener');
            if (saved) sxRenderMembers(root);
        });
        actions.appendChild(invoice);
        row.append(copy, actions);
        memberList.appendChild(row);
    });
    member.appendChild(memberList);
    split.append(plan, member);
    root.appendChild(split);
}

async function sxRenderField(root) {
    const data = await sxCall('field', {});
    const pack = data || { tasks: [], signals: [], today: [], held: 0 };
    root.innerHTML = '';
    root.appendChild(sxStats([
        [pack.tasks.length, 'Open tasks'],
        [pack.today.length, 'On site'],
        [(pack.signals || []).length, 'Signals'],
        [pack.held, 'Held messages']
    ]));
    const grid = sxEl('div', 'nk-grid');
    const tasks = sxCard('Today’s calls', 'Open tasks from automations, signals, and the directory.');
    const taskList = sxEl('div', 'sx-list');
    if (!pack.tasks.length) taskList.appendChild(sxEmpty('No open tasks.'));
    pack.tasks.forEach((task) => {
        const row = sxEl('div', 'sx-tile');
        const copy = sxEl('div');
        copy.append(sxEl('strong', '', task.title), sxEl('span', '', task.email || 'Workspace'));
        row.appendChild(copy);
        taskList.appendChild(row);
    });
    tasks.appendChild(taskList);
    const today = sxCard('On site today', 'The kiosk works on a tablet at the door. It syncs as soon as this page loads.');
    if (!pack.today.length) today.appendChild(sxEmpty('No program starts today.'));
    pack.today.forEach((program) => {
        const row = sxEl('div', 'nk-row');
        row.append(sxEl('strong', '', program.name), sxLink(program.kioskUrl, 'Open kiosk'));
        today.appendChild(row);
    });
    const held = sxCard('Quiet hours', 'SMS, WhatsApp, and voice notes leave after the quiet window.');
    const figure = sxEl('div', 'sx-figure');
    figure.append(sxEl('b', '', String(pack.held)), sxEl('span', '', pack.held === 1 ? 'Message waiting' : 'Messages waiting'));
    held.appendChild(figure);
    grid.append(tasks, today, held);
    root.appendChild(grid);
    const phone = sxCard('USSD', 'Dial the organization code, then 4 for the next program or 5 plus the ticket to confirm attendance.');
    const org = sxInput('sxUssdOrg', 'organization slug');
    const identity = sxInput('sxUssdWho', 'email or phone');
    const choice = sxInput('sxUssdChoice', '4');
    const screen = sxEl('pre', 'sx-phone', 'The menu shows up here.');
    const ask = sxButton('Preview menu', 'btn-secondary');
    ask.addEventListener('click', async () => {
        const response = await fetch('ussd.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ org: org.value.trim(), identity: identity.value.trim(), choice: choice.value.trim() }) });
        const payload = await response.json().catch(() => null);
        screen.textContent = payload ? [payload.screen].concat(payload.lines || []).join('\n') : 'The menu did not answer.';
    });
    const stage = sxEl('div', 'sx-ussd');
    const controls = sxEl('div', 'sx-stack');
    controls.append(sxField('Organization slug', org), sxField('Person', identity), sxField('Choice', choice), ask);
    stage.append(controls, screen);
    phone.appendChild(stage);
    root.appendChild(phone);
    const signals = sxCard('Open signals in the field', 'Act on one and it becomes a task.');
    const signalList = sxEl('div', 'sx-list');
    if (!(pack.signals || []).length) signalList.appendChild(sxEmpty('The field list is clear.'));
    (pack.signals || []).slice(0, 8).forEach((signal) => {
        const row = sxEl('div', 'sx-tile');
        const copy = sxEl('div');
        copy.append(sxEl('strong', '', signal.title), sxEl('span', '', signal.detail || signal.kind));
        row.appendChild(copy);
        signalList.appendChild(row);
    });
    signals.appendChild(signalList);
    root.appendChild(signals);
}

async function sxRenderRecords(root) {
    const data = await sxCall('records', {});
    const pack = data || { forms: [], submissions: [], documents: [], approvals: [] };
    root.innerHTML = '';
    const pending = pack.approvals.filter((item) => item.status === 'pending').length;
    root.appendChild(sxStats([
        [pack.forms.length, 'Forms'],
        [pending, 'Approvals'],
        [pack.documents.length, 'Documents'],
        [pack.submissions.length, 'Submissions']
    ]));
    const questions = [];
    const split = sxEl('div', 'nk-split');
    const form = sxCard('Form', 'Applications, consent, and vendor requests. Answers land on the person.');
    const title = sxInput('sxFormTitle', 'Vendor application');
    const qLabel = sxInput('sxQLabel', 'Question');
    const qType = sxSelect('sxQType', [['text', 'Short text'], ['textarea', 'Long text'], ['email', 'Email'], ['number', 'Number']]);
    const qList = sxEl('div', 'sx-flow');
    const addQ = sxButton('Add question', 'btn-secondary');
    addQ.addEventListener('click', () => {
        const label = qLabel.value.trim();
        if (!label) return;
        questions.push({ key: label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''), label, type: qType.value });
        qLabel.value = '';
        qList.innerHTML = '';
        questions.forEach((question) => qList.appendChild(sxEl('p', 'nk-muted', question.label)));
    });
    const approval = sxSelect('sxFormApproval', [['0', 'File it'], ['1', 'Needs approval']]);
    const saveForm = sxButton('Publish form');
    saveForm.addEventListener('click', async () => {
        const saved = await sxCall('form_save', { title: title.value.trim(), questions, requiresApproval: approval.value === '1' });
        if (saved) sxRenderRecords(root);
    });
    form.append(sxField('Title', title), sxField('Question', qLabel), sxField('Answer type', qType), addQ, qList, sxField('After submit', approval), saveForm);
    const formList = sxEl('div', 'sx-list');
    if (!pack.forms.length) formList.appendChild(sxEmpty('No published forms yet.'));
    pack.forms.forEach((item) => {
        const row = sxEl('div', 'sx-tile');
        const copy = sxEl('div');
        copy.append(sxEl('strong', '', item.title), sxEl('span', '', item.requiresApproval ? 'Needs approval' : 'Filed on arrival'));
        row.append(copy, sxLink(item.url, 'Open'));
        formList.appendChild(row);
    });
    form.appendChild(formList);
    const docs = sxCard('Documents', 'A draft waits for approval. Approving it signs the record.');
    const docTitle = sxInput('sxDocTitle', 'Sponsorship letter');
    const docEmail = sxInput('sxDocEmail', 'person@example.com', 'email');
    const docBody = document.createElement('textarea');
    docBody.className = 'modern-input';
    docBody.rows = 4;
    const docBtn = sxButton('Save draft', 'btn-secondary');
    docBtn.addEventListener('click', async () => {
        const saved = await sxCall('document_save', { title: docTitle.value.trim(), email: docEmail.value.trim(), body: docBody.value.trim() });
        if (saved) sxRenderRecords(root);
    });
    docs.append(sxField('Title', docTitle), sxField('Person', docEmail), sxField('Body', docBody), docBtn);
    const docList = sxEl('div', 'sx-list');
    if (!pack.documents.length) docList.appendChild(sxEmpty('No documents yet.'));
    pack.documents.forEach((doc) => {
        const row = sxEl('div', 'sx-tile');
        const copy = sxEl('div');
        const meta = sxEl('span');
        meta.append(sxPill(doc.status, doc.status), document.createTextNode(doc.email || 'Unassigned'));
        copy.append(sxEl('strong', '', doc.title), meta);
        row.appendChild(copy);
        docList.appendChild(row);
    });
    docs.appendChild(docList);
    split.append(form, docs);
    root.appendChild(split);
    const queue = sxCard('Approvals and submissions', 'Finance sees registrations over the threshold. Communicators see forms that asked for review.');
    pack.approvals.filter((item) => item.status === 'pending').forEach((item) => {
        const row = sxEl('div', 'sx-tile');
        const copy = sxEl('div');
        const meta = sxEl('span');
        meta.append(sxPill(item.role || 'any', 'pending'));
        copy.append(sxEl('strong', '', item.title), meta);
        row.append(copy);
        const actions = sxEl('div', 'nk-actions');
        ['approved', 'rejected'].forEach((status) => {
            const button = sxButton(status === 'approved' ? 'Approve' : 'Reject', 'btn-ghost btn-small');
            button.addEventListener('click', async () => {
                const saved = await sxCall('approval_decide', { id: item.id, status });
                if (saved) sxRenderRecords(root);
            });
            actions.appendChild(button);
        });
        row.appendChild(actions);
        queue.appendChild(row);
    });
    const submissionList = sxEl('div', 'sx-list');
    pack.submissions.forEach((item) => {
        const row = sxEl('div', 'sx-tile');
        const copy = sxEl('div');
        const meta = sxEl('span');
        meta.append(sxPill(item.status, item.status));
        copy.append(sxEl('strong', '', item.form), sxEl('span', '', item.email), meta);
        row.appendChild(copy);
        submissionList.appendChild(row);
    });
    queue.appendChild(submissionList);
    if (!pack.approvals.length && !pack.submissions.length) queue.appendChild(sxEmpty('Nothing is waiting.'));
    root.appendChild(queue);
}

async function sxRenderSignals(root) {
    const data = await sxCall('signals', {});
    const pack = data || { signals: [] };
    root.innerHTML = '';
    const openSignals = pack.signals.filter((signal) => signal.status === 'open').length;
    const doneSignals = pack.signals.filter((signal) => signal.status !== 'open').length;
    const kinds = new Set(pack.signals.map((signal) => signal.kind)).size;
    root.appendChild(sxStats([
        [pack.signals.length, 'Signals'],
        [openSignals, 'Open'],
        [doneSignals, 'Cleared'],
        [kinds, 'Kinds']
    ]));
    const ask = sxCard('Ask this workspace', 'Who has not paid, which memberships are due, and what is waiting for approval.');
    const query = document.createElement('textarea');
    query.className = 'modern-input';
    query.rows = 3;
    query.placeholder = 'Who has not paid?';
    const answer = sxEl('div', 'nk-answer is-wide');
    answer.setAttribute('data-i18n-skip', '');
    const button = sxButton('Ask');
    button.addEventListener('click', async () => {
        const result = await sxCall('ask', { query: query.value.trim() });
        answer.textContent = result ? `${result.title}\n\n${result.answer}` : 'Ask again in a moment.';
    });
    const scan = sxButton('Scan the workspace', 'btn-secondary');
    scan.addEventListener('click', async () => {
        const result = await sxCall('signal_scan', {});
        if (result) sxRenderSignals(root);
    });
    const askActions = sxEl('div', 'nk-actions');
    askActions.append(button, scan);
    ask.append(sxField('Question', query), askActions, answer);
    root.appendChild(ask);
    const list = sxCard('Signals', 'Acting on a signal opens a task and clears it from this list.');
    const signalRows = sxEl('div', 'sx-list');
    if (!pack.signals.length) signalRows.appendChild(sxEmpty('Run a scan after registrations, payments, and quiet weeks.'));
    pack.signals.forEach((signal) => {
        const row = sxEl('div', 'sx-tile');
        const copy = sxEl('div');
        const meta = sxEl('span');
        meta.append(sxPill(signal.status, signal.status), document.createTextNode(signal.detail || ''));
        copy.append(sxEl('strong', '', signal.title), meta);
        if (signal.status === 'open') {
            const actions = sxEl('div', 'nk-actions');
            const act = sxButton('Make a task', 'btn-secondary btn-small');
            act.addEventListener('click', async () => {
                const saved = await sxCall('signal_act', { id: signal.id });
                if (saved) sxRenderSignals(root);
            });
            const done = sxButton('Done', 'btn-ghost btn-small');
            done.addEventListener('click', async () => {
                const saved = await sxCall('signal_act', { id: signal.id, done: 1 });
                if (saved) sxRenderSignals(root);
            });
            actions.append(act, done);
            row.append(copy, actions);
        } else {
            row.appendChild(copy);
        }
        signalRows.appendChild(row);
    });
    list.appendChild(signalRows);
    root.appendChild(list);
}

async function sxRenderConnect(root) {
    const data = await sxCall('connect', {});
    const pack = data || { brand: {}, fields: [], keys: [], webhooks: [], logs: [], roles: [], apiUrl: 'api.php' };
    const brand = pack.brand || {};
    root.innerHTML = '';
    root.appendChild(sxStats([
        [pack.fields.length, 'Custom fields'],
        [pack.keys.filter((key) => !key.revoked).length, 'Live keys'],
        [pack.webhooks.length, 'Webhooks'],
        [pack.roles.length, 'Desk roles']
    ]));
    const split = sxEl('div', 'nk-split');
    const identity = sxCard('Public identity', 'The name and colour on registration pages, certificates, and the member portal.');
    const publicName = sxInput('sxBrandName', 'Institution name');
    publicName.value = brand.publicName || '';
    const accent = sxInput('sxBrandAccent', '#0f6b4c');
    accent.value = brand.accent || '#0f6b4c';
    const sms = sxInput('sxSmsUrl', 'https://sms-gateway.example/send');
    sms.value = brand.smsUrl || '';
    const whatsapp = sxInput('sxWaUrl', 'https://whatsapp-gateway.example/send');
    whatsapp.value = brand.whatsappUrl || '';
    const approval = sxInput('sxApproval', '5000', 'number');
    approval.value = brand.approvalCents ? String(brand.approvalCents / 100) : '0';
    const quietStart = sxInput('sxQuietStart', '21', 'number');
    quietStart.value = String(brand.quietStart || 0);
    const quietEnd = sxInput('sxQuietEnd', '7', 'number');
    quietEnd.value = String(brand.quietEnd || 0);
    const saveBrand = sxButton('Save identity');
    saveBrand.addEventListener('click', async () => {
        const saved = await sxCall('brand_save', {
            publicName: publicName.value.trim(),
            accent: accent.value.trim(),
            smsUrl: sms.value.trim(),
            whatsappUrl: whatsapp.value.trim(),
            approvalAmount: approval.value,
            quietStart: Number(quietStart.value || 0),
            quietEnd: Number(quietEnd.value || 0)
        });
        if (saved) sxRenderConnect(root);
    });
    identity.append(sxField('Public name', publicName), sxField('Accent', accent), sxField('SMS gateway', sms), sxField('WhatsApp gateway', whatsapp), sxField('Approve registrations above (GHS)', approval), sxField('Quiet from (hour)', quietStart), sxField('Quiet until (hour)', quietEnd), saveBrand);
    const developer = sxCard('API and webhooks', pack.apiUrl || 'api.php');
    developer.appendChild(sxEl('p', 'nk-muted', 'Send Authorization: Bearer with a key. Resources: contacts, programs, memberships, signals, inbox, registrations.'));
    const keyLabel = sxInput('sxKeyLabel', 'Finance export');
    const keyBtn = sxButton('Create key', 'btn-secondary');
    const keyNote = sxEl('p', 'sx-key');
    keyNote.setAttribute('data-i18n-skip', '');
    const remembered = sessionStorage.getItem('sx_new_key');
    if (remembered) {
        keyNote.textContent = 'Copy this key now. It will not be shown again.\n' + remembered;
        sessionStorage.removeItem('sx_new_key');
    }
    keyBtn.addEventListener('click', async () => {
        const saved = await sxCall('key_create', { label: keyLabel.value.trim() });
        if (saved && saved.token) sessionStorage.setItem('sx_new_key', saved.token);
        if (saved) sxRenderConnect(root);
    });
    developer.append(sxField('Key label', keyLabel), keyBtn, keyNote);
    const keyList = sxEl('div', 'sx-list');
    pack.keys.forEach((key) => {
        const row = sxEl('div', 'sx-tile');
        const copy = sxEl('div');
        const meta = sxEl('span');
        meta.append(sxPill(key.revoked ? 'revoked' : 'live', key.revoked ? 'done' : 'active'), document.createTextNode(key.prefix + '…'));
        copy.append(sxEl('strong', '', key.label), meta);
        row.append(copy);
        if (!key.revoked) {
            const revoke = sxButton('Revoke', 'btn-ghost btn-small');
            revoke.addEventListener('click', async () => {
                const saved = await sxCall('key_revoke', { id: key.id });
                if (saved) sxRenderConnect(root);
            });
            row.appendChild(revoke);
        }
        keyList.appendChild(row);
    });
    developer.appendChild(keyList);
    const hookUrl = sxInput('sxHookUrl', 'https://example.com/hooks/studio');
    const hookBtn = sxButton('Add webhook', 'btn-secondary');
    hookBtn.addEventListener('click', async () => {
        const saved = await sxCall('webhook_save', { url: hookUrl.value.trim(), events: 'registration.created,payment.recorded,checkin,form.submitted,signal.opened,message.inbound' });
        if (saved && saved.secret && typeof showToast === 'function') showToast('Webhook secret: ' + saved.secret, 'info');
        if (saved) sxRenderConnect(root);
    });
    developer.append(sxField('Webhook address', hookUrl), hookBtn);
    const hookList = sxEl('div', 'sx-list');
    pack.webhooks.forEach((hook) => {
        const row = sxEl('div', 'sx-tile');
        const copy = sxEl('div');
        copy.append(sxEl('strong', '', hook.url), sxEl('span', '', hook.events || 'All events'));
        row.appendChild(copy);
        hookList.appendChild(row);
    });
    pack.logs.forEach((log) => {
        const row = sxEl('div', 'sx-tile');
        const copy = sxEl('div');
        copy.append(sxEl('strong', '', log.event), sxEl('span', '', 'HTTP ' + log.code));
        row.appendChild(copy);
        hookList.appendChild(row);
    });
    developer.appendChild(hookList);
    const exp = sxButton('Download workspace export');
    exp.addEventListener('click', async () => {
        const saved = await sxCall('export', {});
        if (!saved) return;
        const blob = new Blob([JSON.stringify(saved, null, 2)], { type: 'application/json' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'workspace-export.json';
        link.click();
    });
    developer.appendChild(exp);
    split.append(identity, developer);
    root.appendChild(split);
    const custom = sxEl('div', 'nk-split');
    const fields = sxCard('Custom fields', 'A campus, a startup stage, or a farm. Values travel with the export.');
    const fieldLabel = sxInput('sxFieldLabel', 'Campus');
    const fieldKey = sxInput('sxFieldKey', 'campus');
    const fieldType = sxSelect('sxFieldType', [['text', 'Text'], ['number', 'Number'], ['date', 'Date']]);
    const fieldBtn = sxButton('Add field');
    fieldBtn.addEventListener('click', async () => {
        const saved = await sxCall('custom_field_save', { label: fieldLabel.value.trim(), key: fieldKey.value.trim(), type: fieldType.value });
        if (saved) sxRenderConnect(root);
    });
    fields.append(sxField('Label', fieldLabel), sxField('Key', fieldKey), sxField('Type', fieldType), fieldBtn);
    const fieldList = sxEl('div', 'sx-list');
    if (!pack.fields.length) fieldList.appendChild(sxEmpty('No custom fields yet.'));
    pack.fields.forEach((field) => {
        const row = sxEl('div', 'sx-tile');
        const copy = sxEl('div');
        copy.append(sxEl('strong', '', field.label), sxEl('span', '', field.key + ' · ' + field.type));
        row.appendChild(copy);
        fieldList.appendChild(row);
    });
    fields.appendChild(fieldList);
    const valueEmail = sxInput('sxValueEmail', 'person@example.com', 'email');
    const valueField = sxSelect('sxValueField', pack.fields.length ? pack.fields.map((field) => [String(field.id), field.label]) : [['', 'Add a field first']]);
    const value = sxInput('sxValue', 'Value');
    const valueBtn = sxButton('Save value', 'btn-secondary');
    valueBtn.addEventListener('click', async () => {
        await sxCall('custom_value_save', { email: valueEmail.value.trim(), fieldId: Number(valueField.value), value: value.value.trim() });
    });
    fields.append(sxField('Person', valueEmail), sxField('Field', valueField), sxField('Value', value), valueBtn);
    const roles = sxCard('Desk roles', 'Communicator, finance, front desk, and auditor. Approvals show the role they are waiting on.');
    const roleEmail = sxInput('sxRoleEmail', 'teammate@example.com', 'email');
    const role = sxSelect('sxRole', [['communicator', 'Communicator'], ['finance', 'Finance'], ['front_desk', 'Front desk'], ['auditor', 'Auditor']]);
    const roleBtn = sxButton('Grant role');
    roleBtn.addEventListener('click', async () => {
        const saved = await sxCall('role_save', { email: roleEmail.value.trim(), role: role.value });
        if (saved) sxRenderConnect(root);
    });
    roles.append(sxField('Teammate', roleEmail), sxField('Role', role), roleBtn);
    const roleList = sxEl('div', 'sx-list');
    if (!pack.roles.length) roleList.appendChild(sxEmpty('No desk roles yet.'));
    pack.roles.forEach((item) => {
        const row = sxEl('div', 'sx-tile');
        const copy = sxEl('div');
        const meta = sxEl('span');
        meta.append(sxPill(item.role.replace('_', ' '), 'active'));
        copy.append(sxEl('strong', '', item.email), meta);
        row.appendChild(copy);
        roleList.appendChild(row);
    });
    roles.appendChild(roleList);
    custom.append(fields, roles);
    root.appendChild(custom);
}

const SX_PAGES = {
    programs: sxRenderPrograms,
    automate: sxRenderAutomate,
    channels: sxRenderChannels,
    members: sxRenderMembers,
    field: sxRenderField,
    records: sxRenderRecords,
    signals: sxRenderSignals,
    connect: sxRenderConnect
};

document.addEventListener('DOMContentLoaded', () => {
    const root = document.getElementById('sxRoot');
    const page = root && root.dataset.suite;
    if (page && SX_PAGES[page]) SX_PAGES[page](root);
});
