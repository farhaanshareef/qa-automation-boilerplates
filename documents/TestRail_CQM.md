# TestRail + CQM Integration

This is the Java / TestNG port of the reporting layer that lives in
`automation/api-js/` of **BE-Automation** (Reqres Vitest stack). The contract
is identical from a configuration & operator standpoint, so the same `.env`
and the same bastion `.pem` work in both projects.

```
qa-automation-boilerplates/
├── .env                        # secrets (git-ignored)
├── .env.example                # template
├── .npmrc                      # only used by the BE-Automation Node project; harmless here
├── bastionhost-ohio.pem        # SSH key for the CQM bastion (git-ignored)
├── build.gradle                # adds: testRailImport / testRailCreateRun tasks + deps
├── src/
│   ├── main/
│   │   ├── java/com/company/project/reporting/
│   │   │   ├── EnvLoader.java                          # .env + system env reader
│   │   │   ├── TestRecord.java                         # layer-agnostic test row
│   │   │   ├── testrail/
│   │   │   │   ├── TestRailClient.java                 # HTTP client (JDK HttpClient)
│   │   │   │   ├── TestRailConfig.java                 # env-driven config
│   │   │   │   ├── MappingStore.java                   # caseMapping.json + runContext.json
│   │   │   │   ├── MarkdownTestCaseParser.java         # parses testcases.md
│   │   │   │   ├── TestCaseDoc.java
│   │   │   │   ├── TestRailReporter.java               # TestNG IReporter — publishes results
│   │   │   │   ├── TestRailImportCli.java              # `gradle testRailImport`
│   │   │   │   └── TestRailCreateRunCli.java           # `gradle testRailCreateRun`
│   │   │   └── cqm/
│   │   │       ├── SshTunnel.java                      # jsch port-forward
│   │   │       ├── CqmDb.java                          # repo_component + automation_run + test_case_execution SQL
│   │   │       ├── CqmRow.java                         # one test_case_execution row
│   │   │       ├── DirectCqmPublisher.java             # SSH tunnel + JDBC, no AWS
│   │   │       ├── AwsCqmPublisher.java                # Secrets Manager + SSH tunnel + JDBC
│   │   │       ├── CqmReporter.java                    # TestNG IReporter — decides AWS vs direct
│   │   │       ├── CqmSmokeTestCli.java                # `gradle cqmSmokeTest`
│   │   │       └── CqmComponentLookupCli.java          # `gradle cqmComponentLookup --args="..."`
│   │   └── resources/
│   │       └── testrail/
│   │           ├── caseMapping.json                    # TC-MOBILE-NNN -> TestRail case id
│   │           └── runContext.json                     # active run id (per-machine, git-ignored)
│   └── test/
│       └── resources/
│           ├── testNG_Android.xml                      # has both listeners wired
│           ├── testNG_IOS.xml                          # has both listeners wired
│           └── testrail/
│               └── testcases.md                        # source of truth for `gradle testRailImport`
└── documents/TestRail_CQM.md                           # this file
```

## Prerequisites

- JDK 11+, Gradle wrapper (already in repo).
- A populated `qa-automation-boilerplates/.env` (copy from `.env.example`).
- Reachable Appium server + emulator/device when actually running tests.
- For CQM: VPN that lets you reach the bastion (`SSH_HOST` from `.env`) and
  the `bastionhost-ohio.pem` placed at the project root.
- For CQM AWS path: AWS credentials with `secretsmanager:GetSecretValue` on
  the secret named in `AWS_SECRET_NAME`.

> **Note on `.npmrc`** — it lives in this project root because the BE-Automation
> kit ships it. **Java doesn't read it.** It's only meaningful for Node
> projects pulling private `@test/...` packages from the VentureDive registry.
> Leaving it in place is harmless but it's not part of the Java pipeline.

## Day-to-day

```powershell
.\gradlew.bat androidTest --rerun-tasks    # Android suite (TheApp.apk on the emulator)
.\gradlew.bat iOSTest     --rerun-tasks    # iOS suite (macOS only — Xcode required)
```

> **Always pass `--rerun-tasks`.** Without it, Gradle marks the Test task as
> up-to-date and silently skips. The `testLogging { showStandardStreams = true }`
> block in `build.gradle` makes test stdout visible — without it, even
> successful runs print nothing useful.

Both reporters are **off by default** so `androidTest` works the same as
before. To turn them on, edit `.env`:

```dotenv
TESTRAIL_INTEGRATION=true
CQM_INTEGRATION=1
```

…or set them per-run in PowerShell:

```powershell
$env:TESTRAIL_INTEGRATION="true"; $env:CQM_INTEGRATION="1"
.\gradlew.bat androidTest --rerun-tasks
Remove-Item env:TESTRAIL_INTEGRATION; Remove-Item env:CQM_INTEGRATION
```

### Run-reuse semantics (important difference between the two)

| Reporter | Each `androidTest` invocation… |
| --- | --- |
| TestRail | **Reuses** the runId currently in `runContext.json`. Posts new results onto the *same* TestRail run; case "current status" updates, full result history is preserved. Run `testRailCreateRun` to start a fresh run. |
| CQM      | **Inserts a new** `automation_run` row every single time. There is no concept of reusing a CQM run — each test execution is its own immutable record (with N child `test_case_execution` rows). |

## TestRail integration

The reporter scans every test title for the regex `[A-Z]+-[A-Z]+-\d+`
(e.g. `TC-MOBILE-001`) and posts results to the run referenced by
`src/main/resources/testrail/runContext.json`.

To wire a new test up to TestRail:

1. Add the case to `src/test/resources/testrail/testcases.md` using the same
   flat schema BE-Automation uses (see existing entries in that file).
2. Add `description = "TC-MOBILE-NNN ..."` to the corresponding
   `@Test(...)` annotation. The reporter pulls the TC-id from the
   description first, the method name as a fallback.
3. Run the import / run-create / execute flow:

   ```powershell
   .\gradlew.bat testRailImport            # parse testcases.md, create/update TestRail cases, write caseMapping.json
   .\gradlew.bat testRailCreateRun         # create a fresh TestRail run with all mapped cases, write runContext.json
   $env:TESTRAIL_INTEGRATION="true"
   .\gradlew.bat androidTest               # run + publish in one shot
   ```

### Status mapping

| TestNG status | TestRail status_id | Posted? |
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
| `TESTRAIL_RUN_NAME` *(optional)* | Default `Mobile TestNG Automated Run` |
| `TESTRAIL_ENVIRONMENT` *(optional)* | Suffix for the run name (default `local`) |
| `TESTRAIL_TESTCASES_FILE` *(optional)* | Path to the importer source. Default `src/test/resources/testrail/testcases.md` |
| `TESTRAIL_TEMPLATE_ID` *(optional)* | Numeric template id for new cases |
| `TESTRAIL_CUSTOM_QANAME` *(optional)* | Numeric option id for `custom_qaname` |
| `TESTRAIL_CUSTOM_EXECUTIONERNAME` *(optional)* | Numeric option id for `custom_executionername` (some projects require it on every result row) |

## CQM (Sonar metrics) integration

End-of-run hook opens an SSH tunnel to the bastion and publishes:

- one row in `automation_run` (totals + start/end timestamps), then
- one row in `test_case_execution` per TestNG test.

### Routing precedence (preserved from BE-Automation)

| Condition | Outcome |
|---|---|
| `CQM_DIRECT_DB=1` | Force DIRECT path. Skip AWS entirely. |
| `CQM_DIRECT_DB=0` | AWS path only. **No fallback** even if AWS fails. |
| Unset (default) | Try AWS first. If AWS env is incomplete or the AWS call throws **and** `DB_HOST/DB_USER/DB_PASSWORD/DB_NAME` are populated, fall back to DIRECT. |

### Env reference

Same names as `automation/api-js/.env.example` (the CQM section). See
`.env.example` in this project's root for the annotated copy.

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

Useful for verifying the routing chain, looking up component keys, or
debugging when full test runs would be too slow. Both use the **same**
AWS-first / direct-fallback chain as `CqmReporter`.

```powershell
# Insert ONE automation_run + ONE fake test_case_execution row, print the new ids.
.\gradlew.bat cqmSmokeTest

# Read-only: list repo_component rows whose key/name/venturedive_id match a substring.
.\gradlew.bat cqmComponentLookup --args="eduseekr"
.\gradlew.bat cqmComponentLookup --args="mobile"

# Force the direct path (skip AWS attempt) — handy when AWS_SESSION_TOKEN is expired.
$env:CQM_DIRECT_DB="1"
.\gradlew.bat cqmSmokeTest
Remove-Item Env:\CQM_DIRECT_DB
```

The smoke test is the fastest way to answer:

* "Is my AWS path actually working today?" — yes if it doesn't fall back.
* "Does my `COMPONENT_KEY` exist in `repo_component`?" — fails fast with a
  clear `No row in repo_component with venturedive_id or component_key = "..."`
  message if it doesn't.
* "Did my last DB credentials change break the direct path?" — direct path
  errors surface immediately, without a 1m+ Appium run in front.

## Won't do

- Hardcode TestRail URLs, AWS keys, SSH hosts, DB credentials, or any
  other secret in source — same rule as BE-Automation §1.
- Commit `.env`, `.env.local`, `.npmrc`, `.pem`, or `runContext.json` —
  all listed in `.gitignore`.
- Lower the reporter gating defaults so a casual `gradle androidTest`
  pushes to TestRail / CQM accidentally — both integrations are explicitly
  opt-in via `TESTRAIL_INTEGRATION=true` and `CQM_INTEGRATION=1`.
