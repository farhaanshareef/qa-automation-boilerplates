# QA Automation — Product Catalog

## Layout

```
automation/
  shared/config/env.example    # Environment template
  shared/constants/endpoints.py
  shared/utils/logger.py
  api/                           # pytest + requests + responses + TestRail + CQM publishers
  frontend/                      # Playwright (TypeScript)
  mobile/                        # Appium (Python) — optional
  scripts/run_sequential_and_report.py
  reports/                       # Generated execution reports
```

## Quick start

### API

```bash
cd automation/api
python3 -m pip install -r requirements.txt
python3 -m pytest tests/ -v
```

For the full **TestRail import → run create → pytest → TestRail + CQM publish**
pipeline (gated by `TESTRAIL_INTEGRATION` / `CQM_INTEGRATION` in `.env`):

```bash
cd automation/api
python3 -m scripts.testrail_execute
```

The CQM publisher routes AWS Secrets Manager → DIRECT-DB fallback exactly the
same way the legacy `automation/api-js/` reporter did. See
**`automation/api/README.md`** for the full env contract, fallback semantics,
and the JUnit-based safety nets (`scripts.testrail_publish_from_junit`,
`scripts.cqm_publish_from_junit`).

### Frontend (Playwright)

```bash
cd automation/frontend
npm install
npx playwright install chromium
npx playwright test --workers=1
```

`frontend/.npmrc` pins the public npm registry for `@playwright/test`.

### Mobile (Appium)

```bash
cd automation/mobile
python3 -m pip install -r requirements.txt
export APPIUM_URL=http://127.0.0.1:4723
export RUN_APPIUM=1
python3 -m pytest tests/ -v
```

Without `RUN_APPIUM=1`, tests **skip** (documented).

### Full sequential run + reports

```bash
cd automation
python3 scripts/run_sequential_and_report.py
```

Reports: `reports/EXECUTION_SUMMARY.md`, `DETAILED_REPORT.md`, `COVERAGE_REPORT.md`, `last_run.json`, **`playwright-html/`** (Playwright HTML — primary UI report), **`pytest-api-report.html`** (API layer when pytest-html runs). The orchestrator **flushes** these (and Playwright JSON under `frontend/reports/`) **at the start** of each run so artifacts are never mixed across executions (**`rules/execution.rules`**). When **describing** run outcomes (especially failures), follow **`../rules/reporting.rules`** (totals, expected vs actual, evidence).

Run the script in the same environment where Playwright browsers are installed (`npx playwright install`), or set `PLAYWRIGHT_BROWSERS_PATH` accordingly.

## Traceability

See `../testcases/TRACEABILITY.md`.
