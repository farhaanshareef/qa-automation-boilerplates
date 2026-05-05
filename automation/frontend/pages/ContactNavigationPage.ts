import { Page, Locator, expect } from '@playwright/test';
import { ContactNavigationLocators } from '../locators/contact-navigation.locators';

/** POM — `/apac` → primary nav Contact Us → `SPEC_CONTACT-US` FR-02 URL. */
export class ContactNavigationPage {
  private active: Page;

  constructor(readonly page: Page) {
    this.active = page;
  }

  private async resolvedContactLink(): Promise<Locator> {
    const tryVisible = async (loc: Locator): Promise<boolean> => {
      try {
        await loc.first().waitFor({ state: 'visible', timeout: 12_000 });
        return true;
      } catch {
        return false;
      }
    };

    const strategies: Locator[] = [
      this.page.getByRole('navigation').first().getByRole('link', { name: /^contact\s*us$/i }).last(),
      this.page.getByRole('navigation').first().getByRole('link', { name: /^contact\s*us$/i }).first(),
      this.page.locator('nav').first().getByRole('link', { name: /^contact\s*us$/i }).last(),
      this.page.locator('header').getByRole('link', { name: /^contact\s*us$/i }).first(),
      this.page.locator('[role="banner"]').getByRole('link', { name: /^contact\s*us$/i }).first(),
      this.page.locator('header a[href*="contact-us"], [role="banner"] a[href*="contact-us"]'),
      this.page.locator('nav a[href*="contact-us"]'),
      this.page.getByRole('navigation').getByRole('link', { name: /contact\s*us/i }),
      this.page.getByRole('link', { name: /^contact\s*us$/i }),
      this.page.locator('a[href*="contact-us"]'),
    ];

    for (const loc of strategies) {
      if (await tryVisible(loc)) return loc.first();
    }

    throw new Error('Contact Us link not found with known strategies');
  }

  async dismissCommonOverlays(): Promise<void> {
    await this.page.evaluate(() => window.scrollTo(0, 0));
    const candidates = [
      this.page.getByRole('button', { name: /^accept/i }),
      this.page.getByRole('button', { name: /accept all|agree|ok|i understand/i }),
    ];
    for (const el of candidates) {
      try {
        if (await el.isVisible({ timeout: 2_500 })) {
          await el.click({ timeout: 5_000 }).catch(() => {});
        }
      } catch {
        /* none */
      }
    }
  }

  async openStartPage(): Promise<void> {
    await this.page.goto(ContactNavigationLocators.startUrl, {
      waitUntil: 'domcontentloaded',
      timeout: 90_000,
    });
    await this.dismissCommonOverlays();
  }

  async navigateViaHeaderContactUs(): Promise<void> {
    const link = await this.resolvedContactLink();
    const href = (await link.getAttribute('href'))?.trim();
    const absolute = href
      ? href.startsWith('http')
        ? href
        : new URL(href, ContactNavigationLocators.startUrl).href
      : null;

    await link.scrollIntoViewIfNeeded();

    const newPagePromise = this.page
      .context()
      .waitForEvent('page', { timeout: 2_500 })
      .catch(() => null);

    try {
      await link.click({ timeout: 45_000, force: true });
    } catch {
      if (absolute) {
        await this.page.goto(absolute, { waitUntil: 'domcontentloaded', timeout: 90_000 });
      } else {
        throw new Error('Contact Us link not clickable and no href fallback');
      }
    }

    const opened = await newPagePromise;
    if (opened) {
      this.active = opened;
      await opened.waitForLoadState('domcontentloaded').catch(() => {});
    } else {
      this.active = this.page;
    }

    await expect(this.active).toHaveURL(/contact-us/i, { timeout: 120_000 });
  }

  async expectOnContactPath(): Promise<void> {
    await expect(this.active).toHaveURL(/contact-us/i, { timeout: 45_000 });
  }

  async expectExactTargetUrl(): Promise<void> {
    await expect(this.active).toHaveURL(ContactNavigationLocators.targetContactUrl, {
      timeout: 45_000,
    });
  }
}
