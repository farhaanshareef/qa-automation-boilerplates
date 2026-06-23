# Rules index

Normative files for the QA Automation Agent. Start with **Kit prerequisites** (`templates/` → **`documents/input/`**, then **`documents/output/`** + **`testcases/`** + **`automation/`** + skills). Primary contract: **`.cursor/rules/qa-automation-agent.mdc`**. For **full pipeline** (cases → automation → **execute** → reports), see **`../prompts/00-complete-qa-pipeline.md`**. Other prompts: **`../prompts/README.md`**.

## Core

| File | Purpose |
|------|---------|
| `test-strategy.rules` | Scope, risk, levels, integration emphasis |
| `test-case-design.rules` | Test case fields, modules, positive/negative/boundary/integration, automation translation |
| **`manual-qa-rules/README.md`** | Index for **manual test plan + manual TC** rules (`01`–`05` `.mdc`); used with test plans and `testcases/TC-*.md` |
| **`automation-architecture.rules`** | **Framework-agnostic:** layered **locators / data / actions**, **stability** (clear-before-input, condition waits, 3-pass, sequential stabilization, gated suites), **Type/Module/Feature** layout, **TC-ID** traceability |
| `automation.rules` | **Kit prerequisites** + test-case → automation workflow; **defers layering/stability/layout/traceability** to **`automation-architecture.rules.mdc`**; **start-from-scratch** intake; skills: **`qa-playwright-automation`**, **`qa-appium-automation`**, **`qa-api-automation`**, **`qa-test-plan-and-reporting`** (see **`qa-automation-agent.mdc`**) |

## Layer-specific

| File | Purpose |
|------|---------|
| `api-automation.rules.mdc` | REST/HTTP automation (authoritative — supersedes the deprecated `api-testing.rules.mdc`) |
| `api-automation-pr-review.rules.mdc` | **PR review** for API automation diffs under `automation/api/` — 12-dimension grading, deliverable under **`documents/output/PR Review/<PR-ID>_API_PR_REVIEW.md`**, paired with skill **`qa-api-automation-pr-review`** and prompt **`prompts/10-api-automation-pr-review.md`** |
| `frontend-automation.rules.mdc` | Web UI, Playwright TS |
| `frontend-automation-pr-review.rules.mdc` | **PR review** for frontend automation diffs under `automation/frontend/` (Playwright TS) — 14-dimension grading, deliverable under **`documents/output/PR Review/<PR-ID>_FRONTEND_PR_REVIEW.md`**, paired with skill **`qa-frontend-automation-pr-review`** and prompt **`prompts/11-frontend-automation-pr-review.md`** |
| `mobile-automation.rules.mdc` | Appium / native apps |
| `secrets-and-env.rules.mdc` | Credentials / `.env` policy (applies across all layers) |

## Operations

| File | Purpose |
|------|---------|
| `execution.rules` | Parallelism, logging, run orchestration, **`documents/output/Test Plan/`** project + feature test plans, **flush reports before each run**, Playwright + pytest HTML paths |
| **`reporting.rules`** | **Mandatory report content:** totals (pass/fail/skip), **expected vs actual** per failure, evidence, environment metadata, no suppressed failures |
| `bug-reporting.rules` | Defect documentation |
| `metrics.rules` | Coverage / quality metrics (if used) |

## Prompts (invocations)

| File | Purpose |
|------|---------|
| **`../prompts/README.md`** | **Pipeline prompts** — spec→cases, cases→automation, full pipeline |
| `TESTCASE_FROM_SPEC.prompt.md` | **Detailed-level** test cases from a spec (API contracts, UI steps/selectors, matrices, traceability) |
| `TESTCASE_TO_AUTOMATION.prompt.md` | Implement automation from test cases |

## Legacy / project-specific

Other `.rules` files in this folder may exist for historical reasons; prefer the table above for new work.
