/**
 * TC-WEB-PIM-001 — Add Employee with photo, retrying on duplicate Employee Id.
 *
 * Source: `testcases/TC-WEB-ORANGEHRM.md` (TC-WEB-PIM-001).
 *
 * SKIPS (does NOT fail) when ORANGEHRM_USERNAME / ORANGEHRM_PASSWORD or the
 * PIM_EMPLOYEE_PHOTO_PATH file are missing — the demo asset is not committed.
 * See `automation/frontend/resources/README.md` for the asset contract.
 */
import {
  test,
  requireOrangeHrmCredentials,
  requireFile,
} from '../fixtures/orangehrm.fixtures';
import { env } from '../../utils/env';

test.describe('OrangeHRM — PIM / Add Employee', () => {
  test('TC-WEB-PIM-001 @smoke admin can add an employee with photo (duplicate-id retry)', async ({
    loginPage,
    pimAddEmployeePage,
  }) => {
    const creds = requireOrangeHrmCredentials(test);
    const firstName = env.orangeHrm.pim.firstName();
    const middleName = env.orangeHrm.pim.middleName();
    const lastName = env.orangeHrm.pim.lastName();
    const initialId = env.orangeHrm.pim.employeeId();
    test.skip(
      !firstName || !lastName || !initialId,
      'Missing one of PIM_EMPLOYEE_FIRST_NAME / PIM_EMPLOYEE_LAST_NAME / PIM_EMPLOYEE_ID — set them in automation/frontend/.env (see .env.example).',
    );

    const photoPath = requireFile(
      test,
      env.orangeHrm.pim.photoPath(),
      'PIM_EMPLOYEE_PHOTO_PATH',
    );

    await test.step('Log in', async () => {
      await loginPage.loginWithConfiguredAdmin(creds.username, creds.password);
    });

    await test.step('Open the PIM employee list', async () => {
      await pimAddEmployeePage.openFromSideMenu();
    });

    await test.step('Open the Add Employee form', async () => {
      await pimAddEmployeePage.openAddEmployeeForm();
    });

    await test.step('Save with the configured data (retry on duplicate id)', async () => {
      const result = await pimAddEmployeePage.addEmployeeWithRetry({
        firstName: firstName!,
        middleName: middleName ?? '',
        lastName: lastName!,
        initialEmployeeId: initialId!,
        photoPath,
      });
      test
        .info()
        .annotations.push({
          type: 'orangehrm-pim',
          description: `Created employee id=${result.employeeId} after ${result.attempts} attempt(s)`,
        });
    });

    await test.step('Verify the personal details page is reached', async () => {
      await pimAddEmployeePage.expectOnPersonalDetails();
    });
  });
});
