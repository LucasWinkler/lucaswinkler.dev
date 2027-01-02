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
  if (!headingText.includes('I build clean interfaces')) {
    throw new Error(`Unexpected hero heading: ${headingText}`);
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
  if (menuEmailHref !== 'mailto:hello@lucaswinkler.dev' || menuGithubHref !== 'https://github.com/lucaswinkler') {
    throw new Error(`Mobile menu icon hrefs mismatch: email=${menuEmailHref} github=${menuGithubHref}`);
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
      consoleErrors: errors,
    },
    screenshots,
  };
}

async function driveSelectedWork(page, baseUrl, evidenceDir) {
  const errors = await collectConsoleErrors(page);
  const screenshots = [];

  // Entry point: Primary Work link (smooth-scroll; hash cleared on purpose)
  await page.setViewportSize(DESKTOP);
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await page.locator('#site-header-hero nav[aria-label="Primary"] a.site-header__link', { hasText: 'Work' }).click();
  await waitForSectionInView(page, 'selected-work');
  await page.locator('#selected-work-heading').waitFor({ state: 'visible' });
  screenshots.push(await shot(page, evidenceDir, 'selected-work', '01-via-primary-work.png'));

  // Entry point: direct hash
  await page.goto(`${baseUrl}/#selected-work`, { waitUntil: 'networkidle' });
  await page.locator('#selected-work-heading').waitFor({ state: 'visible' });

  // Desktop click activation
  const golfNorthButton = page.getByRole('button', { name: 'Show GolfNorth International details' });
  await golfNorthButton.scrollIntoViewIfNeeded();
  screenshots.push(await shot(page, evidenceDir, 'selected-work', '02-desktop-before-click.png'));
  await golfNorthButton.click();
  const golfRegion = page.getByRole('region', { name: 'GolfNorth International' });
  await golfRegion.waitFor({ state: 'visible' });
  const live = page.locator('#selected-work .sr-only[aria-live="polite"]');
  await page.waitForFunction(
    el => (el?.textContent || '').includes('GolfNorth International details expanded'),
    await live.elementHandle(),
  );
  const clickHref = await golfRegion
    .getByRole('link', { name: 'GolfNorth International (opens in new tab)' })
    .getAttribute('href');
  if (clickHref !== 'https://golfnorthinternational.com') {
    throw new Error(`Unexpected GolfNorth href after click: ${clickHref}`);
  }
  screenshots.push(await shot(page, evidenceDir, 'selected-work', '03-desktop-after-click.png'));

  // Desktop keyboard activation (Enter on collapsed panel)
  const nineForeButton = page.getByRole('button', { name: 'Show 9Fore Distributing details' });
  await nineForeButton.focus();
  await page.keyboard.press('Enter');
  const nineForeRegion = page.getByRole('region', { name: '9Fore Distributing' });
  await nineForeRegion.waitFor({ state: 'visible' });
  await page.waitForFunction(
    el => (el?.textContent || '').includes('9Fore Distributing details expanded'),
    await live.elementHandle(),
  );
  const keyboardHref = await nineForeRegion
    .getByRole('link', { name: '9Fore Distributing (opens in new tab)' })
    .getAttribute('href');
  if (keyboardHref !== 'https://9fore.ca') {
    throw new Error(`Unexpected 9Fore href after keyboard activate: ${keyboardHref}`);
  }
  screenshots.push(await shot(page, evidenceDir, 'selected-work', '04-desktop-keyboard.png'));

  // Mobile: panels are always regions; scroll the horizontal list
  await page.setViewportSize(MOBILE);
  await page.goto(`${baseUrl}/#selected-work`, { waitUntil: 'networkidle' });
  await page.locator('#selected-work-heading').waitFor({ state: 'visible' });

  const showButtons = page.getByRole('button', { name: /Show .+ details/ });
  const showButtonCount = await showButtons.count();
  if (showButtonCount !== 0) {
    throw new Error(`Expected no collapsed Show-details buttons on mobile, found ${showButtonCount}`);
  }

  const brands = [
    { name: 'Tee On', href: 'https://www.teeon.com' },
    { name: 'GolfNorth International', href: 'https://golfnorthinternational.com' },
    { name: '9Fore Distributing', href: 'https://9fore.ca' },
    { name: 'EventCaddy', href: 'https://www.eventcaddy.com' },
  ];

  for (const brand of brands) {
    const region = page.getByRole('region', { name: brand.name });
    await region.scrollIntoViewIfNeeded();
    await region.waitFor({ state: 'visible' });
    const href = await region.getByRole('link', { name: `${brand.name} (opens in new tab)` }).getAttribute('href');
    if (href !== brand.href) {
      throw new Error(`Mobile ${brand.name} href mismatch: ${href}`);
    }
  }

  // Scroll the work list to the last panel for proof of horizontal browse
  await page.evaluate(() => {
    const list = document.querySelector('#selected-work .work-list');
    if (list) {
      list.scrollLeft = list.scrollWidth;
    }
  });
  await page.getByRole('region', { name: 'EventCaddy' }).waitFor({ state: 'visible' });
  screenshots.push(await shot(page, evidenceDir, 'selected-work', '05-mobile-regions.png'));

  return {
    feature: 'selected-work',
    action:
      'Entered via Primary Work and /#selected-work; desktop click + Enter activation; mobile always-expanded regions with horizontal scroll',
    observed: {
      clickHref,
      keyboardHref,
      mobileShowButtonCount: showButtonCount,
      liveMessage: (await live.innerText()).trim(),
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
  const email = page.locator('#contact a[href="mailto:hello@lucaswinkler.dev"]');
  await email.waitFor({ state: 'visible' });
  const github = page.locator('#contact a[aria-label="GitHub (opens in new tab)"]');
  await github.waitFor({ state: 'visible' });
  const githubHref = await github.getAttribute('href');
  if (githubHref !== 'https://github.com/lucaswinkler') {
    throw new Error(`Unexpected contact GitHub href: ${githubHref}`);
  }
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
  if (footerEmailHref !== 'mailto:hello@lucaswinkler.dev' || footerGithubHref !== 'https://github.com/lucaswinkler') {
    throw new Error(`Footer contact hrefs mismatch: ${footerEmailHref} / ${footerGithubHref}`);
  }
  if (footerWorkHref !== '/#selected-work' || footerExperienceHref !== '/#experience') {
    throw new Error(`Footer section hrefs mismatch: ${footerWorkHref} / ${footerExperienceHref}`);
  }
  screenshots.push(await shot(page, evidenceDir, 'contact', '05-footer-links.png'));

  return {
    feature: 'contact',
    action: 'Covered /#contact, scroll-to-contact, Primary icons, mobile Menu icons, and footer row',
    observed: {
      emailHref: await email.getAttribute('href'),
      githubHref,
      headerEmailHref,
      headerGithubHref,
      menuEmailHref,
      menuGithubHref,
      footerEmailHref,
      footerGithubHref,
      footerWorkHref,
      footerExperienceHref,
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
  if (!heading.includes("This page isn't one of them")) {
    throw new Error(`Unexpected 404 heading: ${heading}`);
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
