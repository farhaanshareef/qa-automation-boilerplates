# Project test plan — VentureDive Corporate Website

**Version:** 0.1  
**Date:** 2026-04-16  
**Source:** `documents/input/PROJECT_CONTEXT.md` only

---

## 1. Project summary

VentureDive **Corporate Website** — public marketing site (technology solutions, digital transformation). Users: clients, partners, job seekers. **Production**.

---

## 2. Automation strategy

- **Primary surface:** **Web** — Playwright under `automation/frontend/`.
- **Rules / skills:** `qa-playwright-automation`, `rules/frontend-automation.rules`.

---

## 3. Environments

| Name | Base URL | Purpose |
|------|-----------|---------|
| Production | https://www.venturedive.com/ | Live public site |

---

## 4. Entry / exit (project)

- **Entry:** `PROJECT_CONTEXT.md` filled; Playwright installed; `E2E_BASE_URL` optional for live E2E.
- **Exit:** Project plan agreed; feature plans under `documents/output/Test Plan/` when specs exist.

---

## 5. Conventions

- **TC-ID pattern:** `TC-CU-###` for Contact Us navigation.
- **Manual file:** `testcases/TC-CONTACT-US.md`.
- **Browser:** Chrome desktop first.

---

## 6. Reporting & execution

- Orchestrator: `npm run testrail:execute (see automation/integration/cli/execute.cjs)`
- Paths: `rules/execution.rules`, `rules/reporting.rules`

---

## 7. Traceability (project)

| Area | Artifact |
|------|----------|
| Context | `documents/input/PROJECT_CONTEXT.md` |
| Spec | `documents/input/SPEC_CONTACT-US.md` |
| Feature plan | `documents/output/Test Plan/TEST_PLAN_CONTACT_US.md` |
| Manual | `testcases/TC-CONTACT-US.md` |

---

## Clarification / follow-up

- Confirm stable selectors for marketing cookie banners across locales.
