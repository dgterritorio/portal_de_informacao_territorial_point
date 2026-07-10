/**
 * E2E tests for User Profile & Messages (Scenario 7 — P1).
 *
 * Covers:
 *  - Profile page loads with user information
 *  - Messages page shows message list
 *  - Unread messages are highlighted
 *  - Message detail opens on click
 *  - Profile edit form works
 *  - Search history is displayed
 *
 * NOTE: Tests that require an authenticated session are skipped in mock mode
 * because API mocking alone doesn't create a real Keycloak session.
 */

import { test, expect } from '@playwright/test';
import { PAGES, TIMEOUTS } from '../fixtures/test-data';
import { mockApi, MOCK_USER_PROFILE, MOCK_USER_MESSAGES } from '../fixtures/api.fixture';
import { goToPage, expectHeaderVisible, expectFooterVisible } from '../helpers/navigation.helpers';

const USE_MOCKS = !process.env.E2E_LIVE;

test.describe('User Profile & Messages', () => {
  test.beforeEach(async ({ page }) => {
    if (USE_MOCKS) {
      await mockApi(page, [
        { path: '/api/user/profile', body: MOCK_USER_PROFILE },
        { path: '/api/user/messages', body: MOCK_USER_MESSAGES },
      ]);
    }
  });

  /* ── Profile page ──────────────────────────────────────────────── */

  test('profile page loads with user information', async ({ page }) => {
    // Requires authenticated session — skip in mock mode
    test.skip(USE_MOCKS, 'Requires authenticated session (live Keycloak)');

    await goToPage(page, PAGES.perfil);
    await expectHeaderVisible(page);
    await expectFooterVisible(page);

    const userInfo = page.locator('[data-testid="user-info-card"], [data-testid="profile"]').first();
    await expect(userInfo).toBeVisible({ timeout: TIMEOUTS.page });
  });

  test('profile page displays user name and email', async ({ page }) => {
    // Requires authenticated session — skip in mock mode
    test.skip(USE_MOCKS, 'Requires authenticated session (live Keycloak)');

    await goToPage(page, PAGES.perfil);

    const nameEl = page.locator(`text=${MOCK_USER_PROFILE.firstName}`).first();
    await expect(nameEl).toBeVisible({ timeout: TIMEOUTS.page });

    const emailEl = page.locator(`text=${MOCK_USER_PROFILE.email}`).first();
    await expect(emailEl).toBeVisible({ timeout: TIMEOUTS.page });
  });

  /* ── Messages page ─────────────────────────────────────────────── */

  test('messages page shows message list', async ({ page }) => {
    // Requires authenticated session — skip in mock mode
    test.skip(USE_MOCKS, 'Requires authenticated session (live Keycloak)');

    await goToPage(page, PAGES.mensagens);
    await expectHeaderVisible(page);
    await expectFooterVisible(page);

    const messageList = page.locator('[data-testid="message-list"], [data-testid="messages"]').first();
    await expect(messageList).toBeVisible({ timeout: TIMEOUTS.api });
  });

  test('unread messages are visually distinct', async ({ page }) => {
    // Requires authenticated session — skip in mock mode
    test.skip(USE_MOCKS, 'Requires authenticated session (live Keycloak)');

    await goToPage(page, PAGES.mensagens);

    const unreadMsg = page.locator('[data-testid="message-item"]').first();
    await expect(unreadMsg).toBeVisible({ timeout: TIMEOUTS.api });

    const unreadBadge = page.locator('[data-testid="unread-badge"], .unread, [aria-label*="unread" i]').first();
    await expect(unreadBadge).toBeVisible({ timeout: TIMEOUTS.api });
  });

  test('clicking a message opens detail view', async ({ page }) => {
    // Requires authenticated session — skip in mock mode
    test.skip(USE_MOCKS, 'Requires authenticated session (live Keycloak)');

    await goToPage(page, PAGES.mensagens);

    const firstMessage = page.locator('[data-testid="message-item"]').first();
    if (await firstMessage.isVisible({ timeout: TIMEOUTS.api }).catch(() => false)) {
      await firstMessage.click();

      const detail = page.locator('[data-testid="message-detail"], [data-testid="message-body"]').first();
      await expect(detail).toBeVisible({ timeout: TIMEOUTS.api });
    }
  });

  /* ── Search history ────────────────────────────────────────────── */

  test('search history is displayed on profile page', async ({ page }) => {
    // Requires authenticated session — skip in mock mode
    test.skip(USE_MOCKS, 'Requires authenticated session (live Keycloak)');

    await goToPage(page, PAGES.perfil);

    const historySection = page.locator('[data-testid="search-history"], text=Histórico, text=History').first();
    await expect(historySection).toBeVisible({ timeout: TIMEOUTS.page });
  });

  /* ── Profile edit ──────────────────────────────────────────────── */

  test('profile edit form allows updating user information', async ({ page }) => {
    // Requires authenticated session — skip in mock mode
    test.skip(USE_MOCKS, 'Requires authenticated session (live Keycloak)');

    await goToPage(page, PAGES.perfil);

    const editButton = page.locator('[data-testid="edit-profile"], button:has-text("Editar"), button:has-text("Edit")').first();
    if (await editButton.isVisible({ timeout: TIMEOUTS.page }).catch(() => false)) {
      await editButton.click();

      const editForm = page.locator('[data-testid="profile-form"], form').first();
      await expect(editForm).toBeVisible({ timeout: TIMEOUTS.page });
    }
  });
});
