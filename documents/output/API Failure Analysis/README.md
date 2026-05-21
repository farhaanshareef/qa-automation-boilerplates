# API failure analysis (output)

Optional **structured triage write-ups** from the **`api-automation-failure-analysis`** agent live here.

| File pattern | Purpose |
|--------------|---------|
| **`FAILURE_ANALYSIS_<date>_<label>.md`** | Per-run or per-sprint summary: expected vs actual, classification (client vs server, schema drift, auth, perf, dependency), likely owner, next step. |

**Inputs** normally come from **`automation/reports/pytest-api-junit.xml`**, **`automation/reports/pytest-api-report.html`** (Python), or **`automation/reports/api-js-junit.xml`** / Vitest JSON (JavaScript under **`automation/backend/`**), plus redacted logs — never commit tokens or secrets into these files.
