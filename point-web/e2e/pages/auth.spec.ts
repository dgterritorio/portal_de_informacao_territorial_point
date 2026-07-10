/**
 * E2E tests for Authentication flow (Scenario 4 — P0).
 *
 * Covers:
 *  - Login button is visible for unauthenticated users
 *  - Clicking login redirects to Keycloak
 *  - Authenticated user sees profile info
 *  - Logout works
 *  - Protected pages redirect to login when unauthenticated
 *
 * NOTE: Tests that require a real Keycloak session are skipped in mock mode.
 * Only UI-element checks run in mock mode.
 */

import { test, expect } from '@playwright/test';
import { PAGES, AUTH, SELECTORS, TIMEOUTS } from '../fixtures/test-data';
import { mockApi, MOCK_USER_PROFILE } from '../fixtures/api.fixture';
import { goToPage, expectHeaderVisible } from '../helpers/navigation.helpers';

/* ── Setup ───────────────────────────────────────────────────────── */

const USE_MOCKS = !process.env.E2E_LIVE;

test.describe('Authentication Flow', () => {
  test.beforeEach(async ({ page }) => {
    if (USE_MOCKS) {
      await mockApi(page, [
        { path: '/api/user/profile', body: MOCK_USER_PROFILE },
      ]);
    }
  });

  /* ── Login button visibility ───────────────────────────────────── */

  test('login button is visible for unauthenticated users on home page', async ({ page }) => {
    await goToPage(page, PAGES.home);

    // Login button should be visible — we added data-testid="login-button"
    const loginButton = page.locator(SELECTORS.loginButton).or(
      page.locator('a[href*="login"], a[href*="auth"], button:has-text("Entrar"), button:has-text("Login")'),
    ).first();
    await expect(loginButton).toBeVisible({ timeout: TIMEOUTS.page });
  });

  /* ── Login redirect ────────────────────────────────────────────── */

  test('clicking login button redirects to authentication page', async ({ page }) => {
    // This test requires a real Keycloak instance — skip in mock mode
    test.skip(USE_MOCKS, 'Requires live Keycloak for redirect verification');

    await goToPage(page, PAGES.home);

    const loginButton = page.locator(SELECTORS.loginButton).or(
      page.locator('a[href*="login"], a[href*="auth"], button:has-text("Entrar"), button:has-text("Login")'),
    ).first();
    await loginButton.click();

    // Should redirect to Keycloak or auth page
    await page.waitForTimeout(2000);

    // URL should contain auth-related path
    const url = page.url();
    const hasAuthRedirect = url.includes('auth') || url.includes('login') || url.includes('realms');
    expect(hasAuthRedirect).toBeTruthy();
  });

  /* ── Protected page redirect ───────────────────────────────────── */

  test('protected page redirects unauthenticated user to login', async ({ page }) => {
    // This test requires a real Keycloak instance — skip in mock mode
    test.skip(USE_MOCKS, 'Requires live Keycloak for redirect verification');

    // Try to access a protected page without auth
    await goToPage(page, PAGES.perfil);

    // Should be redirected to login
    await page.waitForTimeout(2000);
    const url = page.url();
    const hasAuthRedirect = url.includes('auth') || url.includes('login') || url.includes('realms');
    expect(hasAuthRedirect).toBeTruthy();
  });

  /* ── Authenticated user sees profile ───────────────────────────── */

  test('authenticated user sees profile information', async ({ page }) => {
    // This test requires a real authenticated session — skip in mock mode
    test.skip(USE_MOCKS, 'Requires authenticated session (live Keycloak)');

    await goToPage(page, PAGES.perfil);

    // User info should be visible
    const userInfo = page.locator(SELECTORS.userInfoCard).or(
      page.locator(`text=${MOCK_USER_PROFILE.firstName}`),
    ).first();
    await expect(userInfo).toBeVisible({ timeout: TIMEOUTS.page });
  });

  /* ── Logout ────────────────────────────────────────────────────── */

  test('logout button is visible for authenticated users', async ({ page }) => {
    // This test requires a real authenticated session — skip in mock mode
    test.skip(USE_MOCKS, 'Requires authenticated session (live Keycloak)');

    await goToPage(page, PAGES.perfil);

    // Logout button should be visible
    const logoutButton = page.locator('[data-testid="logout-button"], button:has-text("Sair"), button:has-text("Logout")');
    await expect(logoutButton).toBeVisible({ timeout: TIMEOUTS.page });
  });

  /* ── Header adapts for authenticated user ──────────────────────── */

  test('header shows user menu when authenticated', async ({ page }) => {
    // This test requires a real authenticated session — skip in mock mode
    test.skip(USE_MOCKS, 'Requires authenticated session (live Keycloak)');

    await goToPage(page, PAGES.perfil);

    // Header should still be visible
    await expectHeaderVisible(page);

    // User menu or avatar should be present
    const userMenu = page.locator('[data-testid="user-menu"], [data-testid="user-avatar"]');
    await expect(userMenu).toBeVisible({ timeout: TIMEOUTS.page });
  });
});
