import { Page, expect } from '@playwright/test';
import {
  DashboardLocators,
  DashboardRoutes,
} from '../../locators/orangehrm/dashboard.locators';
import { ChangePasswordLocators } from '../../locators/orangehrm/changePassword.locators';

/** TC-WEB-PASSWORD-001 — Change Password from the user dropdown. */
export class ChangePasswordPage {
  constructor(readonly page: Page) {}

  async openFromUserDropdown(): Promise<void> {
    await DashboardLocators.userDropdownTab(this.page).click();
    await ChangePasswordLocators.changePasswordMenuItem(this.page).click();
    await this.page.waitForURL(DashboardRoutes.changePasswordUrlPattern, {
      timeout: 30_000,
    });
  }

  async changePassword(
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const current = ChangePasswordLocators.currentPasswordInput(this.page);
    const next = ChangePasswordLocators.newPasswordInput(this.page);
    const confirm = ChangePasswordLocators.confirmPasswordInput(this.page);
    await current.fill('');
    await current.fill(currentPassword);
    await next.fill('');
    await next.fill(newPassword);
    await confirm.fill('');
    await confirm.fill(newPassword);
    await ChangePasswordLocators.saveButton(this.page).click();
  }

  async expectSuccessToast(): Promise<void> {
    await expect(ChangePasswordLocators.successToast(this.page)).toBeVisible({
      timeout: 15_000,
    });
  }
}
