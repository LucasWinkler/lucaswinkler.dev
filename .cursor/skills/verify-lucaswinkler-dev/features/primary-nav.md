# Primary navigation

Primary navigation lets a visitor jump between homepage sections (Work, Experience) and open Email/GitHub. On narrow viewports the same destinations appear inside the Menu panel.

## Sub-features

- `nav-work` scrolls/jumps to `#selected-work` from the Primary `Work` link.
- `nav-experience` jumps to `#experience` from the Primary `Experience` link.
- `nav-icons` exposes Email (`mailto:hello@lucaswinkler.dev`) and GitHub (`https://github.com/lucaswinkler`) in the desktop Primary nav.
- `nav-mobile-menu` opens the hero Menu (`aria-expanded` true) and navigates via `#site-header-menu-hero`.

## How to get to it (user POV)

- On desktop, use links inside `nav` labeled `Primary` in the hero header.
- On mobile, open `Menu`, then choose `Work`, `Experience`, `Email`, or `GitHub`.
- After scrolling past the hero, the sticky header offers the same destinations when it becomes visible.

## Driving it with Playwright

Preconditions:

- Doctor is OK at `$VERIFY_BASE_URL`.
- Start from `/` with `#site-header-hero` visible.

- **Work link.** Click `#site-header-hero nav[aria-label="Primary"] a.site-header__link` with text `Work`. URL contains `#selected-work` and `#selected-work-heading` is visible.
- **Experience link.** Click the Primary link with text `Experience`. URL contains `#experience` and `#experience-heading` is visible.
- **Mobile menu.** Set viewport ~390×844, reload `/`, click `#site-header-hero button.site-header__menu-toggle`. `aria-expanded` becomes `true` and `#site-header-menu-hero` shows links.
- **Menu → Work.** Click `#site-header-menu-hero a.site-header__menu-link` with text `Work`. Hash becomes `#selected-work` and the toggle returns to `aria-expanded="false"`.
- **Proof.** Run `node scripts/drive.mjs primary-nav`. Screenshots under `artifacts/primary-nav/` show Work, Experience, and open mobile menu states; `result.json` includes `selectedWorkVisible: true`.

## Gotchas

- There are two nav bars in the DOM (hero + sticky). Scope queries to `#site-header-hero` unless you have first scrolled enough for `#site-header-sticky[data-visible="true"]`.
- Desktop Primary nav is hidden at the mobile breakpoint; use the Menu toggle instead of looking for desktop links.
- External GitHub uses accessible name `GitHub (opens in new tab)`; Email uses visible/accessible name `Email`.
