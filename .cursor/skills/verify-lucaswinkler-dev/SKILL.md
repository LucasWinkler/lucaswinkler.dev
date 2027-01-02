---
name: verify-lucaswinkler-dev
description: >-
  Drive the lucaswinkler.dev Astro portfolio (single-page web UI at / plus /404)
  the way a visitor does — launch local Astro, click nav/work/contact paths,
  capture screenshots. Use when proving UI changes, smoke-checking the site, or
  when asked to verify lucaswinkler-dev / the portfolio in a browser.
---

# Verify lucaswinkler.dev

**Skill root:** `.cursor/skills/verify-lucaswinkler-dev/`  
**Scripts:** `$SKILL/scripts/`  
**App:** static Astro 7 + React portfolio (`lucaswinkler-dev`), primary surface is the homepage sections and the 404 page.  
**Default URL:** `http://127.0.0.1:4321`  
**Env vars required by the app:** none (no backend, DB, or `.env`).

Do not modify site `package.json` / lockfile for this skill. Site deps: `pnpm install` at repo root. Browser harness deps install only under `$SKILL/helpers/`.

Cloud Agents: repo bootstrap lives in [`.cursor/environment.json`](../../environment.json) / [`.cursor/install.sh`](../../install.sh) (Node from `.nvmrc`, pnpm `10.33.3`, `pnpm install --frozen-lockfile`, then this skill’s `install-harness.sh`). The env `start` script is empty on purpose so verify can own `127.0.0.1:4321` via `launch.sh` (`pnpm exec astro dev --host 127.0.0.1 --port 4321`).

## Interview snapshot

| Question | Finding |
| --- | --- |
| Surface | Web UI: `/` (hero, selected work, experience, contact, footer) and Astro `/404` |
| Run | `pnpm dev` / `pnpm exec astro dev` → port **4321** (override with `--port`) |
| Drive | No Playwright/Cypress in the site. Use skill-local Playwright via `scripts/drive.mjs` |
| Observe | Screenshots + `result.json` (HTTP status, headings, hrefs, console errors) under `$VERIFY_EVIDENCE_DIR` |
| Isolate | Side-by-side OK: set `VERIFY_PORT` (and matching `VERIFY_BASE_URL`) per run. No shared mutable data |

## Launch

From the repo root (Node 26.x, pnpm available):

```bash
SKILL=.cursor/skills/verify-lucaswinkler-dev
# optional isolation
export VERIFY_HOST=127.0.0.1
export VERIFY_PORT=4321
export VERIFY_BASE_URL=http://127.0.0.1:4321
export VERIFY_EVIDENCE_DIR="$SKILL/artifacts"
export VERIFY_STATE_DIR="$SKILL/state"

# site deps once (does not change lockfile when already resolved)
pnpm install

"$SKILL/scripts/launch.sh"
```

**Readiness signal:** Astro log contains a `ready in` line **and** `GET $VERIFY_BASE_URL/` returns HTTP 200 with title `Lucas Winkler — Software Developer`.

**Teardown:** `"$SKILL/scripts/cleanup.sh"` (kills only the pid recorded by launch).

`launch.sh` refuses if the chosen port already answers or a previous skill pid is still alive — start a second instance with a free `VERIFY_PORT` instead of hijacking a foreign server.

## Doctor

Read-only check that the instance is ours and healthy:

```bash
"$SKILL/scripts/doctor.sh"
```

Doctor verifies: pid file alive, `GET /` is 200, homepage title and `#hero-heading` / `#selected-work` / Primary nav are present, and the Astro ready line exists in the launch log. Run this whenever anything looks off before driving.

## Drive

Install the harness once (skill-local Playwright only; uses `pnpm install --ignore-workspace` under `helpers/` so the site lockfile is untouched):

```bash
"$SKILL/scripts/install-harness.sh"
```


Drive a mapped feature (stable roles/labels/ids — never coordinates):

```bash
node "$SKILL/scripts/drive.mjs" home-hero
node "$SKILL/scripts/drive.mjs" primary-nav
node "$SKILL/scripts/drive.mjs" selected-work
node "$SKILL/scripts/drive.mjs" contact
node "$SKILL/scripts/drive.mjs" not-found
```

Harness recipe (real handles from this repo):

| Goal | Stable handle |
| --- | --- |
| Brand | `#site-header-hero a.site-header__brand` text `Lucas Winkler` |
| Hero | `#hero` / `#hero-heading` |
| Skip link | role `link` name `Skip to content` → focuses `#hero-heading` |
| Primary nav | `#site-header-hero nav[aria-label="Primary"]` links `Work` / `Experience` / `Contact` (smooth-scroll; hash cleared — assert section-in-view / `aria-current`) |
| Icon links | `aria-label` `Email` / `GitHub (opens in new tab)` |
| Mobile menu | `#site-header-hero button.site-header__menu-toggle` (sr-only name `Menu`), panel `#site-header-menu-hero` |
| Selected Work | `#selected-work` / `#selected-work-heading`; static articles for Tee On, GolfNorth International, 9Fore Distributing, EventCaddy; visit links `Visit <domain> ↗` |
| Contact | `#contact` heading `Contact`; visible mailto `hello@lucaswinkler.dev`; `Copy email`; résumé `/resume.pdf`; GitHub; LinkedIn |
| 404 | unknown path → `#error-heading` `Page not found`; role `link` name `Back to homepage`; `View work` → `/#selected-work` |

Feature recipes with full journeys live in [`features/`](features/README.md). Prefer those over inventing shortcuts.

## Evidence

Default directory: `$VERIFY_EVIDENCE_DIR` → `$SKILL/artifacts/<feature>/`.

Each drive writes:

- `result.json` — action taken, observed end state, console errors
- `01-*.png` / `02-*.png` — screenshot of the action context and resulting state

**Proof standards**

- Exercise the real visitor path (nav click, menu open, visit-link focus, 404 CTA). Do not jump via test-only hooks or internal setters — the site has none.
- Capture the action **and** the resulting state (before/after screenshots where the driver provides them).
- A green HTTP check alone is not proof of a UI feature.
- Cleanup must not delete evidence.

## Cleanup

```bash
"$SKILL/scripts/cleanup.sh"
```

Stops only the Astro process group started by `launch.sh` (pid in `$VERIFY_STATE_DIR/dev-server.pid`). Removes pid/meta state. **Never** deletes `$VERIFY_EVIDENCE_DIR`. Never `pkill` by process name.

## Helpers

All scripts are executable. Invocations:

```bash
SKILL=.cursor/skills/verify-lucaswinkler-dev
"$SKILL/scripts/install-harness.sh"   # Playwright → $SKILL/helpers only
"$SKILL/scripts/launch.sh"            # start Astro; write state/
"$SKILL/scripts/doctor.sh"            # read-only health
node "$SKILL/scripts/drive.mjs" <feature>
"$SKILL/scripts/cleanup.sh"           # stop what launch started; keep artifacts/
```

`helpers/package.json` is isolated from the site. If harness install would require editing the site lockfile, stop and report instead.

## Maintenance

When routes, labels, or sections change, run `/maintain-verification-skill` so this map stays honest.
