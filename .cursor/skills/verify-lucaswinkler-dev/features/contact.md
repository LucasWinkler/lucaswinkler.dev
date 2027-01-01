# Contact

Contact lets a visitor reach Lucas by email or open the public GitHub profile from the contact band and again from the footer.

## Sub-features

- `contact-section` shows `#contact` with the reach-me copy.
- `contact-email` links to `mailto:hello@lucaswinkler.dev`.
- `contact-github` links to `https://github.com/lucaswinkler` with name `GitHub (opens in new tab)`.
- `contact-footer` mirrors Work/Experience/Email/GitHub inside `nav` labeled `Footer`.

## How to get to it (user POV)

- Scroll to the contact band near the bottom of `/`, or open `/#contact`.
- Use Primary/Menu Email or GitHub icons from the header.
- Use the footer link row.

## Driving it with Playwright

Preconditions:

- Doctor is OK at `$VERIFY_BASE_URL`.

- **Open contact.** `page.goto('$VERIFY_BASE_URL/#contact')` and wait for `#contact`.
- **Email.** Assert `#contact a[href="mailto:hello@lucaswinkler.dev"]` is visible (link text includes `email`).
- **GitHub.** Assert `#contact a[aria-label="GitHub (opens in new tab)"]` has the GitHub href above.
- **Footer mirror.** Scroll `footer[aria-label="Site footer"] nav[aria-label="Footer"]` and confirm the same GitHub aria-label/href.
- **Proof.** Run `node scripts/drive.mjs contact`. Screenshots `01-contact-section.png` and `02-footer-links.png` plus `result.json` href fields prove the destinations.

## Gotchas

- Do not send mail or authenticate to GitHub during verification; observing the `href` is the visitor-path proof.
- Header Email uses accessible name `Email`; the contact band uses visible text `email` inside the sentence — prefer the mailto selector in `#contact` for stability.
