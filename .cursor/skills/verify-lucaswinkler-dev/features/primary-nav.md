# Primary navigation

Primary navigation lets a visitor jump between homepage sections (Work, Experience, Contact) and open Email/GitHub. On narrow viewports the same destinations appear inside the Menu panel. After the hero header leaves view, the sticky header offers the same destinations.

## Sub-features

- `nav-work` scrolls/jumps to `#selected-work` from the Primary `Work` link.
- `nav-experience` jumps to `#experience` from the Primary `Experience` link.
- `nav-contact` jumps to `#contact` from the Primary `Contact` link.
- `nav-icons` exposes Email (`mailto:hello@lucaswinkler.dev`) and GitHub (`https://github.com/lucaswinkler`) in the desktop Primary nav.
- `nav-mobile-menu` opens the hero Menu (`aria-expanded` true) and navigates via `#site-header-menu-hero`.
- `nav-sticky` reveals `#site-header-sticky[data-visible="true"]` once `#site-header-hero` leaves the viewport and reuses Primary/Menu destinations.

## How to get to it (user POV)

- On desktop, use links inside `nav` labeled `Primary` in the hero header.
- On mobile, open `Menu`, then choose `Work`, `Experience`, `Contact`, `Email`, or `GitHub`.
- After the hero header scrolls out of view (any scroll, hash load, or in-page nav), the sticky header offers the same destinations.

## Driving it with Playwright

Preconditions:

- Doctor is OK at `$VERIFY_BASE_URL`.
- Start from `/` with `#site-header-hero` visible and `#site-header-sticky` at `data-visible="false"` + `inert`.

- **Top of page.** At `scrollY=0`, assert `#site-header-sticky` stays `data-visible="false"` and `inert`.
- **Desktop Work.** Click `#site-header-hero nav[aria-label="Primary"] a.site-header__link` with text `Work`. `#selected-work` enters the viewport, `#selected-work-heading` is visible, sticky becomes `data-visible="true"` and not `inert`, hero header is `inert`, and sticky `Work` gets `aria-current="location"`.
- **Desktop Experience.** From that sticky state, click sticky Primary `Experience`. `#experience` enters the viewport, sticky stays revealed, and sticky `Experience` is `aria-current="location"`.
- **Desktop Contact.** From a fresh `/`, click Primary `Contact`. `#contact` enters the viewport.
- **Desktop icons.** From a fresh `/`, assert Primary role `link` name `Email` → `mailto:hello@lucaswinkler.dev` and `GitHub (opens in new tab)` → `https://github.com/lucaswinkler`.
- **Sticky header.** Click hero Primary `Work` to reveal sticky. Click sticky Primary `Work` then `Experience`; assert sticky stays revealed and the same icon hrefs on the sticky Primary nav.
- **Mobile menu.** Set viewport ~390×844, reload `/`, assert sticky hidden at top, click `#site-header-hero button.site-header__menu-toggle`. `aria-expanded` becomes `true` and `#site-header-menu-hero` shows Work/Experience/Contact/Email/GitHub.
- **Menu → Work / Experience.** From the open hero menu, click `Work` (menu closes; section in view; sticky revealed and not `inert`). Reopen Menu via `#site-header-sticky button.site-header__menu-toggle`, then choose `Experience`.
- **Sticky mobile menu.** On mobile with sticky already revealed, open `#site-header-sticky` Menu, choose `Work`; sticky stays revealed.
- **Proof.** Run `node scripts/drive.mjs primary-nav`. Screenshots under `artifacts/primary-nav/` cover top-of-page, desktop, sticky, and mobile paths; `result.json` includes icon hrefs, sticky visibility, and `selectedWorkVisible: true`.

## Gotchas

- Same-page `#` clicks are intercepted by `src/lib/smooth-anchor-scroll.ts`: they `preventDefault`, smooth-scroll, then `history.replaceState` clears the hash. Do **not** `waitForURL(/#…/)` after nav clicks — assert section-in-view and/or `aria-current="location"`.
- There are two nav bars in the DOM (hero + sticky). Scope queries to `#site-header-hero` only while sticky is still `data-visible="false"`; after a Work/Experience jump past the hero header, use `#site-header-sticky`.
- Desktop Primary nav is hidden at the mobile breakpoint; use the Menu toggle instead of looking for desktop links.
- External GitHub uses accessible name `GitHub (opens in new tab)`; Email uses visible/accessible name `Email`.
- When sticky becomes visible, the hero header is set `inert` — do not click hero controls in that state; use the sticky Menu toggle / Primary links instead.
- Sticky reveal is a single scroll rule on `#site-header-hero` leaving the viewport (`src/components/common/header/header-sync.ts`). Nav clicks, keyboard scroll, wheel scroll, and hash loads share that rule — do not add driver-only reveal helpers.
