#!/usr/bin/env bash
# Cloud Agent install: Node (.nvmrc), pnpm 10.33.3, site deps, verify harness.
# Idempotent. Invoked from .cursor/environment.json during Builds.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
# shellcheck disable=SC1091
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"

# Pin Node from .nvmrc (26.15.1); package.json engines require 26.x.
# Prefer `nvm which <version>` over `nvm which current` — some images put
# another Node ahead on PATH and make "current" resolve to that binary.
NODE_VERSION="$(tr -d '[:space:]' < .nvmrc)"
nvm install "$NODE_VERSION"
nvm use "$NODE_VERSION"
NODE_BIN="$(nvm which "$NODE_VERSION")"
NODE_BIN_DIR="$(dirname "$NODE_BIN")"
export PATH="$NODE_BIN_DIR:$PATH"

# install/start run as non-interactive login shells; put tools on a PATH
# that does not depend on interactive ~/.bashrc early-return behavior.
sudo ln -sfn "$NODE_BIN" /usr/local/bin/node
sudo ln -sfn "$NODE_BIN_DIR/npm" /usr/local/bin/npm
sudo ln -sfn "$NODE_BIN_DIR/npx" /usr/local/bin/npx

# Node 26+ no longer ships Corepack in the default binary tarball.
if ! command -v corepack >/dev/null 2>&1; then
  npm install -g corepack
fi
sudo ln -sfn "$(command -v corepack)" /usr/local/bin/corepack

corepack enable
corepack prepare pnpm@10.33.3 --activate
sudo ln -sfn "$(command -v pnpm)" /usr/local/bin/pnpm

pnpm install --frozen-lockfile

# Skill-local Playwright (helpers/ only; does not touch the site lockfile).
bash .cursor/skills/verify-lucaswinkler-dev/scripts/install-harness.sh

echo "Install complete."
echo "Node: $(node -v) | pnpm: $(pnpm -v)"
echo "Start Astro (verify default): pnpm exec astro dev --host 127.0.0.1 --port 4321"
echo "Or: .cursor/skills/verify-lucaswinkler-dev/scripts/launch.sh"
