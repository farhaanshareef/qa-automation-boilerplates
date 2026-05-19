const { BasePage } = require('./BasePage');
const { routes } = require('../config/constants');
const { changePasswordPageLocators } = require('../locators/changePasswordPage.locators');

class ChangePasswordPage extends BasePage {
  constructor(page) {
    super(page);
    this.userDropdownTab = page.locator(changePasswordPageLocators.userDropdownTab);
    this.changePasswordMenuItem = page.getByRole('menuitem', {
      name: changePasswordPageLocators.changePasswordMenuItemName
    });
    this.currentPasswordInput = page.locator(
      `xpath=//label[normalize-space()='${changePasswordPageLocators.currentPasswordLabel}']/ancestor::div[contains(@class,'oxd-input-group')]//input`
    );
    this.newPasswordInput = page.locator(
      `xpath=(//label[normalize-space()='${changePasswordPageLocators.newPasswordLabel}']/ancestor::div[contains(@class,'oxd-input-group')]//input)[1]`
    );
    this.confirmPasswordInput = page.locator(
      `xpath=//label[normalize-space()='${changePasswordPageLocators.confirmPasswordLabel}']/ancestor::div[contains(@class,'oxd-input-group')]//input`
    );
    this.saveButton = page.getByRole('button', { name: changePasswordPageLocators.saveButtonName });
    this.successToast = page.getByText(changePasswordPageLocators.successToastText);
  }

  async openFromUserMenu() {
    await this.elementActions.click(this.userDropdownTab);
    await this.elementActions.click(this.changePasswordMenuItem);
    await this.waitUtils.waitForUrl(routes.changePasswordUrlPattern);
    await this.waitUtils.waitForVisible(this.currentPasswordInput);
  }

  async changePassword(currentPassword, newPassword) {
    await this.elementActions.fill(this.currentPasswordInput, currentPassword);
    await this.elementActions.fill(this.newPasswordInput, newPassword);
    await this.elementActions.fill(this.confirmPasswordInput, newPassword);
    await this.elementActions.click(this.saveButton);
  }

  async isChangePasswordPageLoaded() {
    return this.page.url().includes(routes.changePasswordUrlFragment);
  }

  async isPasswordUpdated() {
    await this.waitUtils.waitForVisible(this.successToast);
    return await this.successToast.isVisible();
  }
}

module.exports = { ChangePasswordPage };
