import { Page, Locator, expect } from '@playwright/test';
import { SELECTORS, TIMEOUTS } from '../fixtures/test-data';

/**
 * Reusable search flow helpers for E2E tests.
 */

/**
 * Type a query into the home page search bar and wait for results.
 */
export async function performSearch(page: Page, query: string): Promise<void> {
  // Find the search input — try data-testid first, then fallback to placeholder
  const input = page.locator(SELECTORS.searchInput).or(
    page.locator(SELECTORS.searchInputFallback),
  ).first();

  await input.waitFor({ state: 'visible', timeout: TIMEOUTS.page });
  await input.fill(query);

  // Wait for suggest panel or results to appear
  await page.waitForTimeout(500); // debounce
}

/**
 * Wait for the suggest panel to appear with results.
 * Returns the panel locator, or null if it doesn't appear within the timeout.
 */
export async function waitForSuggestPanel(page: Page): Promise<Locator | null> {
  const panel = page.locator(SELECTORS.suggestPanel);
  const visible = await panel.isVisible({ timeout: TIMEOUTS.api }).catch(() => false);
  if (visible) {
    return panel;
  }
  return null;
}

/**
 * Wait for expanded results view to appear.
 * Returns the results locator, or null if it doesn't appear within the timeout.
 */
export async function waitForResults(page: Page): Promise<Locator | null> {
  const results = page.locator(SELECTORS.resultsContainer);
  const visible = await results.isVisible({ timeout: TIMEOUTS.api }).catch(() => false);
  if (visible) {
    return results;
  }
  return null;
}

/**
 * Click a catalog result by its title text.
 */
export async function clickCatalogResult(page: Page, title: string): Promise<void> {
  const result = page.locator(`[data-testid="catalog-result-card"]:has-text("${title}")`);
  await result.waitFor({ state: 'visible', timeout: TIMEOUTS.api });
  await result.click();
}

/**
 * Click a crawler result by its title text.
 */
export async function clickCrawlerResult(page: Page, title: string): Promise<void> {
  const result = page.locator(`[data-testid="crawler-result"]:has-text("${title}")`);
  await result.waitFor({ state: 'visible', timeout: TIMEOUTS.api });
  await result.click();
}

/**
 * Switch to a specific tab in the results view.
 */
export async function switchTab(page: Page, tabName: string): Promise<void> {
  const tab = page.locator(`[data-testid="result-tab-${tabName}"], button:has-text("${tabName}")`);
  await tab.waitFor({ state: 'visible', timeout: TIMEOUTS.page });
  await tab.click();
}

/**
 * Assert that the feedback button is visible (appears after a search).
 * Returns true if visible, false otherwise.
 */
export async function expectFeedbackButton(page: Page): Promise<boolean> {
  const button = page.locator(SELECTORS.feedbackButton);
  return await button.isVisible({ timeout: TIMEOUTS.page }).catch(() => false);
}

/**
 * Check that the feedback button is NOT visible (before any search).
 * Returns true if not visible, false if visible.
 */
export async function expectNoFeedbackButton(page: Page): Promise<boolean> {
  const button = page.locator(SELECTORS.feedbackButton);
  const visible = await button.isVisible({ timeout: 2000 }).catch(() => false);
  return !visible;
}
