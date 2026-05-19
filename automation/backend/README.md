# Reqres.in API automation (JavaScript / Vitest)

This is the **API-JS** layer for the Reqres.in test API. It mirrors the
canonical `automation/api/` Python layer but is written in **JavaScript (ES
modules)** and runs under Vitest 4.

```
automation/api-js/
├── src/
│   ├── clients/             # ReqresClient (HTTP wrapper)
│   ├── payloads/            # Static + factory payloads
│   ├── schemas/             # Per-endpoint JSON schemas (Ajv contract tests)
│   ├── utils/               # Assertions + skip helpers
│   └── settings.js          # Env accessors (.env reader)
├── tests/                   # *.test.js — TC-REQRES-* tagged
├── reporters/               # Vitest-adapted TestRail + CQM reporters
├── testrail/                # Framework-agnostic TestRail tooling
├── scripts/                 # testrail:import / testrail:create-run / testrail:execute
├── config/env.cjs           # CommonJS env loader for reporters & scripts
├── testcases.md             # TestRail importer source (mirrors testcases/TC-REQRES_API.md)
├── .env / .env.example      # secrets (.env is git-ignored)
├── .npmrc                   # private registry credentials (git-ignored)
├── bastionhost-ohio.pem     # SSH key for CQM bastion (git-ignored)
└── package.json / vitest.config.js
```

## Prerequisites

- **Node.js 20+** and **npm 10+**.
- A populated `automation/api-js/.env` (copy from `.env.example`).
- For `@test/integrations` (CQM only) the kit's private VentureDive npm
  registry must be reachable; the auth token is in `.npmrc` (already set up
  locally — never commit this file).

## New projects, copied folders, and Cursor agents (read this)

If you **bootstrap another repo**, **copy `automation/api-js/`** into a new
project, or an **AI agent** wires execution from scratch, keep the following
so TestRail and JUnit stay trustworthy.

| Topic | What to know |
|-------|----------------|
| **Canonical TestRail command** | From `automation/api-js`: **`npm run testrail:execute`**. That is the supported entry point — do not hand-roll a shorter pipeline unless you replicate every step below. |
| **JUnit must match this run** | `scripts/testrail-execute.cjs` **deletes** `../../reports/api-js-junit.xml` before Vitest, sets **`TESTRAIL_JUNIT_MIN_MTIME_MS`**, runs Vitest, then **`testrail-publish-from-junit.cjs`** reads only XML whose file **mtime** is fresh enough. Without that, publish can post **stale** pass/fail counts from an earlier run. |
| **Windows + spawned Vitest** | The script runs **`node node_modules/vitest/vitest.mjs run --outputFile.junit <abs-path>`** with **`cwd`** = this folder. **`spawnSync('npx.cmd', ['vitest', …])`** from Node on Windows often **did not write** the JUnit file at all — agents and custom CI must **not** swap back to `npx vitest` for the TestRail pipeline unless you verify JUnit is written every time. |
| **What to copy** | Copy the whole `api-js` tree including **`scripts/testrail-execute.cjs`**, **`scripts/testrail-publish-from-junit.cjs`**, **`vitest.config.js`**, **`testrail/`**, and **`reporters/`**. Adjust **`testcases.md`**, **`TESTRAIL_*`** in `.env`, and paths — do not assume `npx` alone replaces `testrail:execute`. |
| **Agents** | Point automation agents at this README and **`npm run testrail:execute`** for “run tests and publish to TestRail”; cite **`scripts/testrail-execute.cjs`** if suggesting edits so the unlink / mtime / `node vitest.mjs` behavior is preserved. |

## Day-to-day

```powershell
cd automation/api-js
npm install                  # first time
npm test                     # vitest run (default reporters: list + junit)
npm run test:coverage        # + V8 coverage to coverage/lcov.info
```

The Vitest run produces:

| Artifact | Path |
|---|---|
| JUnit | `automation/reports/api-js-junit.xml` |
| Coverage (lcov) | `automation/api-js/coverage/lcov.info` |

## TestRail integration

The TestRail reporter is **off by default** (`TESTRAIL_INTEGRATION=false`).
Turn it on with the env var. The reporter parses test titles for the kit's
`TC-REQRES-NNN` pattern (regex: `[A-Z]+-[A-Z]+-\d+`) and posts results to
the run referenced by `testrail/mappingStore/runContext.json`.

### One-shot end-to-end (import + create run + execute + publish)

```powershell
# Fill in TESTRAIL_URL, TESTRAIL_USERNAME, TESTRAIL_PASSWORD,
# TESTRAIL_PROJECT_ID in automation/api-js/.env first.
cd automation/api-js
npm run testrail:execute
```

That runs these steps in order:

1. **`npm run testrail:import`** — parses `automation/api-js/testcases.md`
   (OrangeHRM-style flat schema), creates / updates sections per `Module`,
   creates / updates one TestRail case per `Test Case ID`, and writes the
   resulting TC-ID → TestRail-case-id map to
   `testrail/mappingStore/caseMapping.json`.
2. **`npm run testrail:create-run`** — creates a fresh TestRail run that
   includes every case from the mapping file. The new run id and URL are
   saved to `testrail/mappingStore/runContext.json`.
3. **Prepare JUnit output** — deletes `automation/reports/api-js-junit.xml` if
   it exists and sets `TESTRAIL_JUNIT_MIN_MTIME_MS` so the publish step cannot
   read a **stale** XML from an earlier Vitest run (the previous bug was: the
   publish script accepted the old file on its first retry because it already
   contained parsable `<testcase>` rows).
4. **Vitest** — `testrail-execute` runs `node node_modules/vitest/vitest.mjs run --outputFile.junit <path>` (not `npx vitest` — on Windows, `spawnSync` + `npx.cmd` often **never wrote** the JUnit file) so the report always lands at `automation/reports/api-js-junit.xml`.
5. **`testrail-publish-from-junit.cjs`** — parses that JUnit file (waiting until
   the file’s modification time is newer than the run start) and posts
   passed / failed results to TestRail (skipped cases are filtered per API rules).

### Run published-only on an existing run

```powershell
$env:TESTRAIL_INTEGRATION="true"; npm test; Remove-Item env:TESTRAIL_INTEGRATION
```

### Adding new test cases

1. Add the case to `testcases/TC-REQRES_API.md` (canonical, human-readable).
2. Mirror it in `automation/api-js/testcases.md` using the importer schema:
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
3. Tag the corresponding Vitest test (`it('TC-REQRES-NNN — ...', () => {})`).
4. Re-run `npm run testrail:import` to extend `caseMapping.json`.

### Removing test cases

1. Remove the case from `testcases/TC-REQRES_API.md` and from `automation/api-js/testcases.md`.
2. Run `npm run testrail:prune` — drops orphaned TC-IDs from `caseMapping.json` and calls TestRail `delete_case` for each removed mapping entry when your API user has delete permission.
3. Run `npm run testrail:import` so the remaining cases stay in sync.

If `delete_case` returns HTTP 403, pruning still updates `caseMapping.json`; ask a TestRail admin to delete the obsolete cases in the UI (or grant delete permission).

## CQM (Sonar) integration

The CQM reporter is **off by default** (`CQM_INTEGRATION=0`). `vitest.config.js`
loads `automation/api-js/.env` (and the same fallbacks as `src/settings.js`)
**before** choosing reporters, so `CQM_INTEGRATION=1` in `.env` is enough for
`npm test` — you do not need to export it in the shell unless you want to
override the file.

Enabling CQM requires four pieces:

| Env var(s) | Source |
|---|---|
| `AWS_SECRET_NAME`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_SESSION_TOKEN` | AWS credentials with `secretsmanager:GetSecretValue` on the `prod/sonarmetrics/cqm_automation_qa` secret |
| `SSH_HOST`, `SSH_PORT`, `SSH_USER`, `SSH_KEY_PATH` | Bastion host that fronts the CQM DB. `bastionhost-ohio.pem` lives next to `.env` and is git-ignored |
| `COMPONENT_KEY` (or `COMPONENT_KEY_API` / `COMPONENT_KEY_UI`) | The component-id key in CQM for this suite |
| `COMMIT_ID` (optional) | Defaults to the current `git rev-parse HEAD` |

Run with CQM on:

```powershell
$env:CQM_INTEGRATION="1"; npm test; Remove-Item env:CQM_INTEGRATION
```

What happens at end-of-run:

1. The reporter loads `@test/integrations/.../db_connection` (private
   package; no-op when the package or registry is unavailable — see Won't-do).
2. Connects to the CQM DB via the SSH bastion.
3. Inserts a row into `automation_run` with totals (passed / failed / skipped)
   and start/end timestamps.
4. Inserts one row per Vitest test case into `test_execution_records`.

A clean run ends with:

```
[CqmReporter] Inserted automation_run=<id>, tests=<n>
```

## Reporter wiring

`vitest.config.js` reads `TESTRAIL_INTEGRATION` and `CQM_INTEGRATION` at
config load time and conditionally appends the matching reporter path:

```js
if (isCqmEnabled) reporters.push('./reporters/cqmReporter.cjs');
```

Both reporters use Vitest 4's modern lifecycle (`onInit`, `onTestCaseResult`,
`onTestRunEnd`); they share `reporters/reporterUtils.cjs` for turning each
Vitest `TestCase` into a layer-agnostic record.

## Won't do

- Hardcode `REQRES_BASE_URL`, TestRail URLs, AWS keys, SSH hosts, or any
  other base URL / credential in source — secrets-and-env rule §1 / §1a.
- Commit `.env`, `.env.local`, `.npmrc`, `.pem`, or `runContext.json`
  (per-machine) — these are listed in the repo `.gitignore`.
- Lower the reporter gating defaults so a casual `npm test` pushes to
  TestRail / CQM accidentally — both integrations are explicitly opt-in.
