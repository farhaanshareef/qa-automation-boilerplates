# Project context — QA Kit (OrangeHRM demo + reqres.in mixed intake)

**Source template:** `templates/PROJECT_CONTEXT_TEMPLATE.md`  
**Owner:** QA Automation Lead (this repo)  
**Last updated:** 2026-04-30

> Bootstrapped to unblock the **frontend-automation** delegation for OrangeHRM. An empty `documents/input/PROJECT_CONTEXT.md` previously prevented the kit's pre-flight from routing automation; this file fixes that. Adopters should refine §3–§12 over time.

---

## 1. Project identity


| Field                       | Value                                                                                                  |
| --------------------------- | ------------------------------------------------------------------------------------------------------ |
| **Project / product name**  | QA Kit reference suites — **OrangeHRM demo** (web) + **reqres.in** (API)                               |
| **One-line description**    | Reference suites that exercise this kit's authoring + execution workflow against two public sandboxes. |
| **Primary users**           | QA engineers and automation contributors using this kit as a starter.                                  |
| **Current release / phase** | Reference / demo (no production SLA).                                                                  |


---

## 2. Primary QA automation surface (stack & skill routing)


| Field                             | Value                                                                        |
| --------------------------------- | ---------------------------------------------------------------------------- |
| **Primary automation surface**    | `**Mixed`** — `Web` (Playwright) for OrangeHRM, `API` (pytest) for reqres.in |
| **If Mixed — priority order**     | `1) Web (OrangeHRM) 2) API (reqres.in)` for this delegation                  |
| **Secondary surfaces (optional)** | None. No mobile (`automation/mobile/` remains scaffold-only).                |


**Skill / folder routing applied here:**


| When primary is…      | Generate automation under… | Apply project skill / rules                                                               |
| --------------------- | -------------------------- | ----------------------------------------------------------------------------------------- |
| `**Web`** (OrangeHRM) | `automation/frontend/`     | `.cursor/skills/qa-playwright-automation` + `.cursor/rules/frontend-automation.rules.mdc` |
| `**API`** (reqres.in) | `automation/api/`          | `.cursor/skills/qa-api-automation` + `.cursor/rules/api-automation.rules.mdc`             |


**Placeholder locators (Mobile / Appium):** N/A — mobile is out of scope here.

---

## 3. Repository & code layout


| Topic                       | Detail                                                                                                                                                                                                                      |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Monorepo vs polyrepo**    | Single repo, automation-only.                                                                                                                                                                                               |
| **Application code paths**  | None — both SUTs are external public sandboxes.                                                                                                                                                                             |
| **This QA kit root**        | `/Users/admin/PycharmProjects/qa-team-cursor-config` (folder containing `automation/`, `testcases/`, `.cursor/rules/`).                                                                                                     |
| **Automation stack detail** | Playwright **TypeScript** under `automation/frontend/` (kit-mandated stack — overrides the JS-only suggestion in any external boilerplate doc). pytest under `automation/api/`. Appium scaffold present but not wired here. |


---

## 4. Technology stack


| Layer                 | Technologies                                                                               | Notes                                |
| --------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------ |
| **Frontend**          | OrangeHRM Open Source (Vue.js based) — external SUT                                        | We do not build / deploy it.         |
| **Backend**           | reqres.in (public REST sandbox)                                                            | We do not build / deploy it.         |
| **Mobile**            | n/a                                                                                        | —                                    |
| **Database**          | n/a (SUTs own their DBs)                                                                   | —                                    |
| **Auth**              | OrangeHRM session login (`Admin` / `admin123` demo); reqres.in `x-api-key: reqres-free-v1` | QA reads creds via `.env` accessors. |
| **Messaging / cache** | n/a                                                                                        | —                                    |


---

## 5. Environments


| Name           | Base URL (web)                              | API base URL        | Mobile / deep link | Purpose             |
| -------------- | ------------------------------------------- | ------------------- | ------------------ | ------------------- |
| Public sandbox | `https://opensource-demo.orangehrmlive.com` | `https://reqres.in` | n/a                | Reference QA target |


**Default env for automation in CI:** Public sandbox (skip when creds / network missing — never fall back to localhost).

**Feature flags:** None tracked.

---

## 6. Domains & vocabulary


| Term           | Definition / usage in this product                                |
| -------------- | ----------------------------------------------------------------- |
| **PIM**        | OrangeHRM module: Personnel Information Management.               |
| **Buzz**       | OrangeHRM module: internal social feed.                           |
| **Admin user** | OrangeHRM user with admin role used to log in for the demo flows. |


---

## 7. Identifiers & conventions


| Topic                       | Convention                                                                                                                                                    |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Requirement / story IDs** | External docs: `WEB-LOGIN-001`, `WEB-PASSWORD-001`, `WEB-ADMIN-001`, `WEB-PIM-001`, `WEB-BUZZ-001` (sourced from the OrangeHRM boilerplate instructions doc). |
| **Test case ID pattern**    | Web: `TC-WEB-<MODULE>-NNN` (e.g. `TC-WEB-LOGIN-001`). API: `TC-REQRES-NNN` (existing).                                                                        |
| **API versioning**          | n/a here.                                                                                                                                                     |
| **Locale / timezone**       | UI: en-US, browser local TZ.                                                                                                                                  |
| **Test user roles**         | OrangeHRM `Admin` only.                                                                                                                                       |


---

## 8. Test data & accounts


| Role / persona  | How QA obtains account                                                                          | Notes                                                                             |
| --------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| OrangeHRM Admin | Public demo: `Admin / admin123` (documented on the SUT). Loaded via `automation/frontend/.env`. | Demo credentials are public; we still keep them in `.env`, never literal in code. |
| reqres.in API   | Free key `reqres-free-v1`. Loaded via `automation/api/.env`.                                    | Already wired.                                                                    |


**Seeded fixtures:** OrangeHRM resets nightly — tests must regenerate Employee IDs (PIM duplicate-id retry).  
**Data reset:** OrangeHRM demo resets ~daily; do not assume previously created PIM employees survive across runs.

---

## 9. Integrations & third parties

None for this kit (no payment / email / SMS providers exercised).

---

## 10. Quality & release expectations


| Topic                 | Expectation                                                                                                                                          |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Regression scope**  | The 5 OrangeHRM demo flows (login, change password, admin user update, PIM add employee, Buzz post) + the existing reqres.in suite.                  |
| **Smoke subset**      | All 5 OrangeHRM specs are tagged `@smoke`.                                                                                                           |
| **Known flaky areas** | OrangeHRM Buzz modal Share button re-renders; PIM Employee Id may collide on the public demo. Both are handled by retry helpers in the Page Objects. |
| **Compliance**        | None (public sandboxes).                                                                                                                             |


---

## 11. Links & contacts


| Resource                               | URL or path                                                                                                                     |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| **OrangeHRM demo**                     | [https://opensource-demo.orangehrmlive.com](https://opensource-demo.orangehrmlive.com)                                          |
| **OrangeHRM external boilerplate doc** | `/Users/admin/Downloads/orangehrm-playwright-boilerplate-agent-instructions.md` (treated as the SPEC for `TC-WEB-ORANGEHRM.md`) |
| **reqres.in**                          | [https://reqres.in](https://reqres.in)                                                                                          |
| **OpenAPI / Swagger**                  | n/a                                                                                                                             |


---

## 12. Agent instructions (project-specific)

- **Always assume:** TypeScript Playwright under `automation/frontend/` (kit standard). Ignore any external boilerplate that asks for JavaScript only.
- **Never automate in this repo:** TestRail / CQM integration scripts (out of scope; user will request separately if needed). Mobile flows for OrangeHRM (web only).
- **Preferred case file naming:** `testcases/TC-WEB-<FEATURE>.md` (one consolidated file per external SUT is acceptable when the source doc itself is the spec — e.g. `TC-WEB-ORANGEHRM.md`).
- **Test plans:** Feature plan for OrangeHRM should land at `documents/output/Test Plan/TEST_PLAN_ORANGEHRM.md` on a future pass (deferred from this delegation; the consolidated `TC-WEB-ORANGEHRM.md` documents the same scope inline).
- **Resources:** `automation/frontend/resources/PROFILE.jpg` and `automation/frontend/resources/f50.jpg` are **not** committed. Specs that need them auto-skip with a clear reason.

---

*Template version: 1.1 — bootstrapped 2026-04-30.*