# AGENTS.md

> This file is the contract for AI coding agents working in this repository. Read it before making any change. Humans should also read it.

## What this project is

A boilerplate Appium mobile automation framework (Python ≥ 3.10, pytest 8.x, Appium-Python-Client 4.x) targeting Android (`UiAutomator2`) and iOS (`XCUITest`). It exists to be **forked**, not consumed — every team using it is expected to add their own page objects, locators, and tests. The framework ships with one fully-wired Android sample (`test_echo_box.py`) and one iOS sample (`test_alert_views.py`).

The project also ships with **opt-in TestRail and CQM (Sonar metrics) reporting**. See [`documents/TestRail_CQM.md`](documents/TestRail_CQM.md) for the deep dive.

## Project setup (read before touching anything)

This is the canonical bring-up flow. If a contributor reports "tests don't run", walk through these in order before debugging anything else.

1. **Toolchain**
   - Python ≥ 3.10 on PATH (verify: `python --version`).
   - Appium 2.x installed globally (`npm install -g appium`) and the relevant drivers: `appium driver install uiautomator2` (Android), `appium driver install xcuitest` (iOS, macOS only).
   - Android: Android Studio with SDK Platform-Tools + Emulator + an SDK platform installed. `adb`, `emulator`, and `appium` on PATH.
   - iOS: Xcode + `xcode-select --install` + simulator booted at least once.

2. **Project install**
   - `python -m venv .venv` then activate (`source .venv/bin/activate` or `.\.venv\Scripts\Activate.ps1`).
   - `pip install -r requirements.txt`.
   - `cp .env.example .env` then edit values. The defaults work for the included sample apps.

3. **Run with no integrations** (smoke that the toolchain is fine before adding TestRail / CQM)
   - In one terminal: `appium`
   - In another: boot an emulator (or attach a device); confirm with `adb devices`.
   - `pytest tests/android`. The 3 Echo Box tests should pass against `apps/TheApp.apk`.

4. **Enable TestRail** (only if you actually need TR publishing)
   - Set `TESTRAIL_INTEGRATION=true` and the `TESTRAIL_*` block in `.env`.
   - **Bootstrap order is fixed and required:**
     1. `python scripts/testrail_import.py` — parses `testrail/testcases.md`, creates/updates TestRail cases, writes `testrail/case_mapping.json`.
     2. `python scripts/testrail_create_run.py` — creates a fresh TestRail run with all mapped cases, writes `testrail/run_context.json`.
     3. `pytest tests/android` — publishes results to the run id stored in `run_context.json`.
   - Skipping step 1 fails create-run with `case_mapping.json is empty`. Skipping step 2 makes the test plugin log `No runId in run_context.json` and skip publishing entirely.

5. **Enable CQM** (only if you actually need DB metrics)
   - Set `CQM_INTEGRATION=1`, `COMPONENT_KEY`, the `AWS_*` block (preferred), and the `DB_*` + `SSH_*` block (fallback). Place `bastionhost-ohio.pem` at project root.
   - **Verify connectivity FIRST** with `python scripts/cqm_component_lookup.py <substring>` and `python scripts/cqm_smoke_test.py`. Both fail in seconds; full `pytest tests/android` failures take a minute. Do not debug CQM through `pytest`.
   - Connect to VPN. The bastion is in a private subnet.

6. **First-time setup ends here.** From now on, `pytest tests/android` is all you need.

## Tech stack — DO NOT swap silently

| Layer | Pin |
| --- | --- |
| Runtime | Python ≥ 3.10 |
| Test runner | pytest ≥ 8.0 (+ `pytest-html`) |
| Mobile driver | Appium 2.x + `Appium-Python-Client` ≥ 4.0 (+ `selenium` ≥ 4.20) |
| HTTP | `requests` (TestRail) |
| .env | `python-dotenv` |
| SSH | `sshtunnel` + `paramiko` |
| MySQL | `PyMySQL` (pure Python — no native build step on Windows) |
| AWS | `boto3` |
| Visual diff | `Pillow` + `numpy` |
| Module style | **PEP 8 / `snake_case.py`** — no Java-style naming, no JS-style camelCase. Test functions: `def test_*()`. Classes: `Test*` for pytest grouping. |

If you must change a major version, document why in the commit message.

## Source layout — where new code goes

```
src/
├── utilities/
│   ├── logger.py                              structured stdout/file logger
│   ├── screenshot.py                          on-failure screenshot helper
│   ├── image_comparison.py                    pixel diff via Pillow + numpy
│   └── appium/
│       └── user_simulations.py                ALL element interactions go through here
└── reporting/                                 TestRail + CQM (don't edit lightly)
    ├── env_loader.py                          .env loader
    ├── reporter_utils.py                      shared TestRecord helpers
    ├── testrail/                              pytest plugin + requests client + CLIs
    └── cqm/                                   pytest plugin + AWS/direct publishers + CLIs

tests/
├── conftest.py                                cross-platform fixtures (appium helper, unique_string)
├── android/
│   ├── conftest.py                            Android driver fixture + per-test reset
│   └── <feature>/                             Android tests grouped by feature
└── ios/
    ├── conftest.py                            iOS driver fixture + per-test reset
    └── <feature>/                             iOS tests grouped by feature

scripts/                                       CLI entry points (testrail_*, cqm_*)
testrail/                                      testcases.md (committed) + case_mapping.json (committed) + run_context.json (gitignored)
apps/                                          drop .apk / .app / .ipa here
```

## Conventions

### File-naming pattern (per feature, per platform)

For a feature `Foo` on Android, you create exactly three files in `tests/android/foo/` (plus an empty `__init__.py`):

| File | Type | Has `def test_*`? | Extends |
| --- | --- | --- | --- |
| `foo_locators.py` | Locators only — `(By, value)` tuples exposed as module-level constants | No | nothing |
| `foo_screen.py` | **Page object** — user actions (`navigate_to_foo`) and assertions (`assert_foo_title`) | No | `LandingScreen` if it's reachable from landing |
| `test_foo.py` | **Test class** — pytest `class Test*` with `def test_*` methods | **Yes** | nothing |
| `__init__.py` | Empty marker so pytest treats the dir as a package | No | nothing |

Same triple on the iOS side under `tests/ios/<feature>/`.

`*_screen.py` and `*_locators.py` files are **not** test files — they will not be collected by pytest. They get exercised through whatever `test_*.py` instantiates them.

### Page Object Model rules

1. **No element interaction in test methods.** Tests call methods on screen objects (`echo_box_screen.save_data_sent_to_message_text_box()`). Tests must not call `driver.find_element(...)` or `driver.tap(...)` directly.
2. **No driver creation in test methods.** Pytest creates the `driver` fixture per **module** in `tests/<platform>/conftest.py`. Don't try to construct your own.
3. **No raw selenium / appium calls.** Always go through `UserSimulations` (which screen objects expose as `self.appium`). It has built-in waits, logging, and consistent error messages. If a helper you need is missing, add it to `src/utilities/appium/user_simulations.py` — don't bypass it.
4. **Locators only in `*_locators.py`.** `(By, value)` tuples live as module-level constants. No locator strings inline in `*_screen.py` or `test_*.py`.
5. **Screen inheritance for navigation chains.** If `EchoBoxScreen` is reached *from* the landing screen, `EchoBoxScreen(LandingScreen)`, so the test can call `assert_landing_screen_title()` after navigating back without composing two objects. Mirror this on iOS.

### Test method conventions

- Every test function **must** start its docstring with `TC-XXX-NNN ` (e.g. `"""TC-MOBILE-001 Echo Box screen opens from landing screen"""`). The TestRail plugin scans the docstring's first non-blank line for the regex `[A-Z]+-[A-Z]+-\d+`. No TC-id = no TestRail post.
- Tests must be self-contained: each test function does its own navigation. The default `tests/<platform>/conftest.py` `reset_app` autouse fixture resets app state between tests so each test starts clean.
- Test function names: `test_<tc_id_lowercase>_<short_description>` (e.g. `test_tc_mobile_001_echo_box_opens`). Lowercase, snake_case, no dashes.

### Selector conventions (Appium-Python-Client / Selenium)

| Native locator type | Tuple |
| --- | --- |
| Accessibility ID (Android + iOS) | `(AppiumBy.ACCESSIBILITY_ID, "Echo Box")` |
| Android UiAutomator | `(AppiumBy.ANDROID_UIAUTOMATOR, 'new UiSelector().text("Echo Screen")')` |
| iOS NSPredicate | `(AppiumBy.IOS_PREDICATE, 'name == "UIKitCatalog"')` |
| iOS Class Chain | `(AppiumBy.IOS_CLASS_CHAIN, '**/XCUIElementTypeButton[`name == "OK"`]')` |
| XPath | `(AppiumBy.XPATH, '//XCUIElementTypeButton[@name="OK"]')` |
| Resource id (Android) | `(AppiumBy.ANDROID_UIAUTOMATOR, 'new UiSelector().resourceId("savedMessage")')` |

### Suite config conventions

- Driver fixtures are split per platform: `tests/android/conftest.py` + `tests/ios/conftest.py`. Capabilities differ; everything else (reset hook signature, logging) is identical.
- The reporting plugins (`TestRailPlugin`, `CqmPlugin`) MUST stay registered in the root `conftest.py` `pytest_configure` hook. Do not remove them even when `*_INTEGRATION` is off — they no-op cleanly when disabled.

## Recipes

### Add a new test to an existing feature

1. Edit the existing `test_<feature>.py`. Add a `def test_tc_mobile_NNN_<...>(self, ...): """TC-MOBILE-NNN ..."""` block. No new file needed.
2. Append the new TC to `testrail/testcases.md` using the same flat schema as existing entries.
3. Run:
   ```bash
   python scripts/testrail_import.py     # syncs testcases.md -> case_mapping.json (creates new TR cases)
   python scripts/testrail_create_run.py # only if you want a fresh TR run
   pytest tests/android
   ```

### Add a brand-new feature (page + tests)

For Android feature `Foo`:

1. Create the four files following the table above:
   ```
   tests/android/foo/__init__.py
   tests/android/foo/foo_locators.py
   tests/android/foo/foo_screen.py        (extends LandingScreen if reachable from landing)
   tests/android/foo/test_foo.py
   ```
   Mirror the existing `echobox/` files for structure.
2. The test file is automatically picked up by pytest's `testpaths = tests` glob in `pytest.ini` — no registration step needed.
3. Add TC entries for each test method to `testrail/testcases.md`.
4. Run the import + create-run + test sequence above.

### Add an iOS-only feature

Same as above but under `tests/ios/<feature>/` with the iOS-flavoured locators (NSPredicate / Class Chain / XPath).

### Add a missing helper (e.g. `swipe`, `pinch`, `long_press`)

Add it to `src/utilities/appium/user_simulations.py`. Follow the existing helper pattern: log the action, wait for the element appropriately via `WebDriverWait` + `expected_conditions`, then act. Tests should never bypass this module.

## Reporting integration rules (TestRail + CQM)

- **Both are off by default.** They activate only when `.env` has `TESTRAIL_INTEGRATION=true` and/or `CQM_INTEGRATION=1`. A vanilla `pytest tests/android` with no `.env` works.
- **TestRail run reuse:** `pytest` posts to whichever runId is in `testrail/run_context.json`. To start a fresh execution, run `python scripts/testrail_create_run.py` first. To start with a fresh case-set, run `python scripts/testrail_import.py` first.
- **CQM never reuses:** every `pytest` invocation inserts a new `automation_run` row. There's no concept of overwriting.
- **CQM routing precedence** (do not change):
  1. `CQM_DIRECT_DB=1` → DIRECT only, skip AWS
  2. AWS env complete → AWS first; on failure fall back to DIRECT iff `DB_*` env populated and `CQM_DIRECT_DB` is not `0`
  3. AWS env incomplete + `DB_*` populated → DIRECT only
  4. Neither path usable → log warning, skip publish (the test run still passes)
- **`COMPONENT_KEY` must exist in CQM's `repo_component`.** Use `python scripts/cqm_component_lookup.py <substring>` to find what's registered before inventing new keys.
- **Skipped tests are not posted to TestRail** (TR rejects `status_id=3`). The plugin logs `Filtered N skipped record(s)` — that's expected behaviour, not a bug.

## Build & test commands (the only ones you need)

| Goal | Command |
| --- | --- |
| Run Android tests | `pytest tests/android` |
| Run iOS tests (macOS only) | `pytest tests/ios` |
| Run a single test | `pytest tests/android -k tc_mobile_001` |
| HTML report | `pytest tests/android --html=reports/report.html --self-contained-html` |
| Sync TR case mapping | `python scripts/testrail_import.py` |
| Create new TR run | `python scripts/testrail_create_run.py` |
| CQM smoke (no Appium) | `python scripts/cqm_smoke_test.py` |
| CQM component lookup | `python scripts/cqm_component_lookup.py eduseekr` |
| CQM recent runs | `python scripts/cqm_recent_runs.py 15 vend_eduseekr_platform_be` |
| Discover tests without running | `pytest --collect-only tests/` |

## Forbidden actions

Things you must NOT do without explicit user instruction:

1. **Don't commit secrets.** `.env`, `.env.local`, `*.pem`, `.npmrc`, and `testrail/run_context.json` are git-ignored. Never `git add -f` them.
2. **Don't hardcode** TestRail URLs, TestRail API keys, AWS keys, SSH hosts, DB credentials, or component keys in source. Everything reads from `env_loader.env(...)` (which reads `.env` then OS environment).
3. **Don't lower the integration toggles.** `TESTRAIL_INTEGRATION` and `CQM_INTEGRATION` must default to `false` / `0` so a casual `pytest tests/android` does not push to production-tracked systems.
4. **Don't swap module systems.** No async pytest, no different test framework, no Pipenv-only / Poetry-only assumptions. Stick with stdlib `venv` + `pip` + `pytest`. PEP 8 naming throughout.
5. **Don't bypass `UserSimulations`.** Tests that call `driver.find_element(...)` directly will pass locally and rot quickly.
6. **Don't push tests without TC-IDs in docstrings.** They will execute but will be invisible to TestRail forever.
7. **Don't change column names in `cqm_db.py`** unless the CQM schema actually changed. Names are fixed; any drift will silently break `automation_run` / `test_case_execution` inserts.
8. **Don't delete `case_mapping.json`.** It is the source-of-truth join table between local TC-IDs and TestRail case IDs. If it gets corrupted, regenerate via `python scripts/testrail_import.py` (which preserves existing IDs and only adds new ones).

## Common gotchas (in priority order)

1. `def test_*` ran but no TestRail update → check the docstring's first line contains `TC-MOBILE-NNN`. Without it, the plugin has nothing to match against `case_mapping.json`.
2. `case_mapping.json is empty` from `python scripts/testrail_create_run.py` → you skipped `python scripts/testrail_import.py`. The bootstrap order is **import → create-run → pytest**, in that order, every time you change `testcases.md`.
3. TestRail run "missing" → it's actually the run id from `run_context.json` and it's reused, not recreated. Tests posted there as new result entries.
4. CQM publish "didn't happen" → check VPN. The bastion is in a private subnet. Logs will show SSH connection timeout.
5. CQM AWS path always fails → AWS session token is expired. Either refresh `AWS_SESSION_TOKEN` or set `CQM_DIRECT_DB=1`.
6. CQM publish errors with `No row in repo_component with venturedive_id or component_key = "..."` → `COMPONENT_KEY` in `.env` doesn't exist in CQM. Run `python scripts/cqm_component_lookup.py`.
7. Dashboard shows stale data even after a successful publish → CQM dashboards refresh on a schedule. Use `python scripts/cqm_recent_runs.py` to query the DB directly.
8. iOS tests on Windows → not supported. iOS requires Xcode, which is macOS-only. Run on a Mac (or against a cloud device farm).
9. `Activity name '.com.<pkg>.MainActivity' used to start the app doesn't exist` → wrong `ANDROID_APP_PACKAGE` or `ANDROID_APP_ACTIVITY` in `.env` for the APK actually being launched. Verify the real values with `aapt dump badging path/to/your.apk` and update **both** vars together. The included sample app is `com.appiumpro.the_app` (not `com.cloudgrey.the_app`).
10. `ImportError: cannot import name '...' from 'appium.webdriver.common.appiumby'` → you're on Appium-Python-Client < 4.x. Upgrade with `pip install -U Appium-Python-Client`.
11. Test #2/#3 starts on the wrong screen → the per-test reset isn't running. Confirm `tests/android/conftest.py` defines `reset_app` with `autouse=True`. For Android resets, use `terminate_app` + `mobile: startActivity`, not just `activate_app` (which only foregrounds).

## When in doubt

- Re-read **Project setup** at the top of this file — most "broken environment" reports trace back to a step that was skipped.
- Imitate the existing Echo Box trio (`echo_box_locators.py` + `echo_box_screen.py` + `test_echo_box.py`). It is the canonical example.
- Read `documents/TestRail_CQM.md` before touching anything in `src/reporting/`.
- Run `pytest --collect-only tests/` to see every test pytest discovered before inventing new ones.
