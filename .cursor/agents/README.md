# Cursor Agents

This directory contains all Cursor agent definitions for the QA Automation Kit. Each agent is scoped to a specific **layer** (API, Frontend, Mobile) and **language/stack**.

> **⚡ Folder convention.** This kit is layered on a hybrid TestRail + CQM framework. All language stacks for the same layer write to a single canonical folder (`automation/backend/`, `automation/frontend/`, `automation/mobile/`). You pick the agent matching your language; you don't pick the folder. See `AGENTS.md` § "Hybrid framework adaptation".

## Active stack in this repo

| Layer | Folder | Stack today | Primary agent |
|---|---|---|---|
| Backend / API | `automation/backend/` | Vitest (JavaScript) | **`/api-automation-js`** |
| Frontend / Web | `automation/frontend/` | Playwright (JavaScript) | **`/frontend-automation-js`** |
| Mobile | `automation/mobile/` | WDIO + Appium (JavaScript) | **`/mobile-automation-js`** |
| Integration | `automation/integration/` | Node (TestRail + CQM publisher) | n/a — internal |

## All agents by layer

### API / Backend (`automation/backend/`)

| Agent | Language/Stack | When to use |
|---|---|---|
| **`api-automation-js`** | **JS / Vitest or Jest** | **Use this for the current repo.** |
| `api-automation-python` | Python / pytest / requests | When a team switches `backend/` to pytest. |
| `api-automation-ts` | TypeScript / Vitest / axios / Zod | When a team adopts TS in `backend/`. |
| `api-automation-java` | Java / TestNG / REST Assured | When a team adopts Java in `backend/`. |
| `api-automation-js-execution` | Run-only (JS) | Cleaner handoff for "just run JS tests". |
| `api-automation-js-failure-analysis` | Triage (JS) | Investigate Vitest/Jest failures. |
| `api-automation-execution` | Run-only (Python) | Pytest-equivalent run-only. |
| `api-automation-failure-analysis` | Triage (Python) | Pytest failure triage. |
| `api-pr-review` | PR review | Read-only review for API diffs. |

### Frontend / Web (`automation/frontend/`)

| Agent | Language/Stack | When to use |
|---|---|---|
| **`frontend-automation-js`** | **JS / Playwright** | **Use this for the current repo.** |
| `frontend-automation` | TS / Playwright (kit default) | When `frontend/` is migrated to TS. |
| `frontend-automation-ts` | TS / Playwright (dedicated) | Same — synonym. |
| `frontend-automation-python` | Python / pytest-playwright | Python team variant. |
| `frontend-automation-java` | Java / Selenium + TestNG | Java team variant. |
| `frontend-pr-review` | PR review | Read-only review for FE diffs. |

### Mobile (`automation/mobile/`)

| Agent | Language/Stack | When to use |
|---|---|---|
| **`mobile-automation-js`** | **JS / WebdriverIO + Appium** | **Use this for the current repo.** |
| `mobile-automation` | Python / Appium (kit default) | When `mobile/` is on pytest-appium. |
| `mobile-automation-ts` | TS / WebdriverIO | TS WDIO variant. |
| `mobile-automation-python` | Python / Appium | Same as kit default — dedicated name. |
| `mobile-automation-java` | Java / Appium + TestNG | Java team variant. |
| `mobile-automation-pr-review` | PR review | Read-only review for mobile diffs. |

### Cross-cutting

| Agent | What |
|---|---|
| **`qa-pipeline-orchestrator`** | End-to-end driver. **Delegates** to the layer agents above per `PROJECT_CONTEXT.md §2`. Reads `AGENTS.md` § "Hybrid framework adaptation" before delegating. |
| `test-plan-strategy` | Authors `documents/output/Test Plan/PROJECT_TEST_PLAN.md` + per-feature plan. |
| `project-test-plan` | Phase 0a project-wide plan only. |
| `manual-testcase-authoring` | Authors **per-framework `testcases.md`** (not `testcases/TC-*.md`). |
| `manual-testcase-coverage-review` | Five-lens coverage gate before automation. |
| `uat-document-plan` | UAT plan deliverable. |
