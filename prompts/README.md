# Prompt library

Project rules: **`AGENTS.md`** (**Kit prerequisites:** **`templates/PROJECT_CONTEXT_TEMPLATE.md`** + **`templates/SPEC_TEMPLATE.md`** → **`documents/input/`**, then **`documents/output/`** + **`testcases/`** + **`automation/`** + **`.cursor/skills/`**), **`.cursor/rules/manual-qa-rules/README.md`** (manual test plan + TC), **`.cursor/rules/test-case-design.rules.mdc`**, **`.cursor/rules/automation.rules.mdc`**, **`.cursor/rules/reporting.rules.mdc`** (run summaries and failure narratives), **`.cursor/rules/secrets-and-env.rules.mdc`** (`.env` policy — always-on).

> **Canonical rule paths:** Normative rules live under **`.cursor/rules/*.rules.mdc`**. Any `rules/<name>.rules` citation in this kit is shorthand for **`.cursor/rules/<name>.rules.mdc`**.

## Start here — full lifecycle

| # | File | Use when |
|---|------|----------|
| **00** | **`00-complete-qa-pipeline.md`** | **One prompt:** manual cases → `TRACEABILITY` → automation code → **execute sequentially** → **`automation/reports/`** |

## Focused prompts

| # | File | Use when |
|---|------|----------|
| 01 | `01-backend-manual-case-generation.md` | Backend QA from code (controllers, DTOs, actors, security) |
| 02 | `02-backend-automation-framework.md` | Scaffold/extend the **pytest** API suite at **`automation/backend/`** (settings, clients, payloads, helpers, tests, secrets) |
| 03 | `03-backend-automation-code-generation.md` | Convert manual API cases (`testcases/TC-*.md`) → **pytest** tests under `automation/backend/tests/`, one TC-ID at a time |
| 04 | `04-frontend-manual-tests-generation.md` | User story + FE codebase → manual cases |
| 05 | `05-frontend-automation-framework.md` | Scaffold/extend the **Playwright TypeScript** UI suite at **`automation/frontend/`** (config, locators, POM, fixtures, secrets) |
| 06 | `06-frontend-automation-code-generation.md` | Convert manual UI cases (`testcases/TC-*.md`) → **Playwright TypeScript** specs under `automation/frontend/tests/`, one TC-ID at a time |
| 07 | `07-coverage-analysis.md` | Five-lens coverage review |
| **08** | **`08-kit-scratch-vs-execute-prompts.md`** | **Two copy-paste prompts:** full kit **from scratch** vs **execute-only** (orchestrator / Playwright) |
| 09 | `09-figma-user-story-design-review.md` | Review a user story + Figma design and produce a structured gap analysis under **`documents/output/Design Review/`** (uses skill **`qa-figma-user-story-review`** + rule **`figma-user-story-review.rules`**) |
| **10** | **`10-api-automation-pr-review.md`** | **Review an API automation PR** under `automation/backend/` — 12-dimension grading, Coverage Map, Traceability check, Approval Recommendation; deliverable under **`documents/output/PR Review/<PR-ID>_API_PR_REVIEW.md`** (uses skill **`qa-api-automation-pr-review`** + rule **`api-automation-pr-review.rules`**) |
| **11** | **`11-frontend-automation-pr-review.md`** | **Review a frontend automation PR** under `automation/frontend/` (Playwright TS) — 14-dimension grading (Locator Strategy / POM / Wait Handling / Assertions / Reusability / Hardcoded Data / Stability / Framework Standards / Naming / Duplication / Coverage / Reporting & Logging / Cleanup / Performance), Coverage Map, Traceability check, Approval Recommendation; deliverable under **`documents/output/PR Review/<PR-ID>_FRONTEND_PR_REVIEW.md`** (uses skill **`qa-frontend-automation-pr-review`** + rule **`frontend-automation-pr-review.rules`**) |

## Spec-driven (this repo’s `automation/` stack)

- **`.cursor/rules/TESTCASE_FROM_SPEC.prompt.md`** — detailed cases from a written spec  
- **`.cursor/rules/TESTCASE_TO_AUTOMATION.prompt.md`** — cases → pytest / Playwright under `automation/`  

## Quick links

- **`PROMPT.md`** (repo root) — index + one-liners  
- **Execution script:** `npm run testrail:execute (see automation/integration/cli/execute.cjs)` (referenced by prompt **00**)
