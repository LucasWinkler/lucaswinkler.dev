#!/usr/bin/env bash
# Shared paths/env for verify-lucaswinkler-dev helpers.
set -euo pipefail

SKILL_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
REPO_ROOT="$(cd "$SKILL_ROOT/../../.." && pwd)"
STATE_DIR="${VERIFY_STATE_DIR:-$SKILL_ROOT/state}"
EVIDENCE_DIR="${VERIFY_EVIDENCE_DIR:-$SKILL_ROOT/artifacts}"
HELPERS_DIR="$SKILL_ROOT/helpers"
HOST="${VERIFY_HOST:-127.0.0.1}"
PORT="${VERIFY_PORT:-4321}"
BASE_URL="${VERIFY_BASE_URL:-http://${HOST}:${PORT}}"
PID_FILE="$STATE_DIR/dev-server.pid"
META_FILE="$STATE_DIR/dev-server.meta"
LOG_FILE="$STATE_DIR/dev-server.log"
RUN_ID="${VERIFY_RUN_ID:-$$}"

mkdir -p "$STATE_DIR" "$EVIDENCE_DIR"

require_repo_root() {
  if [[ ! -f "$REPO_ROOT/package.json" ]] || ! grep -q '"name": "lucaswinkler-dev"' "$REPO_ROOT/package.json"; then
    echo "error: expected lucaswinkler-dev package.json at $REPO_ROOT" >&2
    exit 1
  fi
}

require_node_modules() {
  if [[ ! -d "$REPO_ROOT/node_modules/astro" ]]; then
    echo "error: site deps missing. From repo root run: pnpm install" >&2
    echo "       (do not add packages to the site package.json for verification)" >&2
    exit 1
  fi
}
