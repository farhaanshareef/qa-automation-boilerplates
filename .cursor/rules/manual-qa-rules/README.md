# Manual QA rules (`.cursor/rules/manual-qa-rules/`)

Use these **together** with **`.cursor/rules/test-case-design.rules.mdc`**, **`.cursor/rules/test-strategy.rules.mdc`**, and **`.cursor/rules/TESTCASE_FROM_SPEC.prompt.md`** whenever you create a **test plan** or **manual test cases** (`documents/output/Test Plan/PROJECT_TEST_PLAN.md`, `documents/output/Test Plan/TEST_PLAN_*.md`, `testcases/TC-*.md`).

| File | `alwaysApply` | When it applies |
|------|---------------|-----------------|
| **`01-global-qa-rules.mdc`** | yes | Every manual / test-plan intake — source bounds, traceability, scope, no hallucination |
| **`02-backend-qa-rules.mdc`** | no | API / backend modules explicitly in scope |
| **`03-frontend-qa-rules.mdc`** | no | Web / frontend modules explicitly in scope |
| **`04-mobile-qa-rules.mdc`** | no | Mobile (iOS/Android) explicitly in scope |
| **`05-output-review-rules.mdc`** | yes | Every deliverable — schema, steps, gaps section, self-review |
| **`06-database-qa-rules.mdc`** | no | Database / persistence explicitly in scope |
| **`07-security-qa-rules.mdc`** | no | Auth / PII / payments / documented security in scope |
| **`08-performance-qa-rules.mdc`** | no | SLA / NFR / latency / throughput / payload-size targets in scope |
| **`09-automation-readiness-rules.mdc`** | yes | Every TC that will later feed automation — enough detail for Playwright / pytest / Appium |

**Skill pairing:** **`.cursor/skills/qa-manual-testcase-authoring/SKILL.md`** is the authoring skill for writing **detailed manual test cases from a spec or user story** under **`testcases/TC-<FEATURE>.md`**. Use **`.cursor/skills/qa-test-plan-and-reporting/SKILL.md`** for test plans under **`documents/output/Test Plan/`**.

**Coverage expectation (per feature / module in scope):** generate cases across the **functional dimensions** (Positive, Negative, Boundary, Integration) **and** the **technical dimensions** the spec implies — UI (`03`), API (`02`), DB (`06`), Security (`07`), Performance (`08`). Mobile (`04`) when mobile is in scope. `09` is always applied so every case is automation-ready.

**Workflow (kit):** **`.cursor/rules/qa-automation-agent.mdc`** — *Kit prerequisites* (`templates/` → **`documents/input/`**) then Phase 0 — **`documents/output/Test Plan/PROJECT_TEST_PLAN.md`** (first execution when **`PROJECT_CONTEX.md`** or **`PROJECT_CONTEXT.md`** exists) then **`documents/output/Test Plan/TEST_PLAN_<FEATURE>.md`** when **`documents/input/SPEC*.md`** exists → Phase B (manual cases) requires this folder. The **active project context file** §2 (`Web` / `Mobile` / `API` / `Mixed`) decides which **layer** files (`02`–`04`) to apply in addition to **`01`**, **`05`**, and **`09`**; **`06`**, **`07`**, **`08`** layer in based on the modules / NFRs the spec actually covers.

Cursor loads `.mdc` rule files from **`.cursor/rules/`** by default; these files live under **`.cursor/rules/manual-qa-rules/`** — the agent must **read and follow** them from here (see **`.cursor/rules/qa-automation-agent.mdc`** and **`.cursor/rules/qa-automation-agent.mdc`**).
