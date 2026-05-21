# Test Plan (project documents)

All **saved test plans** for this kit live under **`documents/output/Test Plan/`** (this folder).

| File | Purpose |
|------|---------|
| **`PROJECT_TEST_PLAN.md`** | **First-time / project-level** plan from **`documents/input/PROJECT_CONTEXT.md`** (or `PROJECT_CONTEX.md`) — created when missing (**`AGENTS.md`** Phase 0a). Use the **minimal** skeleton from **`templates/PROJECT_TEST_PLAN_TEMPLATE.md`**, or the **`project-test-plan`** Cursor agent with **`templates/PROJECT_TEST_PLAN_IAP_STYLE_TEMPLATE.md`** for an **enterprise / IAP-style** master plan (tools table, QA phases, roles, risks, CI/CD, Sonar, deliverables, success criteria). |
| **`TEST_PLAN_<FEATURE>.md`** | Per-feature plans when project context + **`documents/input/SPEC-<FEATURE>.md`** drive QA (**`AGENTS.md`** Phase 0b). |

Templates: **`templates/PROJECT_TEST_PLAN_TEMPLATE.md`** (minimal; SDD + SPEC sources, governed environments, Lighthouse / performance / Red Hat build gates), **`templates/PROJECT_TEST_PLAN_IAP_STYLE_TEMPLATE.md`** (IAP-style / full master plan with **§0** sources, **§10.1** environment rules, **§11** build acceptance), **`templates/TEST_PLAN_TEMPLATE.md`** (per-feature; references SDD + aligns with project build gates).
