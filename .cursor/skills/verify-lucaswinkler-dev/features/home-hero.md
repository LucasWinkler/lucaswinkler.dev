# Home hero

The homepage hero is the first viewport: brand `Lucas Winkler`, placeholder headline `[Lucas: final hero headline]`, intro with Tee On and GolfNorth text links, View work / Contact actions, and full-bleed hero media. A skip link moves keyboard focus to the hero heading.

## Sub-features

- `hero-brand` shows the hero header brand link labeled `Lucas Winkler`.
- `hero-headline` renders `#hero-heading` with the placeholder headline.
- `hero-media` attaches the optimized hero image via `[data-hero-image]`.
- `hero-skip` moves focus from `Skip to content` to `#hero-heading`.
- `hero-cta` exposes `View work` (`#selected-work`) and `Contact` (`#contact`).

## How to get to it (user POV)

- Open `/` in the browser.
- Tab to `Skip to content` and activate it.
- Use `View work` or `Contact` in the hero.
- Scroll is not required; the hero is the first section of the homepage.

## Driving it with Playwright

Preconditions:

- Doctor is OK at `$VERIFY_BASE_URL`.
- Viewport is at least desktop width for the default screenshot (1280×800).

- **Open home.** Run `node scripts/drive.mjs home-hero` (or `page.goto('$VERIFY_BASE_URL/')`). Document title is `Lucas Winkler — Software Developer` and `#hero-heading` is visible.
- **Confirm brand.** Locate `#site-header-hero a.site-header__brand`. Visible text is `Lucas Winkler` and `href` is `/#hero` (default) or `/` on the 404 header variant only.
- **Confirm media.** Wait for `[data-hero-image]` attached in `#hero`.
- **Confirm CTAs.** `#hero a[href="#selected-work"]` is named `View work` and `#hero a[href="#contact"]` is named `Contact`.
- **Skip link.** Focus role `link` name `Skip to content` and press Enter. `document.activeElement.id` becomes `hero-heading`.
- **Proof.** Artifacts `artifacts/home-hero/01-hero.png` and `02-after-skip-link.png` show the brand and headline; `result.json` records `focusedId: "hero-heading"`.

## Gotchas

- The sticky header (`#site-header-sticky`) starts with `data-visible="false"` and `inert` until `#site-header-hero` leaves the viewport — assert against `#site-header-hero` on first paint.
- Hero intro employer/client controls are text links named `Tee On (opens in new tab)` and `GolfNorth (opens in new tab)`.
- The hero heading is a single sentence or placeholder, not split into per-word spans.
- Headline copy is a placeholder until Lucas supplies the final line. Assert `[Lucas: final hero headline]`.
