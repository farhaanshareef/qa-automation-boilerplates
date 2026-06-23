const { timeouts } = require('../config/constants');

class WaitUtils {
  constructor(page) {
    this.page = page;
  }

  async waitForPageReady() {
    await this.page.waitForLoadState('domcontentloaded', {
      timeout: timeouts.defaultNavigationTimeoutMs
    });
  }

  async waitForVisible(locator) {
    await locator.waitFor({
      state: 'visible',
      timeout: timeouts.defaultTimeoutMs
    });
  }

  async waitForUrl(urlPattern) {
    await this.page.waitForURL(urlPattern, {
      timeout: timeouts.defaultNavigationTimeoutMs
    });
  }
}

module.exports = { WaitUtils };
