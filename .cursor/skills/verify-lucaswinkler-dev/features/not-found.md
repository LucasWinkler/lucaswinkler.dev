# Not found (404)

Unknown paths render the portfolio 404 hero (`Page not found`) with a `Back to homepage` CTA, a `View work` link to `/#selected-work`, and a header brand link that returns the visitor to `/`.

## Sub-features

- `404-hero` shows `#error-heading` on an unknown path.
- `404-status` is served by the Astro/Vite dev server for missing routes (status may be 404).
- `404-home-cta` navigates back to `/` via role `link` name `Back to homepage`.
- `404-work-cta` links to `/#selected-work` via role `link` name `View work`.
- `404-brand` keeps header brand navigation available (`Lucas Winkler` with `href="/"`).

## How to get to it (user POV)

- Visit any path that does not exist (for example `/this-page-does-not-exist`).
- Choose `Back to homepage`, `View work`, or the header brand on the 404 layout (brand href `/`).

## Driving it with Playwright

Preconditions:

- Doctor is OK at `$VERIFY_BASE_URL` for `/` first (proves the instance), then navigate to a missing path on the same origin.

- **Open missing path.** `page.goto('$VERIFY_BASE_URL/this-page-does-not-exist')`.
- **Read heading.** `#error-heading` is visible and reads `Page not found`. Body copy is `The link may be broken, or the address may be mistyped.`
- **Brand home.** Assert `#site-header-hero a.site-header__brand` has `href="/"` (not `/#hero`), click it, and wait for `/` with `#hero-heading` visible.
- **CTA home.** Re-open the missing path and click role `link` name `Back to homepage`. Pathname becomes `/` and `#hero-heading` is visible.
- **View work.** Re-open the missing path and assert `View work` href is `/#selected-work`.
- **Proof.** Run `node scripts/drive.mjs not-found`. Artifacts show the 404 state plus both return paths; `result.json` records status, heading, `brandHref`, and `finalPath: "/"`.

## Gotchas

- Local `astro dev` is the verification target for this skill. Production on Vercel also serves the custom 404 (HTTP 404 + `#error-heading`) for unknown paths; probe live only as a read-only extra check.
- The 404 layout sets brand href to `/` (not `/#hero`); do not reuse the homepage brand href assertion blindly.
