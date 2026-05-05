/**
 * Flush Playwright HTML report + JSON last-run before each test execution.
 * Paths align with playwright.config.ts (html -> ../reports/playwright-html).
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const automationReports = path.join(__dirname, '..', '..', 'reports', 'playwright-html');
const frontendLastRun = path.join(__dirname, '..', 'reports', 'last-run.json');

try {
  fs.rmSync(automationReports, { recursive: true, force: true });
} catch {
  /* ignore */
}
try {
  fs.unlinkSync(frontendLastRun);
} catch {
  /* ignore */
}
