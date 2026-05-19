# Mobile Automation Boilerplate (JavaScript)

A cross-platform mobile automation framework built on **Appium** + **WebdriverIO** + **Mocha**, with opt-in **TestRail** and **CQM (Sonar metrics)** reporting baked in. Drop in your `.apk` / `.app`, write tests against the page-object pattern, and ship.

## Features

- **Cross-platform** — separate WDIO configs for Android (`UiAutomator2`) and iOS (`XCUITest`).
- **Page-object pattern** — locators, screens, and tests live in clearly separated files (mirroring `tests/android/echobox/*` and `tests/ios/alertviews/*`).
- **Helper-first interactions** — every element click, sendKeys, wait, getText, etc. flows through `src/utilities/appium/userSimulations.cjs` for consistent waits, logging, and error messages.
- **Automatic on-failure screenshots** — saved to `test-screenshots/` whenever a test fails (configured in the `afterTest` hook).
- **Visual regression** — pixel-level baseline diffing via `pixelmatch` (`src/utilities/imageComparison.cjs`).
- **TestRail integration (opt-in)** — `npm run testrail:import` syncs `testrail/testcases.md` to TestRail; results auto-post to the active run on every test execution.
- **CQM integration (opt-in)** — AWS Secrets Manager first, direct DB credentials over an SSH bastion as fallback.

## Tech Stack

- Node.js ≥ 18
- WebdriverIO 9.x + `@wdio/mocha-framework` + `@wdio/spec-reporter`
- Appium 2.x + `appium-uiautomator2-driver` (+ `appium-xcuitest-driver` on macOS for iOS)
- `axios` (TestRail HTTP), `dotenv`, `ssh2` (bastion), `mysql2` (CQM DB), `@aws-sdk/client-secrets-manager`
- `pixelmatch` + `pngjs` for visual diff

## First-time setup (end-to-end)

Follow these in order. The whole thing takes ~15 minutes the first time, ~30 seconds every time after.

### 1. Install the toolchain

#### macOS

```bash
brew install node
npm install -g appium
appium driver install uiautomator2
appium driver install xcuitest          # iOS only
```

For iOS additionally: install **Xcode** from the App Store, run `xcode-select --install`, accept the license with `sudo xcodebuild -license`, and boot a simulator at least once.

#### Windows (Android only — iOS requires Xcode/macOS)

In an **Admin PowerShell**:

```powershell
winget install OpenJS.NodeJS.LTS
winget install Google.AndroidStudio
npm install -g appium
appium driver install uiautomator2
```

Open **Android Studio → SDK Manager**, install:
- An Android SDK Platform (e.g. API 34)
- **Android Emulator**
- **Android SDK Platform-Tools**

Then add to your **User PATH** (System Settings → Environment Variables → User → `Path`):

- `%LOCALAPPDATA%\Android\Sdk\platform-tools` (for `adb`)
- `%LOCALAPPDATA%\Android\Sdk\emulator` (for `emulator`)
- `%APPDATA%\npm` (for `appium` itself)

Open a **new** PowerShell window and verify:

```powershell
node -v      # v18.x or newer
appium -v    # 2.x
adb version  # any
```

### 2. Clone + install dependencies

```bash
git clone <this-repo>
cd qa-automation-boilerplates
npm install
```

This installs WebdriverIO, the Appium service, Mocha, and the reporting deps (axios, mysql2, ssh2, AWS SDK, pixelmatch).

### 3. Configure `.env`

```bash
cp .env.example .env       # macOS / Linux
```
```powershell
Copy-Item .env.example .env  # Windows
```

Open `.env` and fill in the values you actually have. Sensible defaults are baked into `wdio.android.conf.cjs` for the sample app, so for a **first run with no integrations** you can leave `TESTRAIL_INTEGRATION` and `CQM_INTEGRATION` at their defaults (off) and skip straight to step 5.

If you want **TestRail and/or CQM** publishing, set:

```dotenv
TESTRAIL_INTEGRATION=true
TESTRAIL_URL=https://<your-instance>.testrail.io
TESTRAIL_USERNAME=<your.email@company.com>
TESTRAIL_PASSWORD=<your-testrail-API-key>      # NOT the UI password
TESTRAIL_PROJECT_ID=<numeric>

CQM_INTEGRATION=1
COMPONENT_KEY=<a key that exists in CQM repo_component>
# AWS_* and DB_* blocks too — see .env.example comments
```

For CQM you also need:
- `bastionhost-ohio.pem` placed at the project root (provided by the platform team — git-ignored).
- VPN connection so the bastion (`SSH_HOST` in `.env`) is reachable.

### 4. Start the Appium server

In a **dedicated terminal** (leave it running):

```bash
appium
```

You should see `Appium REST http interface listener started on http://0.0.0.0:4723`. Verify any time with `curl http://127.0.0.1:4723/status`.

### 5. Boot an emulator (or attach a device)

For Android you need **one** of:
- An emulator booted from Android Studio (Device Manager → Run)
- A USB device with developer-options + USB-debugging on
- A `wireless adb` connection

Check it shows up:

```bash
adb devices
```

You should see exactly one entry tagged `device`.

### 6. (Optional) Bootstrap TestRail

**Required only if `TESTRAIL_INTEGRATION=true` in `.env`.** Skip otherwise.

```bash
npm run testrail:import        # parses testrail/testcases.md, creates/updates TestRail cases, writes caseMapping.json
npm run testrail:create-run    # creates a fresh TestRail run with all mapped cases, writes runContext.json
```

This produces a TestRail run id (printed and stored in `testrail/runContext.json`). Every subsequent `npm run android` posts results to **that** run id until you create a new one.

### 7. (Optional) Verify CQM connectivity

**Required only if `CQM_INTEGRATION=1` in `.env`.** Saves you from waiting through a 1m+ Appium run only to discover CQM can't reach the bastion.

```bash
npm run cqm:lookup -- <substring of your component>   # read-only, ~2s
npm run cqm:smoke                                     # inserts 1 fake row, prints automation_run id
```

If the smoke prints `SUCCESS — automation_run id=<n>` you're good.

### 8. Run the tests

```bash
npm run android       # Android suite against TheApp.apk
npm run ios           # iOS suite against UIKitCatalog.app (macOS only)
```

Expected output:
- 3 Echo Box specs pass against the Android sample app
- TestRail reporter logs `Posted N result(s) to run <id>` (if integration on)
- CQM reporter logs `Inserted automation_run=<id>, tests=<n>` (if integration on)
- On failures, screenshots land in `test-screenshots/`

## Day-to-day commands

| Goal | Command |
| --- | --- |
| Run the Android suite | `npm run android` |
| Run the iOS suite (macOS only) | `npm run ios` |
| Sync `testrail/testcases.md` -> TestRail (creates/updates cases, writes `caseMapping.json`) | `npm run testrail:import` |
| Create a fresh TestRail run (writes `testrail/runContext.json`) | `npm run testrail:create-run` |
| Standalone CQM smoke publish (no Appium needed — inserts 1 fake row) | `npm run cqm:smoke` |
| Read-only CQM component lookup | `npm run cqm:lookup -- eduseekr` |
| List latest CQM `automation_run` rows | `npm run cqm:recent -- 15` |

## Reporting (TestRail + CQM)

Both reporters are **off by default** — a vanilla `npm run android` with no `.env` toggles works. To enable, edit `.env`:

```dotenv
TESTRAIL_INTEGRATION=true   # default false
CQM_INTEGRATION=1           # default 0
```

When enabled and you run `npm run android`, the suite:

1. Runs every Mocha test against the connected emulator/device.
2. `TestRailReporter` posts pass/fail to the TestRail run id stored in `testrail/runContext.json`.
3. `CqmReporter` opens an SSH tunnel to the bastion and inserts one `automation_run` row + one `test_case_execution` row per test. AWS Secrets Manager is tried first; if it fails (or AWS env is incomplete) it falls back to direct DB credentials in `.env`.

For a fresh-from-scratch end-to-end run with brand-new TestRail run id:

```bash
npm run testrail:import          # only when testcases.md changed
npm run testrail:create-run      # only when you want a new run
npm run android
```

Full env reference, status mapping, routing precedence, and CLI internals: [`documents/TestRail_CQM.md`](documents/TestRail_CQM.md).

## Quirks worth knowing (you WILL hit at least one)

This is boilerplate — the surprises here have already bitten everyone before you. In rough order of how often they bite:

1. **`testrail:create-run` creates a run; `npm run android` reuses it.** `npm run android` only ever posts to the runId currently in `testrail/runContext.json`. If you run it 5× without re-running `testrail:create-run`, all 5 sets of results land on the **same** TestRail run (TestRail keeps full result history per case, so nothing is destroyed — the case "current status" is just the most recent). Run `testrail:create-run` again to start a fresh execution record.
2. **CQM is the opposite — every run is a new `automation_run` row.** There is no concept of "reusing" a CQM run. If you ran tests 5× today, expect 5 new `automation_run` rows in the DB.
3. **AWS session tokens expire (often hourly).** When that happens you'll see `AWS path failed: The security token included in the request is expired`. The reporter automatically falls back to direct DB creds in `.env` — your run still publishes. To skip the AWS attempt entirely (saves ~3 seconds per run), set `CQM_DIRECT_DB=1` in `.env`. Refresh the AWS keys to get the AWS-first path back.
4. **`COMPONENT_KEY` must already exist in `repo_component`.** Putting an unregistered key (e.g. `vend_eduseekr_platform_mobile` when no such row exists) makes every CQM publish fail with `No row in repo_component with venturedive_id or component_key = "..."`. Use `npm run cqm:lookup -- <substring>` to find what's actually registered, then either pick an existing key or ask the platform team to insert your new one:
   ```sql
   INSERT INTO repo_component (component_key, venturedive_id, name)
   VALUES ('vend_eduseekr_platform_mobile', 'vend_eduseekr_platform_mobile', 'eduseekr_platform_mobile');
   ```
5. **VPN must be up for CQM.** The bastion (`SSH_HOST` in `.env`) is in a private subnet. No VPN -> `SSH connection timeout`. The reporters log the error and the test run still passes — failed CQM publish does not fail the build.
6. **Appium server has to be running before `npm run android`.** If port 4723 is dead you'll get `connection refused` at the very first test's setup. Always have an `appium` terminal open in the background. Verify any time with `curl http://127.0.0.1:4723/status`.
7. **TestRail rejects `status_id=3` (Untested).** The reporter therefore **does not post skipped tests** — they stay "Untested" in the run, which is the correct semantics. Don't be alarmed if you see `Filtered N skipped record(s)` in the logs.
8. **`bastionhost-ohio.pem` at the project root.** Used by both the AWS and direct CQM paths and is git-ignored — never commit it.
9. **iOS on Windows is not possible.** XCUITest needs Xcode, which is macOS-only. The iOS test files are committed for completeness; run them on a Mac.
10. **`adb devices` in PowerShell vs Appium's emulator.** Appium has its own resolved Android SDK path; even if `adb` isn't on **your** PATH, Appium can still drive the emulator. Don't waste time fixing PATH unless you actually need `adb` for manual debugging.
11. **The Android sample app is `com.appiumpro.the_app` — NOT `com.cloudgrey.the_app`.** Old docs and tutorials reference the cloudgrey package because Appium's sample-app publisher changed years ago. If you swap the APK for your own app, update **both** `ANDROID_APP_PACKAGE` and `ANDROID_APP_ACTIVITY` in `.env` (find the right values via `aapt dump badging your.apk`). Setting only one will cause Appium to splice them weirdly and produce confusing `Activity name '.com.your.pkg.MainActivity' used to start the app doesn't exist` errors.
12. **`waitForClickable` doesn't exist for native sessions.** WebdriverIO 9 restricts that command to browser sessions because native apps have no W3C "element-click-intercepted" notion. Our `userSimulations.cjs` uses `waitForDisplayed + waitForEnabled` instead — if you write your own helpers, do the same.
13. **WDIO config `afterEach` is silently ignored.** WDIO config-level hooks recognise `afterTest`, `afterSuite`, `after`, etc. — there is no `afterEach`. If you want per-test cleanup at the config level, put it in `afterTest`. Mocha's own `afterEach()` inside a `describe` block still works fine.
14. **App reset between tests uses `mobile: startActivity`, not just `activateApp`.** `activateApp` only foregrounds an existing process; it does NOT re-launch MainActivity. Our Android `afterTest` does `terminateApp` + `mobile: startActivity` so each test starts on the launch screen. iOS uses `terminateApp + activateApp` because XCUITest re-presents the root view controller automatically.

## Framework Structure

```
mobile-automation-boilerplate-js/
├── .env                                     secrets + toggles (git-ignored)
├── .env.example                             template, safe to commit
├── .gitignore                               ignores .env, *.pem, node_modules, runContext.json, reports
├── bastionhost-ohio.pem                     SSH key for CQM bastion (git-ignored)
├── package.json                             scripts + deps
├── wdio.android.conf.cjs                    WebdriverIO config: Android suite + reporters wired
├── wdio.ios.conf.cjs                        WebdriverIO config: iOS suite + reporters wired
├── apps/
│   ├── TheApp.apk                           Android sample app
│   └── UIKitCatalog.app/                    iOS sample app
├── src/
│   ├── utilities/
│   │   ├── logger.cjs                       structured stdout/stderr logger
│   │   ├── screenshot.cjs                   on-failure screenshot helper
│   │   ├── imageComparison.cjs              pixel-level visual diff
│   │   └── appium/
│   │       └── userSimulations.cjs          all element interactions go through here
│   └── reporting/
│       ├── envLoader.cjs                    .env precedence loader
│       ├── reporterUtils.cjs                shared TestRecord + automation-id helpers
│       ├── testrail/
│       │   ├── testRailConfig.cjs           env-driven config
│       │   ├── testRailClient.cjs           axios-based TestRail v2 client
│       │   ├── mappingStore.cjs             caseMapping.json + runContext.json IO
│       │   ├── markdownTestCaseParser.cjs   parses testcases.md
│       │   └── testRailReporter.cjs         WDIO @wdio/reporter plugin
│       └── cqm/
│           ├── sshTunnel.cjs                jsch-equivalent ssh2 port-forward
│           ├── cqmDb.cjs                    SQL: repo_component / automation_run / test_case_execution
│           ├── directCqmPublisher.cjs       SSH + MySQL using DB_* env
│           ├── awsCqmPublisher.cjs          Secrets Manager + SSH + MySQL
│           └── cqmReporter.cjs              WDIO @wdio/reporter plugin (AWS-first/direct-fallback)
├── tests/
│   ├── android/
│   │   ├── landing/                         landingScreen + locators (page object)
│   │   └── echobox/                         echoBoxScreen + locators + echoBox.test.cjs
│   └── ios/
│       ├── landing/                         landingScreen + locators (page object)
│       └── alertviews/                      alertViewsScreen + locators + alertViews.test.cjs
├── scripts/
│   ├── testrail-import.cjs                  npm run testrail:import
│   ├── testrail-create-run.cjs              npm run testrail:create-run
│   ├── cqm-smoke-test.cjs                   npm run cqm:smoke
│   ├── cqm-component-lookup.cjs             npm run cqm:lookup -- <substring>
│   └── cqm-recent-runs.cjs                  npm run cqm:recent -- <limit>
├── testrail/
│   ├── testcases.md                         source-of-truth for `testrail:import`
│   ├── caseMapping.json                     TC-MOBILE-NNN -> TestRail case id (committed)
│   └── runContext.json                      active run id (per-machine, git-ignored)
└── documents/
    └── TestRail_CQM.md                      reporting integration deep dive
```

## Tips

- Use the helpers in `src/utilities/appium/userSimulations.cjs` instead of raw `$('selector')` calls — they have built-in waits, logging, and consistent error messages.
- Drive platform / device / app via `.env` capabilities (`ANDROID_DEVICE_NAME`, `IOS_BUNDLE_ID`, etc.) instead of hardcoding in the WDIO configs.
- Add the TC-id to the `it()` description (`it('TC-MOBILE-NNN ...')`) — that's what the TestRail reporter matches against. Without it the result will be ignored.
- When in doubt, run `npm run` to see every available script.
