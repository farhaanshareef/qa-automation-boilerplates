const { expect } = require('@playwright/test');
const { routes } = require('../config/constants');

class LoginAssertions {
  static async assertLoginPageDisplayed(loginPage) {
    await expect(loginPage.usernameInput).toBeVisible();
    await expect(loginPage.passwordInput).toBeVisible();
    await expect(loginPage.loginButton).toBeVisible();
  }

  static async assertDashboardLoaded(loginPage, page) {
    await expect(page).toHaveURL(routes.dashboardUrlPattern);
    await expect(await loginPage.isDashboardLoaded()).toBeTruthy();
  }
}

module.exports = { LoginAssertions };
