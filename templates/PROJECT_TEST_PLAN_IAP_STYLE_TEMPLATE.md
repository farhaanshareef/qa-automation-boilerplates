# QA Test Plan — {{PROJECT_NAME}}

**Based on:** {{SOURCE_DOC_NAME}} version {{SOURCE_DOC_VERSION}}  
**Plan version:** {{PLAN_VERSION}}  
**Date:** {{PLAN_DATE}}  
**Author / role:** {{AUTHOR_OR_TEAM}}

> Fill every `{{placeholder}}` from **`documents/input/PROJECT_CONTEX.md`** or **`documents/input/PROJECT_CONTEXT.md`**, **`documents/input/SPEC*.md`**, and the **Solution Design Document (SDD)** the team names below. Do **not** paste real URLs, passwords, or API keys — use env-variable names per **`secrets-and-env.rules.mdc`**.

---

## 0. Authoritative sources for this plan

This project test plan is **derived from** the SDD, specification files, and project context. Major scope, environment, and acceptance statements must trace to one of these sources (or to *Clarification Needed*).

| Source | Path or identifier |
|--------|---------------------|
| Solution Design Document (SDD) | {{SDD_PATH_OR_URI}} |
| Specification(s) | {{SPEC_FILES_LIST}} (under `documents/input/`, filenames **SPEC***.md) |
| Project context | `documents/input/PROJECT_CONTEX.md` or `documents/input/PROJECT_CONTEXT.md` |
| Optional BRD / other | {{OTHER_INTAKE_PATHS}} |

---

## 1. Document objective

State why this test plan exists: what quality outcomes it guarantees (business fit, functional behavior, technical architecture, security, performance, release readiness), and that it defines scope, methodology, tools, environments, automation approach, defect handling, quality gates, risk, and delivery validation.

{{DOCUMENT_OBJECTIVE_PARAGRAPH}}

---

## 2. About the project

### 2.1 Summary

{{PROJECT_SUMMARY_FROM_CONTEXT_SECTION_1}}

### 2.2 Capabilities (in narrative or numbered list)

{{KEY_CAPABILITIES_LIST}}

### 2.3 Technology stack

{{STACK_FROM_CONTEXT_OR_SDD}}

### 2.4 User roles (if documented)

{{ROLES_TABLE_OR_LIST}}

---

## 3. Testing objectives

Numbered list of primary QA goals (e.g. validate requirements, E2E workflows, auth/RBAC, data integrity, API reliability, UI usability, integrations, performance, pipeline quality gates). Only include objectives **supported by context or spec** — otherwise list under *Clarification Needed*.

{{TESTING_OBJECTIVES_LIST}}

---

## 4. In scope

### 4.1 Functional modules

{{FUNCTIONAL_MODULES_LIST}}

### 4.2 Technical scope

{{TECHNICAL_SCOPE_LIST}}

---

## 5. Out of scope

Explicit exclusions (infra provisioning, unrelated phases, design sign-off, third-party SLA outside app layer, etc.). Source-bounded — do not invent exclusions.

{{OUT_OF_SCOPE_LIST}}

---

## 6. Tools and technologies

| Area | Tool / stack (this project) |
|------|-------------------------------|
| Test case management | {{TCM_TOOL}} |
| Requirement / defect tracking | {{RM_TOOL}} |
| API manual exploration | {{API_MANUAL_TOOL}} |
| API automation | {{API_AUTO_STACK}} |
| UI automation | {{UI_AUTO_STACK}} |
| Source control | {{SCM}} |
| CI/CD | {{CI_CD}} |
| Static quality / Sonar | {{SONAR_OR_EQUIV}} |
| Performance | {{PERF_TOOL}} |
| Security | {{SEC_TOOL}} |
| Logging / observability (validation) | {{LOG_TOOL}} |
| Database validation | {{DB_TOOL}} |
| Reporting | {{REPORTING_APPROACH}} |

---

## 7. QA process

### Phase 1 — Requirement analysis

{{QA_PHASE_1_STEPS}}

### Phase 2 — Test planning

{{QA_PHASE_2_STEPS}}

### Phase 3 — Test design

{{QA_PHASE_3_STEPS}}

### Phase 4 — Test execution

{{QA_PHASE_4_STEPS}}

### Phase 5 — Defect management

{{QA_PHASE_5_STEPS}}

### Phase 6 — Reporting

{{QA_PHASE_6_STEPS}}

---

## 8. User roles testing

For **each** role named in context/spec, list what QA must validate (permissions, workflows, restrictions). If a role is not documented, do **not** invent — add to *Clarification Needed*.

{{PER_ROLE_VALIDATION_MATRIX}}

---

## 9. Testing types

### 9.1 Functional testing

{{FUNCTIONAL_TESTING_SCOPE}}

### 9.2 Smoke testing

{{SMOKE_SCOPE}}

### 9.3 Sanity testing

{{SANITY_SCOPE}}

### 9.4 Regression testing

{{REGRESSION_SCOPE}}

### 9.5 Integration testing

{{INTEGRATION_SCOPE}}

### 9.6 API testing

{{API_TESTING_SCOPE}}

### 9.7 API automation (if in scope)

**Coverage areas:** {{API_AUTO_COVERAGE_LIST}}  
**Framework / conventions:** {{API_AUTO_FRAMEWORK}} (align with **`automation/backend/`** or **`automation/backend/`** and **`.cursor/rules/api-automation.rules.mdc`**).

### 9.8 Frontend automation (if in scope)

**Coverage areas:** {{UI_AUTO_COVERAGE_LIST}}  
**Tooling:** {{PLAYWRIGHT_OR_OTHER}} (align with **`automation/frontend/`** and **`.cursor/rules/frontend-automation.rules.mdc`**).

### 9.9 Database testing (if in scope)

{{DB_TESTING_BULLETS}}

### 9.10 Security testing (if in scope)

{{SECURITY_TESTING_BULLETS}}

### 9.11 Performance testing (if in scope)

**Scope:** {{PERF_SCOPE}}  
**Targets (only if documented in spec/NFR):** {{PERF_TARGETS_TABLE}}

---

## 10. Test environment strategy

### 10.1 Governed environment usage (by role)

| Audience | Environment(s) | Rule |
|----------|----------------|------|
| **QA** | **Staging** | QA executes formal testing **exclusively** on the **staging** environment. Builds must be deployed to staging for QA validation. |
| **Developers** | **Development** | Developers use the **development** environment for their own testing and integration work. |
| **Clients** | **Production** | Clients work **only** in the **production** environment (live / client-facing usage per engagement). |

Adjust only if **SDD / spec / PROJECT_CONTEXT** explicitly defines a different model; document the delta in *Clarification Needed*.

### 10.2 Environment inventory

| Environment | Purpose | Config reference (no secrets) |
|-------------|---------|--------------------------------|
| Development | Developer testing | {{DEV_ENV_VARS}} |
| Staging | QA formal testing | {{STAGING_ENV_VARS}} |
| Production | Client / live | {{PROD_ENV_VARS}} |
| {{ENV_EXTRA_NAME}} | {{ENV_EXTRA_PURPOSE}} | {{ENV_EXTRA_VARS}} |

---

## 11. Build acceptance criteria

Gates below apply to **each build** submitted for QA unless waived with documented PM / engineering sign-off. Tie evidence (reports, timestamps, artifact links) to **`testcases/TRACEABILITY.md`** or the defect tracker — never paste secrets into this plan.

### 11.1 Lighthouse report (web / frontend in scope)

| Rule | Acceptance |
|------|------------|
| Submission | A **Lighthouse** report must be **shared with the QA team** whenever a **new build** is delivered for test. |
| Performance score | Builds with a Lighthouse **performance score below 78%** are **not accepted** by QA and are marked **failed** (reject build; open defect or build-rejection record per team workflow). |
| Evidence | Store or link reports per team policy (e.g. attachment to release ticket, `automation/reports/` summary, or artifact repository). |

If web is **out of scope** for §2, mark this subsection *N/A — reason*.

### 11.2 Performance checks

| Surface | Threshold | QA action if exceeded |
|---------|-----------|-------------------------|
| **API** | Response time **must be less than 3 seconds** | If any critical path API exceeds **3 seconds**, QA **reports a bug** (include endpoint, payload class, timestamp, environment = staging). |
| **Web** | Page load time **must not exceed 3 seconds** | If exceeded, report defect with navigation path and evidence. |

Document which tools measure these (browser devtools, APM, scripted checks in Playwright, etc.) in **`PROJECT_CONTEXT`** or the SDD; if undefined, add *Clarification Needed*.

### 11.3 Security — Red Hat reports

| Rule | Acceptance |
|------|------------|
| Submission | **Red Hat security reports** (or equivalent vendor/supply-chain scan named by the SDD) must be **shared with the QA team for every release** candidate. |
| Content | All such reports must **confirm there are no known vulnerabilities** (or list accepted exceptions with **CVE + risk acceptance** signed by the security owner). |

If the stack is not Red Hat–based, replace with the **actual** vendor scan named in the SDD and keep the same intent.

---

## 12. Entry criteria

{{ENTRY_CRITERIA_LIST}}

---

## 13. Exit criteria

{{EXIT_CRITERIA_LIST}}

---

## 14. SonarCloud / static quality rules

Map to **`.cursor/rules/sonar-cloud.rules.mdc`** for automation code in this kit. Summarize thresholds the project enforces (coverage on support code, ratings, duplication, blockers). Do **not** invent numeric gates not in context — cite kit defaults or team CI config.

{{SONAR_SUMMARY}}

---

## 15. CI/CD QA integration

Pipeline stages where QA automation and quality gates run (build, unit tests, API tests, UI tests, Sonar, security scan, deploy, smoke). Align with **`npm run testrail:execute (see automation/integration/cli/execute.cjs)`** and team Bitbucket/GitHub/GitLab as applicable.

{{CI_CD_PIPELINE_STAGES}}

---

## 16. Risk assessment

| Risk | Impact (H/M/L) | Mitigation | Owner |
|------|----------------|------------|-------|
| {{RISK_1}} | | | |
| {{RISK_2}} | | | |

Add rows only for risks **named in context/spec** or agreed with PM — do not pad with generic filler without source.

---

## 17. Defect severity levels

| Severity | Definition |
|----------|------------|
| Critical | {{CRITICAL_DEF}} |
| High | {{HIGH_DEF}} |
| Medium | {{MEDIUM_DEF}} |
| Low | {{LOW_DEF}} |

(Align with **`.cursor/rules/bug-reporting.rules.mdc`** if used.)

---

## 18. Bug reporting template

| Field | Description |
|-------|-------------|
| Bug ID | {{BUG_ID_RULE}} |
| Title | |
| Module | |
| Environment | Env name only — no secrets |
| Severity | Critical / High / Medium / Low |
| Priority | |
| Description | |
| Steps to reproduce | |
| Expected result | |
| Actual result | |
| Evidence | Screenshot / trace path |
| Logs | Redacted |
| Assigned to | |
| Status | |
| Reported by | |
| Date raised | |

---

## 19. Manual test case writing template (kit)

This kit stores detailed cases under **`testcases/TC-<FEATURE>.md`** with **`testcases/TRACEABILITY.md`**, not Zephyr IDs, unless the team integrates Zephyr. Map fields as follows:

| Field | Kit location |
|-------|----------------|
| Test Case ID | `TC-*` prefix per module |
| Requirement ID | Spec section / FR / AC |
| Preconditions / steps / expected | `testcases/TC-*.md` |
| Automation candidate | `Automation readiness` per **`09-automation-readiness-rules.mdc`** |

---

## 20. Recommended test scenario coverage (high level)

Group bullets by product module (e.g. Authentication, User Management, …). Each bullet is a **scenario theme** to be expanded in **`TEST_PLAN_<FEATURE>.md`** and **`testcases/TC-*.md`** — not full steps here.

{{SCENARIO_COVERAGE_BY_MODULE}}

---

## 21. QA deliverables

| # | Deliverable | Location / tool |
|---|-------------|-----------------|
| 1 | Test plan (this document) | `documents/output/Test Plan/PROJECT_TEST_PLAN.md` |
| 2 | Requirement traceability | Feature plans + `testcases/TRACEABILITY.md` |
| 3 | Detailed manual test cases | `testcases/TC-<FEATURE>.md` |
| 4 | Automation suites | `automation/` |
| 5 | Execution reports | `automation/reports/` |
| {{MORE_ROWS}} | | |

---

## 22. Final QA success criteria

Measurable release gates **only from spec / context / agreed NFRs**. If a metric (e.g. "95% functional coverage") is not defined, list it under *Clarification Needed* instead of inventing.

{{SUCCESS_CRITERIA_LIST}}

---

## 23. Conclusion

Short closing: scope recap, traceability to enterprise/audit readiness if applicable, pointer to next steps (**`TEST_PLAN_<FEATURE>.md`**, **`manual-testcase-authoring`**, **`manual-testcase-coverage-review`** before automation).

{{CONCLUSION_PARAGRAPH}}

---

## References

- `documents/input/PROJECT_CONTEX.md` or `documents/input/PROJECT_CONTEXT.md`
- {{OPTIONAL_SPEC_OR_SDD_PATHS}}

---

## Missing information · Clarification questions · Assumptions avoided

Mandatory per **`05-output-review-rules.mdc`**.

{{GAPS_AND_QUESTIONS}}
