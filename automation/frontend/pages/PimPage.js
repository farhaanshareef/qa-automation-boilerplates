const { BasePage } = require('./BasePage');
const { routes } = require('../config/constants');
const { pimPageLocators } = require('../locators/pimPage.locators');

class PimPage extends BasePage {
  constructor(page) {
    super(page);
    this.pimMenuItem = page.getByRole('link', { name: pimPageLocators.pimMenuItemName });
    this.addButton = page.getByRole('button', { name: pimPageLocators.addButtonName }).first();
    this.firstNameInput = page.getByPlaceholder(pimPageLocators.firstNamePlaceholder);
    this.middleNameInput = page.getByPlaceholder(pimPageLocators.middleNamePlaceholder);
    this.lastNameInput = page.getByPlaceholder(pimPageLocators.lastNamePlaceholder);
    this.employeeIdInput = page.locator(
      `xpath=//label[normalize-space()='${pimPageLocators.employeeIdLabel}']/ancestor::div[contains(@class,'oxd-input-group')]//input`
    );
    this.photoUploadInput = page.locator("input[type='file']");
    this.saveButton = page.locator("//form//button[@type='submit' and normalize-space()='Save']");
    this.duplicateEmployeeIdMessage = page.getByText('Employee Id already exists');
  }

  generateEmployeeId() {
    return String(Date.now()).slice(-6);
  }

  async openEmployeeList() {
    await this.elementActions.click(this.pimMenuItem);
    await this.waitUtils.waitForUrl(routes.pimEmployeeListUrlPattern);
    await this.waitUtils.waitForVisible(this.addButton);
  }

  async openAddEmployee() {
    await this.elementActions.click(this.addButton);
    await this.waitUtils.waitForUrl(routes.pimAddEmployeeUrlPattern);
    await this.waitUtils.waitForVisible(this.firstNameInput);
  }

  async uploadEmployeePhoto(photoPath) {
    await this.photoUploadInput.setInputFiles(photoPath);
  }

  async addEmployee({ firstName, middleName, lastName, photoPath, employeeId }) {
    await this.elementActions.fill(this.firstNameInput, firstName);
    await this.elementActions.fill(this.middleNameInput, middleName);
    await this.elementActions.fill(this.lastNameInput, lastName);

    if (photoPath) {
      await this.uploadEmployeePhoto(photoPath);
    }

    await this.saveEmployeeWithUniqueId(employeeId || this.generateEmployeeId());
  }

  async saveEmployeeWithUniqueId(employeeId) {
    let nextEmployeeId = employeeId;

    for (let attempt = 0; attempt < 3; attempt += 1) {
      await this.elementActions.fill(this.employeeIdInput, nextEmployeeId);
      await this.elementActions.click(this.saveButton);

      const result = await Promise.race([
        this.page.waitForURL(routes.pimPersonalDetailsUrlPattern, { timeout: 8_000 }).then(() => 'saved'),
        this.duplicateEmployeeIdMessage.waitFor({ state: 'visible', timeout: 8_000 }).then(() => 'duplicate')
      ]).catch(() => 'unknown');

      if (result === 'saved') {
        return;
      }

      if (result === 'duplicate') {
        nextEmployeeId = this.generateEmployeeId();
      }
    }
  }

  async isPersonalDetailsLoaded() {
    await this.waitUtils.waitForUrl(routes.pimPersonalDetailsUrlPattern);
    return this.page.url().includes(routes.pimPersonalDetailsUrlFragment);
  }
}

module.exports = { PimPage };
