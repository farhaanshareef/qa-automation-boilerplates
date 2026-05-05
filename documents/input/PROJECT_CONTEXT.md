# PROJECT_CONTEXT — OrangeHRM Demo (kit bootstrap)

> Bootstrapped automatically by the `frontend-automation` agent because no
> `templates/PROJECT_CONTEXT_TEMPLATE.md` was available in this branch.
> Replace this file with the canonical template-based version when the team
> adopts the kit's standard intake.

## §1. System under test

| Field | Value |
|---|---|
| Product / SUT | **OrangeHRM Open Source Demo** |
| Public URL | `https://opensource-demo.orangehrmlive.com` |
| Type | Web application (HRIS) |
| Owner / squad | (TBC) |
| Environment in use | `demo` (vendor-hosted public sandbox; data is wiped periodically) |

## §2. Primary QA automation surface

**`Web`** — only the public web UI is in scope for this kit's first frontend
delivery.

- Web UI → `automation/frontend/` (TypeScript Playwright)
- API → out of scope for this delivery
- Mobile → out of scope for this delivery
- DB → out of scope (no DB access against the vendor demo)

## §3. Tech stack (test-relevant)

| Layer | Stack |
|---|---|
| Frontend automation | Playwright (TypeScript), Page Object Model under `automation/frontend/pages/orangehrm/`, locators under `automation/frontend/locators/orangehrm/` |
| Test runner | `@playwright/test` (Chromium, Firefox optional) |
| Secrets / config | `automation/frontend/.env` (never committed) + typed accessor in `automation/frontend/utils/env.ts`. Cascade per `.cursor/rules/secrets-and-env.rules.mdc` §1. |
| Reporting | `playwright-html/`, `list` reporter, trace / video / screenshot on failure |

## §4. In-scope modules / journeys (initial)

| Module | Journey | TC-ID |
|---|---|---|
| Authentication | Login with valid admin credentials | `TC-WEB-LOGIN-001` |
| My Account | Change Password from profile menu | `TC-WEB-PASSWORD-001` |
| Admin → User Management | Search and rename a system user | `TC-WEB-ADMIN-001` |
| PIM | Add a new employee with profile photo (with duplicate-id retry) | `TC-WEB-PIM-001` |
| Buzz | Create a Buzz post with a photo (with re-rendering Share button retry) | `TC-WEB-BUZZ-001` |

## §5. Cross-browser / responsive

- **Cross-browser:** Chromium only for the initial baseline. Firefox / WebKit
  may be added later without spec changes (Page Object pattern keeps tests
  browser-agnostic).
- **Responsive:** Out of scope for this baseline.

## §6. Test data / fixtures

- Default admin credentials are provided by the OrangeHRM demo
  (`Admin` / `admin123`). They are **demo-public** but still treated as
  sensitive per kit rules — read from `.env` only.
- Photo upload assets (`resources/PROFILE.jpg`, `resources/f50.jpg`) live at
  the repo root in the legacy JS scaffold; the new TS layer points to them via
  `PIM_EMPLOYEE_PHOTO_PATH` / `BUZZ_PHOTO_PATH` env vars and **skips** if the
  file is not present, so the suite never fails over a missing demo asset.

## §7. Known limitations / blockers

- **Vendor demo volatility:** OrangeHRM demo data resets periodically and is
  shared with the public; tests must be self-cleaning where possible (PIM
  employee creation uses a generated unique ID with a duplicate-id retry).
- **Email / 2FA:** No email-based or 2FA flows are exercised.
- **DB / API assertions:** None — the vendor demo does not expose them.
- **Performance / load / security:** Out of scope for this kit baseline.

## §8. Deviations from this kit's standard intake

| Deviation | Reason |
|---|---|
| `templates/PROJECT_CONTEXT_TEMPLATE.md` was not used | Template not present in branch `FE-Boilerplate`. This file is a minimal stand-in. Recreate from the template once it lands. |
| Manual cases were authored as a single consolidated file `testcases/TC-WEB-ORANGEHRM.md` instead of one TC file per scenario | The source intake doc (`orangehrm-playwright-boilerplate-agent-instructions.md`) is precise enough to act as a manual spec; consolidating five short scenarios into one file kept the delivery atomic. Split per scenario when the suite grows. |
