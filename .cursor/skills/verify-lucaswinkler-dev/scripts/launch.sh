#!/usr/bin/env bash
# Start the Astro portfolio for verification. Idempotent for the chosen port.
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=common.sh
source "$SCRIPT_DIR/common.sh"

require_repo_root
require_node_modules

if [[ -f "$PID_FILE" ]]; then
  old_pid="$(cat "$PID_FILE" || true)"
  if [[ -n "${old_pid:-}" ]] && kill -0 "$old_pid" 2>/dev/null; then
    echo "error: verification server already running (pid $old_pid). Run scripts/cleanup.sh first," >&2
    echo "       or set VERIFY_PORT to a free port for a side-by-side instance." >&2
    exit 1
  fi
  rm -f "$PID_FILE" "$META_FILE"
fi

if curl -sf -o /dev/null --max-time 1 "$BASE_URL/"; then
  echo "error: $BASE_URL already answers. Refuse to drive a foreign instance." >&2
  echo "       Stop that process or set VERIFY_PORT to an unused port." >&2
  exit 1
fi

: >"$LOG_FILE"
cd "$REPO_ROOT"

# Prefer documented package script; pass host/port through to astro.
# setsid gives cleanup a process-group id equal to the recorded pid.
setsid pnpm exec astro dev --host "$HOST" --port "$PORT" >"$LOG_FILE" 2>&1 &
server_pid=$!
echo "$server_pid" >"$PID_FILE"
cat >"$META_FILE" <<EOF
pid=$server_pid
host=$HOST
port=$PORT
base_url=$BASE_URL
run_id=$RUN_ID
started_at=$(date -u +%Y-%m-%dT%H:%M:%SZ)
log=$LOG_FILE
EOF

ready=0
for _ in $(seq 1 60); do
  if ! kill -0 "$server_pid" 2>/dev/null; then
    echo "error: astro exited before becoming ready. Last log lines:" >&2
    tail -n 40 "$LOG_FILE" >&2 || true
    rm -f "$PID_FILE" "$META_FILE"
    exit 1
  fi
  if grep -q "ready in" "$LOG_FILE" 2>/dev/null && curl -sf -o /dev/null --max-time 2 "$BASE_URL/"; then
    ready=1
    break
  fi
  sleep 0.5
done

if [[ "$ready" -ne 1 ]]; then
  echo "error: timed out waiting for Astro at $BASE_URL. Log:" >&2
  tail -n 40 "$LOG_FILE" >&2 || true
  kill "$server_pid" 2>/dev/null || true
  rm -f "$PID_FILE" "$META_FILE"
  exit 1
fi

echo "Launched lucaswinkler-dev at $BASE_URL (pid $server_pid)"
echo "Readiness: HTTP 200 on / plus Astro 'ready in' log line"
echo "State: $META_FILE"
echo "Log: $LOG_FILE"
