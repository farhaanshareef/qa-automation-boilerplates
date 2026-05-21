# Frontend automation framework (Playwright TypeScript — scaffold only)

**Role:** Senior frontend test automation architect.

**Task:** Design and extend the **TypeScript + Playwright** UI automation suite at **`automation/frontend/`** so manual UI cases (`testcases/TC-*.md`) can be converted to executable specs by **`prompts/06-frontend-automation-code-generation.md`** and run by the kit orchestrator.

> **Stack contract:** This kit uses **Node.js 20+**, **Playwright Test (TypeScript)**, **Page Object Model** with locators separated into `locators/`, and runs sequentially under `--workers=1` during stabilization. Canonical layout: **`automation/frontend/`** per **`.cursor/skills/qa-playwright-automation/SKILL.md`** and normative rules in **`.cursor/rules/frontend-automation.rules.mdc`**. **Do not** generate plain JavaScript, a separate `frontend-automation/` folder at the repo root, or `actor/` folders — those patterns are **deprecated** in this repo.

**This step is framework only — do not write real application test cases yet.**

## 0. Pre-flight

1. Read **`documents/input/PROJECT_CONTEX.md`** (or **`PROJECT_CONTEXT.md`**); confirm **§2 Primary QA automation surface** is `Web` or `Mixed` with Web.
2. Read the target **`documents/input/SPEC*.md`** — **do not invent** selectors, URLs, copy, or validations (`.cursor/rules/manual-qa-rules/01-global-qa-rules.mdc`).
3. Read **`.cursor/skills/qa-playwright-automation/SKILL.md`** for directory layout and worked examples.
4. Read **`.cursor/rules/secrets-and-env.rules.mdc`** before adding any new credential, URL, or token.

## 1. Module location (fixed)

| Area | Path |
|------|------|
| Module root | `automation/frontend/` |
| Config | `automation/frontend/playwright.config.ts` (baseURL, reporter, output paths, `webServer` if applicable) |
| Specs | `automation/frontend/tests/*.spec.ts` |
| Page objects (POM) | `automation/frontend/pages/` — **actions only, no assertions** |
| Locators | `automation/frontend/locators/` — one file per page/surface, keyed selectors |
| Fixtures / hooks | `automation/frontend/fixtures/` or typed fixtures in `playwright.config.ts` |
| Helpers | `automation/frontend/utils/` (env accessors, date helpers, API sidecars) |
| Test data | `automation/frontend/data/` (static) + factories in `utils/` (dynamic) |
| Env template | `automation/frontend/.env.example` (committed) + `automation/frontend/.env` (**never committed**) |
| Reports | `automation/reports/playwright-html/` (per `.cursor/rules/execution.rules.mdc`) |
| Logs | `automation/frontend/logs/` or orchestrator `automation/backend/logs/seq_*.log` |

Do **not** create `frontend-automation/` at the repo root, nor actor-shaped folders (`guest/`, `user/`, `admin/`, `vip-user/`). Actor context is conveyed through fixtures and storage-state files, not folder structure.

## 2. Language and runner

- **TypeScript** (`.ts` / `.spec.ts`) — not plain JavaScript.
- **Playwright Test** runner (`@playwright/test`).
- `async` / `await` everywhere.
- **`expect` web-first assertions** with auto-wait. **No `page.waitForTimeout(n)`** for stability — rely on locator/expect auto-wait, `waitForLoadState`, `waitForResponse`, or condition-based polling.

## 3. Layered architecture (mandatory)

Apply **`.cursor/rules/automation-architecture.rules.mdc`** — keep selectors, data, and orchestration separated:

| Layer | Lives in | Responsibility |
|------|----------|----------------|
| **Locators** | `locators/<page>.locators.ts` | Role/label/`data-testid` selectors keyed by symbolic name; one module per UI surface. **No raw selectors in specs.** |
| **Pages (POM)** | `pages/<page>.page.ts` | Actions built from locators (e.g. `LoginPage.submit(email, password)`). **No `expect(...)` inside page objects.** |
| **Fixtures** | `fixtures/*.ts` or typed `test.extend` | Setup/teardown: authenticated context, seeded data, feature flags. |
| **Utils / data** | `utils/`, `data/` | Env accessors, factories, constants. |
| **Specs** | `tests/<feature>.spec.ts` | **Arrange → Act → Assert**, TC-ID in `test()` title, no raw selectors/URLs. |

Locator selection priority: `getByRole` → `getByLabel` → `getByTestId` → text → CSS. Avoid brittle XPath.

## 4. Secrets & credentials (mandatory)

- All login passwords, OAuth tokens, API keys consumed by the UI, signed URLs, and third-party service keys live in `.env` files. Authoritative policy: **`.cursor/rules/secrets-and-env.rules.mdc`**.
- `.env` search order (loaded in `playwright.config.ts` via `dotenv`):
  1. `automation/frontend/.env`
  2. `automation/frontend/.env.local`
  3. `automation/integration/config/.env`
  4. repo root `.env`
- Ship a committed `automation/frontend/.env.example` listing **every** variable the suite reads (placeholders + where to obtain the real value).
- Add typed accessors in `automation/frontend/utils/env.ts` (e.g. `baseUrl()`, `adminPassword()`); specs and page objects **must not** call `process.env.*` inline.
- When a required secret is missing, **skip** affected specs with a clear reason naming the variable and `.env` file. Never fall back to hardcoded values.
- Do **not** commit Playwright auth artifacts (`storageState.json`, traces / HAR with tokens, screenshots of credentials). Add them to `.gitignore` and redact sensitive headers in traces.

## 5. Config expectations (`playwright.config.ts`)

- `baseURL` read from `utils/env.ts` (no hardcoded URLs).
- `reporter`: `[['html', { open: 'never', outputFolder: '../reports/playwright-html' }], ['list']]`.
- `use.trace: 'retain-on-failure'`, `screenshot: 'only-on-failure'`, `video: 'retain-on-failure'`.
- `workers: 1` during stabilization (per `.cursor/rules/execution.rules.mdc`); widen only after three consecutive successful passes per case.
- Separate projects for different browsers / device profiles if the spec requires cross-browser coverage.

## 6. Runner expectations

- Specs must be **independent and idempotent** — use fixtures for setup/teardown, not ordering.
- **No `page.waitForTimeout(n)`** as a stability mechanism.
- TC-IDs appear in the `test()` title or `test.info().annotations` so the kit report can derive per-TC results.
- After new or materially changed automation, run **three consecutive successful passes** before declaring the spec stable (`.cursor/rules/automation-architecture.rules.mdc` — *Execution stability*).

## 7. Manual ↔ automation traceability

- Each spec references the same **TC-ID** as `testcases/TC-*.md`.
- Update **`testcases/TRACEABILITY.md`** in the same change as a new or renamed spec (TC-ID ↔ file path ↔ test title).
- Mark the manual case **Status = Automated** only after the spec is green.

## 8. Reporting

- **Per-run HTML:** `automation/reports/playwright-html/` (open `index.html`).
- **Orchestrator outputs:** `automation/reports/EXECUTION_SUMMARY.md`, `DETAILED_REPORT.md`, `last_run.json`.
- Follow **`.cursor/rules/reporting.rules.mdc`**: totals (passed/failed/skipped) and, for each failure, **expected vs actual + evidence** (trace / screenshot / video path). No vague "failed".
- Reports are **flushed before each run** (`.cursor/rules/execution.rules.mdc` §0).

## 9. Deliverables (scaffold mode)

When scaffolding or extending the framework without writing real test cases yet:

- `playwright.config.ts` wired to `baseURL`, HTML reporter into `automation/reports/playwright-html/`, sequential `workers: 1`.
- At least one example **locator file** (`locators/example.locators.ts`) keyed by role/label/`data-testid`.
- At least one example **page object** (`pages/example.page.ts`) using those locators — actions only.
- One **placeholder spec** (`tests/example.spec.ts`) demonstrating: POM usage, env accessor, TC-ID title annotation, `expect` with auto-wait.
- Fixtures for **authenticated** and **anonymous** contexts (storageState-based where appropriate).
- `automation/frontend/.env.example` updated with every variable referenced.
- `automation/frontend/README.md` updated with: how to install, how to run, where reports land.
- `npm install` followed by `npx playwright test` should succeed (or cleanly skip when credentials are missing).

## 10. Hard don'ts

- **No** plain JavaScript Playwright specs (`*.spec.js`).
- **No** `frontend-automation/` folder at the repo root.
- **No** actor-shaped folders (`guest/`, `user/`, `admin/`, `vip-user/`) — use fixtures + storage states.
- **No** raw CSS/XPath selectors or base URLs in `tests/` or `pages/`.
- **No** `page.waitForTimeout(n)` for stability.
- **No** hardcoded credentials — all secrets via `.env` and typed env accessors.
- **No** assertions inside page objects — specs assert.
- **No** committing `.env`, `storageState.json`, tokenised HAR/trace files.

**Outcome:** A TypeScript Playwright scaffold at `automation/frontend/` that is **layered**, **secret-safe**, **TC-ID-traceable**, and **runnable** through both `npx playwright test` and the kit orchestrator (`npm run testrail:execute (see automation/integration/cli/execute.cjs)`), with HTML and Markdown reports under `automation/reports/`.
