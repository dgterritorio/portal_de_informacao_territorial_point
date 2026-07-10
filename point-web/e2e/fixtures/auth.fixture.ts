import { test as base, Page, BrowserContext } from '@playwright/test';
import path from 'path';
import { AUTH } from './test-data';

/**
 * Authentication fixture for E2E tests.
 *
 * Provides an `authenticatedPage` fixture that carries a pre-authenticated
 * Keycloak session.  The session is persisted via storageState so login
 * only happens once per test run.
 *
 * Usage:
 *   import { test } from '../fixtures/auth.fixture';
 *   test('protected page', async ({ authenticatedPage }) => { ... });
 */

/* ── Storage state path ──────────────────────────────────────────── */

const AUTH_FILE = path.join(__dirname, '..', '.auth', 'user.json');

/* ── Fixture types ───────────────────────────────────────────────── */

type AuthFixture = {
  authenticatedPage: Page;
  authenticatedContext: BrowserContext;
};

/**
 * Extended test that includes an authenticated page.
 * The first test that uses this fixture will perform the Keycloak login
 * and save the storage state; subsequent tests reuse the saved state.
 */
export const test = base.extend<AuthFixture>({
  authenticatedContext: async ({ browser }, use) => {
    let context: BrowserContext;

    // Try to reuse existing auth state
    try {
      context = await browser.newContext({ storageState: AUTH_FILE });
      const page = await context.newPage();
      await page.goto('/');
      // Quick check: is the user actually authenticated?
      const isLoggedIn = await page.locator('[data-testid="user-info-card"], [data-testid="login-button"]').count() > 0;
      await page.close();

      if (!isLoggedIn) {
        // Storage state is stale — re-authenticate
        await context.close();
        throw new Error('Stale auth state');
      }
    } catch {
      // No valid auth state — perform fresh login
      context = await browser.newContext();
      const page = await context.newPage();

      await performKeycloakLogin(page);

      // Save storage state for subsequent tests
      await context.storageState({ path: AUTH_FILE });
      await page.close();
    }

    await use(context);
    await context.close();
  },

  authenticatedPage: async ({ authenticatedContext }, use) => {
    const page = await authenticatedContext.newPage();
    await use(page);
    await page.close();
  },
});

/* ── Keycloak login flow ─────────────────────────────────────────── */

async function performKeycloakLogin(page: Page): Promise<void> {
  // Navigate to a protected page to trigger Keycloak redirect
  await page.goto('/perfil');

  // Wait for Keycloak login page (cross-origin redirect)
  await page.waitForURL(/\/auth\//, { timeout: 30_000 });

  // Fill credentials
  await page.fill('input[name="username"], input#username', AUTH.testUser.username);
  await page.fill('input[name="password"], input#password', AUTH.testUser.password);

  // Submit login form
  await page.click('input[type="submit"], button[type="submit"], #kc-login');

  // Wait for redirect back to the app
  await page.waitForURL(/\/perfil/, { timeout: 30_000 });

  // Verify we're logged in
  await page.waitForSelector('[data-testid="user-info-card"], [data-testid="login-button"]', {
    timeout: 10_000,
  });
}

export { expect } from '@playwright/test';
