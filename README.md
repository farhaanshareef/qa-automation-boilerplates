# Appium Mobile Automation Framework

This framework streamlines your mobile app testing with Appium, offering compatibility with Appium Java Client 9.3.0 and support for parallel test execution. Test across real devices, emulators, and simulators on both Android and iOS platforms.

## Features

* **Parallel Testing:** Efficiently run tests in parallel using TestNG and multiple Appium server instances.
* **Cross-Platform:** Test seamlessly on both Android and iOS devices.
* **Utility Functions:** Simplify test creation with pre-built functions for common mobile interactions.
* **Dynamic Configuration:** Easily target different apps, environments, and devices using parameterized TestNG XML files.
* **Automatic Logs/Screenshots:** Capture logs/screenshots on test failures for faster debugging.
* **TestRail + CQM reporting:** Optional, off-by-default reporters that publish results to TestRail and the CQM (Sonar metrics) MySQL DB. AWS Secrets Manager first, with direct-DB fallback over an SSH bastion. See [`documents/TestRail_CQM.md`](documents/TestRail_CQM.md) for the deep dive.

## Tech Stack

* Appium Java Client 9.3.0
* Appium Inspector 2024.8.2
* LOG4J 2.23.1
* TestNG 7.10.2
* Gradle 8.5
* Reporting layer: `dotenv-java 3.0.2`, `jackson-databind 2.17.2`, `jsch (mwiede fork) 0.2.21`, `mysql-connector-j 8.4.0`, `aws-sdk-secretsmanager 2.28.16`

## Getting Started

### macOS

1. **Install Appium Server** — `npm install -g appium`
2. **Install Appium Drivers** — `appium setup`
3. **Install Appium Inspector** — <https://github.com/appium/appium-inspector>
4. **Add your apps** — drop `.apk` (Android) and `.ipa/.app` (iOS) files in `src/main/resources/testApps`.
5. **Configure tests** — adjust parameters in the TestNG XML files under `src/test/resources` to target the right app, device, and platform.
6. **Run tests** — see [Day-to-day commands](#day-to-day-commands) below.

### Windows (Android only — iOS requires Xcode/macOS)

Run these in an **Admin PowerShell** unless noted:

```powershell
winget install OpenJS.NodeJS.LTS
winget install Google.AndroidStudio
npm install -g appium
appium driver install uiautomator2
```

Then add to **User PATH** (System Settings → Environment Variables):

* `%LOCALAPPDATA%\Android\Sdk\platform-tools` (for `adb`)
* `%LOCALAPPDATA%\Android\Sdk\emulator` (for `emulator`)
* `%APPDATA%\npm` (for `appium`)

Sanity check (in a fresh non-admin terminal):

```powershell
node -v
appium -v
adb devices
```

Start the Appium server in a dedicated terminal and **leave it running** for the whole session:

```powershell
appium
```

## Day-to-day commands

All commands are PowerShell-flavoured; on macOS / Linux drop `.bat` and use `./gradlew`.

| Goal | Command |
| --- | --- |
| Run the Android suite (most common) | `.\gradlew.bat androidTest --rerun-tasks` |
| Run the iOS suite (macOS only) | `.\gradlew.bat iOSTest --rerun-tasks` |
| Wipe stale build outputs and run | `.\gradlew.bat clean androidTest --rerun-tasks` |
| Sync `testcases.md` -> TestRail (creates/updates cases, writes `caseMapping.json`) | `.\gradlew.bat testRailImport` |
| Create a fresh TestRail run (writes `runContext.json`) | `.\gradlew.bat testRailCreateRun` |
| Standalone CQM smoke publish (no Appium needed — inserts 1 fake row) | `.\gradlew.bat cqmSmokeTest` |
| Read-only CQM component lookup | `.\gradlew.bat cqmComponentLookup --args="eduseekr"` |
| List all available tasks | `.\gradlew.bat tasks` |

Two flags everyone forgets:

* **`--rerun-tasks`** — Gradle treats `androidTest` as up-to-date if nothing changed; without this flag the test task silently skips and no reporters fire.
* **`clean`** — wipes `build/` so you know everything you see is from this run (TestNG result files in particular survive otherwise).

## Reporting (TestRail + CQM)

Both reporters are **off by default** and the suite still runs normally with them disabled — no network calls, no DB hits. Toggle in `.env`:

```dotenv
TESTRAIL_INTEGRATION=true   # default false
CQM_INTEGRATION=1           # default 0
```

When enabled and you run `.\gradlew.bat androidTest --rerun-tasks`, the suite:

1. Runs all TestNG tests against the connected emulator/device.
2. `TestRailReporter` posts pass/fail to the TestRail run id stored in `src/main/resources/testrail/runContext.json`.
3. `CqmReporter` opens an SSH tunnel to the bastion and inserts one `automation_run` row + one `test_case_execution` row per test. AWS Secrets Manager is tried first; if it fails (or AWS env is incomplete) it falls back to direct DB credentials in `.env`.

For a fresh-from-scratch end-to-end run with brand-new TestRail run id:

```powershell
.\gradlew.bat testRailImport            # only when testcases.md changed
.\gradlew.bat testRailCreateRun         # only when you want a new run
.\gradlew.bat androidTest --rerun-tasks
```

Full env reference, status mapping, routing precedence, and CLI internals: [`documents/TestRail_CQM.md`](documents/TestRail_CQM.md).

## Quirks worth knowing (you WILL hit at least one)

This is boilerplate — surprises here have already bitten everyone before you. In rough order of how often they bite:

1. **`gradle androidTest` looks like it works but did nothing.** The build prints `BUILD SUCCESSFUL` with no test output and no reporter logs. Cause: Gradle marks the Test task as up-to-date and skips it. **Fix:** always pass `--rerun-tasks`. The `testLogging` block in `build.gradle` also makes test stdout visible — without it, even successful runs print nothing to the console.

2. **`testRailCreateRun` creates a run; `androidTest` reuses it.** `androidTest` only ever posts to the runId currently in `runContext.json`. If you re-run `androidTest` 5× without re-running `testRailCreateRun`, all 5 sets of results land on the **same** TestRail run (TestRail keeps full result history per case, so nothing is destroyed — the case "current status" is just the most recent). Run `testRailCreateRun` again to start a fresh execution record.

3. **CQM is the opposite — every run is a new `automation_run` row.** There is no concept of "reusing" a CQM run. If you ran tests 5× today, expect 5 new `automation_run` rows in the DB.

4. **AWS session tokens expire (often hourly).** When that happens you'll see `AWS path failed: The security token included in the request is expired`. The reporter automatically falls back to direct DB creds in `.env` — your run still publishes. To skip the AWS attempt entirely (saves ~3 seconds per run), set `CQM_DIRECT_DB=1` in `.env`. Refresh the AWS keys to get the AWS-first path back.

5. **`COMPONENT_KEY` must already exist in `repo_component`.** Putting an unregistered key (e.g. `vend_eduseekr_platform_mobile` when no such row exists) makes every CQM publish fail with `No row in repo_component with venturedive_id or component_key = "..."`. Use `.\gradlew.bat cqmComponentLookup --args="<substring>"` to find what's actually registered, then either pick an existing key or ask the platform team to insert your new one:
   ```sql
   INSERT INTO repo_component (component_key, venturedive_id, name)
   VALUES ('vend_eduseekr_platform_mobile', 'vend_eduseekr_platform_mobile', 'eduseekr_platform_mobile');
   ```

6. **VPN must be up for CQM.** The bastion (`SSH_HOST` in `.env`) is in a private subnet. No VPN -> `timeout: socket is not established`. Reporters log the error and the test run still passes — failed CQM publish does not fail the build.

7. **Appium server has to be running before `androidTest`.** If port 4723 is dead, you'll get connection refused at the very first test's `@BeforeMethod`. Always have a `appium` terminal open in the background. Verify any time with `Invoke-WebRequest http://127.0.0.1:4723/status`.

8. **TestRail rejects `status_id=3` (Untested).** The reporter therefore **does not post skipped tests** — they stay "Untested" in the run, which is the correct semantics. Don't be alarmed if you see `Filtered N skipped record(s)` in the logs.

9. **`.npmrc` and `bastionhost-ohio.pem` at the project root.** The `.npmrc` is only used by the BE-Automation Node project — Java doesn't read it; harmless to leave in place. The `.pem` is used by both the AWS and direct CQM paths and is git-ignored — never commit it.

10. **`adb devices` in PowerShell vs Appium's emulator.** Appium has its own resolved Android SDK path; even if `adb` isn't on **your** PATH, Appium can still drive the emulator. Don't waste time fixing PATH unless you actually need `adb` for manual debugging.

## Framework Structure

```
qa-automation-boilerplates/
├── .env                                     secrets + toggles (git-ignored)
├── .env.example                             template, safe to commit
├── bastionhost-ohio.pem                     SSH key for CQM bastion (git-ignored)
├── build.gradle                             dependencies + tasks (androidTest, iOSTest, testRail*, cqm*)
├── src/
│   ├── main/
│   │   ├── java/com/company/project/
│   │   │   ├── reporting/                   TestRail + CQM publishers (see TestRail_CQM.md)
│   │   │   └── utilities/
│   │   │       ├── appium/
│   │   │       │   ├── AppiumDriverFactory.java         platform-specific driver creation
│   │   │       │   └── AppiumUserSimulations.java       click/type/wait/etc helpers
│   │   │       ├── imageComaprison/                     baseline screenshot diffing
│   │   │       ├── retry/                               flaky-test retry listener
│   │   │       └── screenshot/                          on-failure screenshot listener
│   │   └── resources/
│   │       ├── testApps/                                drop your .apk / .ipa / .app here
│   │       ├── log4j2.xml
│   │       └── testrail/
│   │           ├── caseMapping.json                     TC-MOBILE-NNN -> TestRail case id
│   │           └── runContext.json                      active TestRail run id (git-ignored)
│   └── test/
│       ├── java/com/company/project/
│       │   ├── android/...                              Android test classes (TestNG)
│       │   └── ios/...                                  iOS test classes (TestNG)
│       └── resources/
│           ├── testNG_Android.xml                       Android suite + listeners
│           ├── testNG_IOS.xml                           iOS suite + listeners
│           └── testrail/testcases.md                    source-of-truth for `testRailImport`
├── screenshots/                                         on-failure screenshots (git-ignored)
├── test-logs/, test-screenshots/, reports/              run artifacts (git-ignored)
└── documents/                                           how-to deep dives
    ├── TestRail_CQM.md                                  reporting integration deep dive
    ├── README_ANDROID.md, README_IOS.md, ...
```

## Tips

* Use the helpers in `AppiumUserSimulations.java` instead of raw Selenium calls — they have built-in waits, logging, and consistent error messages.
* Manage Appium driver instances exclusively through `AppiumDriverFactory.java`; tests should never construct drivers directly.
* Parameterise platform / device / app via the TestNG XML files instead of hardcoding in tests.
* Add `description = "TC-MOBILE-NNN ..."` to every `@Test` annotation if you want it to appear in TestRail. The TC-id is also matched against the method name as a fallback.
* When in doubt, run `.\gradlew.bat tasks` to see every available task with descriptions.
