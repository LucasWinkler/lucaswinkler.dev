# Not found (404)

Unknown paths render the portfolio 404 hero (“This page isn't one of them.”) with a `Back to homepage` CTA that returns the visitor to `/`.

## Sub-features

- `404-hero` shows `#error-heading` on an unknown path.
- `404-status` is served by the Astro/Vite dev server for missing routes (status may be 404).
- `404-home-cta` navigates back to `/` via role `link` name `Back to homepage`.
- `404-brand` keeps header brand navigation available (`Lucas Winkler`).

## How to get to it (user POV)

- Visit any path that does not exist (for example `/this-page-does-not-exist`).
- Choose `Back to homepage`, or the header brand on the 404 layout (brand href `/`).

## Driving it with Playwright

Preconditions:

- Doctor is OK at `$VERIFY_BASE_URL` for `/` first (proves the instance), then navigate to a missing path on the same origin.

- **Open missing path.** `page.goto('$VERIFY_BASE_URL/this-page-does-not-exist')`.
- **Read heading.** `#error-heading` is visible and includes `This page isn't one of them.` (sr-only prefix may include `Page not found.`).
- **Return home.** Click role `link` name `Back to homepage`. Pathname becomes `/` and `#hero-heading` is visible.
- **Proof.** Run `node scripts/drive.mjs not-found`. Artifacts `01-404.png` and `02-back-home.png` show both states; `result.json` records status, heading, and `finalPath: "/"`.

## Gotchas

- In static production hosting, unknown paths depend on the host’s SPA/404 fallback (`vercel.json`). Local `astro dev` is the verification target for this skill.
- The 404 layout sets brand href to `/` (not `/#hero`); do not reuse the homepage brand href assertion blindly.
