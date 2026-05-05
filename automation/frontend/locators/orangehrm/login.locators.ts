/**
 * OrangeHRM — Login page locators.
 *
 * Source: external doc `/Users/admin/Downloads/orangehrm-playwright-boilerplate-agent-instructions.md`
 *         + `testcases/TC-WEB-ORANGEHRM.md` (TC-WEB-LOGIN-001).
 *
 * URLs and credentials are NEVER hardcoded here. Path templates that are part
 * of the SUT (not network targets by themselves) are exported so Page Objects
 * can join them onto the configured base URL via `env.orangeHrm.baseUrl()`.
 */
import type { Page, Locator } from '@playwright/test';

export const LoginRoutes = {
  loginPath: '/web/index.php/auth/login',
  dashboardUrlPattern: /.*\/dashboard\/index/,
} as const;

export const LoginLocators = {
  usernameInput: (page: Page): Locator => page.getByPlaceholder('Username'),
  passwordInput: (page: Page): Locator => page.getByPlaceholder('Password'),
  loginButton: (page: Page): Locator =>
    page.getByRole('button', { name: 'Login' }),
} as const;
