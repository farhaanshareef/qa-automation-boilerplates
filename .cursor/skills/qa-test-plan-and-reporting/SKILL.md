---
name: qa-test-plan-and-reporting
description: >-
  Creates project and feature test plans under documents/output/Test Plan/ from
  PROJECT_CONTEXT (first execution) and from PROJECT_CONTEXT + SPEC, plus
  manual test cases using rules/manual-qa-rules. Describes Playwright HTML,
  pytest-html, and orchestrator Markdown reports. Use for test plans, manual
  TC authoring, or execution reporting.
---

# Test plan + manual QA + reporting — this repository

## When to use

- User supplies **`documents/input/PROJECT_CONTEXT.md`** (and optionally **`documents/input/SPEC-<FEATURE>.md`**) and expects **structured QA work**.
- User asks for **test plan**, **manual cases**, **HTML report**, **dashboard**, or **reports folder** after test runs.

## Mandatory order

1. **Pre-flight** — Read **`documents/input/PROJECT_CONTEXT.md`** (if present) and the feature **`documents/input/SPEC-*.md`** per **`AGENTS.md`** / **`.cursor/rules/qa-automation-agent.mdc`**.
2. **Manual QA rules** — Read **`rules/manual-qa-rules/README.md`**. Always apply **`01-global-qa-rules.mdc`** and **`05-output-review-rules.mdc`**. Add **`02-backend`**, **`03-frontend`**, **`04-mobile`** when API, web, or mobile are explicitly in scope (**`documents/input/PROJECT_CONTEXT.md` §2** + spec modules). **`.cursor/rules/qa-manual-qa-rules-bridge.mdc`** summarizes this binding.
3. **Project test plan (first execution)** — If **`documents/output/Test Plan/PROJECT_TEST_PLAN.md`** is **missing** and **`documents/input/PROJECT_CONTEXT.md`** exists, create **`documents/output/Test Plan/PROJECT_TEST_PLAN.md`** from **`templates/PROJECT_TEST_PLAN_TEMPLATE.md`**. **Save under `documents/output/Test Plan/` only.**
4. **Feature test plan (context + spec)** — When a feature spec is in scope, create **`documents/output/Test Plan/TEST_PLAN_<FEATURE>.md`** using **`templates/TEST_PLAN_TEMPLATE.md`** (after step 3). Close with **gaps / questions** per **`05`**. **Save before** detailed **`testcases/TC-*.md`**.
5. **Manual cases** — Summary table then **`testcases/TC-<FEATURE>.md`** per **`rules/test-case-design.rules`** **and** **`rules/manual-qa-rules/`**.
6. **Automation and traceability** — per **`rules/automation.rules`** / **`rules/TESTCASE_TO_AUTOMATION.prompt.md`** when requested.

## Reporting after execution

- **Orchestrator:** From **`automation/`**, run **`python3 scripts/run_sequential_and_report.py`**.
- **Playwright HTML:** **`automation/reports/playwright-html/`** (open **`index.html`**).
- **API (pytest-html):** **`automation/reports/pytest-api-report.html`** when applicable.
- **Markdown / JSON:** **`EXECUTION_SUMMARY.md`**, **`DETAILED_REPORT.md`**, **`last_run.json`** under **`automation/reports/`**.
- **Normative detail:** **`rules/execution.rules`**, **`rules/reporting.rules`**.

## Do not

- Skip **`documents/output/Test Plan/PROJECT_TEST_PLAN.md`** when **`documents/input/PROJECT_CONTEXT.md`** exists and the project plan file is missing (unless the user explicitly defers **0a**).
- Skip the feature test plan when both context and spec are in play unless the user explicitly defers **0b**.
