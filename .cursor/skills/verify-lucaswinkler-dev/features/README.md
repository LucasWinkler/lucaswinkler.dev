# lucaswinkler.dev verification map

This directory is the maintained source for verifying visitor-facing behavior of the Astro portfolio. Read this index before driving, then use the matching feature file as the recipe.

## Baseline preconditions

- Launch with `.cursor/skills/verify-lucaswinkler-dev/scripts/launch.sh` so the pid is recorded.
- Default base URL `http://127.0.0.1:4321` (override with `VERIFY_PORT` / `VERIFY_BASE_URL` for isolation).
- Repo root has `pnpm install` completed (Astro present under `node_modules/`).
- Harness installed via `scripts/install-harness.sh` (Playwright under `helpers/` only).
- `scripts/doctor.sh` reports OK for the intended URL.
- Never drive an instance that was not started by this verification run.

## Driving conventions

- Start every recipe from a fresh `GET /` (or the feature’s stated entry URL) unless preconditions say otherwise.
- Prefer ARIA roles, accessible names, and stable ids (`#hero-heading`, `#selected-work`) over CSS position or coordinates.
- Treat every command as literal. Keep quoted names and flags unchanged.
- Run browser actions through `node scripts/drive.mjs <feature>` or equivalent Playwright calls using the same handles.
- Cleanup stops the launched server only; leave proof artifacts in `$VERIFY_EVIDENCE_DIR`.

## Proof and skip reporting

- Capture the user action and the resulting state, not only the final screen.
- UI proof includes screenshots under `artifacts/<feature>/` and a `result.json` with observed text/hrefs.
- Record the feature id and entry point with every artifact.
- Report an unreachable path with the attempted command and unmet precondition.
- Do not report a skipped entry point as verified through a different path.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible behavior. It then uses exactly four H2 sections in this order.

1. `Sub-features` lists short IDs with one line for each behavior.
2. `How to get to it (user POV)` lists every user entry point.
3. `Driving it with Playwright` starts with `Preconditions:` and pairs each user action with an exact command and observable result.
4. `Gotchas` lists traps that can waste or invalidate a verification run.

## Features

- [Home hero](./home-hero.md) — landing brand, placeholder headline, hero CTAs, hero media, skip link.
- [Primary navigation](./primary-nav.md) — Work/Experience/Contact anchors, icon links, mobile menu, sticky header.
- [Selected work](./selected-work.md) — static project list with covers, placeholders, stacks, and visit links.
- [Contact](./contact.md) — visible email, copy button, résumé/GitHub/LinkedIn, header/menu, and footer.
- [Not found (404)](./not-found.md) — unknown routes show the 404 hero; return via CTA, View work, or brand.
