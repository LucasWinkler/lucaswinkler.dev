# Selected work

Selected Work is a static list of Tee On, GolfNorth International, 9Fore Distributing, and EventCaddy. Every project is visible at once: cover image, name, placeholder description, tech stack, and an external visit link. There is no accordion, carousel, or expand control.

## Sub-features

- `work-section` exposes `#selected-work` with heading `Selected Work`.
- `work-static-list` shows all four projects as articles without `Show … details` buttons.
- `work-copy` renders each brand as an `h3`, the visible placeholder `[Lucas: 2-sentence description — what it is, what you built]`, and a sentence-case stack line.
- `work-external` shows an underlined visit link named `Visit <domain> ↗ (opens in new tab)` with the project URL.
- `work-covers` shows each project cover image with alt `<brand> website`. The first cover may load eagerly; later covers use `loading="lazy"`.

## How to get to it (user POV)

- Click Primary `Work` or open `/#selected-work`.
- Scroll the page; every project is in document order, Tee On first.
- Activate a visit link to open the project site in a new tab.

## Driving it with Playwright

Preconditions:

- Doctor is OK at `$VERIFY_BASE_URL`.
- Desktop viewport ≥ 64rem (1024px) for the 7/5 row, and a 390×844 pass for the stacked list.

- **Primary Work entry.** From `/`, click hero Primary `Work`. `#selected-work` enters the viewport and `#selected-work-heading` is visible (hash is cleared by smooth-anchor-scroll).
- **Hash entry.** `page.goto('$VERIFY_BASE_URL/#selected-work')` and wait for `#selected-work-heading`.
- **Static list.** Assert zero `Show … details` buttons and zero `.work-list` horizontal overflow. For Tee On, GolfNorth International, 9Fore Distributing, and EventCaddy, the `h3` is visible, the placeholder description is visible, and the visit link href matches the project URL.
- **Keyboard.** Tab to `Visit teeon.com ↗` and confirm it is focused. The image link is `aria-hidden` and `tabindex="-1"`, so it is not a keyboard stop. Do not require panel expand keys.
- **Mobile stack.** Set viewport ~390×844, open `/#selected-work`. The same four projects remain visible in one column; the list does not scroll horizontally.
- **Proof.** Run `node scripts/drive.mjs selected-work`. Screenshots cover Primary entry, the desktop list, a focused visit link, and the mobile stack; `result.json` records hrefs and `showButtonCount: 0`.

## Gotchas

- Primary `Work` clicks do not leave `#selected-work` in the URL — see primary-nav gotcha on smooth-anchor-scroll. Direct `goto('/#selected-work')` still works for hash entry.
- Do not assert accordion expand, live-region “details expanded” text, or carousel scroll. Those controls are gone.
- Visit links open a new tab (`target=_blank`); verifying `href` is enough for local proof without leaving the portfolio origin.
- Descriptions are placeholders until Lucas supplies copy. Assert the placeholder string, not invented product sentences.
