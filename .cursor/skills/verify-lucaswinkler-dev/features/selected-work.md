# Selected work

Selected Work presents the project panels (Tee On, GolfNorth International, 9Fore Distributing, EventCaddy). On desktop, one panel is expanded at a time; activating another reveals its title link, domain, and tech stack. On mobile, panels are always expanded regions in a horizontal list.

## Sub-features

- `work-section` exposes `#selected-work` with heading `Selected Work`.
- `work-activate` expands a collapsed panel via role `button` name `Show <brand> details` (desktop).
- `work-keyboard` activates a collapsed panel with Enter/Space while focused (desktop).
- `work-live` announces `<brand> details expanded` through the polite live region.
- `work-external` shows an external project link named `<brand> (opens in new tab)`.
- `work-mobile-regions` keeps every panel as a `region` on narrow viewports (no Show-details buttons).

## How to get to it (user POV)

- Click Primary `Work` or open `/#selected-work`.
- On desktop, click or keyboard-activate a collapsed panel (Enter/Space).
- On mobile, swipe/scroll the horizontal list; panels are expanded as regions.

## Driving it with Playwright

Preconditions:

- Doctor is OK at `$VERIFY_BASE_URL`.
- Desktop viewport ≥ `md` (48rem / 768px) for collapsed `role=button` panels.
- Tee On is the default expanded panel on first desktop load.

- **Primary Work entry.** From `/`, click hero Primary `Work`. `#selected-work` enters the viewport and `#selected-work-heading` is visible (hash is cleared by smooth-anchor-scroll).
- **Hash entry.** `page.goto('$VERIFY_BASE_URL/#selected-work')` and wait for `#selected-work-heading`.
- **Desktop click.** Click role `button` name `Show GolfNorth International details`. Role `region` named `GolfNorth International` appears; live region includes `GolfNorth International details expanded`; external link href is `https://golfnorthinternational.com`.
- **Desktop keyboard.** Focus role `button` name `Show 9Fore Distributing details` and press Enter. Region `9Fore Distributing` expands; href is `https://9fore.ca`.
- **Mobile regions.** Set viewport ~390×844, open `/#selected-work`. Assert zero `Show … details` buttons. For Tee On, GolfNorth International, 9Fore Distributing, and EventCaddy, each `role=region` is visible after `scrollIntoViewIfNeeded` and exposes the matching external link. Scroll the `.work-list` horizontally to the last panel.
- **Proof.** Run `node scripts/drive.mjs selected-work`. Screenshots cover Primary entry, desktop click/keyboard, and mobile regions; `result.json` records hrefs and `mobileShowButtonCount: 0`.

## Gotchas

- On mobile layouts every panel is a `region` (always expanded visually); the `Show … details` button role is desktop-specific.
- Primary `Work` clicks do not leave `#selected-work` in the URL — see primary-nav gotcha on smooth-anchor-scroll. Direct `goto('/#selected-work')` still works for hash entry.
- Do not assert coordinates or flex widths — assert roles, names, live text, and hrefs.
- External links open a new tab (`target=_blank`); verifying `href` is enough for local proof without leaving the portfolio origin.
