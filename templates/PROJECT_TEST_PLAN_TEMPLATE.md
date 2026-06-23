# Project test plan — from PROJECT_CONTEXT + SDD + specifications

**Version:** 0.1  
**Date:**  
**Sources:** `documents/input/PROJECT_CONTEX.md` or `documents/input/PROJECT_CONTEXT.md` (required); **Solution Design Document (SDD)** path {{SDD_PATH}}; **`documents/input/SPEC*.md`** (list: {{SPEC_LIST}}).

---

## 0. Authoritative sources

| Source | Path |
|--------|------|
| SDD | {{SDD_PATH}} |
| Specification(s) | {{SPEC_LIST}} |
| Project context | `documents/input/PROJECT_CONTEX.md` or `documents/input/PROJECT_CONTEXT.md` |

---

## 1. Project summary

Summarize **§1 Project identity** from **`PROJECT_CONTEXT.md`**: name, description, users, release phase. Align scope statements with the **SDD** and **SPEC** files listed above.

---

## 2. Automation strategy (from context)

From **§2 Primary QA automation surface** and skill routing table:

- **Primary surface:** Web / Mobile / API / Mixed  
- **Target automation folders** and **Cursor skills** to apply for this project.

---

## 3. Environments

Copy **§5 (and related)** environments table: names, base URLs, purposes. Note secrets policy (no committed credentials).

### 3.1 Governed environment usage (by role)

| Audience | Environment | Rule |
|----------|-------------|------|
| **QA** | **Staging only** | All formal QA testing runs **exclusively** on **staging**. |
| **Developers** | **Development** | Developers test in **development** only. |
| **Clients** | **Production only** | Clients use **production** only. |

Adjust only if SDD / context explicitly overrides.

---

## 3A. Build acceptance criteria (per build / release)

- **Lighthouse:** A Lighthouse report is **shared with QA** on every **new build** delivered for test. Performance score **below 78%** → build **rejected** / marked **failed** by QA.
- **API performance:** Response time must be **under 3 seconds**; otherwise QA **raises a bug**.
- **Web performance:** Page load **≤ 3 seconds**; otherwise defect.
- **Red Hat (or SDD-named) security reports:** Shared with QA **every release**; reports must show **no known vulnerabilities** (or list signed exceptions per CVE).

---

## 4. Entry / exit (project level)

- **Entry:** `PROJECT_CONTEXT.md` filled; tooling installed per surface (Playwright browsers, pytest deps, Appium when mobile).  
- **Exit:** **`PROJECT_TEST_PLAN.md`** reviewed; feature work proceeds with **`Test Plan/TEST_PLAN_<FEATURE>.md`** when specs exist.

---

## 5. Roles & conventions

From **§12 Agent instructions** and any roles table in context: language, scope discipline, testcase file naming.

---

## 6. Reporting & execution

- Orchestrator: **`automation/scripts/run_sequential_and_report.py`**  
- Report flush + HTML paths: **`.cursor/rules/execution.rules.mdc`**, **`.cursor/rules/reporting.rules.mdc`**

---

## 7. Traceability (project level)

| Area | Planned artifact |
|------|------------------|
| Project context | `documents/input/PROJECT_CONTEXT.md` |
| Feature specs | `documents/input/SPEC-<FEATURE>.md` |
| Feature test plans | `documents/output/Test Plan/TEST_PLAN_<FEATURE>.md` |
| Manual cases | `testcases/TC-<FEATURE>.md` |

---

## Missing information · Clarification questions

- List anything missing from **`PROJECT_CONTEXT.md`** that blocks consistent automation (env URLs, auth, device lab, etc.).

---

*Save as **`documents/output/Test Plan/PROJECT_TEST_PLAN.md`** on first execution when that file does not yet exist.*
