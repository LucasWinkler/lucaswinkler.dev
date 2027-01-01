# Selected work

Selected Work presents the project panels (Tee On, GolfNorth International, 9Fore Distributing, EventCaddy). On desktop, one panel is expanded at a time; activating another reveals its title link, domain, and tech stack.

## Sub-features

- `work-section` exposes `#selected-work` with heading `Selected Work`.
- `work-activate` expands a collapsed panel via role `button` name `Show <brand> details`.
- `work-live` announces `<brand> details expanded` through the polite live region.
- `work-external` shows an external project link named `<brand> (opens in new tab)`.

## How to get to it (user POV)

- Click Primary `Work` or open `/#selected-work`.
- On desktop, click or keyboard-activate a collapsed panel (Enter/Space).
- On mobile, swipe/scroll the horizontal list; panels are expanded as regions.

## Driving it with Playwright

Preconditions:

- Doctor is OK at `$VERIFY_BASE_URL`.
- Desktop viewport (≥ md breakpoint) so collapsed `role=button` panels exist.
- Tee On is the default expanded panel on first load.

- **Open section.** `page.goto('$VERIFY_BASE_URL/#selected-work')` and wait for `#selected-work-heading`.
- **Activate GolfNorth.** Click role `button` name `Show GolfNorth International details`.
- **Observe expansion.** Role `region` named `GolfNorth International` is visible; live region text includes `GolfNorth International details expanded`.
- **External link.** Inside the region, role `link` name `GolfNorth International (opens in new tab)` has `href=https://golfnorthinternational.com`.
- **Proof.** Run `node scripts/drive.mjs selected-work`. `artifacts/selected-work/02-golfnorth-expanded.png` shows the expanded GolfNorth panel; `result.json` records the href and live message.

## Gotchas

- On mobile layouts every panel is a `region` (always expanded visually); the `Show … details` button role is desktop-specific.
- Do not assert coordinates or flex widths — assert roles, names, live text, and hrefs.
- External links open a new tab (`target=_blank`); verifying `href` is enough for local proof without leaving the portfolio origin.
