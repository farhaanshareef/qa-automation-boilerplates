const { BasePage } = require('./BasePage');
const { routes } = require('../config/constants');
const { adminPageLocators } = require('../locators/adminPage.locators');

class AdminPage extends BasePage {
  constructor(page) {
    super(page);
    this.adminMenuItem = page.getByRole('link', { name: adminPageLocators.adminMenuItemName });
    this.searchUsernameInput = page.locator(
      `xpath=(//form//label[normalize-space()='${adminPageLocators.usernameLabel}']/ancestor::div[contains(@class,'oxd-input-group')]//input)[1]`
    );
    this.editUsernameInput = page.locator(
      `xpath=//form//label[normalize-space()='${adminPageLocators.usernameLabel}']/ancestor::div[contains(@class,'oxd-input-group')]//input`
    );
    this.searchButton = page.getByRole('button', { name: adminPageLocators.searchButtonName });
    this.saveButton = page.locator("//form//button[@type='submit' and normalize-space()='Save']");
    this.successToast = page.getByText(adminPageLocators.successToastText);
  }

  resultRowByUsername(username) {
    return this.page
      .locator(
        `xpath=//div[contains(@class,'oxd-table-body')]//div[contains(@class,'oxd-table-row')][.//div[normalize-space()='${username}']]`
      )
      .first();
  }

  editButtonForUsername(username) {
    return this.resultRowByUsername(username).locator("button:has(i.bi-pencil-fill)");
  }

  async openAdminUserManagement() {
    await this.elementActions.click(this.adminMenuItem);
    await this.waitUtils.waitForUrl(routes.adminUserManagementUrlPattern);
    await this.waitUtils.waitForVisible(this.searchUsernameInput);
  }

  async searchByUsername(username) {
    await this.elementActions.fill(this.searchUsernameInput, username);
    await this.elementActions.click(this.searchButton);
    await this.waitUtils.waitForVisible(this.resultRowByUsername(username));
  }

  async openUserForEdit(username) {
    const resultRow = this.resultRowByUsername(username);
    await this.waitUtils.waitForVisible(resultRow);
    await this.elementActions.click(this.editButtonForUsername(username));
    await this.waitUtils.waitForUrl(routes.adminUserEditUrlPattern);
    await this.waitUtils.waitForVisible(this.editUsernameInput);
  }

  async updateUsername(username) {
    await this.elementActions.fill(this.editUsernameInput, username);
    await this.elementActions.click(this.saveButton);
  }

  async isAdminUserManagementLoaded() {
    return this.page.url().includes(routes.adminUserManagementUrlFragment);
  }

  async isUserUpdated() {
    await this.waitUtils.waitForVisible(this.successToast);
    return await this.successToast.isVisible();
  }
}

module.exports = { AdminPage };
