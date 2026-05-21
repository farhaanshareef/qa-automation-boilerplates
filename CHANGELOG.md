# Changelog

All notable changes to the **`qa-lead-kit`** Cursor plugin are documented here.
Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
Versioning: [SemVer](https://semver.org/) — `MAJOR.MINOR.PATCH`.

The marketplace listing pulls release notes from this file when a new version is reviewed; keep entries scannable.

## [Unreleased]

### Added
- **`qa-pipeline-orchestrator` subagent** under `.cursor/agents/qa-pipeline-orchestrator.md` — top-level driver for the kit's full QA lifecycle. Runs 8 fixed steps in order: (1) intake (`PROJECT_CONTEXT` + `SPEC` / user story / SDD; asks once and stops if missing), (2) hand off to `test-plan-strategy` for `documents/output/Test Plan/PROJECT_TEST_PLAN.md` + `TEST_PLAN_<FEATURE>.md`, (3) hand off to `manual-testcase-authoring` for `testcases/TC-<FEATURE>.md` + `TRACEABILITY.md`, (4) hand off to `api-automation-python` / `api-automation-js` (when using TS) / `frontend-automation` / `mobile-automation` per `PROJECT_CONTEXT.md §2` (parallel for `Mixed`), (5) execute via `npm run testrail:execute (see automation/integration/cli/execute.cjs)` with documented per-layer fallbacks, (6) consolidate reports per `qa-test-plan-and-reporting` + `reporting.rules.mdc` (totals + expected-vs-actual per failure + evidence), (7) **flip every TC's `Automation readiness` field from `ToBeAutomated: Yes` → `Automated` with path + last-run status** in `testcases/TC-<FEATURE>.md` and add a `Status` column to `testcases/TRACEABILITY.md`, (8) **rerun only the failed cases once** (pytest `--last-failed` for API + mobile, `playwright --last-failed` for frontend) and classify each as `passed` / `failed` / **`flaky`** (failed → passed on rerun) / `failed-unverified` (failed → skipped on rerun), then re-update Step 7 outputs and append a *Flaky check* section to `EXECUTION_SUMMARY.md`. Delegation-only — never authors plans / TCs / automation directly. Brings the kit's subagent count to **9**.
- **`test-plan-strategy` subagent** under `.cursor/agents/test-plan-strategy.md` — owns Phase 0 of the kit. Authors and maintains `documents/output/Test Plan/PROJECT_TEST_PLAN.md` (Phase 0a, from `PROJECT_CONTEXT.md`) and `documents/output/Test Plan/TEST_PLAN_<FEATURE>.md` (Phase 0b, from `PROJECT_CONTEXT.md` + `SPEC*.md` / solution-design document) using `templates/PROJECT_TEST_PLAN_TEMPLATE.md` and `templates/TEST_PLAN_TEMPLATE.md`. Enforces `manual-qa-rules/` (01 + 05 + 09 + layer rules per scope), `test-strategy.rules.mdc`, `test-case-design.rules.mdc`, and `secrets-and-env.rules.mdc` (env-variable names only — never real URLs / credentials in plans). Hands off detailed `testcases/TC-*.md` to `manual-testcase-authoring` and downstream automation to the matching `<layer>-automation` agent.
- **`manual-testcase-authoring` subagent** under `.cursor/agents/manual-testcase-authoring.md` — owns Phase B of the kit. Authors and maintains `testcases/TC-<FEATURE>.md` from a `documents/input/SPEC*.md` file, a user story / acceptance criteria, or a pasted solution-design document, adopting the planned TC IDs and coverage shape from `documents/output/Test Plan/TEST_PLAN_<FEATURE>.md` when present. Builds the requirement inventory + module decomposition + coverage matrix (Positive · Negative · Boundary · Integration × UI · API · DB · Security · Performance), then writes each case in the kit's standard schema with per-layer Request / Selectors / Data-assertion / Screen + accessibility-id subsections. Enforces `manual-qa-rules/` (01 + 05 + 09 + layer rules 02 / 03 / 04 / 06 / 07 / 08 per scope), `test-case-design.rules.mdc` (BVA, equivalence partitioning, decision tables, state-based flows), `qa-manual-qa-rules-bridge.mdc`, and `secrets-and-env.rules.mdc` (env-variable names + `.env.example` references — never real URLs / credentials in test data). Updates `testcases/TRACEABILITY.md` in the same change. Hands off the test plan to `test-plan-strategy` and downstream automation to the matching `<layer>-automation` agent.

### Changed
- **Cursor agent rename:** `api-automation` → **`api-automation-python`** (pytest, `automation/backend/`). TypeScript API work stays under **`api-automation-js`** (`automation/backend/`). Shared normative rules remain **`.cursor/rules/api-automation.rules.mdc`** for both stacks.

### Fixed
- (placeholder)

## [0.1.0] — Initial plugin release

### Added
- **6 subagents** under `.cursor/agents/`:
  - `api-automation-python` — full pytest API automation lifecycle (subagent was named `api-automation` in this release)
  - `api-pr-review` — read-only API PR review
  - `frontend-automation` — full Playwright UI automation lifecycle
  - `frontend-pr-review` — read-only Playwright PR review
  - `mobile-automation` — full Appium mobile automation lifecycle
  - `mobile-automation-pr-review` — read-only Appium PR review
- **9 skills** under `.cursor/skills/`:
  - `qa-playwright-automation`, `qa-api-automation`, `qa-appium-automation` — layer authoring how-tos
  - `qa-manual-testcase-authoring` — spec → detailed `testcases/TC-*.md`
  - `qa-test-plan-and-reporting` — `documents/output/Test Plan/` + run reports
  - `qa-frontend-automation-pr-review`, `qa-api-automation-pr-review` — PR review workflows
  - `qa-figma-user-story-review` — design / story review
  - `sonar-cloud-skill` — SonarCloud quality-gate enforcement
- **Always-on rules** under `.cursor/rules/` (qa-automation-agent, automation-architecture, secrets-and-env, frontend-automation, api-automation, mobile-automation, sonar-cloud, manual-qa-rules/, etc.)
- **13 prompt commands** under `prompts/` (`00-complete-qa-pipeline`, `01–08` lifecycle prompts, `09` figma review, `10` API PR review, `11` frontend PR review)
- `.cursor-plugin/plugin.json` manifest (component overrides point at the existing `.cursor/` and `prompts/` paths so the same repo can be both a working QA workspace and a publishable plugin)
- Top-level `README.md` install section (marketplace + sideload)
- Top-level `LICENSE` (proprietary placeholder pending OSS license decision)
