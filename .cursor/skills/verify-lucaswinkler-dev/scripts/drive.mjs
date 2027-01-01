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
  const args = { feature: null, baseUrl: process.env.VERIFY_BASE_URL || 'http://127.0.0.1:4321', evidenceDir: process.env.VERIFY_EVIDENCE_DIR || path.join(SKILL_ROOT, 'artifacts') };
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

  const heroImage = page.locator('[data-hero-image]');
  await heroImage.waitFor({ state: 'attached' });

  const beforeShot = path.join(evidenceDir, 'home-hero', '01-hero.png');
  await mkdir(path.dirname(beforeShot), { recursive: true });
  await page.screenshot({ path: beforeShot, fullPage: false });

  const skip = page.getByRole('link', { name: 'Skip to content' });
  await skip.focus();
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => document.activeElement?.id === 'hero-heading');

  const afterShot = path.join(evidenceDir, 'home-hero', '02-after-skip-link.png');
  await page.screenshot({ path: afterShot, fullPage: false });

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
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });

  const workLink = page.locator('#site-header-hero nav[aria-label="Primary"] a.site-header__link', {
    hasText: 'Work',
  });
  await workLink.click();
  await page.waitForURL(/#selected-work/);
  await page.locator('#selected-work-heading').waitFor({ state: 'visible' });
  const workShot = path.join(evidenceDir, 'primary-nav', '01-after-work-nav.png');
  await mkdir(path.dirname(workShot), { recursive: true });
  await page.screenshot({ path: workShot, fullPage: false });

  const experienceLink = page.locator('#site-header-hero nav[aria-label="Primary"] a.site-header__link', {
    hasText: 'Experience',
  });
  await experienceLink.click();
  await page.waitForURL(/#experience/);
  await page.locator('#experience-heading').waitFor({ state: 'visible' });
  const expShot = path.join(evidenceDir, 'primary-nav', '02-after-experience-nav.png');
  await page.screenshot({ path: expShot, fullPage: false });

  // Mobile menu path
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  const menuToggle = page.locator('#site-header-hero button.site-header__menu-toggle');
  await menuToggle.click();
  await page.waitForFunction(() => {
    const toggle = document.querySelector('#site-header-hero button.site-header__menu-toggle');
    return toggle?.getAttribute('aria-expanded') === 'true';
  });
  const menuShot = path.join(evidenceDir, 'primary-nav', '03-mobile-menu-open.png');
  await page.screenshot({ path: menuShot, fullPage: false });

  const menuWork = page.locator('#site-header-menu-hero a.site-header__menu-link', { hasText: 'Work' });
  await menuWork.click();
  await page.waitForURL(/#selected-work/);
  await page.waitForFunction(() => {
    const toggle = document.querySelector('#site-header-hero button.site-header__menu-toggle');
    return toggle?.getAttribute('aria-expanded') === 'false';
  });

  return {
    feature: 'primary-nav',
    action: 'Clicked Primary Work/Experience links and opened mobile Menu → Work',
    observed: {
      finalUrl: page.url(),
      menuExpanded: await menuToggle.getAttribute('aria-expanded'),
      selectedWorkVisible: await page.locator('#selected-work-heading').isVisible(),
      consoleErrors: errors,
    },
    screenshots: [workShot, expShot, menuShot],
  };
}

async function driveSelectedWork(page, baseUrl, evidenceDir) {
  const errors = await collectConsoleErrors(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${baseUrl}/#selected-work`, { waitUntil: 'networkidle' });
  await page.locator('#selected-work-heading').waitFor({ state: 'visible' });

  // Tee On starts expanded on desktop; activate GolfNorth via its collapsed button label.
  const golfNorthButton = page.getByRole('button', { name: 'Show GolfNorth International details' });
  await golfNorthButton.scrollIntoViewIfNeeded();
  const beforeShot = path.join(evidenceDir, 'selected-work', '01-before-activate.png');
  await mkdir(path.dirname(beforeShot), { recursive: true });
  await page.screenshot({ path: beforeShot, fullPage: false });

  await golfNorthButton.click();
  const expandedRegion = page.getByRole('region', { name: 'GolfNorth International' });
  await expandedRegion.waitFor({ state: 'visible' });
  const live = page.locator('#selected-work .sr-only[aria-live="polite"]');
  await page.waitForFunction(
    el => (el?.textContent || '').includes('GolfNorth International details expanded'),
    await live.elementHandle(),
  );

  const external = expandedRegion.getByRole('link', { name: 'GolfNorth International (opens in new tab)' });
  await external.waitFor({ state: 'visible' });
  const href = await external.getAttribute('href');
  if (href !== 'https://golfnorthinternational.com') {
    throw new Error(`Unexpected GolfNorth href: ${href}`);
  }

  const afterShot = path.join(evidenceDir, 'selected-work', '02-golfnorth-expanded.png');
  await page.screenshot({ path: afterShot, fullPage: false });

  return {
    feature: 'selected-work',
    action: 'Activated GolfNorth International work panel from Selected Work',
    observed: {
      liveMessage: (await live.innerText()).trim(),
      href,
      consoleErrors: errors,
    },
    screenshots: [beforeShot, afterShot],
  };
}

async function driveContact(page, baseUrl, evidenceDir) {
  const errors = await collectConsoleErrors(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${baseUrl}/#contact`, { waitUntil: 'networkidle' });
  await page.locator('#contact').waitFor({ state: 'visible' });

  const email = page.locator('#contact a[href="mailto:hello@lucaswinkler.dev"]');
  await email.waitFor({ state: 'visible' });
  const github = page.locator('#contact a[aria-label="GitHub (opens in new tab)"]');
  await github.waitFor({ state: 'visible' });
  const githubHref = await github.getAttribute('href');
  if (githubHref !== 'https://github.com/lucaswinkler') {
    throw new Error(`Unexpected GitHub href: ${githubHref}`);
  }

  const shot = path.join(evidenceDir, 'contact', '01-contact-section.png');
  await mkdir(path.dirname(shot), { recursive: true });
  await page.screenshot({ path: shot, fullPage: false });

  // Footer mirrors contact destinations
  const footerGithub = page.locator('footer[aria-label="Site footer"] nav[aria-label="Footer"] a[aria-label="GitHub (opens in new tab)"]');
  await footerGithub.scrollIntoViewIfNeeded();
  const footerShot = path.join(evidenceDir, 'contact', '02-footer-links.png');
  await page.screenshot({ path: footerShot, fullPage: false });

  return {
    feature: 'contact',
    action: 'Opened #contact and inspected email + GitHub destinations (contact + footer)',
    observed: {
      emailHref: await email.getAttribute('href'),
      githubHref,
      footerGithubHref: await footerGithub.getAttribute('href'),
      consoleErrors: errors,
    },
    screenshots: [shot, footerShot],
  };
}

async function driveNotFound(page, baseUrl, evidenceDir) {
  const errors = await collectConsoleErrors(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  const response = await page.goto(`${baseUrl}/this-page-does-not-exist`, { waitUntil: 'networkidle' });
  const status = response?.status() ?? null;

  await page.locator('#error-heading').waitFor({ state: 'visible' });
  const heading = (await page.locator('#error-heading').innerText()).replace(/\s+/g, ' ').trim();
  if (!heading.includes("This page isn't one of them")) {
    throw new Error(`Unexpected 404 heading: ${heading}`);
  }

  const beforeShot = path.join(evidenceDir, 'not-found', '01-404.png');
  await mkdir(path.dirname(beforeShot), { recursive: true });
  await page.screenshot({ path: beforeShot, fullPage: false });

  await page.getByRole('link', { name: 'Back to homepage' }).click();
  await page.waitForURL(url => {
    const u = typeof url === 'string' ? new URL(url) : url;
    return u.pathname === '/' || u.pathname === '';
  });
  await page.locator('#hero-heading').waitFor({ state: 'visible' });
  const afterShot = path.join(evidenceDir, 'not-found', '02-back-home.png');
  await page.screenshot({ path: afterShot, fullPage: false });

  return {
    feature: 'not-found',
    action: 'Visited unknown path and clicked Back to homepage',
    observed: {
      status,
      title: await page.title(),
      heading,
      finalPath: new URL(page.url()).pathname,
      consoleErrors: errors,
    },
    screenshots: [beforeShot, afterShot],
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
    for (const shot of result.screenshots) {
      console.log(`screenshot: ${shot}`);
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
