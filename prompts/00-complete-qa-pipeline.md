# Complete QA pipeline — manual cases → automation → execute → reports

**Use this as one readymade prompt** when you want the agent to **do the full lifecycle**: create manual test cases, map them, generate automation, **run tests sequentially**, and **generate reports** — not stop after code generation.

---

## Kit prerequisites (before running this prompt)

1. **`templates/PROJECT_CONTEXT_TEMPLATE.md`** → **`documents/input/PROJECT_CONTEXT.md`** (or **`PROJECT_CONTEX.md`**) — set **§2** to **`Web`**, **`Mobile`**, **`API`**, or **`Mixed`**.
2. **`templates/SPEC_TEMPLATE.md`** → **`documents/input/SPEC-<FEATURE>.md`** (filename **starts with `SPEC`**).

Then the agent: reads **`documents/input/`**; writes **test plans** to **`documents/output/`** (especially **`documents/output/Test Plan/`**) with **.cursor/rules/manual-qa-rules/`**; writes **manual cases** to **`testcases/`**; implements **`automation/`** using **`.cursor/skills/qa-playwright-automation`** (Web), **`qa-appium-automation`** (Mobile), **`qa-api-automation`** (API) per **§2**; **executes** via **`.cursor/rules/execution.rules.mdc`**; finishes **reports** with **`qa-test-plan-and-reporting`** + **`.cursor/rules/reporting.rules.mdc`**. Full contract: **`.cursor/rules/qa-automation-agent.mdc`**.

---

## Objective

Deliver a **complete, verifiable QA cycle** for the given specification or feature:

1. **Create** detailed manual test cases (and supporting QA documents where applicable).
2. **Map** every test case ID to automation targets (`TRACEABILITY.md`).
3. **Generate** automation code (Arrange–Act–Assert, TC-ID tags, POM for UI, clients for API).
4. **Execute** all automated tests **sequentially** (or using the project’s orchestrator).
5. **Produce** execution reports with pass/fail/skip, timings, and log paths.

---

## Rules and references (must follow)

| Area | File |
|------|------|
| Agent behavior + kit onboarding | `.cursor/rules/qa-automation-agent.mdc` ( **Kit prerequisites** ) |
| **Test reporting** (counts, expected vs actual on failure) | **`.cursor/rules/reporting.rules.mdc`** |
| **Manual QA (test plan + manual TC)** | **.cursor/rules/manual-qa-rules/README.md`**, **`01`–`05` `.mdc`**, **`.cursor/rules/qa-manual-qa-rules-bridge.mdc`** |
| Test case design | `.cursor/rules/test-case-design.rules.mdc` |
| Test strategy | `.cursor/rules/test-strategy.rules.mdc` |
| Automation standards | `.cursor/rules/automation.rules.mdc` |
| API / UI / Mobile | `.cursor/rules/api-automation.rules.mdc`, `.cursor/rules/frontend-automation.rules.mdc`, `.cursor/rules/mobile-automation.rules.mdc` |
| Detailed cases from spec | `.cursor/rules/TESTCASE_FROM_SPEC.prompt.md` |
| Cases → code | `.cursor/rules/TESTCASE_TO_AUTOMATION.prompt.md` |

---

## Inputs (you provide in chat)

1. **Specification** and/or **repository path** to analyze (backend, frontend, or both). Prefer saving specs as **`documents/input/SPEC-<FEATURE>.md`** so the agent can read them with the rest of the repo.
2. **Stack** for this repo if different from defaults (this kit uses **`automation/api`** pytest + **`automation/frontend`** Playwright; adjust if you use `prompts/01–06` for JS elsewhere).
3. **Project context** — if you maintain **`documents/input/PROJECT_CONTEXT.md`** (from `templates/PROJECT_CONTEXT_TEMPLATE.md`), tell the agent to read it **first** (or @-reference it); it reduces repeated environment and glossary questions.

**Start from scratch:** When the user asks to **start from scratch**, follow **`.cursor/rules/qa-automation-agent.mdc`**: read **`documents/input/PROJECT_CONTEX.md`** first when present, else **`documents/input/PROJECT_CONTEXT.md`**; then **`documents/input/SPEC*.md`** (every file whose name starts with `SPEC`). See **`.cursor/rules/qa-automation-agent.mdc`** and **`.cursor/rules/automation.rules.mdc`**. User @-mentions or pasted content outside that folder override for that request.

---

## Phase 0 — Test plan (when `PROJECT_CONTEXT` + spec)

**When** the intake includes **`documents/input/PROJECT_CONTEXT.md`** and **`documents/input/SPEC-<FEATURE>.md`** (or paths the user @-references for both):

**Deliver:**

- **`documents/output/Test Plan/PROJECT_TEST_PLAN.md`** — if missing, create from **`templates/PROJECT_TEST_PLAN_TEMPLATE.md`** using **`documents/input/PROJECT_CONTEXT.md`** only (**first execution** / project baseline).
- **`documents/output/Test Plan/TEST_PLAN_<FEATURE>.md`** — filled from **`templates/TEST_PLAN_TEMPLATE.md`**: scope, objectives, environments, risks, entry/exit, high-level Req → planned TC-ID table. Apply **.cursor/rules/manual-qa-rules/01-global-qa-rules.mdc`** and **`05-output-review-rules.mdc`** (and layer **`02`/`03`/`04`** per scope). **Save before** detailed testcase authoring in Phase 1 (after project plan exists).

If the user supplies only a spec with no project context file, note that the test plan is optional or derive env assumptions from chat and still save a test plan if they want one document; **still** apply **`01`** + **`05`** to whatever is written.

---

## Phase 1 — Create manual test cases & documents

**Rules:** Full **.cursor/rules/manual-qa-rules/`** binding (**`README.md`**, **`01`**, **`05`**, plus **`02`/`03`/`04`** by `PROJECT_CONTEXT` §2 and spec modules) **and** **`.cursor/rules/test-case-design.rules.mdc`**.

**Deliver:**

- `testcases/TC-<FEATURE>.md` with:
  - Requirement traceability matrix (Req → TC IDs)
  - **Positive, negative, boundary, integration** per applicable module
  - For **API**: Method, path, headers, query/body, expected status, body shape, errors
  - For **UI**: `data-testid` or roles, numbered steps, expected visible state, console/network where relevant
  - **Spec gaps** section (no invented behavior)
- As needed: `documents/input/TEST_STRATEGY.md`, `documents/input/RISK_ASSESSMENT.md`, `documents/input/TEST_DATA_REQUIREMENTS.md`, `documents/input/TEST_EXECUTION.md`; optional legacy single file `documents/output/TEST_PLAN.md`

**Do not** output only high-level bullets — cases must be **execution-ready** per `test-case-design.rules`.

---

## Phase 2 — Map tests (traceability)

**Deliver:**

- `testcases/TRACEABILITY.md`: table **Test Case ID →** file path and test function/spec name (or **Backlog** + reason).

Every automated test must trace to **at least one** TC-ID; every TC-ID planned for automation must appear in the table.

---

## Phase 3 — Generate automation

**Deliver:**

- Implement or update tests under the project’s automation folders (e.g. `automation/api/tests/`, `automation/frontend/tests/`, `automation/mobile/tests/`).
- **Arrange → Act → Assert**; **no sleep-based flakiness**; **POM** for UI.
- **Tag** each automated test with its **TC-ID** (docstring, test title, or annotation).
- Update **`TRACEABILITY.md`** if paths or names change.

**Dependencies:** ensure `automation/api/requirements.txt`, `automation/frontend/package.json`, etc. are consistent so tests can run.

---

## Phase 4 — Execute tests (mandatory — do not skip)

**You must run the tests in the real environment** (sandbox with network if installs are needed):

1. Install dependencies if missing:
   - API: `cd automation/api && python3 -m pip install -r requirements.txt`
   - Frontend: `cd automation/frontend && npm install && npx playwright install chromium` (or browsers required by config)
   - Mobile: `cd automation/mobile && python3 -m pip install -r requirements.txt` when applicable

2. **Sequential orchestrated run** (preferred for this repository):

   ```bash
   cd automation && python3 scripts/run_sequential_and_report.py
   ```

   This script:
   - Runs **API tests one test node at a time** (sequential per case),
   - Runs **Playwright** with `--workers=1`,
   - Runs **mobile** pytest,
   - Writes logs under `automation/api/logs/`, `automation/frontend/logs/`, `automation/mobile/logs/`.

3. If the orchestrator cannot run (e.g. Playwright browsers missing), run **explicit fallbacks in order** and still capture output:
   - `cd automation/api && python3 -m pytest tests/ -v`
   - `cd automation/frontend && npx playwright test --workers=1`
   - `cd automation/mobile && python3 -m pytest tests/ -v`

**Report failures** with command output; do not claim success without execution evidence.

---

## Phase 5 — Generate reports

**Deliver:**

- After `run_sequential_and_report.py`, ensure these exist under **`automation/reports/`**:
  - `EXECUTION_SUMMARY.md` — totals passed/failed/skipped
  - `DETAILED_REPORT.md` — per-row status, duration, log path
  - `COVERAGE_REPORT.md` — covered vs backlog scenarios
  - `last_run.json` — machine-readable summary
  - **`playwright-html/index.html`** — when the Playwright suite ran with the configured HTML reporter (primary UI HTML report)
  - **`pytest-api-report.html`** — when API tests ran via the orchestrator (`pytest-html`, self-contained)

If the script was not used, **still write** a short `EXECUTION_SUMMARY.md` manually from pytest/playwright exit codes and timestamps; open **`playwright-html/index.html`** (or **`pytest-api-report.html`**) after manual runs for HTML detail.

---

## Completion checklist (agent must verify)

- [ ] **`documents/output/Test Plan/PROJECT_TEST_PLAN.md`** exists when **`documents/input/PROJECT_CONTEXT.md`** exists (first execution); feature **`documents/output/Test Plan/TEST_PLAN_<FEATURE>.md`** when context + spec — both follow **.cursor/rules/manual-qa-rules/`** (**`01`**, **`05`**, layers as applicable)
- [ ] Manual cases + traceability matrix exist
- [ ] `TRACEABILITY.md` complete
- [ ] Automation code present and TC-ID tagged
- [ ] **Tests were executed** (commands run; not only suggested)
- [ ] **Sequential** policy respected (orchestrator or `--workers=1` / per-node pytest)
- [ ] **Reports** generated under `automation/reports/` (or equivalent summary if partial failure)
- [ ] Any **written run summary** for humans/tickets follows **`.cursor/rules/reporting.rules.mdc`** (totals; failures with **expected vs actual** + evidence)

---

## Copy-paste — full instruction block

```
You are the Senior QA Automation Lead. Execute the COMPLETE pipeline end-to-end. Follow .cursor/rules/qa-automation-agent.mdc, .cursor/rules/manual-qa-rules/README.md, .cursor/rules/test-case-design.rules.mdc, .cursor/rules/automation.rules.mdc, .cursor/rules/reporting.rules.mdc, .cursor/rules/TESTCASE_FROM_SPEC.prompt.md, and .cursor/rules/TESTCASE_TO_AUTOMATION.prompt.md.

INPUT:
---
<paste specification, user story, and/or repo paths here>
---

Do ALL of the following in order — do not stop after writing files:

0) If documents/input/PROJECT_CONTEXT.md exists and documents/output/Test Plan/PROJECT_TEST_PLAN.md is missing: create documents/output/Test Plan/PROJECT_TEST_PLAN.md from templates/PROJECT_TEST_PLAN_TEMPLATE.md FIRST. If documents/input/PROJECT_CONTEXT.md and documents/input/SPEC-<FEATURE>.md are both in scope: create and save documents/output/Test Plan/TEST_PLAN_<FEATURE>.md from templates/TEST_PLAN_TEMPLATE.md, applying rules/manual-qa-rules (01, 05, and 02/03/04 by scope).

1) Generate detailed manual test cases in testcases/TC-<FEATURE>.md per rules/manual-qa-rules + test-case-design.rules (Req matrix, API/UI detail, positive/negative/boundary/integration, spec gaps, mandatory gaps/questions section). Add or refresh **`documents/input/`** (e.g. TEST_STRATEGY, RISK, TEST_DATA, TEST_EXECUTION) and **`documents/output/`** as needed.

2) Create or update testcases/TRACEABILITY.md mapping every TC-ID to an automated target or Backlog.

3) Implement or update automation under automation/ (api, frontend, mobile). Tag each test with its TC-ID. Mirror expected results in assertions.

4) EXECUTE tests: install deps if needed, then run:
   cd automation && python3 scripts/run_sequential_and_report.py
   If that fails, run pytest and playwright manually in sequence and capture output.

5) Ensure automation/reports/ contains EXECUTION_SUMMARY.md, DETAILED_REPORT.md, COVERAGE_REPORT.md, last_run.json, and layered HTML (playwright-html/, pytest-api-report.html) when those suites ran; otherwise document results in EXECUTION_SUMMARY.md from actual command output.

Reply with: summary of files changed, exact commands run, exit codes, and where reports live.
```

---

## One-liner

`Run the full QA pipeline per prompts/00-complete-qa-pipeline.md: manual cases, TRACEABILITY, automation, execute via automation/scripts/run_sequential_and_report.py, and reports in automation/reports/.`
