---
name: qa-appium-automation
description: >-
  Authors, runs, and debugs Appium-backed mobile tests under automation/mobile/
  using pytest, Appium-Python-Client (>= 2.x) against Appium Server 2, screen
  objects in screens/, gesture helpers in gestures/, the typed env accessor in
  settings.py, and the .env loader in conftest.py. Uses Options-based driver
  setup (UiAutomator2Options / XCUITestOptions). Supports placeholder locators
  (text=, UiSelector(...), TODO_ constants) when real resource-ids are unknown.
  Use when the user asks for Appium, Android/iOS UI automation, mobile smoke
  tests, TC-MOB-* coverage, RUN_APPIUM gating, mobile flakiness, gesture
  helpers, or when documents/input/PROJECT_CONTEXT.md §2 primary surface is
  Mobile or Mixed with mobile. Applies .cursor/rules/sonar-cloud.rules.mdc at
  authoring (≥80% coverage on screens/gestures/utils, no print, no broad except).
---

# Appium QA — this repository

Authoritative contract: **`.cursor/rules/qa-automation-agent.mdc`** — *frameworks in this repo: Appium-Python-Client (mobile)*. This skill describes **how** to work inside `automation/mobile/`. The normative rules live in **`.cursor/rules/mobile-automation.rules.mdc`** (and the always-on **`secrets-and-env.rules.mdc`**, **`automation-architecture.rules.mdc`**, **`sonar-cloud.rules.mdc`**) — this file is the *how-to* skill, not the rules.

## Where code lives

| Area | Path | Purpose |
|---|---|---|
| Screen objects | `automation/mobile/screens/<module>_screen.py` | One class per screen / activity. **Locators are class constants on the screen object** (no inline strings in tests). |
| Gestures / helpers | `automation/mobile/gestures/<gesture>.py` | Reusable gesture primitives (`swipe`, `long_press`, `scroll_to`, `pinch`). Pure functions taking `driver` + parameters. |
| Tests | `automation/mobile/tests/test_<feature>.py` | Pytest specs. Each function carries its **TC-MOB-*** id in the docstring. |
| Driver fixture | `automation/mobile/conftest.py` | `.env` loader + driver fixture (Options-based). Screenshot-on-failure hook. |
| Typed env accessor | `automation/mobile/settings.py` | `appium_url()`, `mobile_app_path()`, `mobile_platform()`, `mobile_device_name()`, `mobile_api_base_url()`. **No literals in test code — read through here.** |
| Local secrets / config | `automation/mobile/.env` (git-ignored) | `APPIUM_URL`, `MOBILE_APP_PATH`, `MOBILE_PLATFORM`, `MOBILE_DEVICE_NAME`, `MOBILE_API_BASE_URL`, optional creds. |
| Adopter template | `automation/mobile/.env.example` | Committed placeholder file (see `mobile-automation.rules.mdc` §10). |
| Pytest config | `automation/mobile/pytest.ini` | Markers, ini options, junit path. |
| Run-time logs | `automation/mobile/logs/` | Per-run diagnostic logs (git-ignored). |

There is **no** `pages/` folder — mobile uses `screens/`. There is **no** top-level `tests/` or `src/` — everything mobile lives under `automation/mobile/`. If a screen has so many locators that the class file becomes unwieldy, lift them into `automation/mobile/locators/<module>_locators.py` and import the locator dataclass into the screen object — but the **default** is locators-on-screen-object.

## Constitution — non-negotiable

Every mobile test the agent or a human writes here **must** honor these. Violations are blocking.

### MUST DO

1. **Tag every test with its TC-MOB-* id** — first line of the test function docstring (kit convention used by `test_smoke.py`):
   ```python
   def test_tc_mob_007_login_with_valid_credentials():
       """TC-MOB-007 — successful login (.cursor/rules/mobile-automation.rules.mdc)"""
   ```
   Update **`testcases/TRACEABILITY.md`** in the same change (TC-ID ↔ file::test).
2. **Read every base URL and capability from `.env` via `settings.py`** — `APPIUM_URL`, `MOBILE_APP_PATH`, `MOBILE_PLATFORM`, `MOBILE_DEVICE_NAME`, `MOBILE_API_BASE_URL`. Per **`secrets-and-env.rules.mdc`** §1a, **fail loud** at config time when missing — do **not** default to `http://localhost:4723`.
3. **Use Options-based driver creation** — `UiAutomator2Options()` for Android, `XCUITestOptions()` for iOS, passed via `options=` to `webdriver.Remote(...)`. Do **not** use the deprecated `desired_capabilities=` dict; do **not** append `/wd/hub` to the URL (Appium Server 2 dropped it).
4. **Drive the suite through a pytest fixture in `conftest.py`** — session-scoped driver, function-scoped screen objects. Skip cleanly when `APPIUM_URL` is missing or `RUN_APPIUM != "1"` (see `test_smoke.py` for the canonical skip).
5. **Locators on the screen object as class constants**, using `AppiumBy.*` — never raw strings like `"accessibility id"` inside `find_element`:
   ```python
   from appium.webdriver.common.appiumby import AppiumBy
   PRODUCT_LIST = (AppiumBy.ACCESSIBILITY_ID, "product-list")
   ```
6. **Cover positive + negative + boundary** cases per `manual-qa-rules/01-global-qa-rules.mdc` §6. For every protected screen include an unauthenticated-access case; for every input include an invalid / boundary case.
7. **Capture a screenshot + page source on failure** — `pytest_runtest_makereport` hook in `conftest.py` writing to `automation/reports/mobile/<TC-ID>__<phase>.png` and `.xml`. Strip headers like `Authorization` from any logged request before saving.
8. **Run via the orchestrator** for full pipelines: `cd automation && python3 scripts/run_sequential_and_report.py` with `RUN_APPIUM=1`. Confirm `automation/reports/last_run.json` and the per-layer junit / pytest-html exist before handing off (see `execution.rules.mdc`).
9. **Satisfy SonarCloud best practices at authoring** — every change under `automation/mobile/` must comply with **`.cursor/rules/sonar-cloud.rules.mdc`** before handoff (not only after CI fails). See **Sonar pre-handoff** below and **`.cursor/skills/sonar-cloud-skill/SKILL.md`** § *Mandatory clean-code skills*.

### WON'T DO

- ❌ Hardcode `APPIUM_URL`, app paths, device names, OS versions, automation names, or bundle ids in screen objects, gestures, fixtures, or tests.
- ❌ Use `time.sleep(...)` (or the cross-language relic `Thread.sleep`) as a synchronization primitive. Use `WebDriverWait` + `expected_conditions`.
- ❌ Use absolute XPath or long XPath chains. If only XPath is available, comment why and add a `# TODO_LOCATOR_TC-MOB-NNN` so the gap is tracked (see §Placeholder locators below).
- ❌ Create a class-level singleton `DriverManager`. The driver lifecycle belongs to the pytest fixture so isolation, parallel-shard discipline, and teardown work correctly.
- ❌ Catch broad `except Exception:` without re-raise / assertion — Sonar critical (`sonar-cloud.rules.mdc` §3 #7). Let pytest surface the real failure.
- ❌ `print(...)` — use `logging.getLogger(__name__)`.
- ❌ Wire Allure or any reporting tool not in this kit. The kit ships `pytest-html` + the orchestrator's Markdown summary in `automation/reports/`.
- ❌ Ship Sonar violations — no `print`, no broad `except Exception:`, no hardcoded `APPIUM_URL` / app paths, no duplicated screen-object logic, no public helper without type hints, no unjustified `# NOSONAR`.

## Sonar pre-handoff (every new or changed test)

Before declaring mobile automation done:

- [ ] Secrets & capabilities via `settings.py` + `.env.example` updated for new vars.
- [ ] Screen objects / gestures / utils layered; `tests/` orchestrate only.
- [ ] `logging.getLogger(__name__)` — not `print`; redact auth in failure artifacts.
- [ ] No broad `except Exception:`; type hints on new public methods.
- [ ] Extract duplication (3+ lines) into `screens/` / `gestures/` / `utils/`.
- [ ] Coverage when support code changed:

  ```bash
  cd automation/mobile && RUN_APPIUM=0 pytest \
    --cov=screens --cov=gestures \
    --cov-report=term-missing \
    --cov-report=xml:coverage.xml \
    --junitxml=../reports/mobile-junit.xml
  ```

- [ ] TC-ID + `testcases/TRACEABILITY.md` in the same change.

Gate failures on an existing PR → **`.cursor/skills/sonar-cloud-skill/SKILL.md`**.

## Driver fixture — canonical pattern

```python
# automation/mobile/conftest.py (extending the existing .env loader)

from __future__ import annotations
import logging
import pytest
from appium import webdriver
from appium.options.android import UiAutomator2Options
from appium.options.ios import XCUITestOptions
from settings import (
    appium_url, mobile_app_path, mobile_platform,
    mobile_device_name, mobile_automation_name,
)

LOGGER = logging.getLogger(__name__)


def _build_options():
    platform = (mobile_platform() or "").lower()
    if platform == "android":
        opts = UiAutomator2Options()
        opts.platform_name = "Android"
        opts.automation_name = mobile_automation_name() or "UiAutomator2"
    elif platform == "ios":
        opts = XCUITestOptions()
        opts.platform_name = "iOS"
        opts.automation_name = mobile_automation_name() or "XCUITest"
    else:
        pytest.skip(f"Unsupported MOBILE_PLATFORM={platform!r}")
    opts.device_name = mobile_device_name() or ""
    if mobile_app_path():
        opts.app = mobile_app_path()
    return opts


@pytest.fixture(scope="session")
def driver():
    url = appium_url()
    if not url:
        pytest.skip("APPIUM_URL is not set in automation/mobile/.env")
    options = _build_options()
    LOGGER.info("Starting Appium session against %s", url)
    drv = webdriver.Remote(command_executor=url, options=options)
    try:
        yield drv
    finally:
        drv.quit()
```

Screenshot / page-source capture on failure (extend the same `conftest.py`):

```python
@pytest.hookimpl(hookwrapper=True, tryfirst=True)
def pytest_runtest_makereport(item, call):
    outcome = yield
    rep = outcome.get_result()
    if rep.when == "call" and rep.failed:
        drv = item.funcargs.get("driver")
        if drv is None:
            return
        out = Path("automation/reports/mobile")
        out.mkdir(parents=True, exist_ok=True)
        stem = item.nodeid.replace("/", "_").replace("::", "__")
        try:
            drv.save_screenshot(str(out / f"{stem}.png"))
            (out / f"{stem}.xml").write_text(drv.page_source, encoding="utf-8")
        except Exception:  # narrow: capture is best-effort, never block teardown
            LOGGER.exception("Could not capture failure artifacts for %s", stem)
```

## Settings — typed accessor pattern

Extend `automation/mobile/settings.py` so every test reads through one place. Each accessor returns `None` (or a default for non-secrets) and **fails loud** for required base URLs:

```python
# automation/mobile/settings.py
from __future__ import annotations
import os


def _opt(name: str) -> str | None:
    v = os.environ.get(name, "").strip()
    return v or None


def appium_url() -> str | None:
    return _opt("APPIUM_URL")  # base URL — required at run time, fail loud


def mobile_platform() -> str | None:
    return _opt("MOBILE_PLATFORM")          # "android" | "ios"


def mobile_device_name() -> str | None:
    return _opt("MOBILE_DEVICE_NAME")


def mobile_app_path() -> str | None:
    return _opt("MOBILE_APP_PATH")          # local .apk / .app / .ipa or remote URL


def mobile_automation_name() -> str | None:
    return _opt("MOBILE_AUTOMATION_NAME")   # UiAutomator2 | XCUITest | Espresso


def mobile_api_base_url() -> str | None:
    return _opt("MOBILE_API_BASE_URL")      # backend the app talks to under test
```

## `.env.example` — adopter template

Put a sibling **`automation/mobile/.env.example`** (committed, placeholder values only) with the keys the typed accessor reads. Adopters copy it and fill in:

```bash
# automation/mobile/.env.example  ← commit this file with placeholders only
APPIUM_URL=http://127.0.0.1:4723          # Appium Server 2 URL — no /wd/hub
MOBILE_PLATFORM=android                   # android | ios
MOBILE_DEVICE_NAME=Pixel_7_API_34
MOBILE_AUTOMATION_NAME=UiAutomator2       # or XCUITest for iOS
MOBILE_APP_PATH=./apps/sample-debug.apk   # absolute path or http(s) URL
MOBILE_API_BASE_URL=https://example.test/api
RUN_APPIUM=0                              # set to 1 to actually launch Appium
```

The real `automation/mobile/.env` is **never** committed (`secrets-and-env.rules.mdc` §6).

## Screen object — canonical pattern

```python
# automation/mobile/screens/login_screen.py
from __future__ import annotations
from appium.webdriver.common.appiumby import AppiumBy
from appium.webdriver.webdriver import WebDriver
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC


class LoginScreen:
    USERNAME = (AppiumBy.ACCESSIBILITY_ID, "login-username")
    PASSWORD = (AppiumBy.ACCESSIBILITY_ID, "login-password")
    SUBMIT   = (AppiumBy.ACCESSIBILITY_ID, "login-submit")
    ERROR    = (AppiumBy.ACCESSIBILITY_ID, "login-error")

    def __init__(self, driver: WebDriver, timeout: int = 10) -> None:
        self.driver = driver
        self.wait = WebDriverWait(driver, timeout)

    def login(self, username: str, password: str) -> None:
        self.wait.until(EC.visibility_of_element_located(self.USERNAME)).clear()
        self.driver.find_element(*self.USERNAME).send_keys(username)
        self.driver.find_element(*self.PASSWORD).clear()
        self.driver.find_element(*self.PASSWORD).send_keys(password)
        self.driver.find_element(*self.SUBMIT).click()

    def error_message(self) -> str:
        return self.wait.until(EC.visibility_of_element_located(self.ERROR)).text
```

Note **clear-before-input** (mandated by `automation-architecture.rules.mdc` §2) and **explicit waits**. No `time.sleep`.

## Test — canonical pattern

```python
# automation/mobile/tests/test_login.py
"""TC-MOB-007 — login flows · .cursor/rules/mobile-automation.rules.mdc"""
from __future__ import annotations
import os
import pytest
from screens.login_screen import LoginScreen
from settings import appium_url


pytestmark = pytest.mark.skipif(
    not appium_url() or os.environ.get("RUN_APPIUM", "0") != "1",
    reason="Set APPIUM_URL and RUN_APPIUM=1 in automation/mobile/.env",
)


def test_tc_mob_007_login_with_valid_credentials(driver):
    """TC-MOB-007 — happy path login lands on the home screen."""
    LoginScreen(driver).login("standard_user", "secret_sauce")
    # TODO: assert HomeScreen visible — see TC-MOB-007 in TEST_PLAN_<FEATURE>.md


def test_tc_mob_008_login_with_invalid_password_shows_error(driver):
    """TC-MOB-008 — invalid password surfaces the inline error."""
    screen = LoginScreen(driver)
    screen.login("standard_user", "wrong-pass")
    assert "Username and password do not match" in screen.error_message()
```

Both tests are gated by the same `pytestmark` skip — locally a developer without an Appium server still sees them as *skipped*, not *errored*. The TC-ID lives in the docstring so `pytest -k tc_mob_007` and `grep "TC-MOB-007"` both work.

## Placeholder-locator policy

When the real `resource-id` / `accessibility-id` is unknown (spec exists, build doesn't, or the app is mid-development), follow this order:

1. **Visible-text fallback** — `(AppiumBy.XPATH, "//*[@text='Continue']")` for Android, `(AppiumBy.IOS_PREDICATE, "name == 'Continue'")` for iOS.
2. **`UiSelector` / class-chain** — `(AppiumBy.ANDROID_UIAUTOMATOR, 'new UiSelector().className("android.widget.Button").index(0)')`. Use only as a stop-gap.
3. **Named TODO constant** — for every placeholder add a screen-object constant prefixed `TODO_LOCATOR_<TC-ID>`:
   ```python
   # TODO_LOCATOR_TC-MOB-007 — replace once the real accessibility id lands.
   #   Spec: documents/input/SPEC_LOGIN.md §3.2  ·  Owner: dev-team
   TODO_LOCATOR_LOGIN_BANNER = (AppiumBy.XPATH, "//*[@text='Welcome']")
   ```
4. **Track in TRACEABILITY.md** — add a row under the TC-ID with `placeholder` in the locator column so the gap is visible at review time.

`TODO_LOCATOR_*` constants are reviewed every sprint; once the real id ships, replace the constant in one screen-object file (locators are not duplicated across screens, see `automation-architecture.rules.mdc` §1).

## Gestures

Gestures are pure helpers in `automation/mobile/gestures/<gesture>.py`. They take `driver` (and screen / coordinates) and return nothing or the new state. Examples already in repo: `gestures/swipe.py`. Add `tap`, `long_press`, `scroll_to`, `pinch` here as the suite needs them. **Do not** put gesture logic inside screen objects — keep screen actions semantic (`screen.open_filters()`) and lower the gesture detail.

## Coverage — what counts for Sonar

Per `sonar-cloud.rules.mdc` §2:

- **Counts:** `automation/mobile/screens/**`, `automation/mobile/gestures/**`, `automation/mobile/utils/**` (if added later), `automation/mobile/settings.py`, `automation/shared/**`.
- **Does not count:** `automation/mobile/tests/**`, `automation/mobile/conftest.py`, `automation/mobile/__init__.py`, `automation/mobile/logs/**`.

Coverage command (per Sonar §5):

```bash
cd automation/mobile && \
  pytest \
    --cov=screens --cov=gestures \
    --cov-report=xml:coverage.xml \
    --cov-report=term-missing \
    --junitxml=../reports/mobile-junit.xml
```

## Android vs iOS — quick split

| Concern | Android (`UiAutomator2Options`) | iOS (`XCUITestOptions`) |
|---|---|---|
| App artifact | `.apk` (or `appPackage` + `appActivity`) via `MOBILE_APP_PATH` | `.app` / `.ipa` via `MOBILE_APP_PATH`, plus `bundle_id` |
| Locator preference | accessibility id → resource-id → `UiSelector` → XPath | accessibility id → name → `IOS_PREDICATE` → `IOS_CLASS_CHAIN` |
| Real device extras | `udid`, `systemPort` per parallel session | `udid`, `xcodeOrgId`, `xcodeSigningId`, `usePrebuiltWDA=true` for speed |
| Network toggling | `driver.toggle_wifi()` (needs `--allow-insecure adb_shell`) | usually requires `mobile: setNetworkConditions` or device-level config |
| Background app | `driver.background_app(seconds)` | same API; iOS sims may need `mobile: launchApp` to return |

Pick the platform from `MOBILE_PLATFORM` in `.env`; the fixture in §Driver fixture branches on it. Do not write platform-specific tests in the same `test_*.py` — split into `test_<feature>_android.py` / `test_<feature>_ios.py` if the flow genuinely diverges, and tag them so `pytest -m android` / `pytest -m ios` can select.

## Running

| Goal | Command |
|---|---|
| One mobile test, headed device, full output | `cd automation/mobile && RUN_APPIUM=1 pytest tests/test_login.py::test_tc_mob_007_login_with_valid_credentials -vv -s` |
| Mobile layer with coverage + junit | (see Coverage block above) |
| Whole pipeline (orchestrator) | `cd automation && RUN_APPIUM=1 python3 scripts/run_sequential_and_report.py` |
| Skip mobile (default for API-only contributors) | leave `RUN_APPIUM` unset / `=0` — every mobile test will skip with a clear reason |

## Hard "won't do"

- Will **not** write a singleton `DriverManager` — driver lifecycle belongs to the pytest fixture.
- Will **not** add `desired_capabilities=` dicts or `/wd/hub` URL suffixes — `Appium-Python-Client ≥ 2.x` and Appium Server 2 only.
- Will **not** suppress `RUN_APPIUM` skip logic to "always run" — local dev must be allowed to skip cleanly.
- Will **not** introduce Allure, JSON-schema validation, or `requests` cross-cutting code into the mobile skill — those belong to `qa-api-automation`.
- Will **not** persist a real `.env` file or any token / signing key into the repo (`secrets-and-env.rules.mdc` §6).
