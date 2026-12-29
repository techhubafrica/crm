const TEMPLATES_KEY = 'tha_message_templates';
const EVENTS_KEY = 'tha_events';
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

function newId() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        return crypto.randomUUID();
    }
    return `id_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function extractEmails(text) {
    const matches = String(text || '').match(EMAIL_REGEX);
    if (!matches) return [];
    return [...new Set(matches.map((email) => email.toLowerCase().trim()))];
}

function uniqueEmails(list) {
    return [...new Set((list || []).map((email) => String(email || '').toLowerCase().trim()).filter(Boolean))];
}

function headerKey(value) {
    return String(value || '')
        .toLowerCase()
        .replace(/[_-]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function cleanPersonName(value) {
    return String(value || '')
        .replace(EMAIL_REGEX, ' ')
        .replace(/[<>"]/g, ' ')
        .replace(/^[\s,;:\-\/|]+|[\s,;:\-\/|]+$/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}

function looksLikeName(value) {
    const name = cleanPersonName(value);
    if (!name || name.length < 2) return false;
    if (/https?:\/\//i.test(name)) return false;
    if (/^\d+$/.test(name)) return false;
    return /[a-zA-ZÀ-ÿ]/.test(name);
}

const PROFILE_KEYS = ['gender', 'ethnicity', 'language', 'country', 'city', 'department', 'tags'];

function profileHeaderKey(cell) {
    const key = headerKey(cell);
    if (/gender|sex/.test(key)) return 'gender';
    if (/ethnic|race|heritage/.test(key)) return 'ethnicity';
    if (/language|locale|^lang$/.test(key)) return 'language';
    if (/country|nation/.test(key)) return 'country';
    if (/city|town/.test(key)) return 'city';
    if (/department|faculty|team|unit|branch|campus|division|office/.test(key)) return 'department';
    if (/tag|segment|group/.test(key)) return 'tags';
    return '';
}

function unitKindFromLabel(value) {
    const key = String(value || '').toLowerCase().trim();
    if (/^team/.test(key)) return 'team';
    if (/^branch/.test(key)) return 'branch';
    if (/^campus/.test(key)) return 'campus';
    if (/^division|^div\b/.test(key)) return 'division';
    if (/^department|^dept\b|^faculty/.test(key)) return 'department';
    return '';
}

const STUDIO_UNIT_KIND_LABELS = {
    department: 'Department',
    team: 'Team',
    branch: 'Branch',
    campus: 'Campus',
    division: 'Division'
};

const STUDIO_UNIT_KIND_ORDER = ['branch', 'campus', 'division', 'department', 'team'];

/** Parent kinds that make sense for each unit type when nesting the org tree. */
const STUDIO_UNIT_PARENT_PREFS = {
    department: ['branch', 'campus', 'division'],
    team: ['department', 'branch', 'campus', 'division'],
    branch: ['campus', 'division'],
    campus: ['division'],
    division: []
};

function studioUnitKindLabel(kind) {
    return STUDIO_UNIT_KIND_LABELS[kind] || String(kind || 'Unit');
}

function studioUnitParentLabel(kind) {
    if (kind === 'department') return 'Branch it belongs to';
    if (kind === 'team') return 'Department or branch it belongs to';
    if (kind === 'branch') return 'Campus or division it belongs to';
    if (kind === 'campus') return 'Division it belongs to';
    return 'Reports to';
}

function studioUnitParentBlank(kind) {
    if (kind === 'department') return 'Choose a branch';
    if (kind === 'team') return 'Choose a department or branch';
    if (kind === 'branch') return 'Choose a campus or division (optional)';
    if (kind === 'campus') return 'Top of the organization / choose a division';
    return 'Top of the organization';
}

/**
 * Fill a <select> with org units. options:
 * blank, blankValue, valueMode ('name'|'id'), exceptId, filterKinds, preferKinds, value, group
 */
function fillStudioUnitSelect(select, units, options = {}) {
    if (!select) return;
    const current = options.value != null ? String(options.value) : String(select.value || '');
    const valueMode = options.valueMode === 'id' ? 'id' : 'name';
    const exceptId = Number(options.exceptId || 0);
    const filterKinds = Array.isArray(options.filterKinds) ? options.filterKinds : null;
    const preferKinds = Array.isArray(options.preferKinds) ? options.preferKinds : STUDIO_UNIT_KIND_ORDER;
    const blank = options.blank === false ? null : (options.blank != null ? options.blank : 'Choose a unit');
    const blankValue = options.blankValue != null ? String(options.blankValue) : (valueMode === 'id' ? '0' : '');
    const group = options.group !== false;

    let list = (Array.isArray(units) ? units : []).filter((unit) => Number(unit.id) !== exceptId);
    if (filterKinds) list = list.filter((unit) => filterKinds.includes(unit.kind));

    const orderIndex = (kind) => {
        const index = preferKinds.indexOf(kind);
        return index >= 0 ? index : preferKinds.length + STUDIO_UNIT_KIND_ORDER.indexOf(kind);
    };
    list = list.slice().sort((a, b) => {
        const byKind = orderIndex(a.kind) - orderIndex(b.kind);
        if (byKind) return byKind;
        return String(a.name || '').localeCompare(String(b.name || ''));
    });

    select.innerHTML = '';
    if (blank != null) select.appendChild(new Option(blank, blankValue));

    if (!list.length) return;

    const appendOption = (host, unit) => {
        const value = valueMode === 'id' ? String(unit.id) : String(unit.name || '');
        const label = group
            ? unit.name
            : `${unit.name} (${studioUnitKindLabel(unit.kind)})`;
        host.appendChild(new Option(label, value));
    };

    if (!group) {
        list.forEach((unit) => appendOption(select, unit));
    } else {
        const seen = new Set();
        preferKinds.concat(STUDIO_UNIT_KIND_ORDER).forEach((kind) => {
            if (seen.has(kind)) return;
            seen.add(kind);
            const bucket = list.filter((unit) => unit.kind === kind);
            if (!bucket.length) return;
            const optgroup = document.createElement('optgroup');
            optgroup.label = studioUnitKindLabel(kind);
            bucket.forEach((unit) => appendOption(optgroup, unit));
            select.appendChild(optgroup);
        });
        list.filter((unit) => !seen.has(unit.kind)).forEach((unit) => appendOption(select, unit));
    }

    const match = [...select.options].find((option) => option.value === current);
    if (match) select.value = current;
    else if (blank != null) select.value = blankValue;
}

function isUnitNameHeader(cell) {
    const key = headerKey(cell);
    return /^(name|unit|department|dept|team|branch|campus|division|faculty|office)$/.test(key)
        || /department|unitname|teamname|branchname/.test(key);
}

function isUnitKindHeader(cell) {
    const key = headerKey(cell);
    return /^(type|kind|category|unittype)$/.test(key);
}

function isUnitParentHeader(cell) {
    const key = headerKey(cell);
    return /parent|reportsto|under|belongs/.test(key);
}

function extractUnitsFromRows(rows, options = {}) {
    const defaultKind = unitKindFromLabel(options.defaultKind) || 'department';
    if (!Array.isArray(rows) || !rows.length) return { units: [], columnLabel: '' };

    const header = (rows[0] || []).map((cell) => String(cell || '').trim());
    let nameIndex = header.findIndex((cell) => isUnitNameHeader(cell));
    let kindIndex = header.findIndex((cell) => isUnitKindHeader(cell));
    let parentIndex = header.findIndex((cell) => isUnitParentHeader(cell));
    let startRow = 0;

    const headerLooksLikeTitle = nameIndex >= 0
        || kindIndex >= 0
        || parentIndex >= 0
        || header.some((cell) => isEmailHeader(cell) || isNameHeader(cell));

    if (headerLooksLikeTitle) {
        startRow = 1;
        if (nameIndex < 0) {
            // Prefer first non-kind/parent column as the name.
            nameIndex = header.findIndex((cell, index) => index !== kindIndex && index !== parentIndex && String(cell || '').trim());
        }
    } else {
        nameIndex = 0;
        startRow = 0;
    }

    if (nameIndex < 0) nameIndex = 0;

    const seen = new Map();
    rows.slice(startRow).forEach((row) => {
        const name = String((row && row[nameIndex]) || '').trim();
        if (!name || /^name$/i.test(name)) return;
        const kindRaw = kindIndex >= 0 ? String(row[kindIndex] || '').trim() : '';
        const kindFromFile = Boolean(unitKindFromLabel(kindRaw));
        const kind = kindFromFile ? unitKindFromLabel(kindRaw) : defaultKind;
        const parent = parentIndex >= 0 ? String(row[parentIndex] || '').trim() : '';
        const key = name.toLowerCase();
        if (!seen.has(key)) {
            seen.set(key, { name, kind, parent, kindFromFile });
        }
    });

    return {
        units: [...seen.values()],
        columnLabel: header[nameIndex] || 'Name'
    };
}

async function readSpreadsheetRows(file) {
    const name = String(file && file.name || '').toLowerCase();
    if (!file) return [];
    if (/\.(xlsx|xls|ods)$/i.test(name)) {
        if (typeof XLSX === 'undefined') {
            throw new Error('Excel support failed to load. Save the sheet as CSV and try again.');
        }
        const buffer = await readFileAsArrayBuffer(file);
        const workbook = XLSX.read(buffer, { type: 'array' });
        const first = workbook.SheetNames && workbook.SheetNames[0];
        if (!first) return [];
        return XLSX.utils.sheet_to_json(workbook.Sheets[first], { header: 1, raw: false, defval: '' });
    }
    if (!/\.(csv|txt|tsv)$/i.test(name) && file.type && !/csv|text|excel|spreadsheet/i.test(file.type)) {
        throw new Error('Please upload a .csv, .txt, or Excel file.');
    }
    const text = await readFileAsText(file);
    return parseDelimitedRows(text);
}

async function extractUnitsFromUpload(file, options = {}) {
    const rows = await readSpreadsheetRows(file);
    return extractUnitsFromRows(rows, options);
}

function profileFromPerson(item) {
    const profile = {};
    if (!item || typeof item !== 'object') return profile;
    PROFILE_KEYS.forEach((key) => {
        const value = String(item[key] || '').trim();
        if (value) profile[key] = value;
    });
    if (item.custom && typeof item.custom === 'object' && !Array.isArray(item.custom)) {
        profile.custom = { ...item.custom };
    }
    return profile;
}

function uniquePeople(list) {
    const map = new Map();
    (list || []).forEach((item) => {
        const email = String((item && item.email) || item || '').toLowerCase().trim();
        if (!email) return;
        const name = looksLikeName(item && item.name) ? cleanPersonName(item.name) : '';
        const profile = profileFromPerson(item);
        const prev = map.get(email);
        if (!prev) {
            map.set(email, { name, email, ...profile });
            return;
        }
        if (!prev.name && name) prev.name = name;
        Object.assign(prev, profileFromPerson(prev), profile);
    });
    return [...map.values()];
}

function formatRecipientLine(person) {
    const email = String((person && person.email) || '').toLowerCase().trim();
    if (!email) return '';
    const name = looksLikeName(person && person.name) ? cleanPersonName(person.name) : '';
    return name ? `${name}, ${email}` : email;
}

function formatPeopleList(people) {
    return uniquePeople(people).map(formatRecipientLine).filter(Boolean).join('\n');
}

function parseRecipientLine(line) {
    const text = String(line || '').trim();
    if (!text) return [];

    const emails = extractEmails(text);
    if (!emails.length) return [];

    const compact = text.replace(/[<>]/g, '').trim();
    if (emails.length === 1 && compact.toLowerCase() === emails[0]) {
        return [{ name: '', email: emails[0] }];
    }

    const comma = text.lastIndexOf(',');
    if (comma >= 0) {
        const left = text.slice(0, comma).trim();
        const right = text.slice(comma + 1).trim();
        const rightEmails = extractEmails(right);
        const leftEmails = extractEmails(left);
        if (rightEmails.length === 1 && !leftEmails.length) {
            return [{
                name: looksLikeName(left) ? cleanPersonName(left) : '',
                email: rightEmails[0]
            }];
        }
    }

    let hyphen = text.lastIndexOf('-');
    while (hyphen >= 0) {
        const left = text.slice(0, hyphen).trim();
        const right = text.slice(hyphen + 1).trim();
        const rightEmails = extractEmails(right);
        const rightIsBareEmail = rightEmails.length === 1
            && right.replace(/[<>]/g, '').trim().toLowerCase() === rightEmails[0];
        if (rightIsBareEmail && looksLikeName(left) && !extractEmails(left).length) {
            return [{ name: cleanPersonName(left), email: rightEmails[0] }];
        }
        hyphen = text.lastIndexOf('-', hyphen - 1);
    }

    if (emails.length === 1) {
        const name = cleanPersonName(text);
        return [{ name: looksLikeName(name) ? name : '', email: emails[0] }];
    }

    return emails.map((email) => ({ name: '', email }));
}

function parseRecipients(text) {
    const source = String(text || '');
    const fromLines = source.split(/\r?\n/).flatMap(parseRecipientLine);
    if (fromLines.length) return uniquePeople(fromLines);
    return uniquePeople(extractEmails(source).map((email) => ({ name: '', email })));
}

function recipientDisplayName(person) {
    return looksLikeName(person && person.name) ? cleanPersonName(person.name) : '';
}

function isEmailHeader(value) {
    const name = headerKey(value);
    if (!name) return false;
    return (
        name === 'mail' ||
        name === 'email' ||
        name === 'emails' ||
        name === 'e mail' ||
        name === 'email address' ||
        name === 'email addresses' ||
        name === 'mail address' ||
        /e-?mail/.test(name)
    );
}

function findBestEmailHeaderIndex(header) {
    const exactPrimary = new Set(['email', 'emails', 'e mail', 'email address', 'email addresses', 'your email', 'your email address', 'mail', 'mail address']);
    const exactIdx = header.findIndex((cell) => exactPrimary.has(headerKey(cell)));
    if (exactIdx >= 0) return exactIdx;
    const nonSecondary = header.findIndex((cell) => {
        const k = headerKey(cell);
        return isEmailHeader(cell) && !/\b(guardian|parent|emergency|backup|secondary|alt|alternative|supervisor|manager|referrer|reference)\b/.test(k);
    });
    if (nonSecondary >= 0) return nonSecondary;
    return header.findIndex((cell) => isEmailHeader(cell));
}

function isNameHeader(value) {
    const name = headerKey(value);
    if (!name) return false;
    if (/\b(company|organization|organisation|institution|school|university|college|team|project|event|business|branch|department|unit|program|programme|course|file|domain|sender|group|startup|org|product|brand|track|club|church|ministry)\b/.test(name)) {
        return false;
    }
    if (
        name === 'name' ||
        name === 'names' ||
        name === 'full name' ||
        name === 'full names' ||
        name === 'fullname' ||
        name === 'fullnames' ||
        name === 'your name' ||
        name === 'your full name' ||
        name === 'recipient' ||
        name === 'recipient name' ||
        name === 'contact' ||
        name === 'contact name' ||
        name === 'attendee' ||
        name === 'attendee name' ||
        name === 'participant' ||
        name === 'participant name' ||
        name === 'applicant' ||
        name === 'applicant name' ||
        name === 'applicant full name' ||
        name === 'candidate name' ||
        name === 'student name' ||
        name === 'member name' ||
        name === 'client name' ||
        name === 'employee name' ||
        name === 'staff name' ||
        name === 'person' ||
        name === 'display name'
    ) {
        return true;
    }
    if (/\bfull\s*names?\b/.test(name)) return true;
    if (/^(your|applicant|participant|attendee|student|member|client|employee|staff|candidate|recipient|contact)\b.*\bnames?$/.test(name)) {
        return true;
    }
    return false;
}

function findBestNameHeaderIndex(header) {
    const exactFull = new Set(['full name', 'fullname', 'full names', 'fullnames', 'name', 'names', 'your full name', 'your name']);
    const idx = header.findIndex((cell) => exactFull.has(headerKey(cell)));
    if (idx >= 0) return idx;
    return header.findIndex((cell) => isNameHeader(cell));
}

function isFirstNameHeader(value) {
    const name = headerKey(value);
    return name === 'first name' || name === 'firstname' || name === 'given name' || name === 'first' || name === 'fname';
}

function isLastNameHeader(value) {
    const name = headerKey(value);
    return name === 'last name' || name === 'lastname' || name === 'surname' || name === 'family name' || name === 'last' || name === 'lname';
}

function looksLikeEmailCell(value) {
    return extractEmails(value).length > 0;
}

function detectDelimiter(text) {
    const first = String(text || '').split(/\r?\n/).find((line) => line.trim()) || '';
    const options = [
        [',', (first.match(/,/g) || []).length],
        [';', (first.match(/;/g) || []).length],
        ['\t', (first.match(/\t/g) || []).length],
        ['|', (first.match(/\|/g) || []).length]
    ].sort((a, b) => b[1] - a[1]);
    return options[0][1] > 0 ? options[0][0] : ',';
}

function parseDelimitedRows(text) {
    const source = String(text || '').replace(/^\uFEFF/, '');
    if (!source.trim()) return [];
    const delim = detectDelimiter(source);
    const rows = [];
    let row = [];
    let cell = '';
    let inQuotes = false;

    for (let i = 0; i < source.length; i++) {
        const ch = source[i];
        if (inQuotes) {
            if (ch === '"') {
                if (source[i + 1] === '"') {
                    cell += '"';
                    i += 1;
                } else {
                    inQuotes = false;
                }
            } else {
                cell += ch;
            }
            continue;
        }
        if (ch === '"') {
            inQuotes = true;
            continue;
        }
        if (ch === delim) {
            row.push(cell);
            cell = '';
            continue;
        }
        if (ch === '\n') {
            row.push(cell);
            rows.push(row);
            row = [];
            cell = '';
            continue;
        }
        if (ch === '\r') continue;
        cell += ch;
    }
    if (cell.length || row.length) {
        row.push(cell);
        rows.push(row);
    }
    return rows.filter((item) => item.some((value) => String(value || '').trim()));
}

function bestEmailColumnIndex(rows, preferredIndex = -1) {
    if (!rows.length) return -1;
    const colCount = rows.reduce((max, row) => Math.max(max, row.length), 0);
    let bestIndex = preferredIndex;
    let bestCount = -1;
    for (let col = 0; col < colCount; col++) {
        let count = 0;
        rows.forEach((row) => {
            if (looksLikeEmailCell(row[col])) count += 1;
        });
        if (count > bestCount) {
            bestCount = count;
            bestIndex = col;
        }
    }
    return bestCount > 0 ? bestIndex : preferredIndex;
}

function emptyPeopleResult() {
    return { emails: [], people: [], columnLabel: '' };
}

function nameFromRow(row, { nameIndex, firstIndex, lastIndex, emailIndex, strictColumns = false }) {
    if (nameIndex >= 0) {
        const named = cleanPersonName(row[nameIndex]);
        if (looksLikeName(named)) return named;
    }
    const first = firstIndex >= 0 ? cleanPersonName(row[firstIndex]) : '';
    const last = lastIndex >= 0 ? cleanPersonName(row[lastIndex]) : '';
    const combined = [first, last].filter(Boolean).join(' ');
    if (looksLikeName(combined)) return combined;

    const fromEmailCell = parseRecipientLine(row[emailIndex] || '')[0];
    if (fromEmailCell && fromEmailCell.name) return fromEmailCell.name;

    /* When the sheet has multiple named columns or strict Name+Email mode is active, never pull unrelated columns (like Organization, City, or Track) as a person's name. */
    if (strictColumns || nameIndex >= 0 || firstIndex >= 0 || lastIndex >= 0) {
        return '';
    }

    for (let i = 0; i < (row || []).length; i++) {
        if (i === emailIndex || i === firstIndex || i === lastIndex || i === nameIndex) continue;
        if (looksLikeEmailCell(row[i])) continue;
        const candidate = cleanPersonName(row[i]);
        if (looksLikeName(candidate)) return candidate;
    }
    return '';
}

function extractEmailsFromRows(rows, options = {}) {
    if (!Array.isArray(rows) || !rows.length) {
        return emptyPeopleResult();
    }

    const nameAndEmailOnly = Boolean(options && options.nameAndEmailOnly);
    const header = (rows[0] || []).map((cell) => String(cell || '').trim());
    const namedIndex = findBestEmailHeaderIndex(header);
    let columnIndex = namedIndex;
    let startRow = namedIndex >= 0 && !looksLikeEmailCell(header[namedIndex]) ? 1 : 0;

    if (columnIndex < 0) {
        columnIndex = bestEmailColumnIndex(rows);
        startRow = 0;
        if (columnIndex >= 0 && isEmailHeader(header[columnIndex])) startRow = 1;
    }

    if (columnIndex < 0) {
        const people = parseRecipients(rows.map((row) => (row || []).join(' ')).join('\n'));
        return {
            emails: people.map((person) => person.email),
            people,
            columnLabel: people.length ? 'the file' : ''
        };
    }

    let nameIndex = findBestNameHeaderIndex(header);
    let firstIndex = header.findIndex((cell) => isFirstNameHeader(cell));
    let lastIndex = header.findIndex((cell) => isLastNameHeader(cell));
    const hasHeaderRow = startRow === 1 || nameIndex >= 0 || firstIndex >= 0 || lastIndex >= 0;
    const multiColumn = header.filter(Boolean).length > 2;
    const strictColumns = nameAndEmailOnly || (hasHeaderRow && multiColumn);

    const profileIndexes = {};
    if (!nameAndEmailOnly) {
        header.forEach((cell, index) => {
            const key = profileHeaderKey(cell);
            if (key) profileIndexes[key] = index;
        });
    }
    if (startRow === 0 && nameIndex < 0 && firstIndex < 0) {
        const other = (rows[0] || []).map((_, index) => index).filter((index) => index !== columnIndex);
        if (other.length === 1) nameIndex = other[0];
    }

    const people = uniquePeople(rows.slice(startRow).flatMap((row) => {
        const emailCell = String(row[columnIndex] || '');
        const parsedCell = parseRecipientLine(emailCell);
        const columnName = nameFromRow(row, {
            nameIndex,
            firstIndex,
            lastIndex,
            emailIndex: columnIndex,
            strictColumns
        });

        if (nameAndEmailOnly) {
            if (parsedCell.length === 1) {
                return [{ name: columnName || parsedCell[0].name, email: parsedCell[0].email }];
            }
            if (parsedCell.length > 1) {
                return parsedCell.map((p) => ({ name: p.name || columnName, email: p.email }));
            }
            /* In Name + Email mode with a detected Email column, ignore rows whose Email column cell is empty rather than scraping other columns. */
            return [];
        }

        const profile = {};
        const custom = {};
        Object.entries(profileIndexes).forEach(([key, index]) => {
            const value = String(row[index] || '').trim();
            if (value) profile[key] = value;
        });
        if (startRow === 1) {
            header.forEach((cell, index) => {
                if (!cell || index === columnIndex || index === nameIndex || index === firstIndex || index === lastIndex) return;
                if (profileHeaderKey(cell) || isEmailHeader(cell) || isNameHeader(cell)) return;
                const value = String(row[index] || '').trim();
                if (value) custom[cell] = value;
            });
        }
        if (parsedCell.length === 1) {
            return [{ name: columnName || parsedCell[0].name, email: parsedCell[0].email, ...profile, custom }];
        }
        if (parsedCell.length > 1) return parsedCell;

        if (strictColumns) return [];
        const joined = (row || []).map((cell) => String(cell || '').trim()).filter(Boolean).join(', ');
        return parseRecipientLine(joined);
    }));

    if (!people.length && !nameAndEmailOnly) {
        const fallback = parseRecipients(rows.map((row) => (row || []).join(' ')).join('\n'));
        return {
            emails: fallback.map((person) => person.email),
            people: fallback,
            columnLabel: fallback.length ? 'the file' : ''
        };
    }

    const emailColLabel = header[columnIndex] && isEmailHeader(header[columnIndex])
        ? header[columnIndex]
        : `column ${columnIndex + 1}`;
    const nameColLabel = nameIndex >= 0
        ? header[nameIndex]
        : (firstIndex >= 0 ? [header[firstIndex], lastIndex >= 0 ? header[lastIndex] : ''].filter(Boolean).join(' + ') : '');
    const label = nameAndEmailOnly && nameColLabel
        ? `${nameColLabel} & ${emailColLabel}`
        : emailColLabel;
    return { emails: people.map((person) => person.email), people, columnLabel: label };
}

function extractEmailsFromSpreadsheetText(text, options = {}) {
    const rows = parseDelimitedRows(text);
    if (rows.length > 1 || (rows[0] && rows[0].length > 1)) {
        return extractEmailsFromRows(rows, options);
    }
    const people = parseRecipients(text);
    return {
        emails: people.map((person) => person.email),
        people,
        columnLabel: people.length ? 'the file' : ''
    };
}

function extractEmailsFromWorkbook(workbook, options = {}) {
    if (!workbook || !workbook.SheetNames || !workbook.SheetNames.length) {
        return emptyPeopleResult();
    }
    const collected = [];
    let columnLabel = '';
    workbook.SheetNames.forEach((name) => {
        const sheet = workbook.Sheets[name];
        if (!sheet || typeof XLSX === 'undefined') return;
        const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: '' });
        const result = extractEmailsFromRows(rows, options);
        if (result.people.length && !columnLabel) {
            columnLabel = result.columnLabel ? `${result.columnLabel} (${name})` : name;
        }
        collected.push(...result.people);
    });
    const people = uniquePeople(collected);
    return { emails: people.map((person) => person.email), people, columnLabel };
}

function readFileAsText(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Could not read that file.'));
        reader.readAsText(file);
    });
}

function readFileAsArrayBuffer(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Could not read that file.'));
        reader.readAsArrayBuffer(file);
    });
}

async function extractEmailsFromUpload(file, options = {}) {
    const name = String(file && file.name || '').toLowerCase();
    if (!file) return emptyPeopleResult();

    if (/\.(xlsx|xls|ods)$/i.test(name)) {
        if (typeof XLSX === 'undefined') {
            throw new Error('Excel support failed to load. Save the sheet as CSV and try again.');
        }
        const buffer = await readFileAsArrayBuffer(file);
        const workbook = XLSX.read(buffer, { type: 'array' });
        return extractEmailsFromWorkbook(workbook, options);
    }

    if (!/\.(csv|txt|tsv)$/i.test(name) && file.type && !/csv|text|excel|spreadsheet/i.test(file.type)) {
        throw new Error('Please upload a .csv, .txt, or Excel file.');
    }

    const text = await readFileAsText(file);
    return extractEmailsFromSpreadsheetText(text, options);
}

function chunkList(list, size) {
    const n = Math.max(1, Math.floor(Number(size) || 1));
    const chunks = [];
    const items = Array.isArray(list) ? list : [];
    for (let i = 0; i < items.length; i += n) {
        chunks.push(items.slice(i, i + n));
    }
    return chunks;
}

function loadJsonList(key) {
    try {
        const parsed = JSON.parse(localStorage.getItem(key) || '[]');
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        localStorage.removeItem(key);
        return [];
    }
}

function slugify(name) {
    return String(name || '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'item';
}

function downloadFile(filename, content, mime = 'text/plain') {
    const blob = new Blob([content], { type: `${mime};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

function applyTemplateVars(text, vars = {}) {
    return String(text || '').replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (match, key) => {
        return Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key] != null ? vars[key] : '') : match;
    });
}

function personalizeCampaignCopy(subject, message, person) {
    const name = recipientDisplayName(person);
    const vars = {
        to_name: name || 'there',
        recipient_name: name || 'there',
        name: name || 'there'
    };
    let nextSubject = applyTemplateVars(subject, vars);
    let nextMessage = applyTemplateVars(message, vars);
    const usedNamePlaceholder = /\{\{\s*(to_name|recipient_name|name)\s*\}\}/i.test(String(message || ''));
    if (!usedNamePlaceholder && name) {
        const parts = splitNoReplyNotice(nextMessage);
        if (!/^\s*(dear|hi\b|hello\b)/i.test(parts.body)) {
            const greeted = `Dear ${name},\n\n${parts.body}`;
            nextMessage = parts.notice ? `${parts.notice}\n\n${greeted}` : greeted;
        }
    }
    return { subject: nextSubject, message: nextMessage };
}

function escapeHtml(text) {
    return String(text || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function isPublicLogoUrl(value) {
    return /^https?:\/\//i.test(String(value || '').trim());
}

function isCompactLogoDataUrl(value) {
    const logo = String(value || '').trim();
    return /^data:image\/(jpeg|jpg|png|gif|webp);base64,/i.test(logo) && logo.length < 400000;
}

function isEmbeddableLogo(value) {
    return isPublicLogoUrl(value) || isCompactLogoDataUrl(value);
}

function splitNoReplyNotice(message) {
    const legacy = 'This inbox is not monitored. You will not receive a reply.';
    const text = String(message || '');
    if (text.toLowerCase().startsWith(legacy.toLowerCase())) {
        return {
            notice: '',
            body: text.slice(legacy.length).replace(/^\s+/, '')
        };
    }
    return { notice: '', body: text };
}

function trackingPixelHtml(pixelUrl) {
    const src = String(pixelUrl || '').trim();
    if (!/^https?:\/\//i.test(src)) return '';
    return `<img src="${escapeHtml(src)}" width="1" height="1" alt="" border="0" style="display:block;width:1px;height:1px;border:0;line-height:1px;" />`;
}

function buildMessageHtml(message, logoUrl, pixelUrl) {
    const parts = splitNoReplyNotice(message);
    const noticeHtml = parts.notice
        ? `<p style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.55;color:#0f172a;margin:0 0 16px 0;">${escapeHtml(parts.notice)}</p>`
        : '';
    const body = escapeHtml(parts.body).replace(/\n/g, '<br>');
    let image = '';
    const logo = String(logoUrl || '').trim();
    if (isPublicLogoUrl(logo)) {
        const alt = typeof studioSender === 'function' ? studioSender().fromName : 'Logo';
        image = `<p><img src="${escapeHtml(logo)}" alt="${escapeHtml(alt)}" style="max-width:220px;height:auto;margin:0 0 16px 0;display:block;" /></p>`;
    }
    const readUrl = pixelUrl ? `${pixelUrl}${pixelUrl.includes('?') ? '&' : '?'}e=read` : '';
    return `${noticeHtml}${image}<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.55;color:#0f172a;">${body}</div>${trackingPixelHtml(pixelUrl)}${trackingPixelHtml(readUrl)}`;
}

function workspaceBrandLogo() {
    const workspace = typeof readStudioWorkspace === 'function' ? readStudioWorkspace() : null;
    return workspace && workspace.brand && workspace.brand.logoUrl ? String(workspace.brand.logoUrl) : '';
}

function resolveLogo(template) {
    return (
        workspaceBrandLogo() ||
        (template && (template.logoUrl || template.logoDataUrl)) ||
        ''
    );
}

let brandLogoDataUrlPromise = null;

function getBrandLogoDataUrl() {
    const logo = workspaceBrandLogo();
    if (!logo) return Promise.resolve('');
    if (!brandLogoDataUrlPromise) {
        brandLogoDataUrlPromise = fetch(logo)
            .then((response) => {
                if (!response.ok) throw new Error('Logo file missing');
                return response.blob();
            })
            .then((blob) => new Promise((resolve, reject) => {
                const image = new Image();
                const objectUrl = URL.createObjectURL(blob);
                image.onload = () => {
                    URL.revokeObjectURL(objectUrl);
                    resolve(compressLogoImage(image));
                };
                image.onerror = () => {
                    URL.revokeObjectURL(objectUrl);
                    reject(new Error('Could not read logo'));
                };
                image.src = objectUrl;
            }))
            .catch(() => '');
    }
    return brandLogoDataUrlPromise;
}

async function resolveSendableLogo(template) {
    const candidates = [
        template && template.logoUrl,
        template && template.logoDataUrl
    ];
    const hosted = candidates.find((value) => isPublicLogoUrl(value));
    if (hosted) return hosted.trim();
    const compact = candidates.find((value) => isCompactLogoDataUrl(value));
    if (compact) return compact.trim();
    return getBrandLogoDataUrl();
}

function compressLogoImage(image) {
    let max = 480;
    let quality = 0.84;
    let best = '';
    for (let attempt = 0; attempt < 6; attempt += 1) {
        const longest = Math.max(image.width, image.height, 1);
        const scale = Math.min(1, max / longest);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext('2d');
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        best = canvas.toDataURL('image/jpeg', quality);
        if (best.length < 140000) return best;
        max = Math.round(max * 0.78);
        quality = Math.max(0.55, quality - 0.06);
    }
    return best.length < 400000 ? best : '';
}

function fileToLogoDataUrl(file) {
    return new Promise((resolve, reject) => {
        if (!file || !file.type.startsWith('image/')) {
            reject(new Error('Please choose a PNG, JPG, or SVG image.'));
            return;
        }
        const image = new Image();
        const objectUrl = URL.createObjectURL(file);
        image.onload = () => {
            URL.revokeObjectURL(objectUrl);
            const compact = compressLogoImage(image);
            if (!compact) {
                reject(new Error('That image is too large to embed. Use a smaller logo or a public https URL.'));
                return;
            }
            resolve(compact);
        };
        image.onerror = () => {
            URL.revokeObjectURL(objectUrl);
            reject(new Error('Could not read that image.'));
        };
        image.src = objectUrl;
    });
}

const LIBRARY_TOMBSTONE_KEY = 'tha_library_tombstones';
const LIBRARY_SEEDED_KEY = 'tha_library_seeded';
const pendingLibraryUpserts = new Map();
let libraryPushDepth = 0;
let libraryPushChain = Promise.resolve();
let sharedLibraryAvailable = null;
let sharedLibraryOfflineNotice = false;
let sharedLibrarySignature = '';
let sharedLibraryReadyPromise = null;
let refreshInFlight = null;
let librarySyncTimer = null;

function sharedLibraryUrl() {
    if (typeof workspaceLibraryUrl === 'function') return workspaceLibraryUrl();
    if (typeof window === 'undefined' || !window.location) return '';
    if (!/^https?:$/i.test(window.location.protocol)) return '';
    try {
        return new URL('library.php', window.location.href).href;
    } catch {
        return '';
    }
}

function libraryWriteKey() {
    return typeof LIBRARY_WRITE_KEY === 'string' ? LIBRARY_WRITE_KEY : '';
}

function emptyLibraryTombstones() {
    return { templates: {}, events: {}, history: {}, historyEmails: {} };
}

function loadLibraryTombstones() {
    try {
        const parsed = JSON.parse(localStorage.getItem(LIBRARY_TOMBSTONE_KEY) || '{}');
        return {
            templates: parsed && parsed.templates && typeof parsed.templates === 'object' ? parsed.templates : {},
            events: parsed && parsed.events && typeof parsed.events === 'object' ? parsed.events : {},
            history: parsed && parsed.history && typeof parsed.history === 'object' ? parsed.history : {},
            historyEmails: parsed && parsed.historyEmails && typeof parsed.historyEmails === 'object' ? parsed.historyEmails : {}
        };
    } catch {
        return emptyLibraryTombstones();
    }
}

function saveLibraryTombstones(tombstones) {
    localStorage.setItem(LIBRARY_TOMBSTONE_KEY, JSON.stringify(tombstones));
}

function rememberLibraryTombstone(kind, id) {
    const tombstones = loadLibraryTombstones();
    if (!tombstones[kind]) tombstones[kind] = {};
    tombstones[kind][id] = Date.now();
    if (kind === 'history' && tombstones.historyEmails) {
        delete tombstones.historyEmails[id];
    }
    saveLibraryTombstones(tombstones);
}

function clearLibraryTombstone(kind, id) {
    const tombstones = loadLibraryTombstones();
    if (!tombstones[kind] || !tombstones[kind][id]) return;
    delete tombstones[kind][id];
    saveLibraryTombstones(tombstones);
}

function rememberHistoryEmailTombstones(entryId, emails) {
    const id = String(entryId || '');
    if (!id) return;
    const tombstones = loadLibraryTombstones();
    if (!tombstones.historyEmails[id]) tombstones.historyEmails[id] = {};
    const now = Date.now();
    (emails || []).forEach((email) => {
        const key = historyEmailKey(email);
        if (key) tombstones.historyEmails[id][key] = now;
    });
    saveLibraryTombstones(tombstones);
}

function clearHistoryEmailTombstones(entryId, emails) {
    const id = String(entryId || '');
    const tombstones = loadLibraryTombstones();
    if (!id || !tombstones.historyEmails[id]) return;
    if (!emails) {
        delete tombstones.historyEmails[id];
        saveLibraryTombstones(tombstones);
        return;
    }
    (emails || []).forEach((email) => {
        delete tombstones.historyEmails[id][historyEmailKey(email)];
    });
    if (!Object.keys(tombstones.historyEmails[id]).length) delete tombstones.historyEmails[id];
    saveLibraryTombstones(tombstones);
}

function historyEmailTombstonesFor(entryId) {
    const blocked = loadLibraryTombstones().historyEmails[String(entryId || '')] || {};
    return blocked && typeof blocked === 'object' ? blocked : {};
}

function stripTombstonedHistoryEmails(entry) {
    if (!entry || !entry.id) return entry;
    const blocked = historyEmailTombstonesFor(entry.id);
    const blockedKeys = Object.keys(blocked);
    if (!blockedKeys.length) return entry;
    const remove = new Set(blockedKeys);
    const keepEmail = (email) => !remove.has(historyEmailKey(email));
    const recipients = (entry.recipients || []).filter(keepEmail);
    const succeededEmails = succeededEmailsFromEntry(entry).filter(keepEmail);
    const failedEmails = failedEmailsFromEntry(entry).filter(keepEmail);
    const pendingEmails = (entry.pendingEmails || []).filter(keepEmail);
    const failedDetails = (entry.failedDetails || []).filter((line) => {
        const text = String(line || '');
        const cut = text.includes(' — ') ? text.split(' — ')[0] : text.split(' - ')[0];
        return keepEmail(cut);
    });
    const recipientOpens = {};
    Object.entries(recipientOpensFromEntry(entry)).forEach(([email, rec]) => {
        if (keepEmail(email)) recipientOpens[email] = rec;
    });
    return {
        ...entry,
        recipients,
        succeededEmails,
        failedEmails,
        pendingEmails,
        failedDetails,
        recipientOpens,
        success: succeededEmails.length,
        failed: failedEmails.length
    };
}

function librarySignature(templates, events) {
    const part = (list) => (list || [])
        .map((item) => [
            item && item.id,
            item && item.updatedAt,
            item && item.name,
            item && item.message ? item.message.length : 0,
            item && item.emails ? item.emails.length : 0
        ].join(':'))
        .sort()
        .join('|');
    const settings = typeof sharedSettingsSignature === 'function' ? sharedSettingsSignature() : '';
    return `${part(templates)}#${part(events)}#${settings}`;
}

function applySharedLists(templates, events, settings, options = {}) {
    const nextTemplates = Array.isArray(templates) ? templates : [];
    const nextEvents = Array.isArray(events) ? events : [];
    if (settings && typeof applySharedSettings === 'function') applySharedSettings(settings, options);
    const signature = librarySignature(nextTemplates, nextEvents);
    localStorage.setItem(TEMPLATES_KEY, JSON.stringify(nextTemplates));
    localStorage.setItem(EVENTS_KEY, JSON.stringify(nextEvents));
    if (signature === sharedLibrarySignature) return false;
    sharedLibrarySignature = signature;
    document.dispatchEvent(new CustomEvent('tha-library-changed'));
    return true;
}

function templateForShare(item) {
    const logoDataUrl = isCompactLogoDataUrl(item && item.logoDataUrl) ? item.logoDataUrl : '';
    return {
        id: item.id,
        name: item.name || '',
        subject: item.subject || '',
        message: item.message || '',
        logoUrl: item.logoUrl || '',
        logoDataUrl,
        createdAt: item.createdAt || 0,
        updatedAt: item.updatedAt || 0
    };
}

function eventForShare(item) {
    const people = uniquePeople(item && (item.people || item.emails) || []).map((person) => ({
        name: person.name || '',
        email: person.email
    }));
    return {
        id: item.id,
        name: item.name || '',
        description: item.description || '',
        people,
        emails: people.map((person) => person.email),
        createdAt: item.createdAt || 0,
        updatedAt: item.updatedAt || 0
    };
}

function markSharedLibraryOffline(announce) {
    sharedLibraryAvailable = false;
    if (librarySyncTimer) {
        window.clearInterval(librarySyncTimer);
        librarySyncTimer = null;
    }
    if (!announce || sharedLibraryOfflineNotice) return;
    sharedLibraryOfflineNotice = true;
    if (typeof showToast === 'function') {
        showToast('Saved in this browser. Upload library.php with the site so other users can see it.', 'info');
    }
}

async function postLibrary(body, options = {}) {
    if (typeof ensurePhpBackend === 'function') await ensurePhpBackend();
    const url = sharedLibraryUrl();
    if (!url || !libraryWriteKey()) return null;
    let response;
    try {
        response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...(typeof studioAuthHeaders === 'function' ? studioAuthHeaders() : { 'X-Studio-Key': libraryWriteKey() })
            },
            body: JSON.stringify(body)
        });
    } catch {
        markSharedLibraryOffline(Boolean(options.announce));
        return null;
    }
    if (response.status === 401) {
        if (typeof studioSessionExpired === 'function') studioSessionExpired();
        return null;
    }
    if (response.status === 404 || response.status === 405) {
        markSharedLibraryOffline(Boolean(options.announce));
        return null;
    }
    const payload = typeof parseMailerPayload === 'function'
        ? parseMailerPayload(await response.text())
        : await response.json().catch(() => null);
    if (!response.ok || !payload || payload.ok === false) {
        if (options.announce && typeof showToast === 'function') {
            showToast((payload && payload.error) || 'Could not share that save with other users.', 'error');
        }
        return null;
    }
    sharedLibraryAvailable = true;
    if (body.action === 'delete' && body.kind !== 'history') clearLibraryTombstone(body.kind, body.id);
    if (body.action === 'upsert' && body.item && body.item.id) {
        pendingLibraryUpserts.delete(`${body.kind}:${body.item.id}`);
    }
    return payload;
}

function queueLibraryPush(task) {
    libraryPushDepth += 1;
    libraryPushChain = libraryPushChain.then(async () => {
        try {
            const data = await task();
            if (
                libraryPushDepth === 1 &&
                data &&
                Array.isArray(data.templates) &&
                Array.isArray(data.events)
            ) {
                applySharedLists(data.templates, data.events, data.settings, { force: true });
            }
        } catch (err) {
            console.warn('Shared library save failed.', err);
        } finally {
            libraryPushDepth -= 1;
        }
    });
}

function whenLibraryPushSettled() {
    return libraryPushChain.then(() => undefined, () => undefined);
}

function shareLibraryUpsert(kind, item) {
    if (!item || !item.id || !sharedLibraryUrl()) return;
    clearLibraryTombstone(kind, item.id);
    const payload = kind === 'events' ? eventForShare(item) : templateForShare(item);
    pendingLibraryUpserts.set(`${kind}:${item.id}`, payload);
    queueLibraryPush(() => postLibrary({ kind, action: 'upsert', item: payload }, { announce: true }));
}

function shareLibraryDelete(kind, id, mode = 'trash') {
    if (!id) return;
    rememberLibraryTombstone(kind, id);
    if (!sharedLibraryUrl()) return;
    queueLibraryPush(() => postLibrary({ kind, action: 'delete', id, mode: mode === 'archive' ? 'archive' : 'trash' }, { announce: true }));
}

function libraryIsSeeded() {
    return localStorage.getItem(LIBRARY_SEEDED_KEY) === '1';
}

function markLibrarySeeded() {
    localStorage.setItem(LIBRARY_SEEDED_KEY, '1');
}

function planLibrarySync(kind, localList, remoteList, tombstones) {
    const removed = tombstones || {};
    const remoteIds = new Set();
    const keep = [];
    const ops = [];
    const shareItem = kind === 'events' ? eventForShare : templateForShare;

    (remoteList || []).forEach((item) => {
        if (!item || !item.id) return;
        remoteIds.add(item.id);
        if (removed[item.id]) {
            ops.push({ kind, action: 'delete', id: item.id });
            return;
        }
        const pending = pendingLibraryUpserts.get(`${kind}:${item.id}`);
        const local = (localList || []).find((row) => row && row.id === item.id);
        const newer = pending || local;
        if (newer && (newer.updatedAt || 0) > (item.updatedAt || 0)) {
            keep.push(newer);
            ops.push({ kind, action: 'upsert', item: shareItem(newer) });
            return;
        }
        keep.push(item);
    });

    (localList || []).forEach((item) => {
        if (!item || !item.id || remoteIds.has(item.id) || removed[item.id]) return;
        const pending = pendingLibraryUpserts.get(`${kind}:${item.id}`);
        if (libraryIsSeeded() && !pending) return;
        const source = pending || item;
        keep.push(source);
        ops.push({ kind, action: 'upsert', item: shareItem(source) });
    });

    Object.keys(removed).forEach((id) => {
        if (!remoteIds.has(id)) clearLibraryTombstone(kind, id);
    });

    return { keep, ops };
}

function planSettingsSync(remoteSettings) {
    const remote = remoteSettings && typeof remoteSettings === 'object' ? remoteSettings : {};
    const remoteConfig = remote.config || {};
    const ops = [];
    if (typeof readStoredCampaignConfig !== 'function' || typeof campaignConfigForShare !== 'function') return ops;

    const localConfig = readStoredCampaignConfig();
    const localConfigStamp = localConfig.updatedAt || (Object.keys(localConfig).some((key) => key !== 'updatedAt') ? 1 : 0);
    if (localConfigStamp > (remoteConfig.updatedAt || 0)) {
        ops.push({ kind: 'settings', action: 'upsert', item: campaignConfigForShare(localConfig) });
    }
    return ops;
}

function consumeForceWorkspaceSync() {
    try {
        if (sessionStorage.getItem('tha_force_workspace_sync') === '1') {
            sessionStorage.removeItem('tha_force_workspace_sync');
            return true;
        }
    } catch {
        return false;
    }
    return false;
}

function remoteWorkspaceHasData(remote) {
    if (!remote || typeof remote !== 'object') return false;
    if (Array.isArray(remote.templates) && remote.templates.length) return true;
    if (Array.isArray(remote.events) && remote.events.length) return true;
    if (Array.isArray(remote.history) && remote.history.length) return true;
    const config = remote.settings && remote.settings.config;
    return Boolean(config && (config.updatedAt || config.logoDataUrl || config.logoUrl || config.fromEmail));
}

async function reconcileSharedLibrary(remote) {
    if (libraryPushDepth > 0) return;
    const force = consumeForceWorkspaceSync();
    try {
        if (force && remote && remote.settings && typeof applySharedSettings === 'function') {
            applySharedSettings(remote.settings, { force: true });
        }
        if (force && remoteWorkspaceHasData(remote) && !libraryIsSeeded()) {
            applySharedLists(
                Array.isArray(remote.templates) ? remote.templates : [],
                Array.isArray(remote.events) ? remote.events : [],
                remote.settings,
                { force: true }
            );
        }
        await reconcileSharedLibraryBody(remote);
    } finally {
        if (libraryPushDepth === 0 && remote && Array.isArray(remote.history)) {
            adoptServerHistory(remote.history);
        }
    }
}

async function reconcileSharedLibraryBody(remote) {
    const remoteTemplates = Array.isArray(remote && remote.templates) ? remote.templates : [];
    const remoteEvents = Array.isArray(remote && remote.events) ? remote.events : [];
    const tombstones = loadLibraryTombstones();
    const templatesPlan = planLibrarySync('templates', loadJsonList(TEMPLATES_KEY), remoteTemplates, tombstones.templates);
    const eventsPlan = planLibrarySync('events', loadJsonList(EVENTS_KEY), remoteEvents, tombstones.events);
    const ops = templatesPlan.ops.concat(eventsPlan.ops, planSettingsSync(remote && remote.settings));

    if (!ops.length) {
        if (libraryPushDepth > 0) return;
        applySharedLists(remoteTemplates, remoteEvents, remote && remote.settings);
        markLibrarySeeded();
        return;
    }

    let latest = null;
    for (let i = 0; i < ops.length; i += 1) {
        if (libraryPushDepth > 0) return;
        latest = await postLibrary(ops[i], { announce: false });
        if (!latest) {
            if (libraryPushDepth === 0) applySharedLists(templatesPlan.keep, eventsPlan.keep);
            return;
        }
    }
    if (libraryPushDepth === 0 && latest && Array.isArray(latest.templates) && Array.isArray(latest.events)) {
        applySharedLists(latest.templates, latest.events, latest.settings, { force: true });
        if (!pendingLibraryUpserts.size) markLibrarySeeded();
    }
}

async function pullSharedLibrary() {
    if (typeof ensurePhpBackend === 'function') await ensurePhpBackend();
    if (sharedLibraryAvailable === false || libraryPushDepth > 0) return;
    const url = sharedLibraryUrl();
    if (!url || !libraryWriteKey()) return;
    if (typeof isStudioLoggedIn === 'function' && !isStudioLoggedIn()) return;

    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 4000) : null;
    let response;
    try {
        response = await fetch(`${url}${url.includes('?') ? '&' : '?'}_=${Date.now()}`, {
            cache: 'no-store',
            headers: typeof studioAuthHeaders === 'function' ? studioAuthHeaders() : { 'X-Studio-Key': libraryWriteKey() },
            signal: controller ? controller.signal : undefined
        });
    } catch {
        return;
    } finally {
        if (timer) clearTimeout(timer);
    }
    if (response.status === 401) {
        if (typeof studioSessionExpired === 'function') studioSessionExpired();
        return;
    }
    if (response.status === 404 || response.status === 405) {
        markSharedLibraryOffline(false);
        return;
    }
    if (!response.ok) return;
    const payload = typeof parseMailerPayload === 'function'
        ? parseMailerPayload(await response.text())
        : await response.json().catch(() => null);
    if (!payload || payload.ok === false) return;
    sharedLibraryAvailable = true;
    if (payload.workspace && typeof rememberStudioWorkspace === 'function') {
        rememberStudioWorkspace(payload.workspace);
    }
    await reconcileSharedLibrary(payload);
}

function refreshSharedLibrary() {
    if (sharedLibraryAvailable === false || libraryPushDepth > 0) return Promise.resolve();
    if (refreshInFlight) return refreshInFlight;
    refreshInFlight = pullSharedLibrary().finally(() => {
        refreshInFlight = null;
    });
    return refreshInFlight;
}

function whenSharedLibraryReady() {
    if (!sharedLibraryReadyPromise) {
        if (!sharedLibraryUrl() || (typeof isStudioLoggedIn === 'function' && !isStudioLoggedIn())) {
            sharedLibraryReadyPromise = Promise.resolve();
        } else {
            sharedLibraryReadyPromise = refreshSharedLibrary();
        }
    }
    return sharedLibraryReadyPromise;
}

function startSharedLibrarySync() {
    if (librarySyncTimer) return;
    if (typeof isStudioLoggedIn === 'function' && !isStudioLoggedIn()) return;
    const start = () => {
        if (!sharedLibraryUrl() || librarySyncTimer) return;
        whenSharedLibraryReady();
        librarySyncTimer = window.setInterval(() => {
            refreshSharedLibrary();
        }, 5000);
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') refreshSharedLibrary();
        });
    };
    if (typeof ensurePhpBackend === 'function') ensurePhpBackend().then(start, start);
    else start();
}

function loadTemplates() {
    return loadJsonList(TEMPLATES_KEY)
        .filter((item) => item && item.id)
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

function saveTemplates(list) {
    localStorage.setItem(TEMPLATES_KEY, JSON.stringify(list));
    return loadTemplates();
}

function getTemplate(id) {
    return loadTemplates().find((item) => item.id === id) || null;
}

function upsertTemplate(payload) {
    const list = loadJsonList(TEMPLATES_KEY);
    const now = Date.now();
    const name = String(payload.name || '').trim();
    const subject = String(payload.subject || '').trim();
    const message = String(payload.message || '').trim();
    const logoUrl = String(payload.logoUrl || '').trim();
    const logoDataUrl = payload.logoDataUrl || '';

    if (payload.id) {
        const index = list.findIndex((item) => item.id === payload.id);
        if (index >= 0) {
            list[index] = {
                ...list[index],
                name,
                subject,
                message,
                logoUrl,
                logoDataUrl: Object.prototype.hasOwnProperty.call(payload, 'logoDataUrl')
                    ? (logoDataUrl || '')
                    : (list[index].logoDataUrl || ''),
                category: payload.category || list[index].category || 'announcement',
                isDefault: Boolean(payload.isDefault),
                updatedAt: now
            };
            saveTemplates(list);
            shareLibraryUpsert('templates', list[index]);
            return list[index];
        }
    }

    const created = {
        id: newId(),
        name,
        subject,
        message,
        logoUrl,
        logoDataUrl,
        category: payload.category || 'announcement',
        isDefault: Boolean(payload.isDefault),
        createdAt: now,
        updatedAt: now
    };
    list.push(created);
    saveTemplates(list);
    shareLibraryUpsert('templates', created);
    return created;
}

function deleteTemplate(id, mode = 'trash') {
    shareLibraryDelete('templates', id, mode);
    saveTemplates(loadJsonList(TEMPLATES_KEY).filter((item) => item.id !== id));
}

function templateDownloadText(template) {
    return [
        `Name: ${template.name}`,
        `Subject: ${template.subject}`,
        '',
        template.message || ''
    ].join('\n');
}

function downloadTemplate(template) {
    downloadFile(`${slugify(template.name)}.txt`, templateDownloadText(template));
}

function downloadAllTemplates() {
    downloadFile('message-templates.json', JSON.stringify(loadTemplates(), null, 2), 'application/json');
}

function importTemplates(payload) {
    const incoming = Array.isArray(payload) ? payload : [payload];
    let added = 0;
    incoming.forEach((item) => {
        if (!item || !String(item.name || '').trim()) return;
        upsertTemplate({
            name: item.name,
            subject: item.subject || '',
            message: item.message || '',
            logoUrl: item.logoUrl || '',
            logoDataUrl: item.logoDataUrl || ''
        });
        added += 1;
    });
    return added;
}

function peopleFromEventItem(item) {
    return uniquePeople([
        ...(item && item.people ? item.people : []),
        ...parseRecipients(
            Array.isArray(item && item.emails) ? (item.emails || []).join('\n') : (item && item.emails) || ''
        )
    ]);
}

function loadEvents() {
    return loadJsonList(EVENTS_KEY)
        .filter((item) => item && item.id)
        .map((item) => {
            const people = peopleFromEventItem(item);
            return {
                ...item,
                people,
                emails: people.map((person) => person.email)
            };
        })
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

function saveEvents(list) {
    localStorage.setItem(EVENTS_KEY, JSON.stringify(list));
    return loadEvents();
}

function getEvent(id) {
    return loadEvents().find((item) => item.id === id) || null;
}

function upsertEvent(payload) {
    const list = loadJsonList(EVENTS_KEY);
    const now = Date.now();
    const name = String(payload.name || '').trim();
    const description = String(payload.description || '').trim();
    const people = uniquePeople([
        ...(payload.people || []),
        ...parseRecipients(
            Array.isArray(payload.emails) ? payload.emails.join('\n') : payload.emails
        )
    ]);
    const emails = people.map((person) => person.email);

    if (payload.id) {
        const index = list.findIndex((item) => item.id === payload.id);
        if (index >= 0) {
            list[index] = {
                ...list[index],
                name,
                description,
                people,
                emails,
                updatedAt: now
            };
            saveEvents(list);
            shareLibraryUpsert('events', list[index]);
            return getEvent(payload.id);
        }
    }

    const created = {
        id: newId(),
        name,
        description,
        people,
        emails,
        createdAt: now,
        updatedAt: now
    };
    list.push(created);
    saveEvents(list);
    shareLibraryUpsert('events', created);
    return created;
}

function deleteEvent(id, mode = 'trash') {
    shareLibraryDelete('events', id, mode);
    saveEvents(loadJsonList(EVENTS_KEY).filter((item) => item.id !== id));
}

function downloadEventPeople(event) {
    const people = peopleFromEventItem(event);
    downloadFile(`${slugify(event.name)}-people.txt`, formatPeopleList(people) || '');
}

const HISTORY_KEY = 'tha_campaign_history';
let historySyncState = new Map();
const historyDeletePending = new Set();
const historyUpsertPending = new Set();

function historyRemovedIds() {
    const removed = loadLibraryTombstones().history || {};
    return removed && typeof removed === 'object' ? removed : {};
}

function historyForShare(entry) {
    if (!entry || !entry.id) return null;
    return {
        id: entry.id,
        createdAt: entry.createdAt || 0,
        updatedAt: entry.updatedAt || entry.createdAt || 0,
        eventName: entry.eventName || '',
        subject: entry.subject || '',
        message: entry.message || '',
        fromName: entry.fromName || '',
        fromEmail: entry.fromEmail || '',
        replyTo: entry.replyTo || '',
        logoUrl: historyLogoForStorage(entry.logoUrl),
        attachmentNames: Array.isArray(entry.attachmentNames) ? entry.attachmentNames : [],
        recipients: Array.isArray(entry.recipients) ? entry.recipients : [],
        succeededEmails: succeededEmailsFromEntry(entry),
        failedEmails: failedEmailsFromEntry(entry),
        recipientOpens: recipientOpensFromEntry(entry),
        success: Number(entry.success || 0),
        failed: Number(entry.failed || 0),
        failedDetails: Array.isArray(entry.failedDetails) ? entry.failedDetails : [],
        sendMode: entry.sendMode === 'batch' ? 'batch' : 'immediate',
        batchSize: Number(entry.batchSize || 0),
        batchCount: Number(entry.batchCount || 0),
        batchesDone: Number(entry.batchesDone || 0),
        stopped: Boolean(entry.stopped),
        pendingEmails: Array.isArray(entry.pendingEmails) ? entry.pendingEmails : [],
        reminderMinutes: Number(entry.reminderMinutes || (entry.reminderHours ? Number(entry.reminderHours) * 60 : 0) || 0),
        reminderHours: Number(entry.reminderHours || 0),
        reminderCondition: entry.reminderCondition || 'not_opened',
        reminderSubject: entry.reminderSubject || '',
        reminderMessage: entry.reminderMessage || ''
    };
}

let historyRetireMode = 'trash';

function setHistoryRetireMode(mode) {
    historyRetireMode = mode === 'archive' ? 'archive' : 'trash';
}

/** Posts one studio action and throws the server's own message when it is refused. */
async function studioAction(body) {
    if (typeof ensurePhpBackend === 'function') await ensurePhpBackend();
    const url = sharedLibraryUrl();
    if (!url) throw new Error('The studio API is not available in this browser.');
    let response;
    try {
        response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...(typeof studioAuthHeaders === 'function' ? studioAuthHeaders() : { 'X-Studio-Key': libraryWriteKey() })
            },
            body: JSON.stringify(body)
        });
    } catch {
        throw new Error('The server could not be reached. Check your connection and try again.');
    }
    const text = await response.text();
    const payload = typeof parseMailerPayload === 'function' ? parseMailerPayload(text) : null;
    if (response.status === 401) {
        if (typeof studioSessionExpired === 'function') studioSessionExpired();
        throw new Error((payload && payload.error) || 'Sign in to continue.');
    }
    if (!response.ok || !payload || payload.ok === false) {
        throw new Error((payload && payload.error) || 'That change did not save. Try again.');
    }
    return payload;
}

async function refreshStudioWorkspace() {
    const scope = typeof studioActiveScope === 'function' ? studioActiveScope() : 'workspace';
    const payload = await studioFetchView('workspace');
    if (payload && payload.workspace && typeof rememberStudioWorkspace === 'function') {
        const current = typeof readStudioWorkspace === 'function' ? readStudioWorkspace(scope) : null;
        const next = { ...payload.workspace };
        if (!next.email && current && current.email) next.email = current.email;
        if (scope === 'platform' && next.viewingAs) {
            if (typeof studioSetViewingAs === 'function') studioSetViewingAs(true);
        }
        return rememberStudioWorkspace(next, scope);
    }
    return null;
}

async function studioFetchView(view, params = {}) {
    if (typeof ensurePhpBackend === 'function') await ensurePhpBackend();
    const url = sharedLibraryUrl();
    if (!url) throw new Error('The studio API is not available in this browser.');
    const target = new URL(url, window.location.href);
    target.searchParams.set('view', view);
    Object.entries(params || {}).forEach(([key, value]) => {
        if (value != null && value !== '') target.searchParams.set(key, value);
    });
    target.searchParams.set('_', String(Date.now()));
    const response = await fetch(target.href, {
        cache: 'no-store',
        headers: typeof studioAuthHeaders === 'function' ? studioAuthHeaders() : { 'X-Studio-Key': libraryWriteKey() }
    });
    const text = await response.text();
    const payload = typeof parseMailerPayload === 'function' ? parseMailerPayload(text) : null;
    if (response.status === 401) {
        if (typeof studioSessionExpired === 'function') studioSessionExpired();
        throw new Error((payload && payload.error) || 'Sign in to continue.');
    }
    if (!response.ok || !payload || payload.ok === false) {
        throw new Error((payload && payload.error) || 'Could not load that view.');
    }
    return payload;
}

function captureContacts(people) {
    const items = (people || []).filter((person) => person && person.email).slice(0, 5000);
    if (!items.length || typeof postLibrary !== 'function') return;
    queueLibraryPush(() => postLibrary({ kind: 'contacts', action: 'upsert', items }, { announce: false }));
}

function shareHistorySnapshot(list, options = {}) {
    if (typeof sharedLibraryUrl !== 'function' || !sharedLibraryUrl()) return;
    const removed = historyRemovedIds();
    const items = (list || [])
        .map((entry) => historyForShare(stripTombstonedHistoryEmails(entry)))
        .filter((entry) => entry && entry.id && !removed[entry.id]);
    const seen = new Set();
    const ops = [];
    const deleteIds = new Set();
    items.forEach((item) => {
        seen.add(item.id);
        const signature = JSON.stringify(item);
        if (historySyncState.get(item.id) === signature && !historyUpsertPending.has(item.id)) return;
        historyUpsertPending.add(item.id);
        ops.push({ op: { kind: 'history', action: 'upsert', item }, id: item.id, signature });
    });
    /*
     * Only delete campaigns we intentionally removed (tombstone / pending).
     * Do not prune bare sync-state gaps — filtered or empty local rows would
     * re-trash items right after Recovery restores them.
     */
    if (options.prune !== false) {
        historyDeletePending.forEach((id) => {
            if (!seen.has(id)) deleteIds.add(id);
        });
        Object.keys(removed).forEach((id) => {
            if (!seen.has(id)) deleteIds.add(id);
        });
    }
    deleteIds.forEach((id) => {
        historyUpsertPending.delete(id);
        ops.push({ op: { kind: 'history', action: 'delete', id, mode: historyRetireMode }, id, signature: null });
    });
    if (!ops.length) return;
    queueLibraryPush(async () => {
        let latest = null;
        for (let i = 0; i < ops.length; i += 1) {
            const step = ops[i];
            latest = await postLibrary(step.op, { announce: false });
            if (!latest) return latest;
            if (step.signature == null) {
                historySyncState.delete(step.id);
                historyDeletePending.delete(step.id);
                historyUpsertPending.delete(step.id);
            } else {
                historySyncState.set(step.id, step.signature);
                historyUpsertPending.delete(step.id);
            }
        }
        return latest;
    });
}

function historyMemberEmails(entry) {
    const emails = new Set();
    const add = (email) => {
        const key = historyEmailKey(email);
        if (key) emails.add(key);
    };
    (entry && entry.recipients || []).forEach(add);
    succeededEmailsFromEntry(entry || {}).forEach(add);
    failedEmailsFromEntry(entry || {}).forEach(add);
    return emails;
}

function mergeHistoryEntries(remote, local) {
    const remoteRev = Number(remote.updatedAt || remote.createdAt || 0);
    const localRev = Number(local.updatedAt || local.createdAt || 0);
    const primary = localRev >= remoteRev ? local : remote;
    const secondary = primary === local ? remote : local;
    const blocked = historyEmailTombstonesFor(primary.id || secondary.id);
    const allowed = historyMemberEmails(primary);
    Object.keys(blocked).forEach((email) => allowed.delete(historyEmailKey(email)));
    const keepEmail = (email) => allowed.has(historyEmailKey(email));
    const primaryOpens = recipientOpensFromEntry(primary);
    const secondaryOpens = recipientOpensFromEntry(secondary);
    const recipientOpens = {};
    allowed.forEach((email) => {
        const a = primaryOpens[email];
        const b = secondaryOpens[email];
        if (a && b) {
            const last = Math.max(Number(a.lastOpenedAt || 0), Number(b.lastOpenedAt || 0));
            recipientOpens[email] = {
                token: a.token || b.token,
                openedAt: a.openedAt || b.openedAt,
                lastOpenedAt: last || null,
                openCount: Math.max(Number(a.openCount || 0), Number(b.openCount || 0))
            };
        } else if (a || b) {
            recipientOpens[email] = a || b;
        }
    });
    const recipients = (primary.recipients || secondary.recipients || []).filter(keepEmail);
    const succeededEmails = succeededEmailsFromEntry(primary).filter(keepEmail);
    const failedEmails = failedEmailsFromEntry(primary).filter(keepEmail);
    const pendingEmails = (primary.pendingEmails || secondary.pendingEmails || []).filter(keepEmail);
    return {
        ...secondary,
        ...primary,
        id: primary.id || secondary.id,
        recipients,
        succeededEmails,
        failedEmails,
        pendingEmails,
        success: succeededEmails.length,
        failed: failedEmails.length,
        recipientOpens
    };
}

function adoptServerHistory(remoteList) {
    if (!Array.isArray(remoteList) || libraryPushDepth > 0) return;
    const removed = historyRemovedIds();
    const remoteIds = new Set();
    remoteList.forEach((item) => {
        if (item && item.id) remoteIds.add(String(item.id));
    });
    Object.keys(removed).forEach((id) => {
        if (remoteIds.has(id) || historyDeletePending.has(id)) return;
        clearLibraryTombstone('history', id);
        clearHistoryEmailTombstones(id);
        historyDeletePending.delete(id);
    });
    const local = loadJsonList(HISTORY_KEY);
    const remoteById = new Map();
    remoteList.forEach((item) => {
        if (!item || !item.id || removed[item.id]) return;
        remoteById.set(String(item.id), stripTombstonedHistoryEmails(item));
    });
    const merged = new Map(remoteById);
    local.forEach((item, index) => {
        const id = historyEntryId(item, index);
        if (removed[id]) return;
        const normalized = stripTombstonedHistoryEmails(item && item.id ? item : { ...item, id });
        const remote = remoteById.get(id);
        if (remote) {
            merged.set(id, stripTombstonedHistoryEmails(mergeHistoryEntries(remote, normalized)));
            return;
        }
        /*
         * Keep local-only rows while a push is outstanding (or still retrying).
         * Also keep recent local rows so a failed upsert cannot wipe a just-sent
         * campaign from History before the next retry.
         */
        const ageMs = Date.now() - Number(normalized.updatedAt || normalized.createdAt || 0);
        const recentLocal = ageMs >= 0 && ageMs < 48 * 60 * 60 * 1000;
        if (
            historySyncState.has(id)
            || historyUpsertPending.has(id)
            || historyDeletePending.has(id)
            || recentLocal
        ) {
            merged.set(id, normalized);
            if (recentLocal) historyUpsertPending.add(id);
        }
    });
    /* Drop email tombstones only after the raw server payload no longer lists them. */
    const emailTombs = loadLibraryTombstones().historyEmails || {};
    const rawRemoteById = new Map();
    remoteList.forEach((item) => {
        if (item && item.id) rawRemoteById.set(String(item.id), item);
    });
    Object.keys(emailTombs).forEach((id) => {
        if (removed[id]) return;
        const remote = rawRemoteById.get(id);
        if (!remote) return;
        const present = historyMemberEmails(remote);
        const stale = Object.keys(emailTombs[id] || {}).filter((email) => !present.has(historyEmailKey(email)));
        if (stale.length) clearHistoryEmailTombstones(id, stale);
    });
    const next = [...merged.values()]
        .map((entry) => stripTombstonedHistoryEmails(entry))
        .filter((entry) => entry && entry.id && !removed[entry.id])
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
        .slice(0, 500);
    const previous = JSON.stringify(local);
    const serialized = JSON.stringify(next);
    if (serialized !== previous) {
        localStorage.setItem(HISTORY_KEY, serialized);
        document.dispatchEvent(new CustomEvent('tha-library-changed'));
    }
    historySyncState = new Map();
    remoteList.forEach((item) => {
        if (!item || !item.id || removed[item.id]) return;
        const share = historyForShare(stripTombstonedHistoryEmails(item));
        if (share && share.id) historySyncState.set(share.id, JSON.stringify(share));
    });
    shareHistorySnapshot(next);
}

function historyEntryId(entry, index = 0) {
    return (entry && entry.id) ? entry.id : `legacy_${(entry && entry.createdAt) || index}`;
}

function loadHistory() {
    const removed = historyRemovedIds();
    return loadJsonList(HISTORY_KEY)
        .map((item, index) => (item && item.id ? item : { ...item, id: historyEntryId(item, index) }))
        .filter((item) => item && item.id && !removed[item.id])
        .map((item) => stripTombstonedHistoryEmails(item))
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

function failedEmailsFromEntry(entry) {
    const fromDetails = (entry.failedDetails || []).map((line) => {
        const text = String(line || '');
        const cut = text.includes(' — ') ? text.split(' — ')[0] : text.split(' - ')[0];
        return cut.trim().toLowerCase();
    }).filter(Boolean);

    if (Array.isArray(entry.failedEmails) && entry.failedEmails.length) {
        return [...new Set(entry.failedEmails.map((email) => String(email).toLowerCase().trim()).filter(Boolean))];
    }

    return [...new Set(fromDetails)];
}

function succeededEmailsFromEntry(entry) {
    if (Array.isArray(entry.succeededEmails) && entry.succeededEmails.length) {
        return [...new Set(entry.succeededEmails.map((email) => String(email).toLowerCase().trim()).filter(Boolean))];
    }
    const failed = new Set(failedEmailsFromEntry(entry));
    return (entry.recipients || [])
        .map((email) => String(email).toLowerCase().trim())
        .filter((email) => email && !failed.has(email));
}

function recipientOpensFromEntry(entry) {
    const source = entry && entry.recipientOpens && typeof entry.recipientOpens === 'object'
        ? entry.recipientOpens
        : {};
    const next = {};
    Object.keys(source).forEach((email) => {
        const key = historyEmailKey(email);
        const rec = source[email] || {};
        if (!key) return;
        next[key] = {
            token: String(rec.token || '').trim(),
            openedAt: rec.openedAt || rec.firstOpenedAt || null,
            lastOpenedAt: rec.lastOpenedAt || rec.openedAt || null,
            openCount: Number(rec.openCount || rec.count || 0) || 0
        };
    });
    return next;
}

function openedEmailsFromEntry(entry) {
    const opens = recipientOpensFromEntry(entry);
    return Object.keys(opens).filter((email) => opens[email].openedAt || opens[email].openCount > 0);
}

function openInfoForEmail(entry, email) {
    return recipientOpensFromEntry(entry)[historyEmailKey(email)] || null;
}

function historyLogoForStorage(logoUrl) {
    const logo = String(logoUrl || '').trim();
    return isPublicLogoUrl(logo) ? logo : '';
}

function upsertHistoryEntry(entry) {
    const list = loadJsonList(HISTORY_KEY);
    const id = entry && entry.id ? entry.id : newId();
    const now = Date.now();
    const stored = {
        ...entry,
        id,
        createdAt: entry.createdAt || now,
        updatedAt: now,
        logoUrl: historyLogoForStorage(entry.logoUrl)
    };
    const index = list.findIndex((item) => item && item.id === id);
    if (index >= 0) list[index] = { ...list[index], ...stored };
    else list.unshift(stored);
    const next = list.slice(0, 500);
    try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
        shareHistorySnapshot(next);
    } catch {
        stored.logoUrl = '';
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next.slice(0, 80)));
        shareHistorySnapshot([stored], { prune: false });
    }
    return stored;
}

function addHistoryEntry(entry) {
    const list = loadJsonList(HISTORY_KEY);
    const now = Date.now();
    const stored = {
        ...entry,
        id: newId(),
        createdAt: now,
        updatedAt: now,
        logoUrl: historyLogoForStorage(entry.logoUrl)
    };
    const next = [stored, ...list].slice(0, 500);
    try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
        shareHistorySnapshot(next);
    } catch {
        stored.logoUrl = '';
        const smaller = [stored, ...list].slice(0, 80);
        localStorage.setItem(HISTORY_KEY, JSON.stringify(smaller));
        shareHistorySnapshot([stored], { prune: false });
    }
    return loadHistory();
}

function saveHistoryList(list) {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
    shareHistorySnapshot(list);
    return loadHistory();
}

function historyEmailKey(email) {
    return String(email || '').toLowerCase().trim();
}

/**
 * History rows are per recipient, but Recovery stores whole campaigns.
 * Deleting any selected message retires that campaign to Trash/Archive.
 */
async function deleteHistoryMessages(targets, mode = 'trash') {
    const entryIds = new Set();
    (targets || []).forEach((target) => {
        const entryId = String(target.id || '');
        if (entryId) entryIds.add(entryId);
    });
    if (!entryIds.size) return loadHistory();

    if (typeof setHistoryRetireMode === 'function') {
        setHistoryRetireMode(mode === 'archive' ? 'archive' : 'trash');
    }
    const retireMode = mode === 'archive' ? 'archive' : 'trash';

    const snapshot = loadJsonList(HISTORY_KEY).map((entry, index) => {
        const id = historyEntryId(entry, index);
        return entry && entry.id ? entry : { ...entry, id };
    });
    const removedEntries = snapshot.filter((entry) => entryIds.has(entry.id));

    entryIds.forEach((id) => {
        rememberLibraryTombstone('history', id);
        historyDeletePending.add(id);
    });

    const next = snapshot.filter((entry) => !entryIds.has(entry.id));
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    entryIds.forEach((id) => historySyncState.delete(id));
    document.dispatchEvent(new CustomEvent('tha-library-changed'));

    const failures = [];
    const failedIds = new Set();
    for (const id of entryIds) {
        try {
            if (typeof studioAction === 'function') {
                await studioAction({ kind: 'history', action: 'delete', id, mode: retireMode });
            } else {
                const payload = await postLibrary(
                    { kind: 'history', action: 'delete', id, mode: retireMode },
                    { announce: false }
                );
                if (!payload) throw new Error('Could not move that send to Recovery.');
            }
            historyDeletePending.delete(id);
        } catch (err) {
            failedIds.add(id);
            failures.push(err && err.message ? err.message : 'Could not move that send to Recovery.');
        }
    }

    if (failedIds.size) {
        failedIds.forEach((id) => {
            clearLibraryTombstone('history', id);
            historyDeletePending.delete(id);
        });
        const restored = [
            ...loadJsonList(HISTORY_KEY).filter((entry) => entry && entry.id && !failedIds.has(entry.id)),
            ...removedEntries.filter((entry) => failedIds.has(entry.id))
        ].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        localStorage.setItem(HISTORY_KEY, JSON.stringify(restored));
        document.dispatchEvent(new CustomEvent('tha-library-changed'));
        throw new Error(failures[0]);
    }
    return loadHistory();
}

function clearHistory() {
    loadJsonList(HISTORY_KEY).forEach((entry, index) => {
        const id = historyEntryId(entry, index);
        if (!id) return;
        rememberLibraryTombstone('history', id);
        historyDeletePending.add(id);
    });
    const tombstones = loadLibraryTombstones();
    tombstones.historyEmails = {};
    saveLibraryTombstones(tombstones);
    localStorage.removeItem(HISTORY_KEY);
    historySyncState = new Map();
    if (typeof sharedLibraryUrl === 'function' && sharedLibraryUrl()) {
        const mode = historyRetireMode === 'archive' ? 'archive' : 'trash';
        queueLibraryPush(() => postLibrary({ kind: 'history', action: 'clear', mode }, { announce: false }));
    }
}

function parseOpenReport(payload) {
    const source = payload && payload.opens && typeof payload.opens === 'object'
        ? payload.opens
        : (payload && typeof payload === 'object' ? payload : {});
    const byToken = new Map();
    Object.keys(source).forEach((token) => {
        const rec = source[token] || {};
        const first = rec.firstOpenedAt || rec.openedAt || rec.lastOpenedAt || null;
        const last = rec.lastOpenedAt || rec.openedAt || first;
        const count = Number(rec.count || rec.openCount || 0) || (first ? 1 : 0);
        if (!token || (!first && !count)) return;
        byToken.set(String(token), {
            openedAt: first,
            lastOpenedAt: last,
            openCount: count || 1
        });
    });
    return byToken;
}

function applyOpenReportToHistory(report) {
    const byToken = parseOpenReport(report);
    if (!byToken.size) return false;

    let changed = false;
    const next = loadJsonList(HISTORY_KEY).map((entry, index) => {
        const id = historyEntryId(entry, index);
        const recipientOpens = recipientOpensFromEntry({ ...entry, id });
        let entryChanged = false;
        Object.keys(recipientOpens).forEach((email) => {
            const rec = recipientOpens[email];
            if (!rec.token || !byToken.has(rec.token)) return;
            const hit = byToken.get(rec.token);
            if (
                rec.openedAt !== hit.openedAt ||
                rec.lastOpenedAt !== hit.lastOpenedAt ||
                rec.openCount !== hit.openCount
            ) {
                recipientOpens[email] = {
                    ...rec,
                    openedAt: hit.openedAt,
                    lastOpenedAt: hit.lastOpenedAt,
                    openCount: hit.openCount
                };
                entryChanged = true;
            }
        });
        if (!entryChanged) return { ...entry, id };
        changed = true;
        return { ...entry, id, updatedAt: Date.now(), recipientOpens };
    });

    if (changed) saveHistoryList(next);
    return changed;
}

async function fetchOpenReport(url) {
    let sameOrigin = false;
    try {
        sameOrigin = new URL(url, location.href).origin === location.origin;
    } catch {
        sameOrigin = false;
    }
    const response = await fetch(`${url}${url.includes('?') ? '&' : '?'}_=${Date.now()}`, {
        cache: 'no-store',
        headers: sameOrigin && typeof studioAuthHeaders === 'function' ? studioAuthHeaders() : {}
    });
    const payload = typeof parseMailerPayload === 'function'
        ? parseMailerPayload(await response.text())
        : await response.json().catch(() => null);
    if (!response.ok) {
        throw new Error((payload && payload.error) || `Open report failed (${response.status})`);
    }
    if (!payload || !payload.opens) {
        throw new Error('Could not read open tracking.');
    }
    if (payload.trackUrl) {
        try {
            sessionStorage.setItem('tha_mail_track_url', String(payload.trackUrl));
        } catch {
            /* Private mode can block sessionStorage. The report still applies. */
        }
    }
    return payload;
}

async function refreshHistoryOpens() {
    if (typeof refreshSharedLibrary === 'function') {
        try {
            await refreshSharedLibrary();
        } catch {
            /* Open report below still applies local pixel hits. */
        }
    }
    if (typeof openReportUrl !== 'function') {
        throw new Error('Open tracking is not available.');
    }
    const urls = [];
    const add = (url) => {
        const next = String(url || '').trim();
        if (next && !urls.includes(next)) urls.push(next);
    };
    add(openReportUrl());
    if (typeof backendOpenReportUrl === 'function') add(backendOpenReportUrl());
    if (!urls.length) {
        throw new Error('Set the open tracking URL in Settings.');
    }
    let changed = false;
    let saw = false;
    let lastError = null;
    for (let i = 0; i < urls.length; i += 1) {
        try {
            const payload = await fetchOpenReport(urls[i]);
            saw = true;
            if (applyOpenReportToHistory(payload)) changed = true;
        } catch (err) {
            lastError = err;
        }
    }
    if (!saw) {
        throw lastError || new Error('Could not read open tracking.');
    }
    return changed;
}

document.addEventListener('DOMContentLoaded', () => {
    startSharedLibrarySync();
});
