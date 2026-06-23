# API automation (Python / pytest)

Layer root for **reqres.in** and optional **Mingleat** contract tests. Layout mirrors the kit's layered backend scaffold (config, endpoints, helpers, payloads, schemas, utils, tests).

```
automation/api/
├── .env.example
├── config/                      # constants + write-chain runtime state
│   ├── users_constants.py
│   ├── auth_constants.py
│   ├── mingleat_users_constants.py
│   └── users_runtime.py
├── all_endpoints/               # path constants only
│   ├── users_endpoints.py
│   ├── auth_endpoints.py
│   └── mingleat_endpoints.py
├── payloads/
│   ├── auth.py
│   └── user_management.py
├── schemas/                     # JSON Schema per module
│   ├── auth/
│   ├── users/
│   └── mingleat/
├── helpers/                     # path builders + query helpers
│   ├── users_helpers.py
│   └── mingleat_users_helpers.py
├── utils/
│   ├── http/
│   │   ├── request_handler.py   # Reqres transport
│   │   └── mingleat_request_handler.py
│   ├── assertions/
│   │   ├── core_assertions.py
│   │   ├── users_assertions.py
│   │   ├── auth_assertions.py
│   │   └── mingleat_users_assertions.py
│   ├── users_list_helpers.py
│   ├── mingleat_users_list_helpers.py
│   └── schema_catalog.py
├── tests/
│   ├── reqres/
│   │   ├── test_users.py        # TC-REQRES-001..015
│   │   └── test_auth.py         # TC-REQRES-020
│   └── mingleat/
│       └── test_users_list.py   # TC-MING-001..014
├── testrail/                    # TestRail + CQM (unchanged)
├── cqm/
├── scripts/
├── conftest.py
├── settings.py
├── pytest.ini
└── requirements.txt
```

## Quick start

```bash
cd automation/api
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
pip install -e .                   # editable install — fixes PyCharm / IDE imports
cp .env.example .env
python3 -m pytest tests/ -v
```

### PyCharm (repo opened at root)

1. **Interpreter:** Settings → Project → Python Interpreter → add **`automation/api/.venv/bin/python`**.
2. After `pip install -e .`, red underlines on `pytest`, `config`, `helpers`, and `utils` should clear. If not: **File → Invalidate Caches → Restart**.

| Marker / gate | What runs |
|---------------|-----------|
| `@pytest.mark.live` | Reqres tests (skipped when API key missing or host unreachable) |
| `RUN_MINGLEAT=1` + `MINGLEAT_*` in `.env` | Mingleat server-side list/sort/search suite |
| `@pytest.mark.smoke` | TC-REQRES-001, 005, 020; TC-MING-001 |
| `@pytest.mark.regression` | Remaining cases |

```bash
python3 -m pytest tests/ -m smoke
python3 -m pytest tests/reqres -m regression
python3 -m pytest tests/mingleat -m mingleat   # requires RUN_MINGLEAT=1
python3 -m pytest tests/ --cov=config --cov=helpers --cov=utils --cov=payloads
```

TestRail, CQM, and `PUBLISH_MODE` behaviour are unchanged — see sections below in this README.
## Prerequisites

- **Python 3.10+** (tested on 3.12).
- A populated `.env` reachable by `conftest.py`. Search order (first match
  wins, so a per-layer file overrides the repo-root one):
  1. `automation/api/.env`
  2. `automation/api/.env.local`
  3. `automation/shared/config/.env`
  4. **repo-root** `.env`
- For **CQM only**: `bastionhost-ohio.pem` must be reachable. The path
  resolver in `cqm/utils.py::resolve_secret_path` accepts an absolute path
  **or** a relative one and searches `automation/api/`, `automation/`, and
  the repo root in order — so `SSH_KEY_PATH=bastionhost-ohio.pem` works
  whether the PEM lives next to the API code or at the repo root.

## Day-to-day

```powershell
cd automation/api
python -m pip install -r requirements.txt   # first time
python -m pytest tests/ -v                  # default (no live publish)
python -m pytest tests/ -v --cov=clients --cov=utils --cov=payloads --cov=schemas
```

The pytest run produces:

| Artifact | Path |
|---|---|
| JUnit | `automation/reports/pytest-api-junit.xml` |
| HTML | `automation/reports/pytest-api-report.html` |
| Coverage (xml) | `automation/api/coverage.xml` (only when `--cov-report=xml` is passed) |

Every test docstring **must** start with its `TC-REQRES-NNN` id so the live
TestRail publish hook (and the JUnit fallback) can map it back to
`testrail/mappingStore/caseMapping.json`. Example:

```python
@requires_live_reqres
def test_tc_reqres_005_get_user_id_2() -> None:
    """TC-REQRES-005 — GET /api/users/2 returns canonical schema (FR-02)."""
    ...
```

## Publish mode (live vs report)

A single env var — `PUBLISH_MODE` — controls **when** and **how** TestRail
and CQM results are published. Same toggle steers both integrations.

| Value | What happens |
|---|---|
| `PUBLISH_MODE=live` (default, also when unset) | Live publish via the conftest `pytest_sessionfinish` hook **and** the JUnit fallback. The TestRail run is created **before** pytest runs and contains every active TC-ID found in `tests/`. Today's behaviour, no regression. |
| `PUBLISH_MODE=report` | Live conftest hook is **dormant** (logs a banner saying so). After pytest writes the JUnit XML, the orchestrator creates the TestRail run **from** the JUnit XML — the run contains only TC-IDs that actually executed — then publishes results filtered down to `passed` / `failed` / `rate_limited`. Anything else (skipped, untested, missing from the XML) stays Untested in TestRail and is **not** inserted into CQM. |

### `PUBLISH_MODE=live` orchestrator order

```
testrail_import → testrail_create_run (all active TCs) → pytest (live hook publishes) → testrail_publish_from_junit (idempotent fallback)
```

### `PUBLISH_MODE=report` orchestrator order

```
testrail_import → pytest (live hook DORMANT) → testrail_create_run --from-junit (executed set only) → testrail_publish_from_junit (passed/failed only) → cqm_publish_from_junit (passed/failed only)
```

### Zero-executed safeguard

In report mode, if pytest produces zero passed/failed rows (everything
crashed in setup or was skipped), `testrail_create_run --from-junit`
exits non-zero with `Refusing to create an empty TestRail run` and the
publish steps are not run — no empty run is created in TestRail and no
row is inserted into CQM.

### When to switch modes

- **Stay on `live`** for fast local iteration, smoke runs, or any flow
  where you want every active TC-ID to appear in the TestRail run
  regardless of how many ran.
- **Use `report`** in CI splits where pytest and the publish job run
  separately, when you want the TestRail run to mirror exactly what was
  executed, or when a half-finished session must never publish
  in-progress / untested rows.

Switching is a single env-var flip — no code changes anywhere.

## TestRail integration

The TestRail publish hook is **off by default** (`TESTRAIL_INTEGRATION=false`
in `.env.example`). Turn it on with `TESTRAIL_INTEGRATION=true`. The hook
parses each test's docstring for the kit's `TC-REQRES-NNN` pattern (regex:
`[A-Z]+-[A-Z]+-\d+`) and posts results to the run referenced by
`testrail/mappingStore/runContext.json`.

### One-shot end-to-end (import + create run + execute + publish)

```powershell
# Fill TESTRAIL_URL, TESTRAIL_USERNAME, TESTRAIL_PASSWORD, TESTRAIL_PROJECT_ID
# (and TESTRAIL_TESTCASES_FILE=testrail/testcases.md) in .env first.
cd automation/api
python -m scripts.testrail_execute
```

The orchestrator picks one of two flows based on `PUBLISH_MODE` (see the
*Publish mode* section above for the contract).

#### `PUBLISH_MODE=live` (default) — steps in order

1. **`scripts.testrail_import`** — parses `testrail/testcases.md`
   (the same flat schema the JS layer uses), creates / updates one
   TestRail section per `Module`, creates / updates one TestRail case per
   `Test Case ID`, and writes the resulting TC-ID → TestRail-case-id map
   to `testrail/mappingStore/caseMapping.json`.
2. **`scripts.testrail_create_run`** — creates a fresh TestRail run that
   includes every active case from the mapping. The new run id and URL
   are saved to `testrail/mappingStore/runContext.json`.
3. **Prepare JUnit output** — deletes `automation/reports/pytest-api-junit.xml`
   and sets `TESTRAIL_JUNIT_MIN_MTIME_MS` so the JUnit-based fallback in
   step 5 cannot accidentally publish a **stale** XML from an earlier
   pytest run (see *JUnit must match this run* in the TestRail section below).
4. **pytest** — runs `python -m pytest --junitxml=<abs-path>` with
   `TESTRAIL_INTEGRATION=true` and `PYTEST_TESTRAIL_PUBLISH=1`. The live
   `conftest.py` `pytest_sessionfinish` hook collects per-test
   `_RecordedTest` rows and calls `testrail.publish.publish_records_to_testrail`
   directly (using docstring titles, so TC-IDs are guaranteed to match).
   Output banner: `================ TESTRAIL REPORT ================`.
5. **`scripts.testrail_publish_from_junit --from-execute`** — JUnit-based
   fallback. Re-parses the freshly-written XML and re-publishes any rows
   whose pytest names contain a TC-ID (it normalizes pytest's snake-case
   `test_tc_reqres_NNN_…` into upper-case `TC-REQRES-NNN` so the
   publisher's regex matches). Idempotent — safe alongside step 4.

#### `PUBLISH_MODE=report` — steps in order

```powershell
$env:PUBLISH_MODE="report"
python -m scripts.testrail_execute
```

1. **`scripts.testrail_import`** — same as live mode (TestRail cases /
   sections / mapping are kept in sync regardless of publish mode).
2. **Prepare JUnit output** — deletes the previous XML.
3. **pytest** — runs the suite. The `conftest.py` live publish hook sees
   `PUBLISH_MODE=report`, prints `Live publish skipped (PUBLISH_MODE=report);
   deferred to JUnit step.` and returns immediately.
4. **`scripts.testrail_create_run --from-junit`** — reads the JUnit XML,
   filters to executed rows (`passed` / `failed` / `rate_limited`),
   extracts every `TC-REQRES-NNN` from the row titles, resolves them
   against `caseMapping.json`, and creates a TestRail run sized to that
   set. If the JUnit XML has zero executed rows, this step exits non-zero
   with `Refusing to create an empty TestRail run` and the rest of the
   pipeline is skipped (no empty run created, no CQM row inserted).
5. **`scripts.testrail_publish_from_junit --from-execute`** — publishes
   results from the same JUnit XML, again filtered to passed/failed only.
6. **`scripts.cqm_publish_from_junit`** — publishes the same filtered set
   to CQM (no-op when `CQM_INTEGRATION=0`).

### Run published-only on an existing run

```powershell
$env:TESTRAIL_INTEGRATION="true"
python -m pytest tests/ -v
Remove-Item env:TESTRAIL_INTEGRATION
```

This skips the import + create-run dance and just publishes against
whatever run id is currently in `testrail/mappingStore/runContext.json`.

### Adding new test cases

1. Add the case to `testcases/TC-REQRES_API.md` (canonical, human-readable).
2. Mirror it in `automation/api/testrail/testcases.md` using the importer
   schema:
   ```
   ## Test Case ID: TC-REQRES-NNN
   Title: ...
   Module: ...
   Actor: ...
   Label: ...
   Type: ...
   Priority: ...

   Steps:
   1. ...

   Expected Result:
   ...

   ---
   ```
3. Tag the corresponding pytest function:
   ```python
   def test_tc_reqres_NNN_short_description(...) -> None:
       """TC-REQRES-NNN — full title that mirrors the spec."""
   ```
4. Re-run `python -m scripts.testrail_import` to extend `caseMapping.json`.

### Removing test cases

1. Remove the case from `testcases/TC-REQRES_API.md` and from
   `automation/api/testrail/testcases.md`.
2. Run `python -m scripts.testrail_prune` — drops orphaned TC-IDs from
   `caseMapping.json` and calls TestRail `delete_case` for each removed
   mapping when your API user has delete permission.
3. Run `python -m scripts.testrail_import` so the remaining cases stay in sync.

If `delete_case` returns HTTP 403, pruning still updates `caseMapping.json`;
ask a TestRail admin to delete the obsolete cases in the UI (or grant
delete permission).

## CQM (Sonar) integration

The CQM publish hook is **off by default** (`CQM_INTEGRATION=0`). With
`CQM_INTEGRATION=1` in `.env`, `conftest.py::pytest_sessionfinish` calls
`cqm.reporter.publish_records_to_cqm` after the test session ends.
Output banner: `================ CQM REPORT ================`.

Routing precedence (see `cqm/reporter.py` `decide_cqm_path()`):

| Env | Behaviour |
|---|---|
| `CQM_DIRECT_DB=1` | Force DIRECT path; skip AWS entirely. |
| `CQM_DIRECT_DB=0` | AWS only — **no** direct fallback even if AWS fails. |
| unset (default) | Try AWS first; if AWS env is incomplete or AWS throws (e.g. `ExpiredTokenException`) **and** `DB_HOST/USER/PASSWORD/NAME` are populated, fall back to DIRECT. |

### Required env

| Var(s) | Source |
|---|---|
| `AWS_SECRET_NAME`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_SESSION_TOKEN` | AWS credentials with `secretsmanager:GetSecretValue` on the `prod/sonarmetrics/cqm_automation_qa` secret. |
| `SSH_HOST`, `SSH_PORT`, `SSH_USER`, `SSH_KEY_PATH` | Bastion host that fronts the CQM DB. `bastionhost-ohio.pem` is git-ignored. |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Direct path credentials (also used as fallback when AWS fails). |
| `COMPONENT_KEY` (or `COMPONENT_KEY_API` / `COMPONENT_KEY_UI`) | The component key looked up in CQM's `repo_component` table (matches `venturedive_id` first, then `component_key`). |
| `COMMIT_ID` (optional) | Defaults to the current `git rev-parse HEAD`. |

### What happens at end-of-run

1. `cqm.reporter._build_cqm_rows` formats every recorded pytest row into
   the same `automation_run` / `test_case_execution` shape the JS reporter
   produces.
2. `decide_cqm_path()` picks the path (AWS first by default).
3. **AWS path** (`cqm/aws.py`): `boto3.client('secretsmanager').get_secret_value(...)`
   → opens an SSH tunnel via `sshtunnel.SSHTunnelForwarder` → `pymysql.connect(...)`.
4. **DIRECT path** (`cqm/direct.py`): same SSH tunnel + `pymysql.connect(...)`,
   but reads `DB_*` straight from `.env` (no Secrets Manager call).
5. Either path inserts one `automation_run` row + N `test_case_execution`
   rows in a transaction.

A clean run logs (to stderr, so it appears below the pytest summary):

```
[CqmReporter] SUCCESS — Inserted automation_run=<id>, tests=<n> (aws|direct mode).
```

### JUnit-based CQM fallback

Mirrors the TestRail JUnit fallback. Useful when the live conftest hook
didn't run (e.g. CI split between `pytest` and a separate publish job, or
the CQM dependencies were unavailable when the test session executed):

```powershell
cd automation/api
python -m scripts.cqm_publish_from_junit
```

It reads the same `automation/reports/pytest-api-junit.xml` produced by
`scripts.testrail_execute` (and shares the snake-case → upper-case TC-ID
normalization with the TestRail fallback).

## Hook wiring

`conftest.py::pytest_sessionfinish` runs at the end of every pytest session
and calls two gated publishers:

```python
def pytest_sessionfinish(session, exitstatus):
    records = list(_RECORDED.values())
    _maybe_publish_testrail(records)   # gated by TESTRAIL_INTEGRATION
    _maybe_publish_cqm(records)        # gated by CQM_INTEGRATION
```

- `_RecordedTest` instances are populated by the
  `pytest_runtest_makereport` hook (capturing TC-ID from the docstring,
  status, duration, and error message).
- Both `_maybe_publish_*` helpers print a clearly delimited banner so the
  publish output is visible below the pytest summary instead of being
  swallowed by pytest's log capture.
- Failures inside either publisher **never** break the test session — they
  are logged with the banner and swallowed (so a CQM outage doesn't turn a
  green test run red).
- When `PUBLISH_MODE=report`, both `_maybe_publish_*` helpers print
  `Live publish skipped (PUBLISH_MODE=report); deferred to JUnit step.`
  and return immediately — the report-mode publishers driven by
  `scripts.testrail_execute` then read the JUnit XML and publish the
  passed/failed-only subset.

## Won't do

- Hardcode `REQRES_BASE_URL`, TestRail URLs, AWS keys, SSH hosts,
  bastion key paths, or any other base URL / credential in source —
  `.cursor/rules/secrets-and-env.rules.mdc` §1 / §1a.
- Commit `.env`, `.env.local`, `.pem`, or `runContext.json`
  (per-machine state) — listed in the repo `.gitignore`.
- Lower the publisher gating defaults so a casual `pytest` pushes to
  TestRail / CQM accidentally — both integrations are explicitly opt-in
  via `TESTRAIL_INTEGRATION` / `CQM_INTEGRATION`.
- Use `paramiko>=4.0` — paramiko 4 dropped `DSSKey` which `sshtunnel` 0.4.x
  still imports at module load. `requirements.txt` pins `<4` until
  `sshtunnel` ships a paramiko-4 compatible build.
