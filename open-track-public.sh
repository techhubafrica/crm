#!/bin/bash
# Publish track.php (and the reply form) so a recipient's mail app can load the open pixel
# and post a response. Other Campaign Studio paths stay off this public port.
set -u
ROOT="$(cd "$(dirname "$0")" && pwd)"
PORT=8766
TOOLS="$ROOT/.tools"
URLFILE="$ROOT/track.public.url"
mkdir -p "$TOOLS"

track_ok() {
    local url="$1"
    # Prefer IPv4; fall back to dual-stack if the resolver only answers AAAA briefly.
    curl -4 -fsS -m 10 "${url}?report=1" 2>/dev/null | grep -q '"opens"' \
        || curl -fsS -m 10 "${url}?report=1" 2>/dev/null | grep -q '"opens"'
}

if [[ -s "$URLFILE" ]]; then
    current="$(tr -d '[:space:]' < "$URLFILE")"
    if [[ "$current" == https://* ]] && track_ok "$current"; then
        exit 0
    fi
fi

if ! curl -fsS -m 2 "http://127.0.0.1:${PORT}/track.php?report=1" >/dev/null 2>&1; then
    # Clear a stale pid so a crashed PHP built-in server can restart.
    if [[ -f "$TOOLS/public-track.pid" ]]; then
        oldphp="$(cat "$TOOLS/public-track.pid" 2>/dev/null || true)"
        if [[ -n "$oldphp" ]] && ! kill -0 "$oldphp" 2>/dev/null; then
            rm -f "$TOOLS/public-track.pid"
        fi
    fi
    php -S "127.0.0.1:${PORT}" -t "$ROOT" "$ROOT/public-track.php" >>"$TOOLS/public-track.log" 2>&1 &
    echo $! > "$TOOLS/public-track.pid"
    ready=0
    for _ in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do
        if curl -fsS -m 2 "http://127.0.0.1:${PORT}/track.php?report=1" >/dev/null 2>&1; then
            ready=1
            break
        fi
        sleep 0.25
    done
    if [[ "$ready" != 1 ]]; then
        exit 1
    fi
fi

CF="$TOOLS/cloudflared"
if [[ ! -x "$CF" ]]; then
    curl -fsSL -o "$CF" "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64"
    chmod 700 "$CF"
fi

if [[ -f "$TOOLS/cloudflared.pid" ]]; then
    old="$(cat "$TOOLS/cloudflared.pid" 2>/dev/null || true)"
    if [[ -n "$old" ]]; then
        if kill -0 "$old" 2>/dev/null; then
            # Tunnel process still alive; only kill when its public URL is dead.
            if [[ -s "$URLFILE" ]]; then
                current="$(tr -d '[:space:]' < "$URLFILE")"
                if [[ "$current" == https://* ]] && track_ok "$current"; then
                    exit 0
                fi
            fi
        fi
        kill "$old" 2>/dev/null || true
        sleep 0.5
    fi
fi
: > "$TOOLS/cloudflared.log"
"$CF" tunnel --url "http://127.0.0.1:${PORT}" --no-autoupdate >>"$TOOLS/cloudflared.log" 2>&1 &
echo $! > "$TOOLS/cloudflared.pid"

# Wait until the connector is registered, then until the hostname answers HTTPS.
for _ in $(seq 1 90); do
    url="$(grep -oE 'https://[A-Za-z0-9.-]+\.trycloudflare\.com' "$TOOLS/cloudflared.log" | head -n 1 || true)"
    if [[ -n "$url" ]]; then
        printf '%s\n' "${url}/track.php" > "$URLFILE"
        if grep -q 'Registered tunnel connection' "$TOOLS/cloudflared.log" 2>/dev/null; then
            if track_ok "${url}/track.php"; then
                exit 0
            fi
        fi
    fi
    sleep 0.5
done
# Keep the last written URL even if the local probe timed out; recipients may still reach it.
if [[ -s "$URLFILE" ]] && grep -q 'Registered tunnel connection' "$TOOLS/cloudflared.log" 2>/dev/null; then
    exit 0
fi
exit 1
