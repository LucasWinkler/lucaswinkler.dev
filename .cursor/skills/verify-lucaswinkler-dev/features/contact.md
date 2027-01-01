# Contact

Contact lets a visitor reach Lucas by email or open the public GitHub profile from the contact band, header Primary/Menu icons, and the footer.

## Sub-features

- `contact-section` shows `#contact` with the reach-me copy.
- `contact-email` links to `mailto:hello@lucaswinkler.dev`.
- `contact-github` links to `https://github.com/lucaswinkler` with name `GitHub (opens in new tab)`.
- `contact-header` exposes the same destinations from Primary (desktop) and Menu (mobile).
- `contact-footer` mirrors Work/Experience/Email/GitHub inside `nav` labeled `Footer`.

## How to get to it (user POV)

- Scroll to the contact band near the bottom of `/`, or open `/#contact`.
- Use Primary/Menu Email or GitHub icons from the header.
- Use the footer link row.

## Driving it with Playwright

Preconditions:

- Doctor is OK at `$VERIFY_BASE_URL`.

- **Hash entry.** `page.goto('$VERIFY_BASE_URL/#contact')` and wait for `#contact`. Assert `#contact a[href="mailto:hello@lucaswinkler.dev"]` and `#contact a[aria-label="GitHub (opens in new tab)"]`.
- **Scroll entry.** From `/`, scroll `#contact` into view and confirm the same mailto/GitHub destinations.
- **Primary icons.** On desktop `/`, assert hero Primary Email/GitHub hrefs without navigating away.
- **Menu icons.** On mobile `/`, open Menu and assert Email/GitHub hrefs in `#site-header-menu-hero`.
- **Footer row.** On desktop, scroll `footer[aria-label="Site footer"] nav[aria-label="Footer"]` and assert Work (`/#selected-work`), Experience (`/#experience`), Email, and GitHub hrefs.
- **Proof.** Run `node scripts/drive.mjs contact`. Screenshots cover hash, scroll, header, menu, and footer; `result.json` records every href.

## Gotchas

- Do not send mail or authenticate to GitHub during verification; observing the `href` is the visitor-path proof.
- Header Email uses accessible name `Email`; the contact band uses visible text `email` inside the sentence — prefer the mailto selector in `#contact` for stability.
