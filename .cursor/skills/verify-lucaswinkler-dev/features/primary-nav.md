# Primary navigation

Primary navigation lets a visitor jump between homepage sections (Work, Experience) and open Email/GitHub. On narrow viewports the same destinations appear inside the Menu panel. After scrolling past the hero, the sticky header offers the same destinations.

## Sub-features

- `nav-work` scrolls/jumps to `#selected-work` from the Primary `Work` link.
- `nav-experience` jumps to `#experience` from the Primary `Experience` link.
- `nav-icons` exposes Email (`mailto:hello@lucaswinkler.dev`) and GitHub (`https://github.com/lucaswinkler`) in the desktop Primary nav.
- `nav-mobile-menu` opens the hero Menu (`aria-expanded` true) and navigates via `#site-header-menu-hero`.
- `nav-sticky` reveals `#site-header-sticky[data-visible="true"]` after the hero leaves view and reuses Primary/Menu destinations.

## How to get to it (user POV)

- On desktop, use links inside `nav` labeled `Primary` in the hero header.
- On mobile, open `Menu`, then choose `Work`, `Experience`, `Email`, or `GitHub`.
- After scrolling past the hero, the sticky header offers the same destinations when it becomes visible.

## Driving it with Playwright

Preconditions:

- Doctor is OK at `$VERIFY_BASE_URL`.
- Start from `/` with `#site-header-hero` visible.

- **Desktop Work.** Click `#site-header-hero nav[aria-label="Primary"] a.site-header__link` with text `Work`. `#selected-work` enters the viewport, `#selected-work-heading` is visible, and sticky `Work` gets `aria-current="location"`. Selected Work sits directly under the hero, so this jump alone may leave `#site-header-sticky` inert.
- **Desktop Experience.** Scroll until sticky is visible (`data-visible="true"` and not `inert`), then click sticky Primary `Experience`. `#experience` enters the viewport and sticky `Experience` is `aria-current="location"`.
- **Desktop icons.** Assert Primary role `link` name `Email` → `mailto:hello@lucaswinkler.dev` and `GitHub (opens in new tab)` → `https://github.com/lucaswinkler`.
- **Sticky header.** From a fresh `/`, scroll until `#site-header-sticky[data-visible="true"]`. Click sticky Primary `Work` (Selected Work in view). A Work jump can hide sticky again, so re-reveal sticky before clicking `Experience`; assert the same icon hrefs on the sticky Primary nav.
- **Mobile menu.** Set viewport ~390×844, reload `/`, click `#site-header-hero button.site-header__menu-toggle`. `aria-expanded` becomes `true` and `#site-header-menu-hero` shows Work/Experience/Email/GitHub.
- **Menu → Experience / Work.** From the open menu, click `Experience` (menu closes; section in view). Scrolling to Experience reveals sticky and makes the hero header `inert`, so reopen Menu via `#site-header-sticky button.site-header__menu-toggle`, then choose `Work`.
- **Sticky mobile menu.** On mobile, scroll to reveal sticky, open `#site-header-sticky` Menu, choose `Work`.
- **Proof.** Run `node scripts/drive.mjs primary-nav`. Screenshots under `artifacts/primary-nav/` cover desktop, sticky, and mobile paths; `result.json` includes icon hrefs and `selectedWorkVisible: true`.

## Gotchas

- Same-page `#` clicks are intercepted by `src/lib/smooth-anchor-scroll.ts`: they `preventDefault`, smooth-scroll, then `history.replaceState` clears the hash. Do **not** `waitForURL(/#…/)` after nav clicks — assert section-in-view and/or `aria-current="location"`.
- There are two nav bars in the DOM (hero + sticky). Scope queries to `#site-header-hero` unless you have first scrolled enough for `#site-header-sticky[data-visible="true"]`.
- Desktop Primary nav is hidden at the mobile breakpoint; use the Menu toggle instead of looking for desktop links.
- External GitHub uses accessible name `GitHub (opens in new tab)`; Email uses visible/accessible name `Email`.
- When sticky becomes visible, the hero header is set `inert` — do not click hero controls in that state; use the sticky Menu toggle / Primary links instead.
- A Primary `Work` click no longer guarantees sticky is interactive: without the old Approach block between hero and Selected Work, `#selected-work` can enter view while the hero bottom still keeps sticky `inert`. Reveal sticky (scroll to `#experience` or past the hero threshold) before clicking sticky Primary links.
