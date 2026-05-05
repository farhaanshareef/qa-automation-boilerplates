/**
 * TC-WEB-PASSWORD-001 — Change Password from the user dropdown.
 *
 * Source: `testcases/TC-WEB-ORANGEHRM.md` (TC-WEB-PASSWORD-001).
 */
import {
  test,
  requireOrangeHrmCredentials,
} from '../fixtures/orangehrm.fixtures';

test.describe('OrangeHRM — Profile / Change Password', () => {
  test('TC-WEB-PASSWORD-001 @smoke user can change their password', async ({
    loginPage,
    changePasswordPage,
  }) => {
    const creds = requireOrangeHrmCredentials(test, { needNewPassword: true });

    await test.step('Log in', async () => {
      await loginPage.loginWithConfiguredAdmin(creds.username, creds.password);
    });

    await test.step('Open Change Password from the user dropdown', async () => {
      await changePasswordPage.openFromUserDropdown();
    });

    await test.step('Submit a password change', async () => {
      await changePasswordPage.changePassword(creds.password, creds.newPassword);
    });

    await test.step('Verify the success toast', async () => {
      await changePasswordPage.expectSuccessToast();
    });
  });
});
