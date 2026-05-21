# UAT Plan — {{PRODUCT_OR_PROJECT_NAME}}

**Subtitle / surfaces:** {{PORTALS_OR_MODULES_SUMMARY}}  
**Document version:** {{DOC_VERSION}}  
**Date:** {{DOC_DATE}}  
**Client / sponsor:** {{CLIENT_NAME}}  
**Prepared by:** {{PREPARED_BY}}

> **Sources:** Populate from **`documents/input/PROJECT_CONTEX.md`** or **`PROJECT_CONTEXT.md`**, **BRD**, **SDD**, **`documents/input/SPEC*.md`**, and approved designs. **Do not** paste real URLs, passwords, payment card numbers, or API keys — use **environment variable names** and *Link TBD* per **`secrets-and-env.rules.mdc`**.

---

## Document control

| Subject | Details |
|---------|---------|
| Document title | UAT Plan — {{PRODUCT_OR_PROJECT_NAME}} |
| Version | {{DOC_VERSION}} |
| Created date | {{DOC_DATE}} |
| UAT start date | {{UAT_START_DATE}} |
| UAT end date | {{UAT_END_DATE}} |
| Prepared by | {{PREPARED_BY}} |
| Client / sponsor | {{CLIENT_NAME}} |

---

## Table of contents

1. [Purpose](#1-purpose)  
2. [Scope](#2-scope)  
3. [UAT approach](#3-uat-approach)  
4. [Module-wise execution plan](#4-module-wise-execution-plan)  
5. [Entry criteria](#5-entry-criteria)  
6. [Exit criteria](#6-exit-criteria)  
7. [Roles & responsibilities](#7-roles--responsibilities)  
8. [Environment & access](#8-environment--access)  
9. [Defect management](#9-defect-management)  
10. [Risks & mitigations](#10-risks--mitigations)  
11. [Daily reporting](#11-daily-reporting)  
12. [UAT sign-off criteria](#12-uat-sign-off-criteria)  
13. [Assumptions](#13-assumptions)  
14. [QA / UAT artifacts](#14-qa--uat-artifacts)  
15. [Document acceptance](#15-document-acceptance)

---

## 1. Purpose

{{UAT_PURPOSE_PARAGRAPH}}

*Reference: BRD {{BRD_ID_VERSION}}, SDD, SPEC, and any client charter.*

---

## 2. Scope

### 2.1 In scope

| Portal / surface | Modules / capabilities |
|------------------|-------------------------|
| {{SURFACE_1_NAME}} | {{SURFACE_1_MODULES}} |
| {{SURFACE_2_NAME}} | {{SURFACE_2_MODULES}} |

### 2.2 Out of scope

{{OUT_OF_SCOPE_BULLETS}}

---

## 3. UAT approach

### 3.1 Methodology

| Aspect | Approach |
|--------|----------|
| Execution model | {{EXECUTION_MODEL}} (e.g. manual exploratory + scripted scenario-based testing by client SMEs) |
| Test basis | {{TEST_BASIS}} (e.g. BRD, SDD, SPEC, approved designs, API documentation) |
| Environments | {{UAT_ENV_DESCRIPTION}} — reference vars: `E2E_BASE_URL`, `WEB_ADMIN_BASE_URL`, `API_BASE_URL` (no literals in committed docs) |
| Devices / browsers | {{DEVICES_BROWSERS}} |
| Test data | {{TEST_DATA_SUMMARY}} |
| Defect tracking | {{DEFECT_TOOL}} |
| Communication | {{COMMUNICATION_PLAN}} |

### 3.2 UAT phases

| Phase | Duration | Activities |
|-------|----------|------------|
| Phase 1 — Kickoff & setup | {{P1_DURATION}} | {{P1_ACTIVITIES}} |
| Phase 2 — Module testing | {{P2_DURATION}} | {{P2_ACTIVITIES}} |
| Phase 3 — End-to-end flows | {{P3_DURATION}} | {{P3_ACTIVITIES}} |
| Phase 4 — Bug verification & regression | {{P4_DURATION}} | {{P4_ACTIVITIES}} |
| Phase 5 — Sign-off | {{P5_DURATION}} | {{P5_ACTIVITIES}} |

---

## 4. Module-wise execution plan

**Total UAT duration:** {{TOTAL_UAT_DURATION}}

| # | Module | Portal / surface | Date | Key scenarios |
|---|--------|------------------|------|----------------|
| 1 | UAT kickoff & environment setup | {{PORTAL}} | {{DATE}} | {{SCENARIOS}} |
| {{ROW_TEMPLATE}} | | | | |

*Expand rows from **`testcases/TC-*.md`** or dedicated UAT scenario pack — keep steps in the testcase file; this table is the **schedule and ownership** view.*

---

## 5. Entry criteria

All of the following must be met before UAT begins:

| # | Criterion | Owner |
|---|-----------|-------|
| 1 | {{ENTRY_CRITERION_1}} | {{OWNER_1}} |
| 2 | {{ENTRY_CRITERION_2}} | {{OWNER_2}} |

---

## 6. Exit criteria

UAT is considered complete when:

| # | Criterion | Threshold |
|---|-----------|-----------|
| 1 | {{EXIT_CRITERION_1}} | {{THRESHOLD_1}} |
| 2 | {{EXIT_CRITERION_2}} | {{THRESHOLD_2}} |

---

## 7. Roles & responsibilities

| Role | Responsibility | Team / party |
|------|----------------|--------------|
| UAT lead | {{UAT_LEAD_RESP}} | {{UAT_LEAD_TEAM}} |
| Business SMEs (client) | Execute scenarios, report defects, validate fixes | {{CLIENT_SME_TEAM}} |
| QA / vendor QA | Prepare UAT pack, schedule, triage, daily reports | {{QA_TEAM}} |
| Dev support | Fixes, deployments, environment | {{DEV_TEAM}} |
| DevOps | Access, stability, pipeline | {{DEVOPS_TEAM}} |
| Product / business owner | Priorities, workarounds, scope clarifications | {{PO_TEAM}} |

---

## 8. Environment & access

| Item | Details (no secrets — use env var names) |
|------|------------------------------------------|
| Frontend / customer URL | Set in `.env` as `E2E_BASE_URL` (or project variable per `PROJECT_CONTEXT`) |
| Admin / backoffice URL | Set as `WEB_ADMIN_BASE_URL` or equivalent |
| APIs | `API_BASE_URL` |
| Browsers | {{BROWSER_LIST}} |
| Devices | {{DEVICE_LIST}} |
| Payment / third parties | {{PAYMENT_SANDBOX_REF}} — credentials only in `.env` |
| Test accounts | Provisioned via {{ACCOUNT_OWNER}}; document **roles**, not passwords |

---

## 9. Defect management

### 9.1 Severity classification

| Severity | Definition | Example |
|----------|------------|---------|
| P0 — Blocker | {{P0_DEF}} | {{P0_EXAMPLE}} |
| P1 — Critical / high | {{P1_DEF}} | {{P1_EXAMPLE}} |
| P2 — Medium | {{P2_DEF}} | {{P2_EXAMPLE}} |
| P3 — Low | {{P3_DEF}} | {{P3_EXAMPLE}} |

### 9.2 SLA for fixes during UAT

| Severity | Target fix time | Re-deploy / release |
|----------|-----------------|----------------------|
| P0 | {{P0_SLA}} | {{P0_DEPLOY}} |
| P1 | {{P1_SLA}} | {{P1_DEPLOY}} |
| P2 | {{P2_SLA}} | {{P2_DEPLOY}} |
| P3 | {{P3_SLA}} | {{P3_DEPLOY}} |

---

## 10. Risks & mitigations

| # | Risk | Impact | Likelihood | Mitigation |
|---|------|--------|------------|------------|
| 1 | {{RISK_1}} | | | |
| 2 | {{RISK_2}} | | | |

---

## 11. Daily reporting

| Report | Frequency | Contents |
|--------|-----------|----------|
| Daily UAT status | {{STATUS_CADENCE}} | Modules tested, pass/fail counts, new defects, blockers |
| Defect summary | {{DEFECT_CADENCE}} | Open by severity, fixes deployed, ready for retest |
| Final UAT report | End of UAT | Overall pass rate, defect summary, E2E results, go/no-go |

---

## 12. UAT sign-off criteria

Upon successful completion of [Exit criteria](#6-exit-criteria), the client signs the **UAT Acceptance Document** confirming:

1. {{SIGNOFF_BULLET_1}}  
2. {{SIGNOFF_BULLET_2}}  
3. {{SIGNOFF_BULLET_3}}  

---

## 13. Assumptions

{{ASSUMPTIONS_BULLETS}}

---

## 14. QA / UAT artifacts

| # | Artifact | Description | Owner | Link / location |
|---|----------|-------------|-------|-----------------|
| 1 | BRD | {{BRD_DESC}} | {{OWNER}} | Link TBD |
| 2 | TDD | {{TDD_DESC}} | | Link TBD |
| 3 | SDD | {{SDD_DESC}} | | Link TBD |
| 4 | UAT test cases — {{SURFACE_A}} | Detailed UAT scenarios | | `testcases/` or TCM link TBD |
| 5 | UAT test cases — {{SURFACE_B}} | | | |
| 6 | QA execution reports | System test summary | | `automation/reports/` / ticket TBD |
| 7 | Automation reports | Playwright / pytest evidence | | Per **`execution.rules`** |
| 8 | Performance report | If NFR in scope | | Link TBD |
| 9 | Security report | If in scope | | Link TBD |

---

## 15. Document acceptance

By signing, parties accept this UAT plan and agree to governance for UAT execution and go-live decision.

| Date | Signatory | Version | Signature |
|------|-----------|---------|-----------|
| | Client UAT lead | | |
| | QA lead | | |
| | Product owner | | |

---

## Missing information · Clarification questions · Assumptions avoided

Mandatory per **`05-output-review-rules.mdc`**.

{{GAPS_AND_QUESTIONS}}
