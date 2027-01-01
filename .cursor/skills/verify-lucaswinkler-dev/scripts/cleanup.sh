#!/usr/bin/env bash
# Tear down only the verification server this skill started. Never delete evidence.
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=common.sh
source "$SCRIPT_DIR/common.sh"

if [[ ! -f "$PID_FILE" ]]; then
  echo "cleanup: nothing to stop (no $PID_FILE)"
  echo "cleanup: evidence left at $EVIDENCE_DIR"
  exit 0
fi

pid="$(cat "$PID_FILE" || true)"
if [[ -n "${pid:-}" ]] && kill -0 "$pid" 2>/dev/null; then
  # Kill the process group if possible so Vite/Astro children die too.
  if kill -TERM -"$pid" 2>/dev/null; then
    :
  else
    kill -TERM "$pid" 2>/dev/null || true
  fi

  for _ in $(seq 1 20); do
    if ! kill -0 "$pid" 2>/dev/null; then
      break
    fi
    sleep 0.25
  done

  if kill -0 "$pid" 2>/dev/null; then
    if kill -KILL -"$pid" 2>/dev/null; then
      :
    else
      kill -KILL "$pid" 2>/dev/null || true
    fi
  fi
  echo "cleanup: stopped pid $pid"
else
  echo "cleanup: pid ${pid:-unknown} already gone"
fi

rm -f "$PID_FILE" "$META_FILE"
# Keep the log for postmortems of this run unless VERIFY_KEEP_LOG=0 wants retention only via evidence.
# Do not touch $EVIDENCE_DIR.
echo "cleanup: removed pid/meta state under $STATE_DIR"
echo "cleanup: evidence retained at $EVIDENCE_DIR"
