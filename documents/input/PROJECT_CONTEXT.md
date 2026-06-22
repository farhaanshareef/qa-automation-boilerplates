# Project context — QA Kit (reqres.in API intake)

**Source template:** `templates/PROJECT_CONTEXT_TEMPLATE.md`  
**Owner:** QA Automation Lead (this repo)  
**Last updated:** 2026-06-22

> This repo is scoped to **API (backend) automation only**. Web (Playwright) and mobile (Appium) layers have been removed from `automation/`.

---

## 1. Project identity


| Field                       | Value                                                                                                  |
| --------------------------- | ------------------------------------------------------------------------------------------------------ |
| **Project / product name**  | QA Kit reference suite — **reqres.in** (API)                                                           |
| **One-line description**    | Reference API suite that exercises this kit's authoring + execution workflow against a public REST sandbox. |
| **Primary users**           | QA engineers and automation contributors using this kit as a starter.                                  |
| **Current release / phase** | Reference / demo (no production SLA).                                                                  |


---

## 2. Primary QA automation surface (stack & skill routing)


| Field                             | Value                                                                        |
| --------------------------------- | ---------------------------------------------------------------------------- |
| **Primary automation surface**    | `**API`** — Vitest + JavaScript under `automation/backend/` |
| **If Mixed — priority order**     | n/a                                                                          |
| **Secondary surfaces (optional)** | None. Web and mobile are out of scope.                                       |


**Skill / folder routing applied here:**


| When primary is… | Generate automation under… | Apply project skill / rules                                                               |
| ---------------- | -------------------------- | ----------------------------------------------------------------------------------------- |
| `**API`**        | `automation/backend/` | `.cursor/skills/qa-api-automation` + `.cursor/rules/api-automation.rules.mdc` |


**Placeholder locators (Mobile / Appium):** N/A — mobile is out of scope.

---

## 3. Repository & code layout


| Topic                       | Detail                                                                                                                                                                                                                      |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Monorepo vs polyrepo**    | Single repo, automation-only.                                                                                                                                                                                               |
| **Application code paths**  | None — SUT is an external public sandbox.                                                                                                                                                                                   |
| **This QA kit root**        | `/Users/admin/PycharmProjects/qa-automation-boilerplates` (folder containing `automation/`, `testcases/`, `.cursor/rules/`).                                                                                               |
| **Automation stack detail** | Vitest under `automation/backend/`. No Python API, frontend, or mobile layers.                                                                                                                            |


---

## 4. Technology stack


| Layer                 | Technologies                                                                               | Notes                                |
| --------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------ |
| **Frontend**          | n/a (out of scope)                                                                         | —                                    |
| **Backend**           | reqres.in (public REST sandbox)                                                            | We do not build / deploy it.         |
| **Mobile**            | n/a                                                                                        | —                                    |
| **Database**          | n/a (SUT owns its DB)                                                                      | —                                    |
| **Auth**              | reqres.in `x-api-key: reqres-free-v1`                                                      | QA reads creds via `.env` accessors. |
| **Messaging / cache** | n/a                                                                                        | —                                    |


---

## 5. Environments


| Name           | Base URL (web) | API base URL        | Mobile / deep link | Purpose             |
| -------------- | -------------- | ------------------- | ------------------ | ------------------- |
| Public sandbox | n/a            | `https://reqres.in` | n/a                | Reference QA target |


**Default env for automation in CI:** Public sandbox (skip when creds / network missing — never fall back to localhost).

**Feature flags:** None tracked.

---

## 6. Domains & vocabulary


| Term           | Definition / usage in this product                                |
| -------------- | ----------------------------------------------------------------- |
| **Users**      | reqres.in `/api/users` resource family.                           |
| **Resources**  | reqres.in `/api/unknown` resource family.                         |


---

## 7. Identifiers & conventions


| Topic                       | Convention                                                                                                                                                    |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Requirement / story IDs** | `FR-01` … `FR-11` (reqres.in feature set).                                                                                                                    |
| **Test case ID pattern**    | API: `TC-REQRES-NNN`.                                                                                                                                         |
| **API versioning**          | n/a here.                                                                                                                                                     |
| **Locale / timezone**       | n/a (API only).                                                                                                                                               |
| **Test user roles**         | n/a (public sandbox).                                                                                                                                         |


---

## 8. Test data & accounts


| Role / persona  | How QA obtains account                                       | Notes                          |
| --------------- | -------------------------------------------------------------- | ------------------------------ |
| reqres.in API   | Free key from reqres.in signup. Loaded via `automation/backend/.env`.   | Already wired.                 |


**Seeded fixtures:** n/a — public sandbox.  
**Data reset:** reqres.in is a mock API; do not assume created records persist.

---

## 9. Integrations & third parties

None for this kit (no payment / email / SMS providers exercised).

---

## 10. Quality & release expectations


| Topic                 | Expectation                                                                                                                                          |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Regression scope**  | Existing reqres.in suite (`automation/backend/`).                                                                                                       |
| **Smoke subset**      | Core CRUD + auth happy paths.                                                                                                                        |
| **Known flaky areas** | Public sandbox rate limits — handle with clear skip/fail messages.                                                                                     |
| **Compliance**        | None (public sandbox).                                                                                                                               |


---

## 11. Links & contacts


| Resource          | URL or path                                                                                                                     |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| **reqres.in**     | [https://reqres.in](https://reqres.in)                                                                                          |
| **OpenAPI / Swagger** | n/a                                                                                                                         |


---

## 12. Agent instructions (project-specific)

- **Always assume:** Backend API scope (`automation/backend/`). Do **not** generate Python pytest, Playwright, or Appium automation under `automation/`.
- **Preferred case file naming:** `testcases/TC-REQRES.md` (or feature-specific `TC-<FEATURE>.md`).
- **Test plans:** Feature plan for reqres.in at `documents/output/Test Plan/TEST_PLAN_REQRES.md` when needed.

---

*Template version: 1.1 — updated 2026-06-22 for API-only scope.*
