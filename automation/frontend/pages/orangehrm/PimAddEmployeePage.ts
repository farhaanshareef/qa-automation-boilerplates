import { Page, expect } from '@playwright/test';
import {
  DashboardLocators,
  DashboardRoutes,
} from '../../locators/orangehrm/dashboard.locators';
import { PimAddEmployeeLocators } from '../../locators/orangehrm/pimAddEmployee.locators';

export interface AddEmployeeData {
  firstName: string;
  middleName: string;
  lastName: string;
  initialEmployeeId: string;
  /** Absolute path to a local image. Caller must verify it exists on disk. */
  photoPath: string;
}

export interface AddEmployeeResult {
  /** Final Employee Id that was actually accepted by OrangeHRM. */
  employeeId: string;
  /** Number of save attempts (1 = no duplicate-id collision). */
  attempts: number;
}

/**
 * TC-WEB-PIM-001 — open the PIM module, add an employee with a photo,
 * and retry with a freshly generated Employee Id when OrangeHRM rejects
 * the chosen id as a duplicate.
 *
 * Retry policy is bounded (`MAX_ATTEMPTS`) and condition-based — no
 * `page.waitForTimeout(...)` (per `frontend-automation.rules.mdc`).
 */
export class PimAddEmployeePage {
  private static readonly MAX_ATTEMPTS = 5;

  constructor(readonly page: Page) {}

  async openFromSideMenu(): Promise<void> {
    await DashboardLocators.pimMenuItem(this.page).click();
    await this.page.waitForURL(DashboardRoutes.pimEmployeeListUrlPattern, {
      timeout: 30_000,
    });
  }

  async openAddEmployeeForm(): Promise<void> {
    await PimAddEmployeeLocators.addButton(this.page).click();
    await this.page.waitForURL(DashboardRoutes.pimAddEmployeeUrlPattern, {
      timeout: 30_000,
    });
  }

  async fillName(first: string, middle: string, last: string): Promise<void> {
    const f = PimAddEmployeeLocators.firstNameInput(this.page);
    const m = PimAddEmployeeLocators.middleNameInput(this.page);
    const l = PimAddEmployeeLocators.lastNameInput(this.page);
    await f.fill('');
    await f.fill(first);
    await m.fill('');
    await m.fill(middle);
    await l.fill('');
    await l.fill(last);
  }

  async attachPhoto(absolutePath: string): Promise<void> {
    await PimAddEmployeeLocators.photoUploadInput(this.page).setInputFiles(
      absolutePath,
    );
  }

  /** Generate a unique numeric Employee Id, capped at 10 digits. */
  private generateEmployeeId(base: string): string {
    const ts = Date.now().toString();
    const rand = Math.floor(1000 + Math.random() * 9000).toString();
    const baseDigits = base.replace(/\D/g, '') || '0';
    const candidate = `${baseDigits}${ts}${rand}`.replace(/\D/g, '');
    return candidate.slice(-10);
  }

  /**
   * Save the employee. If the duplicate-id banner appears within 5 s, generate
   * a new id and try again, up to {@link MAX_ATTEMPTS}. Returns the id that
   * actually succeeded plus the attempt count for the test report.
   */
  async addEmployeeWithRetry(data: AddEmployeeData): Promise<AddEmployeeResult> {
    await this.fillName(data.firstName, data.middleName, data.lastName);
    await this.attachPhoto(data.photoPath);

    let currentId = data.initialEmployeeId;
    for (let attempt = 1; attempt <= PimAddEmployeePage.MAX_ATTEMPTS; attempt++) {
      const idInput = PimAddEmployeeLocators.employeeIdInput(this.page);
      await idInput.fill('');
      await idInput.fill(currentId);
      await PimAddEmployeeLocators.saveButton(this.page).click();

      const duplicate = PimAddEmployeeLocators.duplicateEmployeeIdMessage(
        this.page,
      );
      const detailsPattern = DashboardRoutes.pimPersonalDetailsUrlPattern;

      const winner = await Promise.race([
        duplicate
          .waitFor({ state: 'visible', timeout: 5_000 })
          .then(() => 'duplicate' as const)
          .catch(() => null),
        this.page
          .waitForURL(detailsPattern, { timeout: 30_000 })
          .then(() => 'success' as const)
          .catch(() => null),
      ]);

      if (winner === 'success') {
        return { employeeId: currentId, attempts: attempt };
      }
      if (winner === 'duplicate') {
        currentId = this.generateEmployeeId(data.initialEmployeeId);
        continue;
      }
      throw new Error(
        `PIM Add Employee: neither personal-details URL nor duplicate-id banner ` +
          `appeared within 30s (attempt ${attempt}, id=${currentId}).`,
      );
    }

    throw new Error(
      `PIM Add Employee: exceeded ${PimAddEmployeePage.MAX_ATTEMPTS} duplicate-id retries; last id=${currentId}`,
    );
  }

  async expectOnPersonalDetails(): Promise<void> {
    await expect(this.page).toHaveURL(
      DashboardRoutes.pimPersonalDetailsUrlPattern,
      { timeout: 30_000 },
    );
  }
}
