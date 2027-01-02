# Contact

Contact lets a visitor read `hello@lucaswinkler.dev`, copy it, download a résumé placeholder, and open GitHub or LinkedIn from the contact band. Header Primary/Menu and the footer also expose Contact, Email, and GitHub.

## Sub-features

- `contact-section` shows `#contact` with a visible `Contact` heading.
- `contact-email` prints `hello@lucaswinkler.dev` as a mailto link.
- `contact-copy` copies the email and announces `Email copied`.
- `contact-resume` links to `/resume.pdf` until Lucas supplies the file.
- `contact-github` links to `https://github.com/lucaswinkler`.
- `contact-linkedin` links to `https://www.linkedin.com/in/lucas-winkler`.
- `contact-header` exposes Contact plus Email/GitHub from Primary (desktop) and Menu (mobile).
- `contact-footer` mirrors Work/Experience/Contact/Email/GitHub inside `nav` labeled `Footer`.

## How to get to it (user POV)

- Scroll to the contact band near the bottom of `/`, open `/#contact`, click Primary `Contact`, or use the hero `Contact` action.
- Use Primary/Menu Email or GitHub icons from the header.
- Use the footer link row.

## Driving it with Playwright

Preconditions:

- Doctor is OK at `$VERIFY_BASE_URL`.

- **Hash entry.** `page.goto('$VERIFY_BASE_URL/#contact')` and wait for `#contact`. Assert the visible `Contact` heading, `#contact a[href="mailto:hello@lucaswinkler.dev"]` with text `hello@lucaswinkler.dev`, résumé href `/resume.pdf`, GitHub, and LinkedIn.
- **Copy email.** Click `Copy email` and assert the polite live region reads `Email copied`.
- **Scroll entry.** From `/`, scroll `#contact` into view and confirm the same destinations.
- **Primary Contact.** On desktop `/`, click Primary `Contact` and assert `#contact` is in view.
- **Primary icons.** On desktop `/`, assert hero Primary Email/GitHub hrefs without navigating away.
- **Menu icons.** On mobile `/`, open Menu and assert Contact/Email/GitHub hrefs in `#site-header-menu-hero`.
- **Footer row.** On desktop, scroll `footer[aria-label="Site footer"] nav[aria-label="Footer"]` and assert Work, Experience, Contact, Email, and GitHub hrefs.
- **Proof.** Run `node scripts/drive.mjs contact`. Screenshots cover hash, copy, scroll, header, menu, and footer; `result.json` records every href.

## Gotchas

- Do not send mail or authenticate to GitHub or LinkedIn during verification; observing the `href` is the visitor-path proof.
- `/resume.pdf` is a placeholder path. A missing file is expected until Lucas adds the PDF; asserting the href is enough.
- Header Email uses accessible name `Email`; the contact band prints the address itself.
