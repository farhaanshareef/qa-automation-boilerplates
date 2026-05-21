# Test Cases

> **⚠️ Hybrid framework note.** In this repo the **live** test cases used by `npm run testrail:import` live under each sub-framework, not here:
>
> - **`automation/backend/testcases.md`** (Vitest)
> - **`automation/frontend/testcases.md`** (Playwright)
> - **`automation/mobile/testrail/testcases.md`** (WDIO + Appium)
>
> The files in this `testcases/` folder (`TC-REQRES_API.md`, `TC-WEB-ORANGEHRM.md`, `TRACEABILITY.md`) are **kit samples** — historical references showing the *previous* layout. Do not edit them and do not rely on them as source of truth. See `AGENTS.md` § "Hybrid framework adaptation" and `automation/prompts/sync-testcases.md` for the live workflow.

## Workflow: spec → cases → automation → execute → reports

**All-in-one:** use **`prompts/00-complete-qa-pipeline.md`** (manual cases, `TRACEABILITY.md`, code, **`npm run testrail:execute`**, `automation/reports/`).

Or stepwise:

1. **Generate detailed-level test cases** — `rules/test-case-design.rules`, **`rules/TESTCASE_FROM_SPEC.prompt.md`**
2. **Translate to automation** — `rules/automation.rules`, `rules/TESTCASE_TO_AUTOMATION.prompt.md`; update **`TRACEABILITY.md`**
3. **Execute sequentially** — `cd automation && python3 scripts/automation/integration/cli/execute.cjs (run via `npm run testrail:execute`)`
4. **Reports** — `automation/reports/`

## Rules and prompts

| Artifact | Path |
|----------|------|
| **Generation prompts (backend/FE/coverage)** | **`prompts/README.md`** |
| **Quick spec-kit + one-liners** | **`PROMPT.md`** (repo root) |
| Test design (fields, modules, types) | `rules/test-case-design.rules` |
| Test strategy | `rules/test-strategy.rules` |
| Spec → test cases prompt | `rules/TESTCASE_FROM_SPEC.prompt.md` |
| Test cases → automation prompt | `rules/TESTCASE_TO_AUTOMATION.prompt.md` |
| Automation standards | `rules/automation.rules` |

## Document conventions

Specs and project context live under **`documents/input/`** (e.g. **`SPEC-<FEATURE>.md`**, **`PROJECT_CONTEXT.md`**); test plans the kit generates live under **`documents/output/`** (see **`documents/README.md`**).

Each suite file (e.g. `TC-*.md`) should include per case: Test Case ID, title, **spec reference**, **module/layer**, **test type(s)**, preconditions, steps, expected results, test data. **Also follow** **`rules/manual-qa-rules/README.md`** (global + output-review rules always; backend/frontend/mobile layers when in scope) alongside **`rules/test-case-design.rules`**.

## This folder

- `TC-*.md` — detailed cases for the feature.
- `TRACEABILITY.md` — **Test Case ID →** automated test path / node (and manual-only notes).
