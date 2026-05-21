const { ElementActions } = require('../utils/elementActions');
const { WaitUtils } = require('../utils/waitUtils');

class BasePage {
  constructor(page) {
    this.page = page;
    this.waitUtils = new WaitUtils(page);
    this.elementActions = new ElementActions(this.waitUtils);
  }

  async goto(path) {
    await this.page.goto(path);
    await this.waitUtils.waitForPageReady();
  }
}

module.exports = { BasePage };
