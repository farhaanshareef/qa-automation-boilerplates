# OrangeHRM Playwright Automation (JavaScript)

**Branch:** `FE-Boilerplate` — frontend UI automation under **`automation/frontend/`** only.

Reusable Playwright **JavaScript** boilerplate for OrangeHRM UI automation.

## Stack

- JavaScript (Node.js 20+)
- Playwright Test
- Page Object Model + separated locators + assertions

## Project structure

```
automation/frontend/
  config/          # env accessor + constants
  locators/        # selectors only
  pages/           # page actions
  assertions/      # reusable expect helpers
  utils/           # wait + element helpers
  fixtures/        # Playwright fixtures (loginPage, etc.)
  tests/           # *.spec.js
  resources/       # upload fixtures (images)
  reporters/       # TestRail + CQM
  scripts/         # TestRail import / create-run / execute
  testrail/        # client, parser, mapping store
  testcases.md     # TestRail markdown source
  playwright.config.js
```

Reports: **`automation/reports/playwright-html/`**

## Setup

```bash
cd automation/frontend
npm install
npx playwright install
cp .env.example .env
```

## Run tests

| Command | Description |
|---------|-------------|
| `npm test` | All specs (reporters from `playwright.config.js`) |
| `npm run test:smoke` | `@smoke` only |
| `npm run test:headed` | Headed browser |
| `npm run test:ui` | Playwright UI mode |
| `npm run test:debug` | Inspector attached |
| `npm run report` | Open last HTML report |

Headless:

```bash
HEADLESS=true npm test
```

> Do not pass `--reporter=…` on the CLI — it overrides config and disables TestRail/CQM reporters.

### TestRail + CQM

```bash
npm run testrail:execute
```

Or step by step:

```bash
npm run testrail:import && npm run testrail:create-run && npm test
```

Set `TESTRAIL_INTEGRATION=true` (and `CQM_INTEGRATION=1` if needed) in `.env`.

Traceability: Case IDs in `testcases.md` must match Playwright test titles (e.g. `WEB-LOGIN-001`).

**TestRail import:** use `Type: Functional Web` and `Automated: Yes` in `testcases.md` for frontend cases. Import sets TestRail `type_id=13` (Functional Web) and `custom_automated=1` when a matching Playwright spec exists (or `Automated: Yes` is set). Import also refreshes `testcases/TRACEABILITY.md`.
