import { Page, expect } from '@playwright/test';
import { LoginLocators, LoginRoutes } from '../../locators/orangehrm/login.locators';
import { DashboardLocators } from '../../locators/orangehrm/dashboard.locators';
import { env } from '../../utils/env';

/**
 * OrangeHRM Login Page Object — TC-WEB-LOGIN-001 +
 * shared `loginAs(...)` helper consumed by every other Page Object.
 *
 * Per `frontend-automation.rules.mdc` + `automation-architecture.rules.mdc` §1:
 *   - No raw `page.locator(...)` here — all selectors live in the locators file.
 *   - Assertions live as small `expect*` methods on the POM, not in specs.
 *   - URLs are joined onto `env.orangeHrm.baseUrl()`; never hardcoded.
 */
export class LoginPage {
  constructor(readonly page: Page) {}

  /** Navigate to the login screen. */
  async navigate(): Promise<void> {
    const url = env.orangeHrm.baseUrl() + LoginRoutes.loginPath;
    await this.page.goto(url, { waitUntil: 'domcontentloaded' });
    await expect(LoginLocators.usernameInput(this.page)).toBeVisible({
      timeout: 30_000,
    });
  }

  /** Fill credentials and submit. Clears existing field text first
   *  (per `automation-architecture.rules.mdc` §2 clear-before-input). */
  async loginAs(username: string, password: string): Promise<void> {
    const u = LoginLocators.usernameInput(this.page);
    const p = LoginLocators.passwordInput(this.page);
    await u.fill('');
    await u.fill(username);
    await p.fill('');
    await p.fill(password);
    await LoginLocators.loginButton(this.page).click();
  }

  /** Convenience wrapper used by every non-login spec. */
  async loginWithConfiguredAdmin(username: string, password: string): Promise<void> {
    await this.navigate();
    await this.loginAs(username, password);
    await this.expectDashboardLoaded();
  }

  // ---------------- Assertions (POM-owned) ----------------

  async expectDashboardLoaded(): Promise<void> {
    await this.page.waitForURL(LoginRoutes.dashboardUrlPattern, {
      timeout: 30_000,
    });
    await expect(DashboardLocators.topBar(this.page)).toBeVisible({
      timeout: 15_000,
    });
  }
}
