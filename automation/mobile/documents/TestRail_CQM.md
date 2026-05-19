# TestRail + CQM Integration

This is the deep dive for the optional TestRail and CQM (Sonar metrics) reporting baked into this mobile boilerplate. Both integrations are off by default and have to be opted into via `.env`.

```
mobile-automation-boilerplate-js/
├── .env                                     # secrets (git-ignored)
├── .env.example                             # template
├── bastionhost-ohio.pem                     # SSH key for the CQM bastion (git-ignored)
├── package.json                             # adds: testrail:* / cqm:* npm scripts + deps
├── src/
│   └── reporting/
│       ├── envLoader.cjs                          # .env + system env reader
│       ├── reporterUtils.cjs                      # shared TestRecord helpers
│       ├── testrail/
│       │   ├── testRailConfig.cjs                 # env-driven config
│       │   ├── testRailClient.cjs                 # axios-based TestRail v2 client
│       │   ├── mappingStore.cjs                   # caseMapping.json + runContext.json IO
│       │   ├── markdownTestCaseParser.cjs         # parses testrail/testcases.md
│       │   └── testRailReporter.cjs               # WDIO @wdio/reporter plugin
│       └── cqm/
│           ├── sshTunnel.cjs                      # ssh2 port-forward to bastion
│           ├── cqmDb.cjs                          # repo_component + automation_run + test_case_execution SQL
│           ├── directCqmPublisher.cjs             # SSH tunnel + MySQL, no AWS
│           ├── awsCqmPublisher.cjs                # Secrets Manager + SSH tunnel + MySQL
│           └── cqmReporter.cjs                    # WDIO @wdio/reporter plugin (decides AWS vs direct)
├── scripts/
│   ├── testrail-import.cjs                  # npm run testrail:import
│   ├── testrail-create-run.cjs              # npm run testrail:create-run
│   ├── cqm-smoke-test.cjs                   # npm run cqm:smoke
│   ├── cqm-component-lookup.cjs             # npm run cqm:lookup -- <substring>
│   └── cqm-recent-runs.cjs                  # npm run cqm:recent -- <limit>
├── testrail/
│   ├── testcases.md                         # source-of-truth for `testrail:import`
│   ├── caseMapping.json                     # TC-MOBILE-NNN -> TestRail case id (committed)
│   └── runContext.json                      # active run id (per-machine, git-ignored)
├── wdio.android.conf.cjs                    # registers TestRail + CQM in `reporters` array
└── wdio.ios.conf.cjs                        # ditto
```

## Prerequisites

- Node.js ≥ 18, `npm install` already run.
- A populated `.env` (copy from `.env.example`).
- Reachable Appium server + emulator/device when actually running tests.
- For CQM: VPN that lets you reach the bastion (`SSH_HOST` from `.env`) and the `bastionhost-ohio.pem` placed at the project root.
- For CQM AWS path: AWS credentials with `secretsmanager:GetSecretValue` on the secret named in `AWS_SECRET_NAME`.

## Day-to-day

```powershell
npm run android                  # Android suite (TheApp.apk on the emulator)
npm run ios                      # iOS suite (macOS only — Xcode required)
```

Both reporters are **off by default** so `npm run android` works with no `.env`. To turn them on, edit `.env`:

```dotenv
TESTRAIL_INTEGRATION=true
CQM_INTEGRATION=1
```

…or set them per-run in PowerShell:

```powershell
$env:TESTRAIL_INTEGRATION="true"; $env:CQM_INTEGRATION="1"
npm run android
Remove-Item env:TESTRAIL_INTEGRATION; Remove-Item env:CQM_INTEGRATION
```

### Run-reuse semantics (important difference between the two)

| Reporter | Each `npm run android` invocation… |
| --- | --- |
| TestRail | **Reuses** the runId currently in `testrail/runContext.json`. Posts new results onto the *same* TestRail run; case "current status" updates, full result history is preserved. Run `npm run testrail:create-run` to start a fresh run. |
| CQM      | **Inserts a new** `automation_run` row every single time. There is no concept of reusing a CQM run — each test execution is its own immutable record (with N child `test_case_execution` rows). |

## TestRail integration

The reporter scans every Mocha `it()` title for the regex `[A-Z]+-[A-Z]+-\d+` (e.g. `TC-MOBILE-001`) and posts results to the run referenced by `testrail/runContext.json`.

To wire a new test up to TestRail:

1. Add the case to `testrail/testcases.md` using the same flat schema as existing entries.
2. Start the `it()` description with `TC-MOBILE-NNN ` so the reporter can match the result back to the case id.
3. Run the import / run-create / execute flow:

   ```powershell
   npm run testrail:import          # parse testcases.md, create/update TestRail cases, write caseMapping.json
   npm run testrail:create-run      # create a fresh TestRail run with all mapped cases, write runContext.json
   $env:TESTRAIL_INTEGRATION="true"
   npm run android                  # run + publish in one shot
   ```

### Status mapping

| Mocha status | TestRail status_id | Posted? |
|---|---|---|
| Passed  | `1` | yes |
| Failed  | `5` | yes |
| Skipped | `3` (Untested) | **no** — TestRail rejects the row; the case stays Untested in the run, which is the correct semantics for "did not execute" |

### Required env

| Var | Purpose |
|---|---|
| `TESTRAIL_INTEGRATION` | Master toggle (`true` / `false`). Default `false`. |
| `TESTRAIL_URL` | e.g. `https://vdqa.testrail.io` |
| `TESTRAIL_USERNAME` | TestRail account email |
| `TESTRAIL_PASSWORD` | TestRail API key (NOT the UI password) |
| `TESTRAIL_PROJECT_ID` | Numeric id of your TestRail project |
| `TESTRAIL_PROJECT_NAME` *(optional)* | Default `Mobile Automation` |
| `TESTRAIL_RUN_NAME` *(optional)* | Default `Mobile WDIO Automated Run` |
| `TESTRAIL_ENVIRONMENT` *(optional)* | Suffix for the run name (default `local`) |
| `TESTRAIL_TESTCASES_FILE` *(optional)* | Path to the importer source. Default `testrail/testcases.md` |
| `TESTRAIL_TEMPLATE_ID` *(optional)* | Numeric template id for new cases |
| `TESTRAIL_CUSTOM_QANAME` *(optional)* | Numeric option id for `custom_qaname` |
| `TESTRAIL_CUSTOM_EXECUTIONERNAME` *(optional)* | Numeric option id for `custom_executionername` (some projects require it on every result row) |

## CQM (Sonar metrics) integration

End-of-run hook opens an SSH tunnel to the bastion and publishes:

- one row in `automation_run` (totals + start/end timestamps), then
- one row in `test_case_execution` per Mocha test.

### Routing precedence

| Condition | Outcome |
|---|---|
| `CQM_DIRECT_DB=1` | Force DIRECT path. Skip AWS entirely. |
| `CQM_DIRECT_DB=0` | AWS path only. **No fallback** even if AWS fails. |
| Unset (default) | Try AWS first. If AWS env is incomplete or the AWS call throws **and** `DB_HOST/DB_USER/DB_PASSWORD/DB_NAME` are populated, fall back to DIRECT. |

### Env reference

| Var(s) | Purpose |
|---|---|
| `CQM_INTEGRATION` | Master toggle (`1` / `0`). Default `0`. |
| `CQM_TIMEZONE` | Timezone for timestamps inserted into the DB. Default `Asia/Karachi`. |
| `COMPONENT_KEY` | CQM component-id key for this suite. Numeric id OR a `venturedive_id` / `component_key` string. Falls back to `COMPONENT_KEY_MOBILE` / `COMPONENT_KEY_API` / `COMPONENT_KEY_UI`. |
| `COMMIT_ID` *(optional)* | Override `git rev-parse HEAD`. |
| `AWS_SECRET_NAME`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_SESSION_TOKEN` | AWS Secrets Manager creds (preferred path). |
| `SSH_HOST`, `SSH_PORT`, `SSH_USER`, `SSH_KEY_PATH` | Bastion (used by both AWS and DIRECT). `SSH_KEY_PATH` is resolved relative to project root. |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Direct-DB creds (DIRECT path only). |

A successful run logs:

```
[CqmReporter] SUCCESS — Inserted automation_run=<id>, tests=<n> (AWS|direct mode).
```

### Standalone CQM CLIs (no Appium / no emulator needed)

Useful for verifying the routing chain, looking up component keys, or debugging when full test runs would be too slow. Both use the **same** AWS-first / direct-fallback chain as `cqmReporter`.

```powershell
# Insert ONE automation_run + ONE fake test_case_execution row, print the new ids.
npm run cqm:smoke

# Read-only: list repo_component rows whose key/name/venturedive_id match a substring.
npm run cqm:lookup -- eduseekr
npm run cqm:lookup -- mobile

# Read-only: list latest 15 automation_run rows for a specific component.
npm run cqm:recent -- 15 vend_eduseekr_platform_be

# Force the direct path (skip AWS attempt) — handy when AWS_SESSION_TOKEN is expired.
$env:CQM_DIRECT_DB="1"
npm run cqm:smoke
Remove-Item Env:\CQM_DIRECT_DB
```

The smoke test is the fastest way to answer:

* "Is my AWS path actually working today?" — yes if it doesn't fall back.
* "Does my `COMPONENT_KEY` exist in `repo_component`?" — fails fast with a clear `No row in repo_component with venturedive_id or component_key = "..."` message if it doesn't.
* "Did my last DB credentials change break the direct path?" — direct path errors surface immediately, without a 1m+ Appium run in front.

## Won't do

- Hardcode TestRail URLs, AWS keys, SSH hosts, DB credentials, or any other secret in source — same rule as BE-Automation §1.
- Commit `.env`, `.env.local`, `.npmrc`, `.pem`, or `runContext.json` — all listed in `.gitignore`.
- Lower the reporter gating defaults so a casual `npm run android` pushes to TestRail / CQM accidentally — both integrations are explicitly opt-in via `TESTRAIL_INTEGRATION=true` and `CQM_INTEGRATION=1`.
