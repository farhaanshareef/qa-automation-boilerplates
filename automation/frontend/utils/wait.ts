/** Explicit waits only — no fixed sleep (frontend-automation.rules). */

import { Locator } from '@playwright/test';

export async function waitVisible(locator: Locator, timeout = 10_000): Promise<void> {
  await locator.waitFor({ state: 'visible', timeout });
}
