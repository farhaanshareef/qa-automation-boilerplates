---
name: qa-playwright-automation
description: >-
  Authors, runs, and debugs Playwright UI tests under automation/frontend using
  Page Objects, locators in locators/, and TC-ID tags. Use when the user asks
  for Playwright, E2E or browser tests, UI automation, headed runs, flakiness,
  locators, codegen, webServer/baseURL setup, CI for Playwright, or frontend QA
  in this repository. Applies .cursor/rules/sonar-cloud.rules.mdc at authoring
  (≥80% coverage on pages/utils, no console.log, no duplicated locators).
---

# Playwright QA — this repository

## Where code lives

| Area | Path |
|------|------|
| Config | `automation/frontend/playwright.config.ts` |
| Specs | `automation/frontend/tests/*.spec.ts` |
| Page objects | `automation/frontend/pages/` |
| Locators | `automation/frontend/locators/` |
| Helpers | `automation/frontend/utils/` |
| Rules | **`.cursor/rules/frontend-automation.rules.mdc`**, **`.cursor/rules/automation-architecture.rules.mdc`**, **`.cursor/rules/secrets-and-env.rules.mdc`**, **`.cursor/rules/sonar-cloud.rules.mdc`** |

This kit keeps POMs in **`pages/`** and locators in **`locators/`** (not under `tests/pages/`). Always follow **`.cursor/rules/frontend-automation.rules.mdc`** and **`.cursor/rules/qa-automation-agent.mdc`**: **no raw locators in spec files**, **no sleep-based waits**, tag **TC-IDs** in docstrings or test titles.

When **writing or extending manual web/UI cases** (before or alongside Playwright), apply **`.cursor/rules/manual-qa-rules/03-frontend-qa-rules.mdc`** with **`01-global-qa-rules.mdc`** and **`05-output-review-rules.mdc`** — see **`.cursor/rules/manual-qa-rules/README.md`**.

## Secrets, base URLs & credentials (mandatory)

- **All sensitive values — login passwords, OAuth tokens, API keys consumed by the UI, signed URLs, third-party service keys — live in a local `.env` file**, never in source. See **`.cursor/rules/secrets-and-env.rules.mdc`** for the full policy.
- **All base URLs are also `.env`-only** — `E2E_BASE_URL`, `WEB_ADMIN_BASE_URL`, `WEB_API_BASE_URL`, and any per-feature URL such as `CONTACT_START_URL` / `CONTACT_TARGET_URL`. Hardcoded `https?://…` literals in `tests/`, `pages/`, or `locators/` are forbidden (see §1a / §1b of the secrets rule).
- Search order for `.env`: `automation/frontend/.env` → `automation/frontend/.env.local` → `automation/shared/config/.env` → repo root `.env`. The accessor `automation/frontend/utils/env.ts` calls `dotenv.config({ path: ... })` for each candidate so every spec, page object, and fixture sees the values without further wiring.
- Ship a committed `automation/frontend/.env.example` that lists every variable, with placeholders only and a one-line description of where to obtain the real value.
- Read secrets and URLs through the typed accessor (`baseUrl()`, `featureUrl('CONTACT_START_URL')`, `adminPassword()`) — **never** call `process.env.…` inline inside `*.spec.ts` or page objects, and **never** use `'https://example.com'` as a literal.
- When a required **secret** is missing, **skip** the affected tests with a message naming the variable and the `.env` file to populate. When a required **base URL** is missing, **fail loud at config time** (the accessor throws); do not fall back to `localhost`.
- Do **not** commit Playwright auth artifacts (`storageState.json`, recorded HAR files containing tokens, screenshots that include credentials). Add them to `.gitignore` and redact sensitive headers before saving traces.

## Install & bootstrap

**New Playwright folder (greenfield):** from `automation/frontend`:

```bash
npm init playwright@latest
```

**Existing runner (this kit):** dependency already declared; install browsers:

```bash
cd automation/frontend
npm install
npx playwright install          # local
# CI / clean agents:
npx playwright install --with-deps chromium
```

Use **`chromium` only** for fast local iteration when acceptable; enable **additional browsers in CI** via `projects` in `playwright.config.ts` (see below).

## `playwright.config.ts` — recommended additions (real app)

When tests hit a **running dev app** (not only `setContent` fixtures):

1. **`baseURL`** — e.g. `process.env.BASE_URL ?? 'http://localhost:3000'` (align with `automation/shared/config/env.example`).
2. **`webServer`** (optional) — start the app before tests:

```ts
webServer: {
  command: 'npm run dev',
  url: 'http://localhost:3000',
  reuseExistingServer: !process.env.CI,
},
```

Adjust `command` / `url` to match the product repo. In **CI**, set `reuseExistingServer: false` or rely on env so a fresh server starts when needed.

3. **Projects** — e.g. `{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }` for local; add Firefox/WebKit **only in CI** if policy requires full cross-browser coverage.

4. **`use.baseURL`** — pair with `page.goto('/')` instead of full URLs in every test.

Current kit config is minimal (demo-friendly); extend it when **`BASE_URL`** E2E is required.

## Smoke test pattern (E2E)

Minimal check that the app responds (after `baseURL` exists):

```ts
import { test, expect } from '@playwright/test';

test.describe('smoke', () => {
  test('homepage loads', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/.+/);
  });
});
```

Prefer **`data-testid`** (or role/name) for real assertions once the UI is known — see **`locators/`** in this kit.

## Patterns in this kit

1. **Locators** — Define selectors in `locators/*.ts` (prefer **`data-testid`**). Export a single object (e.g. `CatalogLocators`).
2. **Page objects** — Encapsulate actions and visibility checks in `pages/*Page.ts`; expose `Locator` getters wired to `CatalogLocators`.
3. **Specs** — Use **`test.describe`** to group related flows. Arrange → Act → Assert; import page classes only; tag **TC-UI-*** (or project TC IDs).
4. **Demo vs live app** — `ProductListPage` may use `page.setContent(...)` for fast runs without a server. For true E2E, add **`baseURL`** + **`page.goto`** and keep the same POM/locator split.

## Detailed-level assertions (mandatory)

A Playwright test is only useful if its assertions are **specific, auto-waited, and layered**. "Click and hope" or a single `toBeVisible()` at the end is not enough. Every UI test must cover the dimensions below that apply to the scenario.

### Golden rules

1. **Always use Playwright's web-first `expect(locator).…` matchers** — they auto-retry until the matcher passes or the test timeout fires. They replace `page.waitForTimeout`, `page.waitForSelector`, and most `sleep` workarounds.
2. **Never assert on `innerText` / `textContent` manually with a bare `expect(x).toBe(…)`** (no retry). Use `expect(locator).toHaveText(…)` / `toContainText(…)` so auto-wait applies.
3. **Assert shape before value.** First that a locator resolves and is visible/enabled, then its exact text / attribute / count. Don't assert `.first().textContent()` when the list might still be loading.
4. **Fail loud, fail specific.** Each assertion includes a clear per-line message when the default diff isn't self-explanatory (`expect(loc, 'checkout total').toHaveText('$12.00')`).
5. **Never swallow** — no `try/catch` around an assertion to keep the test green; no `.catch(() => {})` on a click you expect to do something. If the UI is flaky, fix the locator or the wait condition.
6. **One concept per assertion.** Prefer three targeted expectations over one clever regex that hides *which* expectation failed.

### Assertion layers to cover

For a meaningful UI test, layer the assertions like this:

| Layer | What it verifies | Representative matchers |
|-------|------------------|-------------------------|
| **Navigation** | URL, title, route after interaction | `expect(page).toHaveURL(...)`, `toHaveTitle(...)` |
| **Structural presence** | The right element is on the page, in the right state | `toBeVisible`, `toBeHidden`, `toBeAttached`, `toHaveCount` |
| **Interactive state** | The user can use it | `toBeEnabled`, `toBeDisabled`, `toBeEditable`, `toBeFocused`, `toBeChecked` |
| **Content** | What the user reads | `toHaveText`, `toContainText`, `toHaveValue`, `toHaveAttribute`, `toHaveClass`, `toHaveCSS` |
| **Accessibility** | Role, accessible name, ARIA state | `getByRole({ name })` + `toHaveAccessibleName`, `toHaveRole`, `toHaveAccessibleDescription` |
| **Collections / tables** | Counts, order, each row's content | `toHaveCount`, `locator.all()` + parameterized asserts |
| **Network side effects** | The click actually triggered the right request / response | `page.waitForResponse`, `page.waitForRequest`, `expect(response).toBeOK()` |
| **Client state** | Cookies, localStorage, IndexedDB set as expected | `context.cookies()`, `page.evaluate(() => localStorage.getItem(...))` + `expect(...).toBe(...)` |
| **Visual** (only when stable) | Pixel regression for UI that shouldn't drift | `expect(page).toHaveScreenshot(...)`, `expect(locator).toHaveScreenshot(...)` |
| **Download / file** | The app produced the artifact the user expects | `page.waitForEvent('download')` + `download.suggestedFilename()` |
| **Dialogs / permissions** | Confirm/alert/prompt handled and surfaced | `page.on('dialog', …)` + state assertions afterwards |

A test doesn't need every layer — only those the scenario implies. But a "login succeeds" test that only asserts `toBeVisible()` on the avatar is missing at minimum **Navigation** (URL changed) and **Content** (avatar shows *the logged-in user's* initials).

### Canonical examples

Always prefer the web-first `expect(locator)` form:

```ts
// Good — auto-waits and retries
await expect(page.getByRole('heading', { name: 'Orders' })).toBeVisible();
await expect(page.getByTestId('order-total')).toHaveText('$120.00');
await expect(page).toHaveURL(/\/orders\/\d+$/);

// Bad — no auto-wait; racy
const text = await page.getByTestId('order-total').textContent();
expect(text).toBe('$120.00');
```

Count, state, and attribute at once:

```ts
const rows = page.getByRole('row'); // includes header
await expect(rows).toHaveCount(6);                             // 1 header + 5 orders
await expect(rows.nth(1).getByRole('button', { name: 'Cancel' })).toBeEnabled();
await expect(rows.nth(1)).toHaveAttribute('data-status', 'draft');
```

Form state:

```ts
const email = page.getByLabel('Email');
await expect(email).toBeEditable();
await email.fill('user@example.test');
await expect(email).toHaveValue('user@example.test');

await page.getByRole('checkbox', { name: 'Remember me' }).check();
await expect(page.getByRole('checkbox', { name: 'Remember me' })).toBeChecked();

await page.getByRole('button', { name: 'Sign in' }).click();
await expect(page).toHaveURL('/dashboard');
await expect(page.getByRole('heading', { name: 'Welcome, Alice' })).toBeVisible();
```

Network-backed assertion (no arbitrary waits):

```ts
const [response] = await Promise.all([
  page.waitForResponse(r => r.url().endsWith('/api/orders') && r.request().method() === 'POST'),
  page.getByRole('button', { name: 'Place order' }).click(),
]);
expect(response.status(), 'place order response').toBe(201);
const body = await response.json();
expect(body).toMatchObject({ status: 'confirmed' });
await expect(page.getByTestId('order-confirmation')).toContainText(body.id);
```

Tabular data:

```ts
const rows = page.getByTestId('product-row');
await expect(rows).toHaveCount(3);
const expected = [
  { name: 'Laptop',  price: '$1,200.00' },
  { name: 'Headset', price: '$120.00'   },
  { name: 'Mouse',   price: '$25.00'    },
];
for (let i = 0; i < expected.length; i++) {
  await expect(rows.nth(i).getByTestId('name'),  `row ${i} name`).toHaveText(expected[i].name);
  await expect(rows.nth(i).getByTestId('price'), `row ${i} price`).toHaveText(expected[i].price);
}
```

Soft assertions for multi-check validation pages (the test keeps running and fails with an aggregate):

```ts
await expect.soft(page.getByTestId('header')).toBeVisible();
await expect.soft(page.getByTestId('footer')).toBeVisible();
await expect.soft(page.getByTestId('hero-title')).toHaveText('Welcome');
await expect.soft(page).toHaveURL('/');
// The test fails at the end listing every soft assertion that failed.
```

Accessibility:

```ts
const cta = page.getByRole('button', { name: 'Start trial' });
await expect(cta).toBeVisible();
await expect(cta).toHaveAccessibleName('Start trial');
await expect(cta).not.toHaveAttribute('aria-disabled', 'true');
```

Visual regression (only for stable, intentional-layout areas — never for content that legitimately changes):

```ts
await expect(page.getByTestId('pricing-table')).toHaveScreenshot('pricing-table.png', {
  maxDiffPixelRatio: 0.01,
});
```

### Timeouts and retries

- Rely on **matcher timeouts** (`expect` default `5000 ms`) rather than long global timeouts. Extend per-assertion: `expect(loc).toBeVisible({ timeout: 30_000 })` when a network step is slow, and document **why** in a comment.
- **Do not** use `page.waitForTimeout(ms)` as a stability mechanism; it is banned in this repo. If auto-wait isn't enough, wait for a **condition** — an event, a response, a specific locator state.
- Configure global expect timeout in `playwright.config.ts` (`expect: { timeout: 7_000 }`) when the app legitimately needs longer across the board; don't sprinkle per-line overrides.

### Negative assertions (the forbidden path)

Every scenario has a "shouldn't happen" side. Assert its absence explicitly — don't rely on the positive assertion alone:

```ts
// Element must NOT appear after the sad path
await expect(page.getByRole('link', { name: 'Admin' })).toBeHidden();
await expect(page.getByTestId('error-banner')).toContainText('Invalid credentials');
await expect(page).not.toHaveURL(/\/dashboard/);
```

For forbidden actions (e.g. a read-only role clicking a disabled "Delete"), assert **both** that the button is disabled **and** that the destructive side effect did not occur (no network call, no row removed).

### Bad patterns to reject in review

- `await page.waitForTimeout(2000);` — replace with the real condition.
- `expect(await loc.textContent()).toBe(...)` — use `expect(loc).toHaveText(...)`.
- `try { await loc.click(); } catch {}` — if it can fail, assert why; if it can't, drop the catch.
- `if (await loc.isVisible()) { … }` branching to keep a test green across states — tests must be deterministic.
- One giant `await expect(page).toHaveScreenshot(...)` as the only assertion — mix in structural + content assertions.
- `expect(loc).toBeVisible()` on a list where the count should be known — use `toHaveCount` first.
- Asserting only status codes on intercepted responses — assert the **body or side effect** too.
- Shared mutable state between tests to "reuse the logged-in session" — use Playwright **fixtures** / **storage state** in `beforeEach` or a project-level setup; never rely on test order.

### Where assertions live

- Small atomic expectations stay inline in the spec (AAA).
- Multi-step visibility/state checks belong on the **page object** as `async expectOnCheckoutPage(): Promise<void>` methods returning `void` but composed of `expect(...)` calls — the spec just calls `await checkoutPage.expectOnCheckoutPage()`.
- Shared structural predicates (e.g. `expectStandardHeader(page)`) live in `automation/frontend/utils/` and are reused across specs.

## Commands (from repo root)

```bash
cd automation/frontend
npm install
npx playwright install chromium
npm test
npm run test:headed
```

**Interactive recording:** `npx playwright codegen <your-base-url>` — paste generated steps into **`pages/`** + specs using project locators (avoid leaving raw fragile selectors in specs).

**Optional npm scripts** (add to `package.json` if the team prefers):

```json
"test:e2e": "playwright test",
"test:e2e:ui": "playwright test --ui"
```

Sequential full stack: from **`automation/`**, run **`python3 scripts/run_sequential_and_report.py`** — Playwright uses **`--workers=1`**; local config may set `fullyParallel: false`. That script **flushes** prior **`../reports/playwright-html/`**, pytest HTML, and orchestrator Markdown/JSON **before** the run (**`.cursor/rules/execution.rules.mdc`**).

For **Playwright-only** runs under **`automation/frontend`**, **`npm test`** / **`npm run test:headed`** run **`npm run clean:reports`** first so each execution gets a **new** HTML report.

## Config notes

- **`forbidOnly: !!process.env.CI`** — do not commit `test.only` for CI runs.
- **Reporters:** list + JSON at **`automation/frontend/reports/last-run.json`** + HTML at **`automation/reports/playwright-html/`** (from `playwright.config.ts`; `open: 'never'` for CI). Open **`playwright-html/index.html`** after runs for the interactive report. Legacy **`playwright-report/`** remains gitignored if used elsewhere.
- **`trace`:** `off` for speed; use `on-first-retry` when `retries > 0` for failures.

## Gitignore (Playwright artifacts)

Under **`automation/.gitignore`**: `**/test-results/`, `**/playwright-report/`, `**/blob-report/`, `**/node_modules/`. Do not commit local run output.

## CI (GitHub Actions sketch)

```yaml
- uses: actions/checkout@v4
- uses: actions/setup-node@v4
  with:
    node-version: '20'
- run: npm ci
  working-directory: automation/frontend
- run: npx playwright install --with-deps chromium
  working-directory: automation/frontend
- run: npm test
  working-directory: automation/frontend
- if: failure()
  uses: actions/upload-artifact@v4
  with:
    name: playwright-report
    path: automation/frontend/playwright-report/
```

Upload **`test-results/`** too if traces/screenshots are enabled.

## Adding a new test

1. Add or extend locators in `locators/`.
2. Add or extend methods in `pages/`.
3. Add `tests/<feature>.spec.ts` with **`test.describe`** blocks, TC-ID, assertions.
4. Update **`testcases/TRACEABILITY.md`** if new TC-IDs are introduced.
5. Run `npm test`; fix flakiness with Playwright **`expect`** auto-waiting — not `page.waitForTimeout`.
6. **Sonar pre-handoff** — before declaring done, verify **`.cursor/rules/sonar-cloud.rules.mdc`**:
   - No literal URLs/secrets in touched files (`utils/env.ts` + `.env.example` if new vars).
   - No `console.log`; no bare `catch`; no raw `page.locator` in specs.
   - Explicit TS types on new public page-object / util methods.
   - Duplication (3+ lines) extracted to `pages/` / `utils/` / `locators/`.
   - When `pages/` or `utils/` changed: `npx playwright test && npx c8 report --reporter=lcov --report-dir=coverage`.
   - No `// NOSONAR` without linked ticket + justification.
   - See **`.cursor/skills/sonar-cloud-skill/SKILL.md`** § *Mandatory clean-code skills* for the full list.

## Optional: smoke vs full

Use **`test.describe`** + **grep** tags (`@smoke`) or **projects** in `playwright.config.ts` for smoke vs full regression; keep **one worker** when per-case log clarity matters.
