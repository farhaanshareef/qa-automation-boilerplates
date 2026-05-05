# QA documents

Use two top-level folders under `**documents/**`:


| Folder        | Role                                                                                                                                                                                                                                                                                                         |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `**input/**`  | Everything the **team or PM supplies**: project context and specs **created from `templates/`** (see **Kit prerequisites** in `**AGENTS.md`**), plus strategy, risk, data requirements, execution notes, prerequisites. The agent **reads** here first.                                                      |
| `**output/`** | Everything the **QA Kit generates or updates** during a cycle: **test plans / strategy** under `**output/Test Plan/`**, **UAT plans** under `**output/UAT/`**, optional clarification logs, legacy consolidated `**TEST_PLAN.md**`, and any future agent-authored docs you add to this folder by convention. |


Kit-only files may stay at `**documents/**` root (e.g. this `**README.md**`, `**QA_AUTOMATION_FRAMEWORK_ROADMAP.docx**`, `**export_roadmap_docx.py**`).

## `input/` — typical files


| File                                                  | Typical contents                                                                                                                                                                  |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `**PROJECT_CONTEXT.md**` (or `**PROJECT_CONTEX.md**`) | From `**templates/PROJECT_CONTEXT_TEMPLATE.md**` — stack, envs, glossary, **§2** automation surface (`Web` / `Mobile` / `API` / `Mixed`).                                         |
| `**SPEC*.md`** (e.g. `**SPEC-<FEATURE>.md**`)         | From `**templates/SPEC_TEMPLATE.md**` (optional: align with `**templates/PM_SPECIFICATION_TEMPLATE.md**`) — feature requirements, AC, flows. Filename **must start with `SPEC`**. |
| `**TEST_STRATEGY.md**`                                | Scope, objectives, risk-based priorities                                                                                                                                          |
| `**RISK_ASSESSMENT.md**`                              | Risks and mitigations                                                                                                                                                             |
| `**TEST_DATA_REQUIREMENTS.md**`                       | Seeds, PII policy, fixtures                                                                                                                                                       |
| `**TEST_EXECUTION.md**`                               | How to run suites, CI, reporting                                                                                                                                                  |
| `**PREREQUISITES-<module>-<feature>.md**`             | Optional recorded prerequisites before automation                                                                                                                                 |


## `output/` — typical files


| Path                                   | Typical contents                                                                                                                     |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `**Test Plan/README.md**`              | Explains `**documents/output/Test Plan/**` — project + feature test plans.                                                           |
| `**Test Plan/PROJECT_TEST_PLAN.md**`   | First execution, from `**PROJECT_CONTEXT**` only — `**templates/PROJECT_TEST_PLAN_TEMPLATE.md**`.                                    |
| `**Test Plan/TEST_PLAN_<FEATURE>.md**` | Per-feature plans — `**templates/TEST_PLAN_TEMPLATE.md**`; apply `**rules/manual-qa-rules/**` (`**01**`, `**05**`, layers by scope). |
| `**UAT/README.md**`                    | Explains `**documents/output/UAT/**` — client UAT plans (`UAT_PLAN_<SLUG>.md`).                                                      |
| `**UAT/UAT_PLAN_<SLUG>.md**`           | User acceptance plan — `**templates/UAT_PLAN_TEMPLATE.md**`; Cursor agent `**uat-document-plan**`.                                   |
| `**API Failure Analysis/**`            | Optional structured write-ups from `**api-automation-failure-analysis**` (see folder `**README.md**`).                               |
| `**TEST_PLAN.md**`                     | Optional legacy single file at repo root of `**output/**`; new work prefers `**Test Plan/**`.                                        |
| `**CLARIFICATION_NEEDED.md**`          | Optional dedicated file for large intakes (see `**AGENTS.md**` Phase A).                                                             |


Copy from your process templates or generate with the agent from the specification.