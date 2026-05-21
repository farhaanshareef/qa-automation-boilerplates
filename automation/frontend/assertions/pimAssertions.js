const { expect } = require('@playwright/test');

class PimAssertions {
  static async assertEmployeeListLoaded(pimPage) {
    await expect(pimPage.addButton).toBeVisible();
  }

  static async assertAddEmployeePageLoaded(pimPage) {
    await expect(pimPage.firstNameInput).toBeVisible();
    await expect(pimPage.middleNameInput).toBeVisible();
    await expect(pimPage.lastNameInput).toBeVisible();
    await expect(pimPage.employeeIdInput).toBeVisible();
    await expect(pimPage.saveButton).toBeVisible();
  }

  static async assertPersonalDetailsLoaded(pimPage) {
    await expect(await pimPage.isPersonalDetailsLoaded()).toBeTruthy();
  }
}

module.exports = { PimAssertions };
