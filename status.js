function statusLabel(state) {
    if (state === 'operational') return 'Operational';
    if (state === 'degraded') return 'Degraded';
    if (state === 'maintenance') return 'Maintenance';
    return state || 'Unknown';
}

function paintPublicStatus(status) {
    const overall = document.getElementById('statusOverall');
    const grid = document.getElementById('statusGrid');
    const note = document.getElementById('statusNote');
    const checked = document.getElementById('statusChecked');
    if (!grid) return;
    overall.textContent = statusLabel(status && status.overall);
    overall.className = `status-overall is-${(status && status.overall) || 'unknown'}`;
    note.textContent = (status && status.note) || 'Live checks from Campaign Studio: database, relay, tracking, and queue health.';
    checked.textContent = status && status.checkedAt
        ? `Last checked ${typeof formatStudioDate === 'function' ? formatStudioDate(status.checkedAt) : new Date(status.checkedAt).toLocaleString()}.`
        : '';
    grid.innerHTML = '';
    (status && status.services || []).forEach((service) => {
        const card = document.createElement('div');
        card.className = `help-service is-${service.state}`;
        const name = document.createElement('strong');
        name.textContent = service.name;
        const state = document.createElement('span');
        state.textContent = statusLabel(service.state);
        card.append(name, state);
        grid.appendChild(card);
    });
}

async function loadPublicStatus() {
    if (typeof ensurePhpBackend === 'function') await ensurePhpBackend();
    const url = typeof workspaceLibraryUrl === 'function' ? workspaceLibraryUrl() : 'library.php';
    const target = new URL(url, window.location.href);
    target.searchParams.set('view', 'status');
    target.searchParams.set('_', String(Date.now()));
    const headers = typeof studioAuthHeaders === 'function'
        ? studioAuthHeaders()
        : { 'X-Studio-Key': typeof LIBRARY_WRITE_KEY === 'string' ? LIBRARY_WRITE_KEY : 'tha-campaign-library' };
    const response = await fetch(target.href, { cache: 'no-store', headers });
    const text = await response.text();
    const payload = typeof parseMailerPayload === 'function' ? parseMailerPayload(text) : JSON.parse(text);
    if (!response.ok || !payload || payload.ok === false) {
        throw new Error((payload && payload.error) || 'Could not load status.');
    }
    paintPublicStatus(payload.status || {});
}

document.addEventListener('DOMContentLoaded', () => {
    loadPublicStatus().catch((err) => {
        const note = document.getElementById('statusNote');
        if (note) note.textContent = err.message || 'Status is unavailable right now.';
    });
});
