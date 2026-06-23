class ElementActions {
  constructor(waitUtils) {
    this.waitUtils = waitUtils;
  }

  async fill(locator, value) {
    await this.waitUtils.waitForVisible(locator);
    await locator.fill(value);
  }

  async click(locator) {
    await this.waitUtils.waitForVisible(locator);
    await locator.click();
  }
}

module.exports = { ElementActions };
