# Mobile Automation Boilerplate (Python)

A cross-platform mobile automation framework built on **Appium** + **Appium-Python-Client** + **pytest**, with opt-in **TestRail** and **CQM (Sonar metrics)** reporting baked in. Drop in your `.apk` / `.app`, write tests against the page-object pattern, and ship.

## Features

- **Cross-platform** — separate driver fixtures for Android (`UiAutomator2`) and iOS (`XCUITest`); both share the same `UserSimulations` helper, page objects, and reporters.
- **Page-object pattern** — locators, screens, and tests live in clearly separated files under `tests/<platform>/<feature>/`.
- **Helper-first interactions** — every element click, send_keys, wait, get_text, etc. flows through `src/utilities/appium/user_simulations.py` for consistent waits, structured logging, and meaningful timeout errors.
- **Automatic on-failure screenshots** — saved to `test-screenshots/` whenever a test fails (configured in the `pytest_runtest_makereport` hook in the root `conftest.py`).
- **Visual regression** — pixel-level baseline diffing via `Pillow` + `numpy` (`src/utilities/image_comparison.py`).
- **TestRail integration (opt-in)** — `python scripts/testrail_import.py` syncs `testrail/testcases.md` to TestRail; results auto-post to the active run on every test execution.
- **CQM integration (opt-in)** — AWS Secrets Manager first, direct DB credentials over an SSH bastion as fallback.

## Tech Stack

- Python ≥ 3.10
- pytest + `pytest-html` + custom plugins for TestRail/CQM
- Appium 2.x + `Appium-Python-Client` 4.x + `selenium` 4.x
- `requests` (TestRail HTTP), `python-dotenv`, `sshtunnel` + `paramiko` (bastion), `PyMySQL` (CQM DB), `boto3` (AWS Secrets Manager)
- `Pillow` + `numpy` for visual diff

## First-time setup (end-to-end)

Follow these in order. The whole thing takes ~15 minutes the first time, ~30 seconds every time after.

### 1. Install the toolchain

#### macOS

```bash
brew install python@3.12
npm install -g appium
appium driver install uiautomator2
appium driver install xcuitest          # iOS only
```

For iOS additionally: install **Xcode** from the App Store, run `xcode-select --install`, accept the license with `sudo xcodebuild -license`, and boot a simulator at least once.

#### Windows (Android only — iOS requires Xcode/macOS)

In an **Admin PowerShell**:

```powershell
winget install Python.Python.3.12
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
- `%APPDATA%\npm` (for `appium`)

Open a **new** PowerShell window and verify:

```powershell
python --version    # 3.12.x
pip --version       # any
appium -v           # 2.x
adb version         # any
```

### 2. Clone + install Python dependencies

```bash
git clone <this-repo>
cd qa-automation-boilerplates
python -m venv .venv
```

```bash
# macOS / Linux:
source .venv/bin/activate

# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
```

```bash
pip install -r requirements.txt
```

This installs Appium-Python-Client, pytest, the reporting deps (requests, PyMySQL, sshtunnel, boto3, Pillow), and pytest-html.

### 3. Configure `.env`

```bash
cp .env.example .env       # macOS / Linux
```
```powershell
Copy-Item .env.example .env  # Windows
```

Open `.env` and fill in the values you actually have. The defaults work for the included sample apps, so for a **first run with no integrations** you can leave `TESTRAIL_INTEGRATION` and `CQM_INTEGRATION` at their defaults (off) and skip straight to step 5.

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
python scripts/testrail_import.py        # parses testrail/testcases.md, creates/updates TestRail cases, writes case_mapping.json
python scripts/testrail_create_run.py    # creates a fresh TestRail run with all mapped cases, writes run_context.json
```

This produces a TestRail run id (printed and stored in `testrail/run_context.json`). Every subsequent `pytest tests/android` posts results to **that** run id until you create a new one.

### 7. (Optional) Verify CQM connectivity

**Required only if `CQM_INTEGRATION=1` in `.env`.** Saves you from waiting through a 1m+ Appium run only to discover CQM can't reach the bastion.

```bash
python scripts/cqm_component_lookup.py <substring of your component>   # read-only, ~2s
python scripts/cqm_smoke_test.py                                       # inserts 1 fake row, prints automation_run id
```

If the smoke prints `SUCCESS — automation_run id=<n>` you're good.

### 8. Run the tests

```bash
pytest tests/android       # Android suite against TheApp.apk
pytest tests/ios           # iOS suite against UIKitCatalog.app (macOS only)
```

Expected output:
- 3 Echo Box specs pass against the Android sample app
- TestRail plugin logs `Posted N result(s) to run <id>` (if integration on)
- CQM plugin logs `SUCCESS — Inserted automation_run=<id>, tests=<n>` (if integration on)
- On failures, screenshots land in `test-screenshots/`

## Day-to-day commands

| Goal | Command |
| --- | --- |
| Run the Android suite | `pytest tests/android` |
| Run the iOS suite (macOS only) | `pytest tests/ios` |
| Run a single test | `pytest tests/android -k tc_mobile_001` |
| Generate an HTML report | `pytest tests/android --html=reports/report.html --self-contained-html` |
| Sync `testrail/testcases.md` -> TestRail | `python scripts/testrail_import.py` |
| Create a fresh TestRail run | `python scripts/testrail_create_run.py` |
| Standalone CQM smoke publish (no Appium needed) | `python scripts/cqm_smoke_test.py` |
| Read-only CQM component lookup | `python scripts/cqm_component_lookup.py eduseekr` |
| List latest CQM `automation_run` rows | `python scripts/cqm_recent_runs.py 15` |
| List latest CQM rows for one component | `python scripts/cqm_recent_runs.py 5 vend_eduseekr_platform_be` |

## Reporting (TestRail + CQM)

Both reporters are **off by default** — a vanilla `pytest tests/android` with no `.env` toggles works. To enable, edit `.env`:

```dotenv
TESTRAIL_INTEGRATION=true   # default false
CQM_INTEGRATION=1           # default 0
```

When enabled and you run `pytest tests/android`, the suite:

1. Runs every test against the connected emulator/device.
2. The TestRail plugin posts pass/fail to the TestRail run id stored in `testrail/run_context.json`.
3. The CQM plugin opens an SSH tunnel to the bastion and inserts one `automation_run` row + one `test_case_execution` row per test. AWS Secrets Manager is tried first; if it fails (or AWS env is incomplete) it falls back to direct DB credentials in `.env`.

For a fresh-from-scratch end-to-end run with brand-new TestRail run id:

```bash
python scripts/testrail_import.py        # only when testcases.md changed
python scripts/testrail_create_run.py    # only when you want a new run
pytest tests/android
```

Full env reference, status mapping, routing precedence, and CLI internals: [`documents/TestRail_CQM.md`](documents/TestRail_CQM.md).

## Quirks worth knowing (you WILL hit at least one)

This is boilerplate — the surprises here have already bitten everyone before you. In rough order of how often they bite:

1. **`testrail_create_run.py` creates a run; `pytest` reuses it.** `pytest` only ever posts to the runId currently in `testrail/run_context.json`. If you run it 5× without re-running `testrail_create_run.py`, all 5 sets of results land on the **same** TestRail run (TestRail keeps full result history per case, so nothing is destroyed — the case "current status" is just the most recent). Run `testrail_create_run.py` again to start a fresh execution record.
2. **CQM is the opposite — every run is a new `automation_run` row.** There is no concept of "reusing" a CQM run. If you ran tests 5× today, expect 5 new `automation_run` rows in the DB.
3. **AWS session tokens expire (often hourly).** When that happens you'll see `AWS path failed: The security token included in the request is expired`. The reporter automatically falls back to direct DB creds in `.env` — your run still publishes. To skip the AWS attempt entirely (saves ~3 seconds per run), set `CQM_DIRECT_DB=1` in `.env`. Refresh the AWS keys to get the AWS-first path back.
4. **`COMPONENT_KEY` must already exist in `repo_component`.** Putting an unregistered key (e.g. `vend_eduseekr_platform_mobile` when no such row exists) makes every CQM publish fail with `No row in repo_component with venturedive_id or component_key = "..."`. Use `python scripts/cqm_component_lookup.py <substring>` to find what's actually registered, then either pick an existing key or ask the platform team to insert your new one:
   ```sql
   INSERT INTO repo_component (component_key, venturedive_id, name)
   VALUES ('vend_eduseekr_platform_mobile', 'vend_eduseekr_platform_mobile', 'eduseekr_platform_mobile');
   ```
5. **VPN must be up for CQM.** The bastion (`SSH_HOST` in `.env`) is in a private subnet. No VPN -> `SSH connection timeout`. The plugins log the error and the test run still passes — failed CQM publish does not fail the build.
6. **Appium server has to be running before `pytest`.** If port 4723 is dead you'll get `connection refused` at the first test's setup. Always have an `appium` terminal open in the background. Verify any time with `curl http://127.0.0.1:4723/status`.
7. **TestRail rejects `status_id=3` (Untested).** The plugin therefore **does not post skipped tests** — they stay "Untested" in the run, which is the correct semantics. Don't be alarmed if you see `Filtered N skipped record(s)` in the logs.
8. **`bastionhost-ohio.pem` at the project root.** Used by both the AWS and direct CQM paths and is git-ignored — never commit it.
9. **iOS on Windows is not possible.** XCUITest needs Xcode, which is macOS-only. The iOS test files are committed for completeness; run them on a Mac (or a cloud device farm like BrowserStack / Sauce Labs / LambdaTest that exposes a remote Appium endpoint).
10. **The Android sample app is `com.appiumpro.the_app` — NOT `com.cloudgrey.the_app`.** Old docs and tutorials reference the cloudgrey package because Appium's sample-app publisher changed years ago. If you swap the APK for your own app, update **both** `ANDROID_APP_PACKAGE` and `ANDROID_APP_ACTIVITY` in `.env` (find the right values via `aapt dump badging your.apk`). Setting only one will cause Appium to splice them weirdly and produce confusing `Activity name '.com.your.pkg.MainActivity' used to start the app doesn't exist` errors.
11. **TC-ids must appear in test docstrings.** The TestRail plugin scans the first non-blank line of each test function's docstring (and the function name as a fallback) for `[A-Z]+-[A-Z]+-\d+`. Tests without a TC-id execute fine but are silently skipped by the reporter — they will never appear in TestRail.
12. **Driver lifecycle is per-module, reset is per-test.** The `driver` fixture in `tests/android/conftest.py` has `scope="module"`, so all tests in one file share one Appium session (cheap). Between tests an `autouse` `reset_app` fixture calls `terminate_app` + `mobile: startActivity` to restart MainActivity (Android) or `terminate_app` + `activate_app` (iOS, which re-presents the root view controller automatically). If you find yourself wanting a fresh session per test, change the fixture's scope rather than rolling your own teardown.
13. **`pytest tests/android` opens an Appium session even for collection-only operations.** If you want to validate test discovery without spinning up an emulator, use `pytest --collect-only tests/android`.

## Framework Structure

```
mobile-automation-boilerplate-py/
├── .env                                     secrets + toggles (git-ignored)
├── .env.example                             template, safe to commit
├── .gitignore                               ignores .env, *.pem, .npmrc, .venv, __pycache__, run_context.json
├── bastionhost-ohio.pem                     SSH key for CQM bastion (git-ignored)
├── pyproject.toml                           project metadata + script entry points
├── requirements.txt                         convenience for `pip install -r`
├── pytest.ini                               pytest config: testpaths, markers, addopts
├── conftest.py                              root conftest: env load, plugin registration, screenshot hook
├── apps/
│   ├── TheApp.apk                           Android sample app
│   └── UIKitCatalog.app/                    iOS sample app
├── src/
│   ├── utilities/
│   │   ├── logger.py                        structured stdout/file logger
│   │   ├── screenshot.py                    on-failure screenshot helper
│   │   ├── image_comparison.py              pixel-level visual diff (Pillow + numpy)
│   │   └── appium/
│   │       └── user_simulations.py          all element interactions go through here
│   └── reporting/
│       ├── env_loader.py                    .env loader with precedence rules
│       ├── reporter_utils.py                shared TestRecord + automation-id helpers
│       ├── testrail/
│       │   ├── testrail_config.py           env-driven config
│       │   ├── testrail_client.py           requests-based TestRail v2 client
│       │   ├── mapping_store.py             case_mapping.json + run_context.json IO
│       │   ├── markdown_test_case_parser.py parses testcases.md
│       │   └── testrail_plugin.py           pytest plugin (hooks)
│       └── cqm/
│           ├── ssh_tunnel.py                paramiko-based bastion port-forward
│           ├── cqm_db.py                    SQL: repo_component / automation_run / test_case_execution
│           ├── direct_cqm_publisher.py      SSH + MySQL using DB_* env
│           ├── aws_cqm_publisher.py         Secrets Manager + SSH + MySQL
│           └── cqm_plugin.py                pytest plugin (AWS-first/direct-fallback)
├── tests/
│   ├── conftest.py                          shared fixtures (appium helper, unique_string)
│   ├── android/
│   │   ├── conftest.py                      Android driver fixture + per-test reset
│   │   ├── landing/                         landing_screen + locators (page object)
│   │   └── echobox/                         echo_box_screen + locators + test_echo_box.py
│   └── ios/
│       ├── conftest.py                      iOS driver fixture + per-test reset
│       ├── landing/                         landing_screen + locators (page object)
│       └── alertviews/                      alert_views_screen + locators + test_alert_views.py
├── scripts/
│   ├── testrail_import.py                   python scripts/testrail_import.py
│   ├── testrail_create_run.py               python scripts/testrail_create_run.py
│   ├── cqm_smoke_test.py                    python scripts/cqm_smoke_test.py
│   ├── cqm_component_lookup.py              python scripts/cqm_component_lookup.py <substring>
│   └── cqm_recent_runs.py                   python scripts/cqm_recent_runs.py <limit>
├── testrail/
│   ├── testcases.md                         source-of-truth for `testrail_import.py`
│   ├── case_mapping.json                    TC-MOBILE-NNN -> TestRail case id (committed)
│   └── run_context.json                     active run id (per-machine, git-ignored)
└── documents/
    └── TestRail_CQM.md                      reporting integration deep dive
```

## Tips

- Use the helpers in `src/utilities/appium/user_simulations.py` instead of raw `driver.find_element(...)` calls — they have built-in waits, logging, and consistent error messages.
- Drive platform / device / app via `.env` capabilities (`ANDROID_DEVICE_NAME`, `IOS_BUNDLE_ID`, etc.) instead of hardcoding in `tests/<platform>/conftest.py`.
- Add the TC-id to the test docstring's first line (`"""TC-MOBILE-NNN ..."""`) — that's what the TestRail plugin matches against. Without it the result will be ignored.
- When in doubt, `pytest --collect-only tests/` to see every test pytest discovered, and `python scripts/<x>.py --help` if available.
