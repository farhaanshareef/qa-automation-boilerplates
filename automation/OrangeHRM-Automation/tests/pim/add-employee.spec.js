const { LoginAssertions } = require('../../assertions/loginAssertions');
const { PimAssertions } = require('../../assertions/pimAssertions');
const { test } = require('../../fixtures/baseTest');
const { env } = require('../../config/env');

test.describe('OrangeHRM PIM add employee flow', () => {
  test('WEB-PIM-001 user can add a new employee with profile photo', async ({
    loginPage,
    pimPage
  }) => {
    await test.step('Log in to OrangeHRM with valid credentials', async () => {
      await loginPage.navigate();
      await loginPage.loginAs(env.username, env.password);
      await LoginAssertions.assertDashboardLoaded(loginPage, loginPage.page);
    });

    await test.step('Navigate to the PIM employee list', async () => {
      await pimPage.openEmployeeList();
      await PimAssertions.assertEmployeeListLoaded(pimPage);
    });

    await test.step('Open the Add Employee form', async () => {
      await pimPage.openAddEmployee();
      await PimAssertions.assertAddEmployeePageLoaded(pimPage);
    });

    await test.step('Enter employee details and upload profile photo', async () => {
      await pimPage.addEmployee({
        firstName: env.pimEmployeeFirstName,
        middleName: env.pimEmployeeMiddleName,
        lastName: env.pimEmployeeLastName,
        employeeId: env.pimEmployeeId,
        photoPath: env.pimEmployeePhotoPath
      });
    });

    await test.step('Verify the new employee personal details page is displayed', async () => {
      await PimAssertions.assertPersonalDetailsLoaded(pimPage);
    });
  });
});
