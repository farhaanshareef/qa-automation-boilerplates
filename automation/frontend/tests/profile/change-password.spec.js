const { ChangePasswordAssertions } = require('../../assertions/changePasswordAssertions');
const { LoginAssertions } = require('../../assertions/loginAssertions');
const { test } = require('../../fixtures/baseTest');
const { env } = require('../../config/env');

test.describe('OrangeHRM profile password flow', () => {
  test('WEB-PASSWORD-001 user can open the profile menu and change the account password', async ({
    loginPage,
    changePasswordPage
  }) => {
    await test.step('Log in to OrangeHRM with valid credentials', async () => {
      await loginPage.navigate();
      await loginPage.loginAs(env.username, env.password);
      await LoginAssertions.assertDashboardLoaded(loginPage, loginPage.page);
    });

    await test.step('Open the Change Password page from the user menu', async () => {
      await changePasswordPage.openFromUserMenu();
      await ChangePasswordAssertions.assertChangePasswordPageLoaded(changePasswordPage);
    });

    await test.step('Submit the current and new password values', async () => {
      await changePasswordPage.changePassword(env.password, env.newPassword);
    });

    await test.step('Verify password update success message is displayed', async () => {
      await ChangePasswordAssertions.assertPasswordUpdated(changePasswordPage);
    });
  });
});
