import { defineConfig, devices } from '@playwright/test';
import { env } from './utils/env';

/**
 * Playwright config — reads every URL through `utils/env.ts`, never from
 * `process.env.*` directly and never from a hardcoded literal
 * (per `.cursor/rules/secrets-and-env.rules.mdc` §1a).
 *
 * Default `baseURL` points at the OrangeHRM demo (the primary frontend SUT
 * per `documents/input/PROJECT_CONTEXT.md` §2). `env.orangeHrm.baseUrl()`
 * fails loud when `ORANGEHRM_BASE_URL` is missing — there is no silent
 * localhost fallback. Specs that target other surfaces (e.g. the existing
 * `contact-navigation.spec.ts`) override `baseURL` per-test via
 * `test.use({ baseURL: ... })` from their own typed accessor.
 *
 * Set values in `automation/frontend/.env` (template at `.env.example`).
 *
 * Failure evidence is mandatory per the kit's frontend-automation agent:
 * trace on first retry, screenshot only on failure, video retained on failure.
 */
export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [
    ['list'],
    ['json', { outputFile: 'reports/last-run.json' }],
    ['html', { outputFolder: 'playwright-html', open: 'never' }],
  ],
  use: {
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    baseURL: env.orangeHrm.baseUrl(),
  },
  /** Full Desktop Chrome project (avoids default headless-shell-only binary on some installs). */
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
