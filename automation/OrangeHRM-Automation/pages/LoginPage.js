const { BasePage } = require('./BasePage');
const { routes } = require('../config/constants');
const { loginPageLocators } = require('../locators/loginPage.locators');

class LoginPage extends BasePage {
  constructor(page) {
    super(page);
    this.usernameInput = page.getByPlaceholder(loginPageLocators.usernamePlaceholder);
    this.passwordInput = page.getByPlaceholder(loginPageLocators.passwordPlaceholder);
    this.loginButton = page.getByRole('button', { name: loginPageLocators.loginButtonName });
  }

  async navigate() {
    await this.goto(routes.loginPath);
    await this.waitUtils.waitForVisible(this.usernameInput);
  }

  async enterUsername(username) {
    await this.elementActions.fill(this.usernameInput, username);
  }

  async enterPassword(password) {
    await this.elementActions.fill(this.passwordInput, password);
  }

  async clickLogin() {
    await this.elementActions.click(this.loginButton);
  }

  async loginAs(username, password) {
    await this.enterUsername(username);
    await this.enterPassword(password);
    await this.clickLogin();
  }

  async isDashboardLoaded() {
    await this.waitUtils.waitForUrl(routes.dashboardUrlPattern);
    return this.page.url().includes(routes.dashboardUrlFragment);
  }
}

module.exports = { LoginPage };
