#!/bin/bash
# Keeps the public tracking address up and sends due reminders without a browser tab open.
set -u
ROOT="$(cd "$(dirname "$0")" && pwd)"
PORT=8766
TOOLS="$ROOT/.tools"
URLFILE="$ROOT/track.public.url"
PHP_BIN="$(command -v php || true)"
mkdir -p "$TOOLS"
cd "$ROOT"

exec 9>/tmp/studio-campaign-keeper.lock
if ! flock -n 9; then
    echo "keeper already running" >&2
    exit 0
fi
echo "keeper $$ started" >&2
echo $$ > "$TOOLS/keeper.pid"
trap 'rm -f "$TOOLS/keeper.pid"' EXIT

log() {
    printf '%s %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$*"
}

track_ok() {
    local url="$1"
    [[ "$url" == https://* ]] || return 1
    curl -4 -fsS -m 8 "${url}?report=1" 2>/dev/null | grep -q '"opens"' \
        || curl -fsS -m 8 "${url}?report=1" 2>/dev/null | grep -q '"opens"'
}

local_ok() {
    curl -fsS -m 3 "http://127.0.0.1:${PORT}/track.php?report=1" 2>/dev/null | grep -q '"opens"'
}

remember_url() {
    local url="$1" err
    [[ -n "$PHP_BIN" ]] || return 0
    err="$("$PHP_BIN" -r '
        require $argv[1] . "/db.php";
        db();
        studio_remember_track_url($argv[2]);
    ' "$ROOT" "$url" 2>&1)" || log "could not save tracking address: ${err}"
}

ensure_local() {
    if local_ok; then
        return 0
    fi
    local old=""
    if [[ -f "$TOOLS/public-track.pid" ]]; then
        old="$(tr -d "[:space:]" < "$TOOLS/public-track.pid" || true)"
        if [[ -n "$old" ]] && kill -0 "$old" 2>/dev/null; then
            return 0
        fi
    fi
    if ss -ltn 2>/dev/null | grep -q ":${PORT} "; then
        return 0
    fi
    log "starting local tracking server"
    php -S "127.0.0.1:${PORT}" -t "$ROOT" "$ROOT/public-track.php" >>"$TOOLS/public-track.log" 2>&1 &
    echo $! > "$TOOLS/public-track.pid"
}

current_url() {
    if [[ -s "$URLFILE" ]]; then
        tr -d "[:space:]" < "$URLFILE"
    fi
}

tunnel_alive() {
    [[ -f "$TOOLS/cloudflared.pid" ]] || return 1
    local pid
    pid="$(tr -d "[:space:]" < "$TOOLS/cloudflared.pid" || true)"
    [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null
}

start_tunnel() {
    local cf="$TOOLS/cloudflared"
    if [[ ! -x "$cf" ]]; then
        log "cloudflared is missing"
        return 1
    fi
    if [[ -f "$TOOLS/cloudflared.started" ]]; then
        local started now
        started="$(tr -d "[:space:]" < "$TOOLS/cloudflared.started" || echo 0)"
        now="$(date +%s)"
        if tunnel_alive && (( now - started < 90 )); then
            return 0
        fi
    fi
    if tunnel_alive; then
        local old
        old="$(tr -d "[:space:]" < "$TOOLS/cloudflared.pid")"
        kill "$old" 2>/dev/null || true
        sleep 0.5
    fi
    log "publishing a new tracking address"
    : > "$TOOLS/cloudflared.log"
    date +%s > "$TOOLS/cloudflared.started"
    "$cf" tunnel --url "http://127.0.0.1:${PORT}" --no-autoupdate >>"$TOOLS/cloudflared.log" 2>&1 &
    echo $! > "$TOOLS/cloudflared.pid"
    local i url
    for i in $(seq 1 90); do
        url="$(grep -oE 'https://[A-Za-z0-9.-]+\.trycloudflare\.com' "$TOOLS/cloudflared.log" | head -n 1 || true)"
        if [[ -n "$url" ]] && grep -q 'Registered tunnel connection' "$TOOLS/cloudflared.log"; then
            printf '%s\n' "${url}/track.php" > "$URLFILE"
            remember_url "${url}/track.php"
            log "tracking address is ${url}/track.php"
            return 0
        fi
        sleep 1
    done
    log "tracking address was not registered"
    return 1
}

run_reminders() {
    [[ -n "$PHP_BIN" ]] || return 0
    (
        flock -n 8 || exit 0
        "$PHP_BIN" -r '
            require $argv[1] . "/db.php";
            require $argv[1] . "/tenant.php";
            db();
            studio_run_due_reminders(true);
        ' "$ROOT"
    ) 8>"$TOOLS/reminders.lock"
}

fails=0
while true; do
    ensure_local
    url="$(current_url || true)"
    age=0
    if [[ -f "$TOOLS/cloudflared.started" ]]; then
        age=$(( $(date +%s) - $(tr -d '[:space:]' < "$TOOLS/cloudflared.started") ))
    fi
    if [[ -n "$url" ]] && tunnel_alive && track_ok "$url"; then
        fails=0
        remember_url "$url"
    elif ! tunnel_alive; then
        start_tunnel || true
        fails=0
    else
        fails=$((fails + 1))
        # A new tunnel can take a minute before its hostname resolves. Do not replace it early.
        if (( fails >= 6 && age > 180 )); then
            log "tracking address failed ${fails} checks; publishing again"
            start_tunnel || true
            fails=0
        fi
    fi
    run_reminders || true
    sleep 20
done
