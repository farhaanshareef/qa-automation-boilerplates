# Test cases — OrangeHRM demo (web)

**Spec:** `/Users/admin/Downloads/orangehrm-playwright-boilerplate-agent-instructions.md` (treated as authoritative for the 5 OrangeHRM scenarios; no separate `documents/input/SPEC*.md` exists for OrangeHRM yet — bootstrapping note recorded in §3 of this file).
**Project context:** `documents/input/PROJECT_CONTEXT.md` (§2 = Mixed; OrangeHRM is the Web SUT).
**Manual rules applied:** `.cursor/rules/manual-qa-rules/01-global-qa-rules.mdc`, `03-frontend-qa-rules.mdc`, `05-output-review-rules.mdc`, `09-automation-readiness-rules.mdc`.
**Platform / Type:** Web (Playwright TypeScript).
**Base URL:** read from `automation/frontend/.env` → `ORANGEHRM_BASE_URL` (typed accessor `env.orangeHrm.baseUrl()`). Hardcoded literal **forbidden** per `.cursor/rules/secrets-and-env.rules.mdc` §1a.
**Common precondition (all cases):**
- The Playwright suite is installed and configured (`automation/frontend/`).
- `.env` defines `ORANGEHRM_BASE_URL`, `ORANGEHRM_USERNAME`, `ORANGEHRM_PASSWORD`. When credentials are missing, every spec **skips** with a reason that names the variable; it does **not** fail. (Per `.cursor/rules/secrets-and-env.rules.mdc` §3.)
- Network egress to `https://opensource-demo.orangehrmlive.com` is available.

---

## 1. Summary table

| Test Case ID | Priority | Steps (summary) | Expected Result | Type | Module | Spec reference |
|--------------|----------|-----------------|-----------------|------|--------|----------------|
| TC-WEB-LOGIN-001 | P0 | Open `/web/index.php/auth/login`, fill `Admin/admin123`, click `Login` | URL matches `/.*\/dashboard\/index/`, dashboard heading visible | Positive | Auth | WEB-LOGIN-001 |
| TC-WEB-PASSWORD-001 | P1 | Login → user dropdown → `Change Password`, fill current + new + confirm, `Save` | URL matches `/.*\/pim\/updatePassword/`, toast `Successfully Saved` visible | Positive | Profile | WEB-PASSWORD-001 |
| TC-WEB-ADMIN-001 | P1 | Login → `Admin`, search `Admin` user, open edit, change Username, `Save` | URL matches `/.*\/admin\/saveSystemUser\/\d+/` while editing; toast `Successfully Updated` after save | Positive | Admin / User mgmt | WEB-ADMIN-001 |
| TC-WEB-PIM-001 | P1 | Login → `PIM` → `Add Employee`, fill name + ID, upload photo, `Save`, retry on duplicate ID | Personal details URL `/.*\/pim\/viewPersonalDetails\/empNumber\/\d+/` reached; **skip** (not fail) when `PIM_EMPLOYEE_PHOTO_PATH` file is absent | Positive + retry | PIM | WEB-PIM-001 |
| TC-WEB-BUZZ-001 | P2 | Login → `Buzz`, type post text, attach photo via modal, click Share (re-render-resilient), then Post | New post text visible in feed; **skip** (not fail) when `BUZZ_PHOTO_PATH` file is absent | Positive + retry | Buzz | WEB-BUZZ-001 |

---

## 2. Detailed test cases

### TC-WEB-LOGIN-001 — Login with valid Admin credentials

- **Source:** External doc `WEB-LOGIN-001`.
- **Preconditions:** common.
- **Test data:**
  - Username: `${ORANGEHRM_USERNAME}` (default per doc: `Admin`).
  - Password: `${ORANGEHRM_PASSWORD}` (default per doc: `admin123`).
- **Selectors / contracts (UI):**
  - `page.getByPlaceholder('Username')`.
  - `page.getByPlaceholder('Password')`.
  - `page.getByRole('button', { name: 'Login' })`.
  - URL pattern `/.*\/dashboard\/index/`.
- **Steps:**
  1. Navigate to `${ORANGEHRM_BASE_URL}/web/index.php/auth/login`.
  2. Fill the Username field with the configured username.
  3. Fill the Password field with the configured password.
  4. Click the `Login` button.
  5. Wait for URL to match the dashboard pattern.
- **Expected result:**
  1. Login page renders the username field, password field, and `Login` button.
  2. After click, the page navigates to a URL matching `/.*\/dashboard\/index/` within 30 s.
  3. The dashboard chrome (top bar + side menu containing `Admin`, `PIM`, `Buzz` links) is visible.
- **Postconditions / cleanup:** Browser context auto-closes; no server-side cleanup needed (read-only).
- **Independence:** Standalone. Does not depend on any other TC.
- **Automation readiness:** **Yes** — target layer **Playwright** (`automation/frontend/tests/orangehrm/login.spec.ts::TC-WEB-LOGIN-001 …`).

### TC-WEB-PASSWORD-001 — Change Password from profile menu

- **Source:** External doc `WEB-PASSWORD-001`.
- **Preconditions:** common; can run after TC-WEB-LOGIN-001 conceptually but the spec re-logs in (independent).
- **Test data:**
  - Current password: `${ORANGEHRM_PASSWORD}`.
  - New password / Confirm password: `${ORANGEHRM_NEW_PASSWORD}` (default per doc: `admin1234`).
- **Selectors / contracts (UI):**
  - User dropdown: `page.locator('.oxd-userdropdown-tab')`.
  - Menu item: `page.getByRole('menuitem', { name: 'Change Password' })`.
  - Current Password input: label-anchored XPath `//label[normalize-space()='Current Password']/ancestor::div[contains(@class,'oxd-input-group')]//input`.
  - New Password input: label-anchored XPath `(//label[normalize-space()='Password']/ancestor::div[contains(@class,'oxd-input-group')]//input)[1]`.
  - Confirm Password input: label-anchored XPath `//label[normalize-space()='Confirm Password']/ancestor::div[contains(@class,'oxd-input-group')]//input`.
  - Save: `page.getByRole('button', { name: 'Save' })`.
  - Toast: `page.getByText('Successfully Saved')`.
  - URL pattern: `/.*\/pim\/updatePassword/`.
- **Steps:**
  1. Log in via the LoginPage (re-uses `loginAs(...)`).
  2. Click the user dropdown in the top right corner.
  3. Click the `Change Password` menu item.
  4. Wait for URL to match `/.*\/pim\/updatePassword/`.
  5. Fill Current Password.
  6. Fill new Password and Confirm Password.
  7. Click `Save`.
  8. Wait for the success toast.
- **Expected result:**
  1. Change Password page is reached (URL matches the pattern).
  2. Save returns to the same page with toast text `Successfully Saved` visible within 15 s.
  3. **No** validation error is shown on the form.
- **Postconditions / cleanup:** Demo site resets daily — no rollback required. Future runs can use either the original or new password (test reads from `.env`).
- **Independence:** Standalone (logs itself in).
- **Automation readiness:** **Yes** — Playwright (`change-password.spec.ts::TC-WEB-PASSWORD-001 …`).

### TC-WEB-ADMIN-001 — Search and update a username in Admin

- **Source:** External doc `WEB-ADMIN-001`.
- **Preconditions:** common.
- **Test data:**
  - Search username: `${ADMIN_SEARCH_USERNAME}` (default `Admin`).
  - New username: `${ADMIN_UPDATED_USERNAME}` (default `John Newman`).
  - **Clarification Needed (Q-1)** — the demo doc supplies `John Newman` (with a space). OrangeHRM may or may not allow whitespace in `Username`. The spec accepts either Save success **or** an inline validation error; if validation error, the test asserts the error message and records actual.
- **Selectors / contracts (UI):**
  - Side menu: `page.getByRole('link', { name: 'Admin' })`.
  - Search Username (list): `(//form//label[normalize-space()='Username']/ancestor::div[contains(@class,'oxd-input-group')]//input)[1]`.
  - Search button: `page.getByRole('button', { name: 'Search' })`.
  - Result row by username (XPath builder).
  - Pencil edit button inside the result row: `button:has(i.bi-pencil-fill)`.
  - Edit Username (form): `//form//label[normalize-space()='Username']/ancestor::div[contains(@class,'oxd-input-group')]//input`.
  - Save: `//form//button[@type='submit' and normalize-space()='Save']`.
  - Toast: `page.getByText('Successfully Updated')`.
  - URL patterns: list `/.*\/admin\/viewSystemUsers/`, edit `/.*\/admin\/saveSystemUser\/\d+/`.
- **Steps:**
  1. Log in.
  2. Click `Admin` in the side menu.
  3. Wait for `/.*\/admin\/viewSystemUsers/`.
  4. Type the search username, click `Search`.
  5. In the result row matching the search username, click the pencil edit button.
  6. Wait for `/.*\/admin\/saveSystemUser\/\d+/`.
  7. Clear the Username field, type `${ADMIN_UPDATED_USERNAME}`.
  8. Click `Save`.
- **Expected result:**
  1. Admin user list loads and search returns at least one row matching the search username.
  2. Edit form opens with URL matching `saveSystemUser/<numeric>`.
  3. After Save: success toast `Successfully Updated` appears **or** an inline validation error appears (Q-1). Test records which.
- **Postconditions / cleanup:** Demo site resets daily; if the username update succeeded, login may need to be done with the **new** username on subsequent runs — handled by `.env` value.
- **Independence:** Standalone.
- **Automation readiness:** **Yes** — Playwright (`admin-update-user.spec.ts::TC-WEB-ADMIN-001 …`).

### TC-WEB-PIM-001 — Add Employee with photo (with duplicate-ID retry)

- **Source:** External doc `WEB-PIM-001`.
- **Preconditions:** common; **plus** `${PIM_EMPLOYEE_PHOTO_PATH}` resolves to an existing local file. If absent, the spec **skips** with a clear reason — the demo asset (`resources/PROFILE.jpg`) is not committed.
- **Test data:**
  - First / middle / last name: `${PIM_EMPLOYEE_FIRST_NAME}` / `${PIM_EMPLOYEE_MIDDLE_NAME}` / `${PIM_EMPLOYEE_LAST_NAME}`.
  - Initial Employee Id: `${PIM_EMPLOYEE_ID}`.
  - Retry policy: up to **5** attempts; on each retry generate a unique numeric ID `<base>-<unix-ms>-<rand4>` truncated to 10 digits.
- **Selectors / contracts (UI):**
  - Side menu: `page.getByRole('link', { name: 'PIM' })`.
  - Add: `page.getByRole('button', { name: 'Add' }).first()`.
  - First / Middle / Last name placeholders.
  - Employee Id: label-anchored XPath.
  - Photo upload: `input[type='file']`.
  - Save: `//form//button[@type='submit' and normalize-space()='Save']`.
  - Duplicate-id banner: `page.getByText('Employee Id already exists')`.
  - Personal details URL: `/.*\/pim\/viewPersonalDetails\/empNumber\/\d+/`.
- **Steps:**
  1. Log in.
  2. Click `PIM` in the side menu.
  3. Click `Add` to open the Add Employee form.
  4. Fill First / Middle / Last name.
  5. Attach the photo file from `${PIM_EMPLOYEE_PHOTO_PATH}`.
  6. Fill Employee Id with the configured value.
  7. Click `Save`.
  8. If `Employee Id already exists` is visible within 5 s, generate a new ID, refill the field, click `Save` again. Repeat up to 5 times.
  9. Wait for personal details URL.
- **Expected result:**
  1. After the first successful Save (no duplicate-id banner), the page navigates to a personal-details URL containing `/empNumber/<digits>`.
  2. The new employee's first + last name are visible on the personal details page (smoke check via header text).
- **Postconditions / cleanup:** Demo site resets daily — created employee may persist until the next reset. No explicit cleanup attempted to keep the test idempotent across resets.
- **Independence:** Standalone.
- **Automation readiness:** **Yes** — Playwright (`pim-add-employee.spec.ts::TC-WEB-PIM-001 …`). **Skips** with `Missing PIM_EMPLOYEE_PHOTO_PATH file <path>` when the asset file is absent.

### TC-WEB-BUZZ-001 — Create a Buzz post with photo (Share button retry)

- **Source:** External doc `WEB-BUZZ-001`.
- **Preconditions:** common; **plus** `${BUZZ_PHOTO_PATH}` resolves to an existing local file. If absent, the spec **skips** with a clear reason — the demo asset (`resources/f50.jpg`) is not committed.
- **Test data:**
  - Post text: `${BUZZ_POST_TEXT}` (default per doc: `I have bought a new Ferrari F50 today! Here's a pic of her.`).
- **Selectors / contracts (UI):**
  - Side menu: `page.getByRole('link', { name: 'Buzz' })`.
  - Post input: `page.getByPlaceholder("What's on your mind?").first()`.
  - Share Photos button: `page.getByRole('button', { name: 'Share Photos' })`.
  - Modal dialog: `page.getByRole('dialog')`.
  - Modal Share button: `dialog.getByRole('button', { name: 'Share' })` — **may detach/re-render**, retry helper relocates before each click.
  - Post (publish) button: `page.getByRole('button', { name: 'Post' }).first()`.
  - Photo upload input inside the dialog: `input[type='file']`.
  - Verification: `page.getByText(postText, { exact: true }).first()`.
- **Steps:**
  1. Log in.
  2. Click `Buzz` in the side menu.
  3. Wait for `/.*\/buzz\/viewBuzz/`.
  4. Type the post text into the post input.
  5. Click `Share Photos` to open the modal.
  6. Attach the photo file from `${BUZZ_PHOTO_PATH}` to the dialog's file input.
  7. **Retry-click** the modal's Share button: re-locate `dialog.getByRole('button', { name: 'Share' })` and click; if the click fails because the element detached, repeat up to **5** times with a 250 ms gap. Use `expect.poll` so the gap is condition-based, not a blind sleep.
  8. Click the page-level `Post` button to publish.
  9. Verify the new post text appears in the feed.
- **Expected result:**
  1. Modal opens after clicking `Share Photos`.
  2. After the modal Share click, the dialog closes (no longer visible) within 10 s.
  3. After clicking page-level `Post`, the post text appears in the feed within 15 s.
- **Postconditions / cleanup:** Demo site resets daily; no rollback attempted.
- **Independence:** Standalone.
- **Automation readiness:** **Yes** — Playwright (`buzz-post.spec.ts::TC-WEB-BUZZ-001 …`). **Skips** with `Missing BUZZ_PHOTO_PATH file <path>` when the asset file is absent.

---

## 3. Gaps, ambiguities, and clarifications

Per `.cursor/rules/manual-qa-rules/05-output-review-rules.mdc` §5.

### Missing information

- **No `documents/input/SPEC*.md` for OrangeHRM exists.** This file is authored from the external boilerplate doc at `/Users/admin/Downloads/orangehrm-playwright-boilerplate-agent-instructions.md`, which we treat as the spec. **Deviation:** the kit normally requires `documents/input/SPEC-<FEATURE>.md` first; we proceeded under the pragmatic path approved in the delegation prompt and recorded the deviation here.
- **No `documents/output/Test Plan/TEST_PLAN_ORANGEHRM.md`** was authored in this pass. The detailed cases above + the requirement-coverage in §1 act as a minimal feature plan; the full `TEST_PLAN_ORANGEHRM.md` should be backfilled by the `qa-test-plan-and-reporting` skill in a future pass.

### Ambiguities (Clarification Needed)

| ID | Question | Where it bites | What we will NOT assume |
|----|----------|----------------|--------------------------|
| Q-1 | OrangeHRM Admin allows whitespace in `Username`. Is `John Newman` (with space) a valid username, or should the test assert a validation error? | TC-WEB-ADMIN-001 step 7. | We do **not** assume Save succeeds. The spec asserts the resulting state (toast vs error) and records actual. |
| Q-2 | What is the demo's daily reset cadence? After reset, the password set in TC-WEB-PASSWORD-001 is rolled back — if the same `.env` is reused across reset boundaries, login may use the wrong password. | TC-WEB-PASSWORD-001 + future TC-WEB-LOGIN-001 runs. | We do **not** auto-rotate `.env`; humans set it once. Test reads whatever the operator set. |
| Q-3 | Buzz: how many times can the modal Share button re-render before the demo gives up? | TC-WEB-BUZZ-001 step 7 retry budget. | We cap at 5 attempts and report failure with screenshot if exceeded. |
| Q-4 | PIM Employee Id maximum length on this build of OrangeHRM (and whether it must be numeric only). | TC-WEB-PIM-001 retry generator. | We default to 10-digit numeric IDs. If the SUT rejects, the duplicate-id retry loop will report the actual error. |

### Blocked or untestable scenarios

- Photo-upload flows for **TC-WEB-PIM-001** and **TC-WEB-BUZZ-001** are blocked when `automation/frontend/resources/PROFILE.jpg` / `f50.jpg` are absent (we do not commit binaries we did not author). Both specs skip with a reason; they do **not** fail the suite. See `automation/frontend/resources/README.md`.
- Negative auth coverage (invalid password, locked account, MFA, password complexity rules) is **out of scope** for this delegation — the source doc only lists 5 happy-path / retry scenarios. Add via `qa-manual-testcase-authoring` when needed.

### Assumptions explicitly avoided

- We do **not** assume any specific success-toast text beyond what the source doc lists (`Successfully Saved`, `Successfully Updated`).
- We do **not** assume the OrangeHRM dashboard contains specific widgets — only that the URL matches `/.*\/dashboard\/index/`.
- We do **not** assume Buzz photo upload succeeds when the file is missing — we skip.

### Coverage shape for in-scope flows

| Flow | Positive | Negative | Boundary | Integration | Notes |
|------|----------|----------|----------|-------------|-------|
| Login | TC-WEB-LOGIN-001 | — | — | — | External doc only specifies positive. Negative coverage marked Q for future authoring. |
| Change Password | TC-WEB-PASSWORD-001 | — | — | — | Same as above. |
| Admin user update | TC-WEB-ADMIN-001 | (Q-1) | — | — | Q-1 may turn into a negative case once clarified. |
| PIM add employee | TC-WEB-PIM-001 | duplicate-id retry handled inline | (Q-4) | — | Retry path is functional, not a separate negative case. |
| Buzz post | TC-WEB-BUZZ-001 | (Q-3) | — | — | Retry path inline. |

---

*Authoring conformance: this file follows `01-global-qa-rules.mdc` (source-bounded), `05-output-review-rules.mdc` (schema + gaps/questions), and `09-automation-readiness-rules.mdc` (TC-ID, layer, fixtures, selectors, deterministic expected results, traceability row, sub-case parameterisation as needed).*
