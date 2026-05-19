# OrangeHRM Automation

Reusable Playwright JavaScript boilerplate for OrangeHRM UI automation.

## Stack

- JavaScript
- Node.js
- Playwright Test

## Project Structure

- `config/` for environment and framework constants
- `locators/` for selector-only modules
- `pages/` for page actions
- `assertions/` for reusable Playwright assertions
- `utils/` for reusable helpers
- `fixtures/` for shared Playwright test fixtures
- `tests/` for automation specs
- `resources/` for upload test data such as images
- `reporters/` for TestRail and CQM Playwright reporters
- `scripts/` for TestRail import, run creation, and execution commands
- `testrail/` for TestRail API client, markdown parser, mapping store, and result publisher
- `testcases.md` for markdown-based TestRail test case definitions

## Setup

1. Install Node.js 20 LTS or 22 LTS.
2. Install dependencies:
   - `npm install`
3. Install Playwright browsers:
   - `npx playwright install`
4. Copy `.env.example` to `.env` and update values if needed.

## Run Tests

- `npm test`
- `npm run test:smoke`
- `npm run test:headed`
- `npm run test:ui`
- `npm run report`

## TestRail Integration

TestRail integration is driven by `testcases.md`.

Flow:

1. Write or generate structured test cases in `testcases.md`.
2. Import the markdown cases into TestRail.
3. Store the mapping between automation Case IDs and TestRail case IDs.
4. Create a TestRail run.
5. Execute Playwright tests.
6. Publish results back to the created TestRail run.

The markdown Case ID is the automation traceability key:

```md
## Test Case ID: WEB-LOGIN-001
Title: Verify login with valid credentials
Module: Authentication
Actor: Admin User
Label: Functional
```

The matching Playwright test title should include the same ID:

```js
test('WEB-LOGIN-001 user can log in with valid credentials', async ({ loginPage }) => {
  // test steps
});
```

TestRail publishing is controlled by `.env`:

```env
TESTRAIL_INTEGRATION=false
TESTRAIL_URL=https://vdqa.testrail.io
TESTRAIL_PROJECT_ID=88
TESTRAIL_USERNAME=your-email@example.com
TESTRAIL_PASSWORD=your-password-or-api-key
TESTRAIL_PROJECT_NAME=sample project
TESTRAIL_RUN_NAME=OrangeHRM Playwright Automated Run
TESTRAIL_ENVIRONMENT=local
TESTRAIL_TESTCASES_FILE=testcases.md
```

`TESTRAIL_RUN_NAME` is the base name. The framework creates the actual TestRail run name dynamically by appending the environment and timestamp, for example:

```text
OrangeHRM Playwright Automated Run - local - 2026-04-28 17:46:00
```

Keep `TESTRAIL_INTEGRATION=false` for normal local runs.

Useful commands:

```bat
npm run testrail:import
npm run testrail:create-run
npm run testrail:execute
```

`testrail:import` reads `testcases.md`, creates or updates cases in TestRail, and writes `testrail/mappingStore/caseMapping.json`.

`testrail:create-run` creates a TestRail run using the mapped cases and writes `testrail/mappingStore/runContext.json`.

`testrail:execute` runs import, creates a run, executes Playwright, and publishes results for tests with matching markdown Case IDs.

Tests without a mapped Case ID still run normally but are skipped by the TestRail reporter.

## CQM Integration

CQM publishing is controlled by `.env`:

```env
CQM_INTEGRATION=0
CQM_TIMEZONE=Asia/Karachi
AWS_SECRET_NAME=prod/sonarmetrics/cqm_automation_qa
AWS_REGION=us-east-2
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_SESSION_TOKEN=your-session-token-if-required
SSH_HOST=3.139.139.67
SSH_PORT=22
SSH_USER=ubuntu
SSH_KEY_PATH=bastionhost-ohio.pem
COMPONENT_KEY=your-component-key
COMMIT_ID=your-commit-id
```

Set `CQM_INTEGRATION=1` only when you want Playwright to publish results through `reporters/cqmReporter.js`.

## IntelliJ / Execution

Use a Node.js interpreter for this project, not a Java SDK or compiler.
