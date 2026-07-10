import { defineConfig, devices } from '@playwright/test';
import path from 'path';

/**
 * Playwright E2E test configuration for point-web.
 *
 * Environment variables:
 *   E2E_BASE_URL  – override the base URL (default: http://localhost:3000)
 *   CI            – set by GitHub Actions; enables retries and CI reporters
 *   E2E_LIVE      – when set, tests hit real backend services instead of mocked routes
 */
export default defineConfig({
  testDir: './pages',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 4 : undefined,

  /* ── Reporters ─────────────────────────────────────────────────── */
  reporter: [
    ['html', { open: 'never', outputFolder: path.join(__dirname, '..', 'e2e-report') }],
    ['list'],
    ...(process.env.CI ? [['github', { printSteps: true }] as const] : []),
  ],

  /* ── Global settings ───────────────────────────────────────────── */
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    locale: 'pt-PT',
    timezoneId: 'Europe/Lisbon',
  },

  /* ── Browser projects ──────────────────────────────────────────── */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 5'] },
    },
  ],

  /* ── Web server (Next.js dev) ──────────────────────────────────── */
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    cwd: path.join(__dirname, '..'),
  },

  /* ── Output directories ────────────────────────────────────────── */
  outputDir: path.join(__dirname, '..', 'test-results'),
});
