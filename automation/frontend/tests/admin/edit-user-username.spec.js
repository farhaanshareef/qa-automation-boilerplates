const { AdminAssertions } = require('../../assertions/adminAssertions');
const { LoginAssertions } = require('../../assertions/loginAssertions');
const { test } = require('../../fixtures/baseTest');
const { env } = require('../../config/env');

test.describe('OrangeHRM admin user management flow', () => {
  test('WEB-ADMIN-001 user can search by username and update the selected admin record', async ({
    loginPage,
    adminPage
  }) => {
    await test.step('Log in to OrangeHRM with valid credentials', async () => {
      await loginPage.navigate();
      await loginPage.loginAs(env.username, env.password);
      await LoginAssertions.assertDashboardLoaded(loginPage, loginPage.page);
    });

    await test.step('Open the Admin user management page', async () => {
      await adminPage.openAdminUserManagement();
      await AdminAssertions.assertUserManagementLoaded(adminPage);
    });

    await test.step('Search for the target system user by username', async () => {
      await adminPage.searchByUsername(env.adminSearchUsername);
      await AdminAssertions.assertSearchResultVisible(adminPage, env.adminSearchUsername);
    });

    await test.step('Open the matching system user record for editing', async () => {
      await adminPage.openUserForEdit(env.adminSearchUsername);
      await AdminAssertions.assertEditUserFormLoaded(adminPage);
    });

    await test.step('Update the username and save the record', async () => {
      await adminPage.updateUsername(env.adminUpdatedUsername);
    });

    await test.step('Verify the system user update success message is displayed', async () => {
      await AdminAssertions.assertUserUpdated(adminPage);
    });
  });
});
