# QA Automation — Python API only

This branch ships **pytest API automation** under `automation/api/` only. There is no Playwright, Vitest, Appium, or `automation/backend/` layer here.

## Layout

```
automation/
  api/                           # pytest + requests + TestRail + CQM
  shared/config/env.example      # optional cross-suite env (API-only adopters may ignore)
  shared/constants/endpoints.py
  shared/utils/logger.py
  scripts/run_sequential_and_report.py
  reports/                       # Generated execution reports
```

## Quick start

```bash
cd automation/api
python3 -m pip install -r requirements.txt
cp .env.example .env    # REQRES_BASE_URL + REQRES_API_KEY; optional Mingleat block
python3 -m pytest tests/ -v
```

Full **TestRail import → run create → pytest → publish** pipeline:

```bash
cd automation/api
python3 -m scripts.testrail_execute
```

See **`automation/api/README.md`** for markers (`smoke`, `regression`, `mingleat`, `live`), Mingleat gating (`RUN_MINGLEAT=1`), and CQM/TestRail env contracts.

### Sequential run + reports

```bash
cd automation
python3 scripts/run_sequential_and_report.py
```

Writes `reports/EXECUTION_SUMMARY.md`, `DETAILED_REPORT.md`, `COVERAGE_REPORT.md`, `last_run.json`, and uses pytest's `pytest-api-junit.xml` / `pytest-api-report.html` when configured in `pytest.ini`.

## Traceability

See `../testcases/TRACEABILITY.md`.
