#!/usr/bin/env bash
# Install Playwright into the skill-local helpers/ tree only (never site package.json).
set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=common.sh
source "$SCRIPT_DIR/common.sh"

cd "$HELPERS_DIR"

if [[ ! -d node_modules/playwright ]]; then
  echo "Installing Playwright into $HELPERS_DIR (skill-local only)..."
  if command -v pnpm >/dev/null 2>&1; then
    # --ignore-workspace prevents linking into the site pnpm workspace / lockfile.
    pnpm install --ignore-workspace
  else
    npm install --no-fund --no-audit
  fi
fi

# Prefer system Google Chrome when present; otherwise install Chromium for Playwright.
if command -v google-chrome >/dev/null 2>&1 || command -v google-chrome-stable >/dev/null 2>&1; then
  echo "Using system Chrome channel for Playwright."
else
  echo "Installing Playwright Chromium browser binary..."
  if command -v pnpm >/dev/null 2>&1; then
    pnpm exec playwright install chromium
  else
    npx playwright install chromium
  fi
fi


echo "Harness ready at $HELPERS_DIR"
