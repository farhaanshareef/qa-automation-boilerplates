# QA Automation — Backend (JavaScript / Vitest)

## Layout

```
automation/
  backend/                     # API contract tests (reqres.in reference suite)
  shared/config/env.example    # optional cross-suite env template
  scripts/run_sequential_and_report.py
  reports/                     # generated after runs (git-ignored)
```

See **`automation/backend/README.md`** for the full folder tree, TestRail, and CQM commands.

## Quick start

```bash
cd automation/backend
cp .env.example .env          # REQRES_BASE_URL + REQRES_API_KEY
npm install
npm test                      # all (smoke + regression)
npm run test:smoke            # smoke only
npm run test:regression       # regression only
```

Open **`automation/reports/backend-report.html`** for per-test **payload**, **response**, and **assertions**.

### Full sequential run + reports

```bash
cd automation
python3 scripts/run_sequential_and_report.py
```

**Reports:** `EXECUTION_SUMMARY.md`, `DETAILED_REPORT.md`, `last_run.json`, `backend-junit.xml`, **`backend-report.html`**.

## Traceability

See `../testcases/TRACEABILITY.md`.
