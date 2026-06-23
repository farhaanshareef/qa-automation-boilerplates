# Test plan — FEATURE_NAME

**Version:** 0.1  
**Author / role:**  
**Date:**  
**Spec reference:** `documents/input/SPEC-<FEATURE>.md`  
**SDD reference:** {{SDD_PATH_OR_LINK}}  
**Context reference:** `documents/input/PROJECT_CONTEXT.md` (or `PROJECT_CONTEX.md`)  
**Folder:** `documents/output/Test Plan/` (kit convention)

---

## 1. Introduction & objectives

- **In scope:** (user stories, modules, environments)
- **Out of scope:** (explicit exclusions)
- **Quality objectives:** (release criteria, risk focus)

---

## 2. References

| Document | Path |
|----------|------|
| Specification | `documents/input/SPEC-<FEATURE>.md` |
| Solution Design Document (SDD) | {{SDD_PATH_OR_LINK}} |
| Project context | `documents/input/PROJECT_CONTEXT.md` or `documents/input/PROJECT_CONTEX.md` |
| Test strategy (if any) | `documents/input/TEST_STRATEGY.md` |
| Project test plan (baseline) | `documents/output/Test Plan/PROJECT_TEST_PLAN.md` — includes **governed environments**, **Lighthouse**, **performance (API under 3s, web ≤ 3s)**, **Red Hat / security reports**; keep feature plans consistent with that baseline |
| Manual QA rules (apply while writing this plan) | **.cursor/rules/manual-qa-rules/README.md`** — **`01-global`**, **`05-output-review`**, and layer **`02`/`03`/`04`** per in-scope platforms |

---

## 3. Scope & coverage approach

- **Functional areas** and **requirement IDs** to be covered
- **Test types:** functional, regression, API contract, UI, mobile, accessibility, performance (as applicable)
- **Techniques:** BVA, equivalence partitioning, negative paths, integration touchpoints

---

## 4. Entry / exit criteria

- **Entry:** build available, env configured, test data ready, blockers cleared
- **Exit:** P0/P1 cases executed; defects triaged; reporting artifacts produced

---

## 5. Environments & configuration

- **URLs / devices / API bases** (from PROJECT_CONTEXT)
- **Secrets handling** (no committed credentials)
- **Feature flags** or toggles affecting behavior
- **Governed usage:** QA **staging only**; developers **development**; clients **production** — per **`PROJECT_TEST_PLAN.md`** unless SDD overrides.

---

## 5A. Build acceptance criteria (feature alignment)

Feature delivery must respect the **project** gates in **`PROJECT_TEST_PLAN.md`** (or IAP-style plan): **Lighthouse** on each new build (performance score **at least 78%**); **API** response **under 3 seconds**; **web** load **at most 3 seconds**; **Red Hat** (or equivalent) security reports per release with **no known vulnerabilities** (or documented accepted CVEs). List feature-specific evidence hooks below (e.g. critical pages for Lighthouse, key API operations for timing).

{{FEATURE_BUILD_ACCEPTANCE_NOTES}}

---

## 6. Roles & responsibilities

| Role | Responsibility |
|------|----------------|
| QA Lead | Plan, traceability, sign-off |
| Dev | fixes, env support |
| PM | spec clarifications |

---

## 7. Schedule & milestones

- Milestones aligned with release or sprint dates (optional table)

---

## 8. Risks & mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Ambiguous spec | Wrong coverage | Clarification Needed log; PM review |
| Unstable env | Flaky runs | mocks / dedicated QA env |

---

## 9. Traceability (high level)

| Req / FR ID | Planned TC IDs | Automation layer (API / UI / Mobile) |
|-------------|------------------|--------------------------------------|
| FR-01 | TC-… | … |

---

## 10. Reporting

- After execution: **Playwright HTML** (`**automation/reports/playwright-html/**`), **pytest-html** (`**automation/reports/pytest-api-report.html`**), and orchestrator Markdown under **`automation/reports/`**; see **`.cursor/rules/execution.rules.mdc`**.

---

*Save as **`documents/output/Test Plan/TEST_PLAN_<FEATURE>.md`** (e.g. `documents/output/Test Plan/TEST_PLAN_CHECKOUT.md`) before detailed testcase authoring. Ensure **`documents/output/Test Plan/PROJECT_TEST_PLAN.md`** exists (Phase 0a from **`PROJECT_CONTEXT`**).*
