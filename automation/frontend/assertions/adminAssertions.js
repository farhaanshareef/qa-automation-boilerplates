const { expect } = require('@playwright/test');

class AdminAssertions {
  static async assertUserManagementLoaded(adminPage) {
    await expect(await adminPage.isAdminUserManagementLoaded()).toBeTruthy();
    await expect(adminPage.searchUsernameInput).toBeVisible();
    await expect(adminPage.searchButton).toBeVisible();
  }

  static async assertSearchResultVisible(adminPage, username) {
    await expect(adminPage.resultRowByUsername(username)).toBeVisible();
    await expect(adminPage.editButtonForUsername(username)).toBeVisible();
  }

  static async assertEditUserFormLoaded(adminPage) {
    await expect(adminPage.editUsernameInput).toBeVisible();
    await expect(adminPage.saveButton).toBeVisible();
  }

  static async assertUserUpdated(adminPage) {
    await expect(await adminPage.isUserUpdated()).toBeTruthy();
    await expect(adminPage.successToast).toBeVisible();
  }
}

module.exports = { AdminAssertions };
