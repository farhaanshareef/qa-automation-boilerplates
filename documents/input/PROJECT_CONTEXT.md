# Project context — QA Kit (Python API only)

**Source template:** `templates/PROJECT_CONTEXT_TEMPLATE.md`  
**Owner:** QA Automation Lead (this repo)  
**Last updated:** 2026-06-23

> **Branch:** `BE-Automation-Python` — automation lives under **`automation/api/`** only (pytest). No Playwright, Vitest, or Appium layers in this branch.

---

## 1. Project identity


| Field                       | Value                                                                                                  |
| --------------------------- | ------------------------------------------------------------------------------------------------------ |
| **Project / product name**  | QA Kit reference suite — **reqres.in** + **Mingleat dev API** (Python)                                 |
| **One-line description**    | Reference API suite (pytest) for Reqres smoke/regression and optional Mingleat server-side list tests.   |
| **Primary users**           | QA engineers and automation contributors using this kit as a starter.                                  |
| **Current release / phase** | Reference / demo (no production SLA).                                                                  |


---

## 2. Primary QA automation surface (stack & skill routing)


| Field                             | Value                                                                        |
| --------------------------------- | ---------------------------------------------------------------------------- |
| **Primary automation surface**    | **`API`** — pytest under `automation/api/`                                   |
| **If Mixed — priority order**     | n/a                                                                          |
| **Secondary surfaces (optional)** | None                                                                         |


**Skill / folder routing applied here:**


| When primary is… | Generate automation under… | Apply project skill / rules                                                               |
| ---------------- | -------------------------- | ----------------------------------------------------------------------------------------- |
| **`API`**        | `automation/api/`          | `.cursor/skills/qa-api-automation` + `.cursor/rules/api-automation.rules.mdc`             |


**Placeholder locators (Mobile / Appium):** N/A — not in this branch.

---

## 3. Repository & code layout


| Topic                       | Detail                                                                                                                                                                                                                      |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Monorepo vs polyrepo**    | Single repo, API automation only on this branch.                                                                                                                                                                            |
| **Application code paths**  | None — SUTs are external (reqres.in, Mingleat dev API).                                                                                                                                                                     |
| **Automation stack detail** | pytest + requests under `automation/api/`.                                                                                                                                                                                  |


---

## 4. Technology stack


| Layer                 | Technologies                                                                               | Notes                                |
| --------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------ |
| **Frontend**          | n/a (out of scope on this branch)                                                          | —                                    |
| **Backend / API**     | reqres.in, Mingleat dev API                                                                | We do not build / deploy either.     |
| **Mobile**            | n/a                                                                                        | —                                    |
| **Auth**              | reqres `x-api-key`; Mingleat Cognito Bearer token via `.env`                               | Typed accessors in `settings.py`.    |


---

## 5. Environments


| Name           | API base URL              | Purpose             |
| -------------- | ------------------------- | ------------------- |
| reqres.in      | `https://reqres.in`       | Reference sandbox   |
| Mingleat dev   | `https://devapi.mingleat.com` | Optional list/sort/search suite (`RUN_MINGLEAT=1`) |
