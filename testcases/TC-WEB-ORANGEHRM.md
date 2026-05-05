# TC-WEB-ORANGEHRM — OrangeHRM Demo, Frontend (Playwright) Suite

| Field | Value |
|---|---|
| Source spec | `documents/input/PROJECT_CONTEXT.md` (§4) and the external intake `orangehrm-playwright-boilerplate-agent-instructions.md` |
| Module / SUT | OrangeHRM Open Source Demo — `https://opensource-demo.orangehrmlive.com` |
| Layer | Web UI |
| Automation target | `automation/frontend/` (Playwright + TypeScript) |
| Owner | QA Automation |

---

## TC-WEB-LOGIN-001 — Log in with valid Admin credentials

| Field | Value |
|---|---|
| **Title** | Admin user can log in with valid credentials and reach the Dashboard |
| **Priority** | P0 (smoke) |
| **Type** | Functional / Positive |
| **Module** | Authentication |
| **Source reference** | Source doc §"Demo Test Cases", `WEB-LOGIN-001`; routes block (`/web/index.php/auth/login`, `/.*\/dashboard\/index/`) |
| **Spec gaps** | See *Gaps & Questions* §G-1 |

**Preconditions**

- The OrangeHRM demo site is reachable from the runner.
- Env vars set in `automation/frontend/.env` (or cascaded `.env` per kit rule §1):
  - `BASE_URL = https://opensource-demo.orangehrmlive.com`
  - `ORANGEHRM_USERNAME = Admin`
  - `ORANGEHRM_PASSWORD = admin123`
- No active session (fresh browser context — Playwright default).

**Test data**

| Field | Value |
|---|---|
| Username | `Admin` (env: `ORANGEHRM_USERNAME`) |
| Password | `admin123` (env: `ORANGEHRM_PASSWORD`) |

**Steps**

| # | Step | Expected result |
|---|---|---|
| 1 | Navigate to `BASE_URL + /web/index.php/auth/login`. | The login form is displayed with **Username** and **Password** fields and a **Login** button (`getByRole('button', { name: 'Login' })`). |
| 2 | Type the value of `ORANGEHRM_USERNAME` into `getByPlaceholder('Username')` (clear first). | Field shows the typed username; no validation error. |
| 3 | Type the value of `ORANGEHRM_PASSWORD` into `getByPlaceholder('Password')` (clear first). | Field shows the masked password; no validation error. |
| 4 | Click the **Login** button. | The browser navigates to a URL matching `/.*\/dashboard\/index/` within the configured navigation timeout. |
| 5 | Observe the post-login page. | Dashboard content is loaded (any one of: side menu visible with "Admin"/"PIM"/"Buzz" links, user dropdown `.oxd-userdropdown-tab` visible). |

**Expected result (overall)**

- Final URL matches `/.*\/dashboard\/index/`.
- The user dropdown trigger (`.oxd-userdropdown-tab`) is visible.

**Postconditions / cleanup**

- Browser context is discarded by Playwright at end of test (no manual logout required).

**Automation readiness**

| Field | Value |
|---|---|
| ToBeAutomated | **Yes** |
| Target layer | Playwright (TypeScript) — `automation/frontend/tests/orangehrm/login.spec.ts` |
| Notes | Smoke-tagged. No external fixture required beyond credentials. |

---

## TC-WEB-PASSWORD-001 — Change own password from profile menu

| Field | Value |
|---|---|
| **Title** | Logged-in admin can change their password and see the success toast |
| **Priority** | P1 |
| **Type** | Functional / Positive |
| **Module** | My Account → Change Password |
| **Source reference** | Source doc `WEB-PASSWORD-001`; locators block `userDropdownTab`, `changePasswordMenuItem`, label-XPath inputs, `successToast = getByText('Successfully Saved')`. |
| **Spec gaps** | See *Gaps & Questions* §G-2 |

**Preconditions**

- `TC-WEB-LOGIN-001` step set is reusable (login fixture).
- Env vars: `ORANGEHRM_USERNAME`, `ORANGEHRM_PASSWORD`, `ORANGEHRM_NEW_PASSWORD`.
- Vendor demo: the password change is *not* persisted across the periodic data
  reset, so the test does not need to re-set the original password.

**Test data**

| Field | Value |
|---|---|
| Current password | `admin123` (env: `ORANGEHRM_PASSWORD`) |
| New password | `admin1234` (env: `ORANGEHRM_NEW_PASSWORD`) |
| Confirm password | `admin1234` (same env var) |

**Steps**

| # | Step | Expected result |
|---|---|---|
| 1 | Log in as `Admin` (reuse `LoginPage.loginAs(...)`). | Dashboard loaded (per TC-WEB-LOGIN-001). |
| 2 | Click `.oxd-userdropdown-tab`. | Profile menu opens with menu items including **Change Password**. |
| 3 | Click `getByRole('menuitem', { name: 'Change Password' })`. | URL matches `/.*\/pim\/updatePassword/`; the form shows three password fields (Current / Password / Confirm Password). |
| 4 | Clear and fill `Current Password` (label-based XPath). | Field accepts input; no inline error. |
| 5 | Clear and fill `Password` (first label-based XPath match). | Field accepts input. |
| 6 | Clear and fill `Confirm Password` (label-based XPath). | Field accepts input. |
| 7 | Click `getByRole('button', { name: 'Save' })`. | A toast `getByText('Successfully Saved')` becomes visible within `actionTimeout`. |

**Expected result (overall)**

- The "Successfully Saved" toast is visible after Save.

**Postconditions / cleanup**

- None required. Vendor demo resets data periodically.

**Automation readiness**

| Field | Value |
|---|---|
| ToBeAutomated | **Yes** |
| Target layer | Playwright — `automation/frontend/tests/orangehrm/change-password.spec.ts` |
| Notes | The toast disappears quickly; assert with `expect(...).toBeVisible({ timeout })` (auto-retrying), not `waitForTimeout`. |

---

## TC-WEB-ADMIN-001 — Search and rename a system user (Admin → User Management)

| Field | Value |
|---|---|
| **Title** | Admin can search a system user by username and update the username from the edit form |
| **Priority** | P1 |
| **Type** | Functional / Positive |
| **Module** | Admin → User Management |
| **Source reference** | Source doc `WEB-ADMIN-001`; locators `searchUsernameInput`, `editUsernameInput`, row-by-username XPath, `successToast = getByText('Successfully Updated')`. |
| **Spec gaps** | See *Gaps & Questions* §G-3 |

**Preconditions**

- Logged in as `Admin` (login fixture).
- Env vars: `ADMIN_SEARCH_USERNAME` (existing username to find), `ADMIN_UPDATED_USERNAME` (the new username to write).
- The vendor demo always ships with at least one user matching `ADMIN_SEARCH_USERNAME=Admin`.

**Test data**

| Field | Value |
|---|---|
| Search username | `Admin` (env: `ADMIN_SEARCH_USERNAME`) |
| New username | `John Newman` (env: `ADMIN_UPDATED_USERNAME`) |

**Steps**

| # | Step | Expected result |
|---|---|---|
| 1 | From dashboard, click the side-menu link `Admin` (`getByRole('link', { name: 'Admin' })`). | URL matches `/.*\/admin\/viewSystemUsers/`; a search form with a "Username" label is visible. |
| 2 | Clear and fill the search Username input (first label-XPath match). | Field accepts input. |
| 3 | Click `getByRole('button', { name: 'Search' })`. | One or more result rows appear. The row whose cell text matches `ADMIN_SEARCH_USERNAME` is present. |
| 4 | Within that row, click the pencil edit button (`button:has(i.bi-pencil-fill)`). | URL matches `/.*\/admin\/saveSystemUser\/\d+/`; an edit form with a "Username" label is visible. |
| 5 | Clear and fill the edit Username input with `ADMIN_UPDATED_USERNAME`. | Field shows the new value. |
| 6 | Click the form's Save button (`form//button[@type='submit' and normalize-space()='Save']`). | A toast `getByText('Successfully Updated')` becomes visible. |

**Expected result (overall)**

- The "Successfully Updated" toast is visible after Save.

**Postconditions / cleanup**

- None — the vendor demo resets data periodically; restoring the original
  username is not required for the kit baseline. (See *Gaps & Questions* §G-3.)

**Automation readiness**

| Field | Value |
|---|---|
| ToBeAutomated | **Yes** |
| Target layer | Playwright — `automation/frontend/tests/orangehrm/admin-update-user.spec.ts` |
| Notes | Search-first behavior is mandatory (per source doc) — never edit a user without searching. |

---

## TC-WEB-PIM-001 — Add a new employee with profile photo (with duplicate-id retry)

| Field | Value |
|---|---|
| **Title** | Admin can add a new employee in PIM with a profile photo, retrying on duplicate Employee Id, and lands on the Personal Details page |
| **Priority** | P1 |
| **Type** | Functional / Positive + recovery |
| **Module** | PIM → Add Employee |
| **Source reference** | Source doc `WEB-PIM-001`; locators `addButton`, `firstNameInput`, `middleNameInput`, `lastNameInput`, `employeeIdInput` (label-XPath), `photoUploadInput`, `duplicateEmployeeIdMessage = getByText('Employee Id already exists')`. |
| **Spec gaps** | See *Gaps & Questions* §G-4 |

**Preconditions**

- Logged in as `Admin`.
- Env vars: `PIM_EMPLOYEE_FIRST_NAME`, `PIM_EMPLOYEE_MIDDLE_NAME`, `PIM_EMPLOYEE_LAST_NAME`, `PIM_EMPLOYEE_ID`, `PIM_EMPLOYEE_PHOTO_PATH`.
- The photo file at `PIM_EMPLOYEE_PHOTO_PATH` exists on disk. **If missing,
  the spec must `test.skip(...)` with a reason naming the env var, not fail.**
- Maximum retry attempts on duplicate Employee Id: **5**.

**Test data**

| Field | Value |
|---|---|
| First name | `John` (env) |
| Middle name | `C` (env) |
| Last name | `Newman` (env) |
| Initial Employee Id | `6767` (env) |
| Photo | resolved path of `PIM_EMPLOYEE_PHOTO_PATH` |

**Steps**

| # | Step | Expected result |
|---|---|---|
| 1 | From dashboard, click `getByRole('link', { name: 'PIM' })`. | URL matches `/.*\/pim\/viewPimModule/` (or `/pim\/viewEmployeeList/`). |
| 2 | Click the page's first `getByRole('button', { name: 'Add' })`. | URL matches `/.*\/pim\/addEmployee/`; the Add Employee form is visible. |
| 3 | Fill First Name / Middle Name / Last Name (clear each first). | Fields accept input. |
| 4 | If `PIM_EMPLOYEE_PHOTO_PATH` resolves to an existing file, set it on the file input (`input[type='file']`). | File input shows the file is attached. |
| 5 | Clear and fill `Employee Id` (label-XPath) with the current candidate id (initially `PIM_EMPLOYEE_ID`). | Field shows the candidate id. |
| 6 | Click the form's Save button. | One of: (a) URL navigates to `/.*\/pim\/viewPersonalDetails\/empNumber\/\d+/` → success; (b) `getByText('Employee Id already exists')` becomes visible → conflict, regenerate id and retry from step 5 (max 5 retries). |
| 7 | After success, observe the page. | URL matches `/.*\/pim\/viewPersonalDetails\/empNumber\/\d+/` and the Personal Details form is visible. |

**Expected result (overall)**

- After at most 5 attempts the employee is created and the URL matches
  `/.*\/pim\/viewPersonalDetails\/empNumber\/\d+/`.

**Postconditions / cleanup**

- None for the kit baseline; demo resets data periodically. (See §G-4.)

**Automation readiness**

| Field | Value |
|---|---|
| ToBeAutomated | **Yes** |
| Target layer | Playwright — `automation/frontend/tests/orangehrm/pim-add-employee.spec.ts` |
| Notes | Retry loop must use a deterministic exit condition (`expect(duplicateEmployeeIdMessage).not.toBeVisible({ timeout })` after Save), **not** `waitForTimeout`. Photo upload step skips cleanly if file missing. |

---

## TC-WEB-BUZZ-001 — Create a Buzz post with a photo (with Share-button re-render retry)

| Field | Value |
|---|---|
| **Title** | Admin can create a Buzz post with text and a photo and see the post appear in the feed |
| **Priority** | P2 |
| **Type** | Functional / Positive + recovery |
| **Module** | Buzz |
| **Source reference** | Source doc `WEB-BUZZ-001`; locators `postInput`, `sharePhotosButton`, `photoDialog`, `modalShareButton`, `postButton`, `photoUploadInput`. |
| **Spec gaps** | See *Gaps & Questions* §G-5 |

**Preconditions**

- Logged in as `Admin`.
- Env vars: `BUZZ_POST_TEXT`, `BUZZ_PHOTO_PATH`.
- The photo file at `BUZZ_PHOTO_PATH` exists on disk. **If missing, spec
  `test.skip(...)`.**
- Modal Share button retry: max **5** attempts (re-locate then click).

**Test data**

| Field | Value |
|---|---|
| Post text | `I have bought a new Ferrari F50 today! Here's a pic of her.` (env: `BUZZ_POST_TEXT`) |
| Photo | resolved path of `BUZZ_PHOTO_PATH` |

**Steps**

| # | Step | Expected result |
|---|---|---|
| 1 | From dashboard, click `getByRole('link', { name: 'Buzz' })`. | URL matches `/.*\/buzz\/viewBuzz/`. |
| 2 | Clear and fill the first `getByPlaceholder("What's on your mind?")` with `BUZZ_POST_TEXT`. | Field accepts input. |
| 3 | Click `getByRole('button', { name: 'Share Photos' })`. | A modal dialog (`getByRole('dialog')`) appears; inside it, a file input is present. |
| 4 | Inside the dialog, set the file input (`input[type='file']`) to `BUZZ_PHOTO_PATH`. | The dialog renders a thumbnail / file list (state varies by build — assert that the dialog's Share button becomes enabled within `actionTimeout`). |
| 5 | Click the dialog's Share button (`photoDialog.getByRole('button', { name: 'Share' })`). If the click throws because the element re-rendered, **re-locate** the button and retry up to 5 times (poll-based helper, no fixed sleep). | The dialog closes. |
| 6 | Click the page's first `getByRole('button', { name: 'Post' })`. | The post is submitted. |
| 7 | Observe the feed. | `page.getByText(BUZZ_POST_TEXT, { exact: true }).first()` becomes visible within the configured timeout. |

**Expected result (overall)**

- A post containing exactly `BUZZ_POST_TEXT` is visible in the feed.

**Postconditions / cleanup**

- None for the kit baseline; demo resets data periodically. (See §G-5.)

**Automation readiness**

| Field | Value |
|---|---|
| ToBeAutomated | **Yes** |
| Target layer | Playwright — `automation/frontend/tests/orangehrm/buzz-post.spec.ts` |
| Notes | The Share-button retry is a `expect.poll`-based helper (`relocateAndClick`) — never `waitForTimeout`. |

---

## Gaps & Questions (mandatory section per `manual-qa-rules/05-output-review-rules.mdc`)

### G-1 (TC-WEB-LOGIN-001)

- **Negative cases not in scope of this delivery.** Source doc only specifies
  the positive login. Lockout, captcha, error messages for wrong password, and
  empty-field validation are **not specified** in the intake doc and are not
  authored here. **Clarification needed** for whether the kit should add them
  in a follow-up.

### G-2 (TC-WEB-PASSWORD-001)

- **Negative password-policy cases (mismatch, too short, repeats current,
  blank fields)** are not specified in the intake doc. Not authored.
  **Clarification needed.**
- **Re-login with new password** is not specified. The vendor demo resets
  data, so verifying the new password works is unstable across runs. Not
  asserted here. **Clarification needed.**

### G-3 (TC-WEB-ADMIN-001)

- **Restoring the original username** is not specified. Because the vendor
  demo is shared and resets periodically, restoring is intentionally skipped.
  In a real (private) environment this should be done in an `afterEach`.
  **Clarification needed.**
- **Validation cases** (empty username, duplicate username, role/status
  changes) are not in the intake doc. Not authored.
- **Edit form save URL** — the source doc gives `/.*\/admin\/saveSystemUser\/\d+/`
  for the edit page, but the success URL after Save is not stated. Asserted
  only on the toast, not on URL change after Save.

### G-4 (TC-WEB-PIM-001)

- **Retry budget (5)** for duplicate Employee Id is not specified by the
  intake doc; chosen pragmatically. **Clarification needed.**
- **Cleanup** — newly created employees are not deleted (vendor demo resets);
  in a real env this must be added.
- **Field-level validation** (required name fields, ID format) not in scope.

### G-5 (TC-WEB-BUZZ-001)

- **Retry budget (5)** for the modal Share button is not specified; chosen
  pragmatically. **Clarification needed.**
- **Modal Share-button enabled state** — the source doc says the Share button
  re-renders, but does not state whether it is initially disabled until the
  file is processed. The page object treats it defensively (poll for visible +
  enabled, then click).
- **Post deletion / cleanup** is not specified. Vendor demo resets data;
  cleanup not implemented.

### General

- **Cross-browser** beyond Chromium is not in scope.
- **Responsive / mobile viewport** is not in scope.
- **Accessibility / a11y assertions** are not in scope.
- **Performance budgets** are not in scope.
