# Agent Instructions: Create OrangeHRM Playwright Automation Boilerplate

You are an automation framework generation agent. Your task is to create a reusable JavaScript Playwright automation boilerplate using the OrangeHRM demo application as the sample system under test.

## Goal

Create a clean, scalable UI automation framework for:

```text
https://opensource-demo.orangehrmlive.com
```

Use JavaScript, Node.js, and Playwright Test.

The framework must demonstrate good QA automation structure, including:

- Page Object Model
- Separate locators
- Separate reusable assertions
- Shared utilities
- Shared fixtures
- Environment-driven configuration
- TestRail integration structure
- Optional CQM reporter structure
- Demo OrangeHRM test cases

## Required Project Structure

Create this structure:

```text
config/
locators/
pages/
assertions/
utils/
fixtures/
tests/
resources/
reporters/
scripts/
testrail/
testcases.md
playwright.config.js
package.json
.env.example
.gitignore
README.md
```

## Core Design Rules

Use JavaScript only, not TypeScript.

Keep responsibilities separated:

- `locators/` contains selector-only files.
- `pages/` contains page actions and workflows.
- `assertions/` contains Playwright `expect` assertions.
- `tests/` contains readable test steps using `test.step`.
- `utils/` contains common helpers such as waits and element actions.
- `fixtures/` creates shared page object fixtures.
- `config/` reads `.env` and constants.
- `reporters/` contains custom TestRail and CQM reporters.
- `scripts/` contains execution scripts for integrations.

Do not hardcode credentials inside test files.

Use `.env.example` for sample values only.

Never commit real `.env`, `.npmrc`, `.pem`, `node_modules`, `test-results`, or reports.

## Demo Test Cases To Automate

Create these OrangeHRM tests:

1. `WEB-LOGIN-001`
   - Login with valid credentials.
   - Verify dashboard loads.

2. `WEB-PASSWORD-001`
   - Login.
   - Open profile menu.
   - Open Change Password page.
   - Submit password change.
   - Verify success message.

3. `WEB-ADMIN-001`
   - Login.
   - Open Admin module.
   - Search user by username.
   - Open matching user record.
   - Update username.
   - Verify success message.

4. `WEB-PIM-001`
   - Login.
   - Open PIM module.
   - Open Add Employee.
   - Fill employee name and employee ID.
   - Upload profile photo.
   - Save employee.
   - If employee ID already exists, retry with generated ID.
   - Verify personal details page loads.

5. `WEB-BUZZ-001`
   - Login.
   - Open Buzz module.
   - Create a Buzz post with photo.
   - Handle modal Share button re-rendering with retry.
   - Verify post text appears in feed.

## OrangeHRM Locator Guidance

Use stable Playwright locators wherever possible. Prefer `getByRole`, `getByPlaceholder`, `getByText`, and label-based XPath over absolute XPath.

### Routes And URL Patterns

Use these routes and URL checks:

```js
const routes = {
  loginPath: '/web/index.php/auth/login',
  changePasswordPath: '/web/index.php/pim/updatePassword',
  adminUserManagementPath: '/web/index.php/admin/viewSystemUsers',
  pimModulePath: '/web/index.php/pim/viewPimModule',
  pimAddEmployeePath: '/web/index.php/pim/addEmployee',
  buzzPath: '/web/index.php/buzz/viewBuzz',
  dashboardUrlPattern: /.*\/dashboard\/index/,
  changePasswordUrlPattern: /.*\/pim\/updatePassword/,
  adminUserManagementUrlPattern: /.*\/admin\/viewSystemUsers/,
  adminUserEditUrlPattern: /.*\/admin\/saveSystemUser\/\d+/,
  pimEmployeeListUrlPattern: /.*\/pim\/viewEmployeeList/,
  pimAddEmployeeUrlPattern: /.*\/pim\/addEmployee/,
  pimPersonalDetailsUrlPattern: /.*\/pim\/viewPersonalDetails\/empNumber\/\d+/,
  buzzUrlPattern: /.*\/buzz\/viewBuzz/
};
```

### Login Page Locators

Use these locators:

```js
const usernameInput = page.getByPlaceholder('Username');
const passwordInput = page.getByPlaceholder('Password');
const loginButton = page.getByRole('button', { name: 'Login' });
```

### Common Dashboard Navigation Locators

Use side menu links by accessible role/name:

```js
const adminMenuItem = page.getByRole('link', { name: 'Admin' });
const pimMenuItem = page.getByRole('link', { name: 'PIM' });
const buzzMenuItem = page.getByRole('link', { name: 'Buzz' });
```

### Change Password Page Locators

Use the user dropdown CSS selector and menu item role:

```js
const userDropdownTab = page.locator('.oxd-userdropdown-tab');
const changePasswordMenuItem = page.getByRole('menuitem', { name: 'Change Password' });
```

Use label-based XPath for password fields because the inputs do not have unique placeholders:

```js
const currentPasswordInput = page.locator(
  "xpath=//label[normalize-space()='Current Password']/ancestor::div[contains(@class,'oxd-input-group')]//input"
);

const newPasswordInput = page.locator(
  "xpath=(//label[normalize-space()='Password']/ancestor::div[contains(@class,'oxd-input-group')]//input)[1]"
);

const confirmPasswordInput = page.locator(
  "xpath=//label[normalize-space()='Confirm Password']/ancestor::div[contains(@class,'oxd-input-group')]//input"
);

const saveButton = page.getByRole('button', { name: 'Save' });
const successToast = page.getByText('Successfully Saved');
```

### Admin User Management Locators

Use search-first behavior. Do not directly edit a user without searching first.

```js
const searchUsernameInput = page.locator(
  "xpath=(//form//label[normalize-space()='Username']/ancestor::div[contains(@class,'oxd-input-group')]//input)[1]"
);

const editUsernameInput = page.locator(
  "xpath=//form//label[normalize-space()='Username']/ancestor::div[contains(@class,'oxd-input-group')]//input"
);

const searchButton = page.getByRole('button', { name: 'Search' });
const saveButton = page.locator("//form//button[@type='submit' and normalize-space()='Save']");
const successToast = page.getByText('Successfully Updated');
```

Find the result row by username and click the pencil edit button inside that row:

```js
function resultRowByUsername(username) {
  return page
    .locator(
      `xpath=//div[contains(@class,'oxd-table-body')]//div[contains(@class,'oxd-table-row')][.//div[normalize-space()='${username}']]`
    )
    .first();
}

function editButtonForUsername(username) {
  return resultRowByUsername(username).locator('button:has(i.bi-pencil-fill)');
}
```

### PIM Add Employee Locators

Use placeholders for employee name fields:

```js
const addButton = page.getByRole('button', { name: 'Add' }).first();
const firstNameInput = page.getByPlaceholder('First Name');
const middleNameInput = page.getByPlaceholder('Middle Name');
const lastNameInput = page.getByPlaceholder('Last Name');
```

Use label-based XPath for employee ID:

```js
const employeeIdInput = page.locator(
  "xpath=//label[normalize-space()='Employee Id']/ancestor::div[contains(@class,'oxd-input-group')]//input"
);

const photoUploadInput = page.locator("input[type='file']");
const saveButton = page.locator("//form//button[@type='submit' and normalize-space()='Save']");
const duplicateEmployeeIdMessage = page.getByText('Employee Id already exists');
```

If `Employee Id already exists` appears after save, generate a new ID and retry save.

### Buzz Page Locators

Use these locators:

```js
const postInput = page.getByPlaceholder("What's on your mind?").first();
const sharePhotosButton = page.getByRole('button', { name: 'Share Photos' });
const photoDialog = page.getByRole('dialog');
const modalShareButton = photoDialog.getByRole('button', { name: 'Share' });
const postButton = page.getByRole('button', { name: 'Post' }).first();
const photoUploadInput = page.locator("input[type='file']");
```

For Buzz, the modal `Share` button can detach/re-render. Implement a retry helper that re-locates `photoDialog.getByRole('button', { name: 'Share' })` before each click attempt.

Verify the created post with:

```js
page.getByText(postText, { exact: true }).first();
```

## Test Style

Each test title must include the automation case ID.

Example:

```js
test('WEB-LOGIN-001 @smoke user can log in with valid credentials', async ({ loginPage, page }) => {
  await test.step('Open the OrangeHRM login page', async () => {
    await loginPage.navigate();
  });

  await test.step('Log in with valid admin credentials', async () => {
    await loginPage.loginAs(env.username, env.password);
  });

  await test.step('Verify the dashboard is displayed', async () => {
    await LoginAssertions.assertDashboardLoaded(loginPage, page);
  });
});
```

Assertions should not be written directly in specs unless absolutely necessary. Put them in the `assertions/` folder.

## Required Environment Variables

Create `.env.example` with placeholder/demo values:

```env
BASE_URL=https://opensource-demo.orangehrmlive.com
ORANGEHRM_USERNAME=Admin
ORANGEHRM_PASSWORD=admin123
ORANGEHRM_NEW_PASSWORD=admin1234

ADMIN_SEARCH_USERNAME=Admin
ADMIN_UPDATED_USERNAME=John Newman

PIM_EMPLOYEE_FIRST_NAME=John
PIM_EMPLOYEE_MIDDLE_NAME=C
PIM_EMPLOYEE_LAST_NAME=Newman
PIM_EMPLOYEE_ID=6767
PIM_EMPLOYEE_PHOTO_PATH=resources\PROFILE.jpg

BUZZ_POST_TEXT=I have bought a new Ferrari F50 today! Here's a pic of her.
BUZZ_PHOTO_PATH=resources\f50.jpg

HEADLESS=false

TESTRAIL_INTEGRATION=false
TESTRAIL_URL=https://example.testrail.io
TESTRAIL_PROJECT_ID=your-project-id
TESTRAIL_USERNAME=your-email@example.com
TESTRAIL_PASSWORD=your-password-or-api-key
TESTRAIL_PROJECT_NAME=sample project
TESTRAIL_RUN_NAME=OrangeHRM Playwright Automated Run
TESTRAIL_ENVIRONMENT=local
TESTRAIL_TESTCASES_FILE=testcases.md

CQM_INTEGRATION=0
CQM_TIMEZONE=Asia/Karachi
AWS_SECRET_NAME=your-secret-name
AWS_REGION=us-east-2
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_SESSION_TOKEN=your-session-token-if-required
SSH_HOST=your-ssh-host
SSH_PORT=22
SSH_USER=ubuntu
SSH_KEY_PATH=bastionhost-ohio.pem
COMPONENT_KEY=your-component-key
COMMIT_ID=your-commit-id
```

## Playwright Configuration

`playwright.config.js` should:

- Use `config/env.js`.
- Set `testDir` to `./tests`.
- Use Chromium.
- Enable screenshot/video/trace on failure.
- Add TestRail reporter only when `TESTRAIL_INTEGRATION=true`.
- Add CQM reporter only when `CQM_INTEGRATION=1`.

## TestRail Integration Requirements

Use `testcases.md` as the source of truth.

Create markdown test cases with IDs:

```text
WEB-LOGIN-001
WEB-PASSWORD-001
WEB-ADMIN-001
WEB-PIM-001
WEB-BUZZ-001
```

Create TestRail modules:

```text
testrail/client/
testrail/config/
testrail/importer/
testrail/mappingStore/
testrail/mdParser/
testrail/resultPublisher/
testrail/runCreator/
```

Use these mapping files:

```text
testrail/mappingStore/caseMapping.json
testrail/mappingStore/runContext.json
```

They should start as:

```json
{}
```

Behavior:

- `npm run testrail:import` reads `testcases.md`, creates/updates cases in TestRail, and writes `caseMapping.json`.
- `npm run testrail:create-run` creates a TestRail run and writes `runContext.json`.
- `npm run testrail:execute` imports cases, creates run, executes tests, and publishes results.

The TestRail run name must be dynamic:

```text
TESTRAIL_RUN_NAME - environment - timestamp
```

Example:

```text
OrangeHRM Playwright Automated Run - local - 2026-04-30 15:00:00
```

The TestRail result comment should include:

- Automation case ID
- Test title
- Step-by-step Playwright `test.step` log
- Failed step name if failed
- Error message
- Local screenshot/video paths if available

## CQM Integration Requirements

Create a CQM reporter that:

- Runs only when `CQM_INTEGRATION=1`.
- Reads AWS, SSH, component key, and commit ID from env.
- Uses one main component key:

```env
COMPONENT_KEY=your-component-key
```

- Uses `COMMIT_ID` from env first.
- If `COMMIT_ID` is missing, fallback to Git commit ID.
- Publishes:
  - total test count
  - passed count
  - failed count
  - skipped count
  - test case execution details

Do not require separate `COMPONENT_KEY_UI` and `COMPONENT_KEY_API` unless used as optional fallback.

## Package Scripts

Create these scripts:

```json
{
  "test": "playwright test",
  "test:smoke": "playwright test --grep @smoke",
  "test:headed": "playwright test --headed",
  "test:ui": "playwright test --ui",
  "test:debug": "playwright test --debug",
  "report": "playwright show-report",
  "testrail:import": "node scripts/testrail-import.js",
  "testrail:create-run": "node scripts/testrail-create-run.js",
  "testrail:execute": "node scripts/testrail-execute.js"
}
```

## README Requirements

README must explain:

- Project purpose
- Stack
- Folder structure
- Setup steps
- Running tests
- TestRail workflow
- CQM workflow
- Environment flags
- Secret files that should not be committed
- How another person can pull and run the project

Include this note:

```text
For normal local runs, keep TESTRAIL_INTEGRATION=false and CQM_INTEGRATION=0.
```

## Git Ignore Requirements

`.gitignore` must include:

```text
node_modules/
playwright-report/
test-results/
blob-report/
.env
.env.local
.npmrc
*.pem
.idea/
debug.log
```

## Validation

After generation, run:

```bash
npm install
npx playwright install
npx playwright test --workers=1
```

Expected result:

```text
5 passed
```

If integration flags are disabled, the test run must not publish to TestRail or CQM.
