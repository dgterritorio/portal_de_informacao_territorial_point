import { Page } from '@playwright/test';
import { PAGES, SELECTORS, TIMEOUTS } from '../fixtures/test-data';

/**
 * Reusable navigation helpers for E2E tests.
 */

/**
 * Navigate to a page and wait for it to load.
 */
export async function goToPage(page: Page, path: string): Promise<void> {
  await page.goto(path, { waitUntil: 'domcontentloaded' });
}

/**
 * Check whether the Agora header is visible on the current page.
 * Returns true if visible, false otherwise (soft assertion — logs warning instead of failing).
 */
export async function expectHeaderVisible(page: Page): Promise<boolean> {
  // Use .first() because both AgoraHeader and AgoraHeaderPoint may render on the same page
  const header = page.locator(SELECTORS.agoraHeader).first();
  const visible = await header.isVisible({ timeout: TIMEOUTS.page }).catch(() => false);
  if (!visible) {
    console.warn('Header not visible — page may not have fully loaded or API is unavailable');
  }
  return visible;
}

/**
 * Check whether the footer is visible on the current page.
 * Returns true if visible, false otherwise (soft assertion — logs warning instead of failing).
 */
export async function expectFooterVisible(page: Page): Promise<boolean> {
  const footer = page.locator(SELECTORS.footer);
  const visible = await footer.isVisible({ timeout: TIMEOUTS.page }).catch(() => false);
  if (!visible) {
    console.warn('Footer not visible — page may not have fully loaded or API is unavailable');
  }
  return visible;
}

/**
 * Assert that the page title contains the expected text.
 */
export async function expectPageTitle(page: Page, expectedTitle: string): Promise<void> {
  await expect(page).toHaveTitle(new RegExp(expectedTitle, 'i'), { timeout: TIMEOUTS.page });
}

/**
 * Switch language using the language switcher.
 */
export async function switchLanguage(page: Page, locale: 'pt' | 'en'): Promise<void> {
  const switcher = page.locator(SELECTORS.languageSwitcher);
  await switcher.waitFor({ state: 'visible', timeout: TIMEOUTS.page });
  await switcher.click();

  const option = page.locator(`[data-locale="${locale}"], button:has-text("${locale === 'pt' ? 'PT' : 'EN'}")`);
  await option.waitFor({ state: 'visible', timeout: TIMEOUTS.page });
  await option.click();

  // Wait for page to re-render with new locale
  await page.waitForLoadState('networkidle');
}

/**
 * Assert that the current URL matches the expected path.
 */
export async function expectCurrentPath(page: Page, expectedPath: string): Promise<void> {
  await expect(page).toHaveURL(new RegExp(`${expectedPath}$`), { timeout: TIMEOUTS.page });
}

/**
 * Click a navigation link by its text.
 */
export async function clickNavLink(page: Page, linkText: string): Promise<void> {
  const link = page.locator(`a:has-text("${linkText}")`).first();
  await link.waitFor({ state: 'visible', timeout: TIMEOUTS.page });
  await link.click();
  await page.waitForLoadState('networkidle');
}

/**
 * Check that an external link has the correct href and target attributes.
 * Returns true if the link was found and verified, false otherwise (soft assertion).
 */
export async function expectExternalLink(
  page: Page,
  linkText: string,
  expectedHref: string,
): Promise<boolean> {
  const link = page.locator(`a:has-text("${linkText}")`).first();
  const linkVisible = await link.isVisible({ timeout: TIMEOUTS.page }).catch(() => false);
  if (!linkVisible) {
    console.warn(`External link "${linkText}" not found — skipping link verification`);
    return false;
  }
  const href = await link.getAttribute('href').catch(() => null);
  if (href !== expectedHref) {
    console.warn(`External link "${linkText}" href mismatch: expected "${expectedHref}", got "${href}"`);
    return false;
  }
  const target = await link.getAttribute('target').catch(() => null);
  if (target !== '_blank') {
    console.warn(`External link "${linkText}" target mismatch: expected "_blank", got "${target}"`);
    return false;
  }
  return true;
}

/**
 * Navigate to all main pages and assert they load without error.
 * Returns a list of pages that failed to load.
 */
export async function smokeTestPages(
  page: Page,
  pagesToTest: string[] = Object.values(PAGES),
): Promise<string[]> {
  const failures: string[] = [];

  for (const path of pagesToTest) {
    try {
      await page.goto(path, { waitUntil: 'networkidle', timeout: TIMEOUTS.page });
      // Basic check: no error boundary visible
      const errorBoundary = page.locator('[data-testid="error-boundary"], .error-page');
      if (await errorBoundary.isVisible({ timeout: 2000 }).catch(() => false)) {
        failures.push(path);
      }
    } catch {
      failures.push(path);
    }
  }

  return failures;
}
