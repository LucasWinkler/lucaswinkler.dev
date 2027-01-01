#!/usr/bin/env bash
# Read-only health check: is this verification instance worth driving?
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=common.sh
source "$SCRIPT_DIR/common.sh"

require_repo_root

fail() {
  echo "doctor: FAIL — $1" >&2
  exit 1
}

pass() {
  echo "doctor: $1"
}

if [[ ! -f "$PID_FILE" ]]; then
  fail "missing $PID_FILE (launch this skill's server first)"
fi

pid="$(cat "$PID_FILE")"
if [[ -z "$pid" ]] || ! kill -0 "$pid" 2>/dev/null; then
  fail "pid $pid from $PID_FILE is not running"
fi
pass "process $pid is alive"

if [[ -f "$META_FILE" ]]; then
  # shellcheck disable=SC1090
  source "$META_FILE"
  if [[ "${base_url:-}" != "$BASE_URL" ]]; then
    fail "META base_url=${base_url:-unset} != VERIFY_BASE_URL=$BASE_URL"
  fi
  pass "meta matches $BASE_URL"
fi

# Confirm the listening process owns our port (best-effort via ss/lsof).
if command -v ss >/dev/null 2>&1; then
  if ! ss -ltnp 2>/dev/null | grep -E ":${PORT}\\b" | grep -q "$pid"; then
    # Some environments hide process names; fall back to HTTP identity checks.
    pass "port $PORT is listening (pid match unavailable; continuing with HTTP checks)"
  else
    pass "port $PORT owned by pid $pid"
  fi
fi

tmp_html="$(mktemp)"
trap 'rm -f "$tmp_html"' EXIT

status="$(curl -sS -o "$tmp_html" -w '%{http_code}' --max-time 5 "$BASE_URL/")" || fail "curl $BASE_URL/ failed"
[[ "$status" == "200" ]] || fail "GET / returned HTTP $status (want 200)"

grep -q '<title>Lucas Winkler — Software Developer</title>' "$tmp_html" || fail "homepage title mismatch"
grep -q 'id="hero-heading"' "$tmp_html" || fail "missing #hero-heading"
grep -q 'id="selected-work"' "$tmp_html" || fail "missing #selected-work"
grep -q 'aria-label="Primary"' "$tmp_html" || fail "missing Primary nav"

# Ensure we are not accidentally hitting production.
if grep -qi 'vercel-analytics' "$tmp_html" && ! grep -q 'astro' "$LOG_FILE" 2>/dev/null; then
  pass "note: analytics script may be present in HTML; local Astro log still required"
fi
[[ -f "$LOG_FILE" ]] || fail "missing server log $LOG_FILE"
grep -q "ready in" "$LOG_FILE" || fail "Astro ready line missing from $LOG_FILE"

pass "OK — $BASE_URL is a healthy local lucaswinkler-dev instance"
echo "BASE_URL=$BASE_URL"
echo "PID=$pid"
