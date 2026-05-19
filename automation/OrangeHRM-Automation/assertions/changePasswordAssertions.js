const { expect } = require('@playwright/test');

class ChangePasswordAssertions {
  static async assertChangePasswordPageLoaded(changePasswordPage) {
    await expect(await changePasswordPage.isChangePasswordPageLoaded()).toBeTruthy();
    await expect(changePasswordPage.currentPasswordInput).toBeVisible();
    await expect(changePasswordPage.newPasswordInput).toBeVisible();
    await expect(changePasswordPage.confirmPasswordInput).toBeVisible();
  }

  static async assertPasswordUpdated(changePasswordPage) {
    await expect(await changePasswordPage.isPasswordUpdated()).toBeTruthy();
    await expect(changePasswordPage.successToast).toBeVisible();
  }
}

module.exports = { ChangePasswordAssertions };
