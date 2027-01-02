#!/usr/bin/env node
/**
 * Headless browser driver for lucaswinkler.dev portfolio verification.
 * Uses skill-local Playwright (helpers/), never the site package.json.
 *
 * Usage:
 *   node scripts/drive.mjs <feature> [--base-url URL] [--evidence-dir DIR]
 *
 * Features: home-hero | primary-nav | selected-work | contact | not-found
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SKILL_ROOT = path.resolve(__dirname, '..');
const HELPERS_DIR = path.join(SKILL_ROOT, 'helpers');

const require = createRequire(path.join(HELPERS_DIR, 'package.json'));

const DESKTOP = { width: 1280, height: 900 };
const MOBILE = { width: 390, height: 844 };

function loadPlaywright() {
  try {
    return require('playwright');
  } catch {
    console.error(
      'error: Playwright missing under helpers/. Run scripts/install-harness.sh first (skill-local install only).',
    );
    process.exit(1);
  }
}

function parseArgs(argv) {
  const args = {
    feature: null,
    baseUrl: process.env.VERIFY_BASE_URL || 'http://127.0.0.1:4321',
    evidenceDir: process.env.VERIFY_EVIDENCE_DIR || path.join(SKILL_ROOT, 'artifacts'),
  };
  const rest = [...argv];
  while (rest.length) {
    const token = rest.shift();
    if (token === '--base-url') {
      args.baseUrl = rest.shift();
      continue;
    }
    if (token === '--evidence-dir') {
      args.evidenceDir = rest.shift();
      continue;
    }
    if (token.startsWith('-')) {
      console.error(`Unknown flag: ${token}`);
      process.exit(2);
    }
    if (!args.feature) {
      args.feature = token;
      continue;
    }
    console.error(`Unexpected argument: ${token}`);
    process.exit(2);
  }
  if (!args.feature) {
    console.error('Usage: node scripts/drive.mjs <feature> [--base-url URL] [--evidence-dir DIR]');
    process.exit(2);
  }
  return args;
}

async function launchBrowser(playwright) {
  const launchOptions = {
    headless: true,
    args: ['--disable-dev-shm-usage'],
  };
  try {
    return await playwright.chromium.launch({ ...launchOptions, channel: 'chrome' });
  } catch {
    return await playwright.chromium.launch(launchOptions);
  }
}

async function collectConsoleErrors(page) {
  const errors = [];
  page.on('pageerror', err => errors.push(String(err)));
  page.on('console', msg => {
    if (msg.type() === 'error') {
      errors.push(msg.text());
    }
  });
  return errors;
}

async function writeEvidence(evidenceDir, feature, payload) {
  const dir = path.join(evidenceDir, feature);
  await mkdir(dir, { recursive: true });
  const jsonPath = path.join(dir, 'result.json');
  await writeFile(jsonPath, `${JSON.stringify(payload, null, 2)}\n`);
  return { dir, jsonPath };
}

async function shot(page, evidenceDir, feature, name) {
  const filePath = path.join(evidenceDir, feature, name);
  await mkdir(path.dirname(filePath), { recursive: true });
  await page.screenshot({ path: filePath, fullPage: false });
  return filePath;
}

/**
 * In-page nav clicks are handled by src/lib/smooth-anchor-scroll.ts:
 * preventDefault → scrollIntoView → history.replaceState clears the hash.
 * Assert section visibility / aria-current, never waitForURL(#hash) after those clicks.
 */
async function waitForSectionInView(page, sectionId) {
  await page.waitForFunction(id => {
    const el = document.getElementById(id);
    if (!el) {
      return false;
    }
    const rect = el.getBoundingClientRect();
    const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    // In-page jumps settle near scroll-padding; ignore sections that only peek into the lower viewport.
    return rect.top <= pad + 48 && rect.bottom > pad;
  }, sectionId);
}

async function waitForNavCurrent(page, scopeSelector, label) {
  await page.waitForFunction(
    ({ scopeSelector: scope, label: name }) => {
      const root = document.querySelector(scope);
      if (!root) {
        return false;
      }
      return [...root.querySelectorAll('a')].some(
        anchor => anchor.textContent?.trim() === name && anchor.getAttribute('aria-current') === 'location',
      );
    },
    { scopeSelector, label },
  );
}

async function assertStickyHiddenAtTop(page) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForFunction(() => {
    const sticky = document.getElementById('site-header-sticky');
    return (
      window.scrollY === 0 &&
      sticky?.dataset.visible === 'false' &&
      sticky.hasAttribute('inert')
    );
  });
}

async function assertStickyRevealed(page) {
  await page.waitForFunction(() => {
    const sticky = document.getElementById('site-header-sticky');
    const hero = document.getElementById('site-header-hero');
    return (
      sticky?.dataset.visible === 'true' &&
      !sticky.hasAttribute('inert') &&
      hero?.hasAttribute('inert') === true
    );
  });
}

async function activeMenuHandles(page) {
  const stickyVisible = await page.evaluate(
    () => document.getElementById('site-header-sticky')?.dataset.visible === 'true',
  );
  const root = stickyVisible ? '#site-header-sticky' : '#site-header-hero';
  const panelId = stickyVisible ? '#site-header-menu-sticky' : '#site-header-menu-hero';
  return {
    stickyVisible,
    toggle: page.locator(`${root} button.site-header__menu-toggle`),
    panel: page.locator(panelId),
    root,
  };
}

async function openActiveMenu(page) {
  const handles = await activeMenuHandles(page);
  await handles.toggle.click();
  await page.waitForFunction(root => {
    const toggle = document.querySelector(`${root} button.site-header__menu-toggle`);
    return toggle?.getAttribute('aria-expanded') === 'true';
  }, handles.root);
  return handles;
}

async function driveHomeHero(page, baseUrl, evidenceDir) {
  const errors = await collectConsoleErrors(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });

  const heading = page.locator('#hero-heading');
  await heading.waitFor({ state: 'visible' });
  const headingText = (await heading.innerText()).replace(/\s+/g, ' ').trim();
  if (!headingText.includes('[Lucas: final hero headline]')) {
    throw new Error(`Unexpected hero heading: ${headingText}`);
  }

  const viewWork = page.locator('#hero a[href="#selected-work"]');
  const contactCta = page.locator('#hero a[href="#contact"]');
  if ((await viewWork.innerText()).trim() !== 'View work') {
    throw new Error('Missing hero View work CTA');
  }
  if ((await contactCta.innerText()).trim() !== 'Contact') {
    throw new Error('Missing hero Contact CTA');
  }

  const brand = page.locator('#site-header-hero a.site-header__brand');
  await brand.waitFor({ state: 'visible' });
  const brandText = (await brand.innerText()).trim();
  if (brandText !== 'Lucas Winkler') {
    throw new Error(`Unexpected brand text: ${brandText}`);
  }

  await page.locator('[data-hero-image]').waitFor({ state: 'attached' });
  const beforeShot = await shot(page, evidenceDir, 'home-hero', '01-hero.png');

  const skip = page.getByRole('link', { name: 'Skip to content' });
  await skip.focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.activeElement?.id === 'hero-heading');
  const afterShot = await shot(page, evidenceDir, 'home-hero', '02-after-skip-link.png');

  return {
    feature: 'home-hero',
    action: 'Loaded / and activated Skip to content',
    observed: {
      title: await page.title(),
      headingText,
      brandText,
      focusedId: await page.evaluate(() => document.activeElement?.id ?? null),
      consoleErrors: errors,
    },
    screenshots: [beforeShot, afterShot],
  };
}

async function drivePrimaryNav(page, baseUrl, evidenceDir) {
  const errors = await collectConsoleErrors(page);
  const screenshots = [];
  await page.setViewportSize(DESKTOP);
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });

  await assertStickyHiddenAtTop(page);
  screenshots.push(await shot(page, evidenceDir, 'primary-nav', '00-top-sticky-hidden.png'));

  const heroPrimary = page.locator('#site-header-hero nav[aria-label="Primary"]');

  // Desktop Primary Work reveals sticky once the hero header leaves view
  await heroPrimary.locator('a.site-header__link', { hasText: 'Work' }).click();
  await assertStickyRevealed(page);
  await waitForSectionInView(page, 'selected-work');
  await page.locator('#selected-work-heading').waitFor({ state: 'visible' });
  await waitForNavCurrent(page, '#site-header-sticky', 'Work');
  screenshots.push(await shot(page, evidenceDir, 'primary-nav', '01-desktop-work.png'));

  await page.locator('#site-header-sticky nav[aria-label="Primary"] a.site-header__link', { hasText: 'Experience' }).click();
  await waitForSectionInView(page, 'experience');
  await page.locator('#experience-heading').waitFor({ state: 'visible' });
  await assertStickyRevealed(page);
  await waitForNavCurrent(page, '#site-header-sticky', 'Experience');
  screenshots.push(await shot(page, evidenceDir, 'primary-nav', '02-desktop-experience.png'));

  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await assertStickyHiddenAtTop(page);
  await heroPrimary.locator('a.site-header__link', { hasText: 'Contact' }).click();
  await page.locator('#contact-heading').waitFor({ state: 'visible' });
  await page.waitForFunction(() => {
    const contact = document.getElementById('contact');
    if (!contact) {
      return false;
    }
    const rect = contact.getBoundingClientRect();
    return rect.top < window.innerHeight && rect.bottom > 0;
  });
  screenshots.push(await shot(page, evidenceDir, 'primary-nav', '02b-desktop-contact.png'));

  // Desktop Primary Email / GitHub icons (from a fresh top-of-page hero header)
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await assertStickyHiddenAtTop(page);
  const heroEmail = heroPrimary.getByRole('link', { name: 'Email' });
  const heroGithub = heroPrimary.getByRole('link', { name: 'GitHub (opens in new tab)' });
  const heroEmailHref = await heroEmail.getAttribute('href');
  const heroGithubHref = await heroGithub.getAttribute('href');
  if (heroEmailHref !== 'mailto:hello@lucaswinkler.dev') {
    throw new Error(`Unexpected hero Email href: ${heroEmailHref}`);
  }
  if (heroGithubHref !== 'https://github.com/lucaswinkler') {
    throw new Error(`Unexpected hero GitHub href: ${heroGithubHref}`);
  }
  screenshots.push(await shot(page, evidenceDir, 'primary-nav', '03-desktop-icons.png'));

  // Sticky header Primary destinations after Work reveals it
  await heroPrimary.locator('a.site-header__link', { hasText: 'Work' }).click();
  await waitForSectionInView(page, 'selected-work');
  await assertStickyRevealed(page);
  const stickyPrimary = page.locator('#site-header-sticky nav[aria-label="Primary"]');
  await stickyPrimary.locator('a.site-header__link', { hasText: 'Work' }).click();
  await waitForSectionInView(page, 'selected-work');
  await page.locator('#selected-work-heading').waitFor({ state: 'visible' });
  await assertStickyRevealed(page);
  await waitForNavCurrent(page, '#site-header-sticky', 'Work');
  screenshots.push(await shot(page, evidenceDir, 'primary-nav', '04-sticky-work.png'));

  await stickyPrimary.locator('a.site-header__link', { hasText: 'Experience' }).click();
  await waitForSectionInView(page, 'experience');
  await page.locator('#experience-heading').waitFor({ state: 'visible' });
  await assertStickyRevealed(page);
  await waitForNavCurrent(page, '#site-header-sticky', 'Experience');
  const stickyEmailHref = await stickyPrimary.getByRole('link', { name: 'Email' }).getAttribute('href');
  const stickyGithubHref = await stickyPrimary
    .getByRole('link', { name: 'GitHub (opens in new tab)' })
    .getAttribute('href');
  if (stickyEmailHref !== 'mailto:hello@lucaswinkler.dev' || stickyGithubHref !== 'https://github.com/lucaswinkler') {
    throw new Error(`Sticky icon hrefs mismatch: email=${stickyEmailHref} github=${stickyGithubHref}`);
  }
  screenshots.push(await shot(page, evidenceDir, 'primary-nav', '05-sticky-experience.png'));

  // Mobile menu: Work reveals sticky; Experience / icons stay available
  await page.setViewportSize(MOBILE);
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await assertStickyHiddenAtTop(page);

  let menu = await openActiveMenu(page);
  if (menu.stickyVisible) {
    throw new Error('Expected hero menu at scrollY=0');
  }
  screenshots.push(await shot(page, evidenceDir, 'primary-nav', '06-mobile-menu-open.png'));

  const menuEmailHref = await menu.panel.getByRole('link', { name: 'Email' }).getAttribute('href');
  const menuGithubHref = await menu.panel
    .getByRole('link', { name: 'GitHub (opens in new tab)' })
    .getAttribute('href');
  const menuContactHref = await menu.panel.getByRole('link', { name: 'Contact' }).getAttribute('href');
  if (menuEmailHref !== 'mailto:hello@lucaswinkler.dev' || menuGithubHref !== 'https://github.com/lucaswinkler') {
    throw new Error(`Mobile menu icon hrefs mismatch: email=${menuEmailHref} github=${menuGithubHref}`);
  }
  if (menuContactHref !== '/#contact') {
    throw new Error(`Mobile menu Contact href mismatch: ${menuContactHref}`);
  }

  await menu.panel.locator('a.site-header__menu-link', { hasText: 'Work' }).click();
  await assertStickyRevealed(page);
  await waitForSectionInView(page, 'selected-work');
  await page.locator('#selected-work-heading').waitFor({ state: 'visible' });
  screenshots.push(await shot(page, evidenceDir, 'primary-nav', '07-mobile-menu-work.png'));

  // Sticky owns the chrome — reopen Menu and jump to Experience.
  menu = await openActiveMenu(page);
  if (!menu.stickyVisible) {
    throw new Error('Expected sticky menu after hero Menu → Work');
  }
  await menu.panel.locator('a.site-header__menu-link', { hasText: 'Experience' }).click();
  await page.waitForFunction(root => {
    const toggle = document.querySelector(`${root} button.site-header__menu-toggle`);
    return toggle?.getAttribute('aria-expanded') === 'false';
  }, menu.root);
  await waitForSectionInView(page, 'experience');
  await page.locator('#experience-heading').waitFor({ state: 'visible' });
  await assertStickyRevealed(page);
  screenshots.push(await shot(page, evidenceDir, 'primary-nav', '08-mobile-menu-experience.png'));

  // Sticky mobile menu stays interactive after Experience → Work
  menu = await openActiveMenu(page);
  if (!menu.stickyVisible) {
    throw new Error('Expected sticky menu after Experience jump');
  }
  screenshots.push(await shot(page, evidenceDir, 'primary-nav', '09-sticky-mobile-menu.png'));
  await menu.panel.locator('a.site-header__menu-link', { hasText: 'Work' }).click();
  await waitForSectionInView(page, 'selected-work');
  await page.locator('#selected-work-heading').waitFor({ state: 'visible' });
  await assertStickyRevealed(page);

  return {
    feature: 'primary-nav',
    action:
      'Covered desktop Primary Work/Experience/icons, sticky header nav, mobile Menu Work/Experience/icons, and sticky mobile Menu → Work',
    observed: {
      finalUrl: page.url(),
      finalHash: await page.evaluate(() => location.hash),
      selectedWorkVisible: await page.locator('#selected-work-heading').isVisible(),
      stickyVisible: await page.evaluate(
        () => document.getElementById('site-header-sticky')?.dataset.visible === 'true',
      ),
      stickyInert: await page.evaluate(() =>
        document.getElementById('site-header-sticky')?.hasAttribute('inert'),
      ),
      heroEmailHref,
      heroGithubHref,
      stickyEmailHref,
      stickyGithubHref,
      menuEmailHref,
      menuGithubHref,
      menuContactHref,
      consoleErrors: errors,
    },
    screenshots,
  };
}

const selectedWorkProjects = [
  { name: 'Tee On', domain: 'teeon.com', href: 'https://www.teeon.com' },
  { name: 'GolfNorth International', domain: 'golfnorthinternational.com', href: 'https://golfnorthinternational.com' },
  { name: '9Fore Distributing', domain: '9fore.ca', href: 'https://9fore.ca' },
  { name: 'EventCaddy', domain: 'eventcaddy.com', href: 'https://www.eventcaddy.com' },
];

const selectedWorkPlaceholder = '[Lucas: 2-sentence description — what it is, what you built]';

async function assertStaticWorkList(page) {
  const showButtons = page.getByRole('button', { name: /Show .+ details/ });
  const showButtonCount = await showButtons.count();
  if (showButtonCount !== 0) {
    throw new Error(`Expected no Show-details buttons, found ${showButtonCount}`);
  }

  const hrefs = {};
  for (const project of selectedWorkProjects) {
    const heading = page.getByRole('heading', { level: 3, name: project.name });
    await heading.scrollIntoViewIfNeeded();
    await heading.waitFor({ state: 'visible' });
    const article = page.locator('article.work-item', { has: heading });
    const description = (await article.locator('.work-item__description').innerText()).trim();
    if (description !== selectedWorkPlaceholder) {
      throw new Error(`Unexpected ${project.name} description: ${description}`);
    }
    const cover = article.locator(`img[alt="${project.name} website"]`);
    await cover.waitFor({ state: 'visible' });
    const link = article.getByRole('link', { name: `Visit ${project.domain} ↗ (opens in new tab)` });
    const href = await link.getAttribute('href');
    if (href !== project.href) {
      throw new Error(`${project.name} href mismatch: ${href}`);
    }
    hrefs[project.name] = href;
  }

  const overflowX = await page.evaluate(() => {
    const list = document.querySelector('#selected-work .work-list');
    if (!list) {
      return null;
    }
    return list.scrollWidth - list.clientWidth;
  });
  if (overflowX === null) {
    throw new Error('Missing #selected-work .work-list');
  }
  if (overflowX > 1) {
    throw new Error(`Selected Work list scrolls horizontally by ${overflowX}px`);
  }

  return { showButtonCount, hrefs, overflowX };
}

async function driveSelectedWork(page, baseUrl, evidenceDir) {
  const errors = await collectConsoleErrors(page);
  const screenshots = [];

  await page.setViewportSize(DESKTOP);
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await page.locator('#site-header-hero nav[aria-label="Primary"] a.site-header__link', { hasText: 'Work' }).click();
  await waitForSectionInView(page, 'selected-work');
  await page.locator('#selected-work-heading').waitFor({ state: 'visible' });
  screenshots.push(await shot(page, evidenceDir, 'selected-work', '01-via-primary-work.png'));

  await page.goto(`${baseUrl}/#selected-work`, { waitUntil: 'networkidle' });
  await page.locator('#selected-work-heading').waitFor({ state: 'visible' });
  const desktop = await assertStaticWorkList(page);
  screenshots.push(await shot(page, evidenceDir, 'selected-work', '02-desktop-static-list.png'));

  const teeOnLink = page.getByRole('link', { name: 'Visit teeon.com ↗ (opens in new tab)' });
  await teeOnLink.focus();
  const focusedName = await page.evaluate(() => document.activeElement?.textContent?.replace(/\s+/g, ' ').trim() ?? null);
  if (focusedName !== 'Visit teeon.com ↗ (opens in new tab)') {
    throw new Error(`Expected Tee On visit link focused, got ${focusedName}`);
  }
  screenshots.push(await shot(page, evidenceDir, 'selected-work', '03-desktop-visit-focus.png'));

  await page.setViewportSize(MOBILE);
  await page.goto(`${baseUrl}/#selected-work`, { waitUntil: 'networkidle' });
  await page.locator('#selected-work-heading').waitFor({ state: 'visible' });
  const mobile = await assertStaticWorkList(page);
  screenshots.push(await shot(page, evidenceDir, 'selected-work', '04-mobile-static-list.png'));

  return {
    feature: 'selected-work',
    action:
      'Entered via Primary Work and /#selected-work; asserted the static four-project list on desktop and mobile; focused the Tee On visit link',
    observed: {
      desktopHrefs: desktop.hrefs,
      mobileHrefs: mobile.hrefs,
      showButtonCount: desktop.showButtonCount,
      mobileShowButtonCount: mobile.showButtonCount,
      desktopOverflowX: desktop.overflowX,
      mobileOverflowX: mobile.overflowX,
      focusedVisitLink: focusedName,
      consoleErrors: errors,
    },
    screenshots,
  };
}

async function driveContact(page, baseUrl, evidenceDir) {
  const errors = await collectConsoleErrors(page);
  const screenshots = [];
  await page.setViewportSize(DESKTOP);

  // Entry: direct hash
  await page.goto(`${baseUrl}/#contact`, { waitUntil: 'networkidle' });
  await page.locator('#contact').waitFor({ state: 'visible' });
  const contactHeading = (await page.locator('#contact-heading').innerText()).trim();
  if (contactHeading !== 'Contact') {
    throw new Error(`Unexpected contact heading: ${contactHeading}`);
  }
  const email = page.locator('#contact a[href="mailto:hello@lucaswinkler.dev"]');
  await email.waitFor({ state: 'visible' });
  const emailText = (await email.innerText()).trim();
  if (emailText !== 'hello@lucaswinkler.dev') {
    throw new Error(`Unexpected visible email: ${emailText}`);
  }
  const github = page.locator('#contact').getByRole('link', { name: 'GitHub (opens in new tab)' });
  await github.waitFor({ state: 'visible' });
  const githubHref = await github.getAttribute('href');
  if (githubHref !== 'https://github.com/lucaswinkler') {
    throw new Error(`Unexpected contact GitHub href: ${githubHref}`);
  }
  const resumeHref = await page.locator('#contact a[href="/resume.pdf"]').getAttribute('href');
  const linkedInHref = await page.locator('#contact a[href="https://www.linkedin.com/in/lucas-winkler"]').getAttribute('href');
  if (resumeHref !== '/resume.pdf' || linkedInHref !== 'https://www.linkedin.com/in/lucas-winkler') {
    throw new Error(`Unexpected résumé/LinkedIn hrefs: ${resumeHref} / ${linkedInHref}`);
  }
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: 'Copy email' }).click();
  await page.waitForFunction(() => document.querySelector('[data-copy-email-status]')?.textContent === 'Email copied');
  screenshots.push(await shot(page, evidenceDir, 'contact', '01-contact-hash.png'));

  // Entry: scroll from top of homepage
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await page.locator('#contact').scrollIntoViewIfNeeded();
  await page.locator('#contact').waitFor({ state: 'visible' });
  screenshots.push(await shot(page, evidenceDir, 'contact', '02-contact-scrolled.png'));

  // Entry: desktop Primary header Email / GitHub destinations
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  const primary = page.locator('#site-header-hero nav[aria-label="Primary"]');
  const headerEmailHref = await primary.getByRole('link', { name: 'Email' }).getAttribute('href');
  const headerGithubHref = await primary
    .getByRole('link', { name: 'GitHub (opens in new tab)' })
    .getAttribute('href');
  if (headerEmailHref !== 'mailto:hello@lucaswinkler.dev' || headerGithubHref !== 'https://github.com/lucaswinkler') {
    throw new Error(`Primary header contact hrefs mismatch: ${headerEmailHref} / ${headerGithubHref}`);
  }
  screenshots.push(await shot(page, evidenceDir, 'contact', '03-header-primary-icons.png'));

  // Entry: mobile Menu Email / GitHub
  await page.setViewportSize(MOBILE);
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await page.locator('#site-header-hero button.site-header__menu-toggle').click();
  await page.waitForFunction(() => {
    const toggle = document.querySelector('#site-header-hero button.site-header__menu-toggle');
    return toggle?.getAttribute('aria-expanded') === 'true';
  });
  const menu = page.locator('#site-header-menu-hero');
  const menuEmailHref = await menu.getByRole('link', { name: 'Email' }).getAttribute('href');
  const menuGithubHref = await menu.getByRole('link', { name: 'GitHub (opens in new tab)' }).getAttribute('href');
  if (menuEmailHref !== 'mailto:hello@lucaswinkler.dev' || menuGithubHref !== 'https://github.com/lucaswinkler') {
    throw new Error(`Menu contact hrefs mismatch: ${menuEmailHref} / ${menuGithubHref}`);
  }
  screenshots.push(await shot(page, evidenceDir, 'contact', '04-mobile-menu-contact.png'));

  // Entry: footer row
  await page.setViewportSize(DESKTOP);
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  const footerNav = page.locator('footer[aria-label="Site footer"] nav[aria-label="Footer"]');
  await footerNav.scrollIntoViewIfNeeded();
  const footerEmailHref = await footerNav.getByRole('link', { name: 'Email' }).getAttribute('href');
  const footerGithubHref = await footerNav
    .getByRole('link', { name: 'GitHub (opens in new tab)' })
    .getAttribute('href');
  const footerWorkHref = await footerNav.getByRole('link', { name: 'Work' }).getAttribute('href');
  const footerExperienceHref = await footerNav.getByRole('link', { name: 'Experience' }).getAttribute('href');
  const footerContactHref = await footerNav.getByRole('link', { name: 'Contact' }).getAttribute('href');
  if (footerEmailHref !== 'mailto:hello@lucaswinkler.dev' || footerGithubHref !== 'https://github.com/lucaswinkler') {
    throw new Error(`Footer contact hrefs mismatch: ${footerEmailHref} / ${footerGithubHref}`);
  }
  if (footerWorkHref !== '/#selected-work' || footerExperienceHref !== '/#experience' || footerContactHref !== '/#contact') {
    throw new Error(`Footer section hrefs mismatch: ${footerWorkHref} / ${footerExperienceHref} / ${footerContactHref}`);
  }
  screenshots.push(await shot(page, evidenceDir, 'contact', '05-footer-links.png'));

  return {
    feature: 'contact',
    action: 'Covered /#contact, scroll-to-contact, Primary icons, mobile Menu icons, and footer row',
    observed: {
      emailHref: await email.getAttribute('href'),
      emailText,
      resumeHref,
      linkedInHref,
      githubHref,
      headerEmailHref,
      headerGithubHref,
      menuEmailHref,
      menuGithubHref,
      footerEmailHref,
      footerGithubHref,
      footerWorkHref,
      footerExperienceHref,
      footerContactHref,
      consoleErrors: errors,
    },
    screenshots,
  };
}

async function driveNotFound(page, baseUrl, evidenceDir) {
  const errors = await collectConsoleErrors(page);
  const screenshots = [];
  await page.setViewportSize({ width: 1280, height: 800 });

  // Preconditions: healthy /
  const home = await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  if (home?.status() !== 200) {
    throw new Error(`Expected homepage HTTP 200 before 404 drive, got ${home?.status()}`);
  }

  const response = await page.goto(`${baseUrl}/this-page-does-not-exist`, { waitUntil: 'networkidle' });
  const status = response?.status() ?? null;

  await page.locator('#error-heading').waitFor({ state: 'visible' });
  const heading = (await page.locator('#error-heading').innerText()).replace(/\s+/g, ' ').trim();
  if (heading !== 'Page not found') {
    throw new Error(`Unexpected 404 heading: ${heading}`);
  }
  const bodyCopy = (await page.locator('.error-hero__lead').innerText()).replace(/\s+/g, ' ').trim();
  if (bodyCopy !== 'The link may be broken, or the address may be mistyped.') {
    throw new Error(`Unexpected 404 body: ${bodyCopy}`);
  }
  const viewWorkHref = await page.getByRole('link', { name: 'View work' }).getAttribute('href');
  if (viewWorkHref !== '/#selected-work') {
    throw new Error(`Unexpected 404 View work href: ${viewWorkHref}`);
  }
  screenshots.push(await shot(page, evidenceDir, 'not-found', '01-404.png'));

  // Brand entry on 404 layout (href is /, not /#hero)
  const brand = page.locator('#site-header-hero a.site-header__brand');
  const brandHref = await brand.getAttribute('href');
  if (brandHref !== '/') {
    throw new Error(`Expected 404 brand href "/", got ${brandHref}`);
  }
  await brand.click();
  await page.waitForURL(url => {
    const u = typeof url === 'string' ? new URL(url) : url;
    return (u.pathname === '/' || u.pathname === '') && !u.hash;
  });
  await page.locator('#hero-heading').waitFor({ state: 'visible' });
  screenshots.push(await shot(page, evidenceDir, 'not-found', '02-via-brand-home.png'));

  // CTA entry: Back to homepage
  await page.goto(`${baseUrl}/this-page-does-not-exist`, { waitUntil: 'networkidle' });
  await page.locator('#error-heading').waitFor({ state: 'visible' });
  await page.getByRole('link', { name: 'Back to homepage' }).click();
  await page.waitForURL(url => {
    const u = typeof url === 'string' ? new URL(url) : url;
    return u.pathname === '/' || u.pathname === '';
  });
  await page.locator('#hero-heading').waitFor({ state: 'visible' });
  screenshots.push(await shot(page, evidenceDir, 'not-found', '03-via-back-cta.png'));

  return {
    feature: 'not-found',
    action: 'Visited unknown path; returned home via brand and via Back to homepage CTA',
    observed: {
      status,
      title: await page.title(),
      heading,
      bodyCopy,
      viewWorkHref,
      brandHref,
      finalPath: new URL(page.url()).pathname,
      consoleErrors: errors,
    },
    screenshots,
  };
}

const drivers = {
  'home-hero': driveHomeHero,
  'primary-nav': drivePrimaryNav,
  'selected-work': driveSelectedWork,
  contact: driveContact,
  'not-found': driveNotFound,
};

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const driver = drivers[args.feature];
  if (!driver) {
    console.error(`Unknown feature "${args.feature}". Known: ${Object.keys(drivers).join(', ')}`);
    process.exit(2);
  }

  const playwright = loadPlaywright();
  const browser = await launchBrowser(playwright);
  const page = await browser.newPage();

  let result;
  try {
    result = await driver(page, args.baseUrl.replace(/\/$/, ''), args.evidenceDir);
    const { jsonPath } = await writeEvidence(args.evidenceDir, args.feature, {
      ok: true,
      baseUrl: args.baseUrl,
      ...result,
      finishedAt: new Date().toISOString(),
    });
    console.log(`drive: PASS ${args.feature}`);
    console.log(`evidence: ${jsonPath}`);
    for (const shotPath of result.screenshots) {
      console.log(`screenshot: ${shotPath}`);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const failDir = path.join(args.evidenceDir, args.feature);
    await mkdir(failDir, { recursive: true });
    const failShot = path.join(failDir, 'FAIL.png');
    try {
      await page.screenshot({ path: failShot, fullPage: true });
    } catch {
      // ignore screenshot failures during failure handling
    }
    await writeEvidence(args.evidenceDir, args.feature, {
      ok: false,
      baseUrl: args.baseUrl,
      error: message,
      failScreenshot: failShot,
      finishedAt: new Date().toISOString(),
    });
    console.error(`drive: FAIL ${args.feature}: ${message}`);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

main();
