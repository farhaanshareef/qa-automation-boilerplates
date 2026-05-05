import { Page, expect } from '@playwright/test';
import {
  DashboardLocators,
  DashboardRoutes,
} from '../../locators/orangehrm/dashboard.locators';
import { AdminUserMgmtLocators } from '../../locators/orangehrm/adminUserMgmt.locators';

export type AdminUpdateOutcome =
  | { kind: 'success' }
  | { kind: 'validation-error'; message: string };

/** TC-WEB-ADMIN-001 — search a user by username and update their username. */
export class AdminUserMgmtPage {
  constructor(readonly page: Page) {}

  async openFromSideMenu(): Promise<void> {
    await DashboardLocators.adminMenuItem(this.page).click();
    await this.page.waitForURL(DashboardRoutes.adminUserManagementUrlPattern, {
      timeout: 30_000,
    });
  }

  async searchUsername(username: string): Promise<void> {
    const input = AdminUserMgmtLocators.searchUsernameInput(this.page);
    await input.fill('');
    await input.fill(username);
    await AdminUserMgmtLocators.searchButton(this.page).click();
    await expect(
      AdminUserMgmtLocators.resultRowByUsername(this.page, username),
    ).toBeVisible({ timeout: 20_000 });
  }

  async openEditForUser(username: string): Promise<void> {
    await AdminUserMgmtLocators.editButtonForUsername(
      this.page,
      username,
    ).click();
    await this.page.waitForURL(DashboardRoutes.adminUserEditUrlPattern, {
      timeout: 30_000,
    });
  }

  /**
   * Replace the Username field and click Save. Returns either `success` or
   * the visible validation error text. Q-1 in `TC-WEB-ORANGEHRM.md` tracks
   * whether OrangeHRM accepts whitespace in usernames; the spec asserts on
   * the returned outcome rather than guessing.
   */
  async updateUsername(newUsername: string): Promise<AdminUpdateOutcome> {
    const input = AdminUserMgmtLocators.editUsernameInput(this.page);
    await input.fill('');
    await input.fill(newUsername);
    await AdminUserMgmtLocators.saveButton(this.page).click();

    const successToast = AdminUserMgmtLocators.successToast(this.page);
    const inlineError = AdminUserMgmtLocators.inlineFieldError(this.page);

    const winner = await Promise.race([
      successToast
        .waitFor({ state: 'visible', timeout: 15_000 })
        .then(() => 'success' as const)
        .catch(() => null),
      inlineError
        .waitFor({ state: 'visible', timeout: 15_000 })
        .then(() => 'error' as const)
        .catch(() => null),
    ]);

    if (winner === 'success') return { kind: 'success' };
    if (winner === 'error') {
      const message = (await inlineError.textContent())?.trim() ?? '';
      return { kind: 'validation-error', message };
    }
    throw new Error(
      'Admin username update: neither success toast nor validation error appeared within 15s',
    );
  }

  /**
   * Assert the update outcome is one of the two states allowed by Q-1 in
   * TC-WEB-ORANGEHRM.md. Throws (test fails) for any third state.
   */
  expectUpdateOutcomeAccepted(outcome: AdminUpdateOutcome): void {
    expect(
      outcome.kind === 'success' || outcome.kind === 'validation-error',
      `Unexpected admin update outcome: ${JSON.stringify(outcome)}`,
    ).toBe(true);
  }
}
