# Frontend automation code generation (manual TC → Playwright TypeScript)

**Task:** Convert the provided **manual UI test cases** (`testcases/TC-<FEATURE>.md`) into automated **Playwright TypeScript** specs under **`automation/frontend/`**, one TC at a time, with **1:1 manual ↔ automated** traceability.

> **Stack contract:** Node.js 20+ · **@playwright/test** · **TypeScript** · POM in `pages/` · locators in `locators/` · specs in `tests/*.spec.ts`. Canonical layout: **`automation/frontend/`** per **`.cursor/skills/qa-playwright-automation/SKILL.md`** and **`prompts/05-frontend-automation-framework.md`**. **Do not** generate plain JavaScript, `frontend-automation/`, or actor-shaped folders — those patterns are **deprecated**.

**Read this fully. Follow it exactly.**

## 1. Analysis first

Before writing any code:

- Read the **entire** target manual file (`testcases/TC-<FEATURE>.md`) and the matching **`documents/input/SPEC*.md`**.
- For each TC-ID record: actor / role, preconditions (auth state, seeded data, feature flag), UI steps (navigate, click, fill, wait for observable state), assertions, post-actions, and linked **FR-ID**.
- Determine **execution order** along the user journey: **UI prerequisites (auth, state) → main actions → validations → cleanup last**.
- For anything ambiguous (undefined copy, missing selector convention, unspecified error state), open a **`## Clarification Needed`** entry in the TC file rather than inventing behaviour (`.cursor/rules/manual-qa-rules/01-global-qa-rules.mdc`).

## 2. Journey-driven, one-at-a-time generation

Generate **one TC-ID** end-to-end before moving to the next:

1. Add / extend locators in `locators/<page>.locators.ts`.
2. Add / extend page-object actions in `pages/<page>.page.ts` (no `expect` inside POM).
3. Add / reuse fixtures for auth state, seeded data, or feature flags.
4. Write the spec in `tests/<feature>.spec.ts` — **Arrange → Act → Assert**, TC-ID in the `test()` title.
5. Run only that spec — `npx playwright test tests/<feature>.spec.ts -g "TC-…" --workers=1`.
6. Fix until green; then run twice more for **three consecutive passes** (`.cursor/rules/automation-architecture.rules.mdc` — *Execution stability*).
7. Update `testcases/TRACEABILITY.md` and mark the manual case **status = Automated**.
8. Then move to the next TC-ID.

## 3. File placement (no actor folders)

Specs live under **`automation/frontend/tests/`** in files named `<feature>.spec.ts` (e.g. `login.spec.ts`, `checkout-negative.spec.ts`). Group by **feature / user journey**, **not** by actor. Role / persona is conveyed via **fixtures** (different `storageState.json`) or test data, never folder structure.

## 4. Mandatory TC-ID tagging

Each spec **must**:

- Place the TC-ID in the **`test()` title**, e.g.:

  ```ts
  test("TC-LOGIN-010 — valid credentials lead to dashboard", async ({ authPage }) => {
    // ...
  });
  ```

- Optionally also add `test.info().annotations.push({ type: "tc", description: "TC-LOGIN-010" })` so the orchestrator / HTML report can surface it.
- Reference the spec FR-ID(s) in a file-level comment or `test.describe` title:

  ```ts
  test.describe("TC-LOGIN-01x — login (FR-03, FR-04)", () => { /* … */ });
  ```

- The TC-ID must match `testcases/TC-<FEATURE>.md` **exactly**.

## 5. Framework rules

- **TypeScript only.** Files are `.ts` / `.spec.ts`. No `.js` specs.
- **`async` / `await`** everywhere; no mixed promise chains.
- **Locator priority:** `getByRole` → `getByLabel` → `getByTestId` → text → CSS. **Avoid XPath** except when the DOM offers no other stable handle (justify in a comment).
- **No hardcoded** URLs, paths, copy (where it's validatable from spec), credentials, or status messages — read from `utils/env.ts`, `data/`, or the POM.
- **No `page.waitForTimeout(n)`** for stability. Use Playwright's web-first assertions and auto-wait (`expect(locator).toBeVisible()`, `waitForLoadState`, `waitForResponse`, `waitForURL`).
- Small, single-responsibility specs; one journey per `test()`.

## 6. Reusability

- **Locators** live in `locators/<page>.locators.ts` as exported constants/functions keyed by symbolic name — never inline in specs or POM bodies.
- **Actions** live as methods on page-object classes in `pages/<page>.page.ts` (login, logout, navigate, form fill, etc.). Specs should compose POM methods, not drive raw `page.click(...)` calls.
- **Dynamic data** (random emails, UUIDs, timestamps) comes from `utils/` factories — never inline `Math.random()` or `Date.now()` in specs.
- **Auth / storage state** is established via Playwright projects + `storageState` files or typed fixtures — not by repeating login steps in every spec.
- **No duplicated logic** across specs — refactor into POM / fixtures / utils when the second occurrence appears.

## 7. Assertions and stability

- Always use Playwright **web-first `expect`** assertions (auto-waiting) — `expect(locator).toHaveText(...)`, `toHaveURL(...)`, `toBeVisible()`, etc.
- Assert **visible user-facing state** (what the user sees), not internal DOM structure.
- Validate: navigation target (`expect(page).toHaveURL(...)`), critical copy, form error messages, network responses when they're part of the acceptance criteria.
- **Do not** put `expect(...)` calls inside page objects — POMs act, specs assert.

## 8. Artifacts

- Traces on failure: `use.trace: 'retain-on-failure'` (set in `playwright.config.ts`).
- Screenshots and videos on failure likewise.
- HTML report lands at `automation/reports/playwright-html/` (configured in `playwright.config.ts` — see **prompt 05**).
- Do **not** commit trace / HAR files, `storageState.json`, or screenshots containing credentials.

## 9. Independence and dependencies

- Specs must be **independent and repeatable**. No hidden ordering between specs.
- Use **fixtures** for all setup/teardown — auth context, seeded data, feature flags.
- For data created during a test (e.g. a created record), clean up in a fixture finalizer or API-side teardown. If cleanup isn't possible, document the persistence in the spec comment.

## 10. Secrets & credentials (mandatory)

- All login passwords, OAuth tokens, API keys used by the UI, and third-party keys come from `.env`. Full policy: **`.cursor/rules/secrets-and-env.rules.mdc`**.
- Read via a typed accessor in `automation/frontend/utils/env.ts`. **Never** `process.env.…` inline in specs or POMs.
- If a required variable is missing, mark the spec skipped with a clear reason naming the variable and the `.env` file. No hardcoded fallbacks.

## 11. Manual ↔ automated traceability

After **each** automated spec is implemented, placed, and green:

- Update `testcases/TC-<FEATURE>.md` for that TC-ID: set **Status = Automated** (preserve original wording for audit).
- Update `testcases/TRACEABILITY.md` row: **TC-ID ↔ FR-ID ↔ spec doc ↔ test plan ↔ automation file ↔ test title**.
- If parameterising one manual case into multiple variants, use Playwright's `test.describe.parallel` + `for...of` pattern with the same TC-ID and note the variants in the title.
- No duplicate automation for the same TC-ID.

## 12. Execution discipline

Generate **one TC-ID at a time**. Do not start the next until **all** of the following are true for the current one:

- Implementation complete (locators + POM + fixtures + spec).
- TC-ID present in the `test()` title; describe block lists FR-IDs.
- File placed under `automation/frontend/tests/<feature>.spec.ts`.
- `npx playwright test -g "TC-…"` passes **three** consecutive runs.
- `testcases/TC-<FEATURE>.md` and `testcases/TRACEABILITY.md` updated.
- `automation/frontend/.env.example` updated with any new variable; `utils/env.ts` exposes a typed accessor.

## 13. Reporting

After the batch completes, run the full suite (or scoped via `-g`) and confirm:

- `automation/reports/playwright-html/index.html` exists and contains all new TC-IDs.
- `automation/reports/EXECUTION_SUMMARY.md` shows correct totals; `DETAILED_REPORT.md` lists each new TC-ID with log/trace path + duration.
- For any failure, the report records **expected vs actual + evidence** (trace, screenshot, video, network log) per **`.cursor/rules/reporting.rules.mdc`**.

## 14. Hard don'ts (recap)

- **No** plain JavaScript specs (`.spec.js`).
- **No** `frontend-automation/` at the repo root.
- **No** actor-shaped folders (`guest/`, `user/`, `admin/`, `vip-user/`) — use fixtures + storage states.
- **No** raw CSS/XPath selectors or base URLs in specs or page objects.
- **No** `expect(...)` inside page objects.
- **No** `page.waitForTimeout(n)` for stability.
- **No** hardcoded credentials; all secrets via `.env` + typed env accessors.
- **No** committing `.env`, `storageState.json`, tokenised HAR/trace files, or screenshots containing credentials.

**Outcome:** A Playwright TypeScript suite under `automation/frontend/` with **journey-ordered**, **TC-ID-tagged**, **secret-safe**, **auto-wait-stable** specs that map **1:1** to manual cases in `testcases/TC-*.md` and surface in the standard `automation/reports/` artifacts.
