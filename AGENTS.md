# AGENTS.md

> This file is the contract for AI coding agents working in this repository. Read it before making any change. Humans should also read it.

## What this project is

A boilerplate Appium mobile automation framework (Node.js 18+, WebdriverIO 9.x, Mocha) targeting Android (`UiAutomator2`) and iOS (`XCUITest`). It exists to be **forked**, not consumed — every team using it is expected to add their own page objects, locators, and tests. The framework ships with one fully-wired Android sample (`echoBox.test.cjs`) and one iOS sample (`alertViews.test.cjs`).

The project also ships with **opt-in TestRail and CQM (Sonar metrics) reporting**. See [`documents/TestRail_CQM.md`](documents/TestRail_CQM.md) for the deep dive.

## Project setup (read before touching anything)

This is the canonical bring-up flow. If a contributor reports "tests don't run", walk through these in order before debugging anything else.

1. **Toolchain**
   - Node.js ≥ 18 on PATH.
   - Appium 2.x installed globally (`npm install -g appium`) and the relevant drivers: `appium driver install uiautomator2` (Android), `appium driver install xcuitest` (iOS, macOS only).
   - Android: Android Studio with SDK Platform-Tools + Emulator + an SDK platform installed. `adb`, `emulator`, and `appium` on PATH.
   - iOS: Xcode + `xcode-select --install` + simulator booted at least once.

2. **Project install**
   - `npm install` from the repo root.
   - `cp .env.example .env` then edit values. The defaults work for the included sample apps.

3. **Run with no integrations** (smoke that the toolchain is fine before adding TestRail / CQM)
   - In one terminal: `appium`
   - In another: boot an emulator (or attach a device); confirm with `adb devices`.
   - `npm run android`. The 3 Echo Box specs should pass against `apps/TheApp.apk`.

4. **Enable TestRail** (only if you actually need TR publishing)
   - Set `TESTRAIL_INTEGRATION=true` and the `TESTRAIL_*` block in `.env`.
   - **Bootstrap order is fixed and required:**
     1. `npm run testrail:import` — parses `testrail/testcases.md`, creates/updates TestRail cases, writes `testrail/caseMapping.json`.
     2. `npm run testrail:create-run` — creates a fresh TestRail run with all mapped cases, writes `testrail/runContext.json`.
     3. `npm run android` — publishes results to the run id stored in `runContext.json`.
   - Skipping step 1 fails create-run with `caseMapping.json is empty`. Skipping step 2 makes the test reporter log `No runId in runContext.json` and skip publishing entirely.

5. **Enable CQM** (only if you actually need DB metrics)
   - Set `CQM_INTEGRATION=1`, `COMPONENT_KEY`, the `AWS_*` block (preferred), and the `DB_*` + `SSH_*` block (fallback). Place `bastionhost-ohio.pem` at project root.
   - **Verify connectivity FIRST** with `npm run cqm:lookup -- <substring>` and `npm run cqm:smoke`. Both fail in seconds; full `npm run android` failures take a minute. Do not debug CQM through `npm run android`.
   - Connect to VPN. The bastion is in a private subnet.

6. **First-time setup ends here.** From now on, `npm run android` is all you need.

## Tech stack — DO NOT swap silently

| Layer | Pin |
| --- | --- |
| Runtime | Node.js ≥ 18 |
| Test runner | WebdriverIO 9.x + `@wdio/mocha-framework` |
| Mobile driver | Appium 2.x + `appium-uiautomator2-driver` (+ `appium-xcuitest-driver` on macOS) |
| HTTP | `axios` (TestRail), JDK-style `node:http` deliberately avoided |
| .env | `dotenv` |
| SSH | `ssh2` (mwiede-equivalent in Node) |
| MySQL | `mysql2/promise` |
| AWS | `@aws-sdk/client-secrets-manager` |
| Visual diff | `pixelmatch` + `pngjs` |
| Module style | **CommonJS `.cjs` only** — no ESM, no TypeScript. Matches BE-Automation/api-js. |

If you must change a major version, document why in the commit message.

## Source layout — where new code goes

```
src/
├── utilities/
│   ├── logger.cjs                              structured stdout/stderr logger
│   ├── screenshot.cjs                          on-failure screenshot helper
│   ├── imageComparison.cjs                     pixel diff via pixelmatch
│   └── appium/
│       └── userSimulations.cjs                 ALL element interactions go through here
└── reporting/                                  TestRail + CQM (don't edit lightly)
    ├── envLoader.cjs                           .env precedence loader
    ├── reporterUtils.cjs                       shared TestRecord helpers
    ├── testrail/                               WDIO reporter + axios client + CLIs
    └── cqm/                                    WDIO reporter + AWS/direct publishers + CLIs

tests/
├── android/<feature>/                          Android tests grouped by feature
└── ios/<feature>/                              iOS tests grouped by feature

scripts/                                        npm-script entry points (testrail:*, cqm:*)
testrail/                                       testcases.md (committed) + caseMapping.json (committed) + runContext.json (gitignored)
apps/                                           drop .apk / .app / .ipa here
```

## Conventions

### File-naming pattern (per feature, per platform)

For a feature `Foo` on Android, you create exactly three files in `tests/android/foo/`:

| File | Type | Has `it()`? | Extends |
| --- | --- | --- | --- |
| `fooLocators.cjs` | Locators only — `module.exports` of named WebdriverIO selector strings | No | nothing |
| `fooScreen.cjs` | **Page object** — user actions (`navigateToFoo`) and assertions (`assertFooTitle`) | No | `LandingScreen` if it's reachable from landing |
| `foo.test.cjs` | **Test class** — Mocha `describe` / `before` / `beforeEach` / `it` blocks | **Yes** | nothing |

Same triple on the iOS side under `tests/ios/<feature>/`.

`*Screen.cjs` and `*Locators.cjs` files are **not** test files — they will not be picked up by `npm run android` on their own. They get exercised through whatever `*.test.cjs` instantiates them.

### Page Object Model rules

1. **No element interaction in test methods.** Tests call methods on screen objects (`echoBoxScreen.saveDataSentToMessageTextBox()`). Tests must not call `$('selector').click()` directly.
2. **No driver creation in test methods.** WebdriverIO creates the `browser` / `driver` global per spec from the `capabilities` block in `wdio.*.conf.cjs`. Don't try to construct your own.
3. **No raw WDIO calls.** Always go through `global.appium` (`appium.click(...)`, `appium.sendKeys(...)`, `appium.isDisplayed(...)`, etc.). It has built-in waits, logging, and consistent error messages. If a helper you need is missing, add it to `src/utilities/appium/userSimulations.cjs` — don't bypass it.
4. **Locators only in `*Locators.cjs`.** Selector strings live as named exports. No locator strings inline in `*Screen.cjs` or `*.test.cjs`.
5. **Screen inheritance for navigation chains.** If `EchoBoxScreen` is reached *from* the landing screen, `EchoBoxScreen extends LandingScreen`, so the test can call `assertLandingScreenTitle()` after navigating back without composing two objects. Mirror this on iOS.

### Test method conventions

- Every `it()` description **must** start with `TC-XXX-NNN`. The TestRail reporter scans the test title for the regex `[A-Z]+-[A-Z]+-\d+`. No TC-id = no TestRail post.
- Tests must be self-contained: each `it()` does its own navigation. The default `wdio.*.conf.cjs` `afterEach` hook resets app state between tests so each test starts clean.
- TC-id format: `TC-` + uppercase project tag + `-` + 3-digit number. Examples: `TC-MOBILE-001`, `TC-EBX-042`.

### Selector conventions (WebdriverIO)

| Native locator type | WebdriverIO selector |
| --- | --- |
| Accessibility ID (Android + iOS) | `'~Echo Box'` |
| Android UiSelector | `'android=new UiSelector().text("Echo Screen")'` |
| iOS NSPredicate | `'-ios predicate string:name == "UIKitCatalog"'` |
| iOS Class Chain | `'-ios class chain:**/XCUIElementTypeButton[`name == "OK"`]'` |
| XPath | `'//XCUIElementTypeButton[@name="OK"]'` |
| Resource id (Android) | `'android=new UiSelector().resourceId("savedMessage")'` |

### Suite config conventions

- WDIO configs are split per platform: `wdio.android.conf.cjs` + `wdio.ios.conf.cjs`. Capabilities and the spec glob differ; everything else (reporters, hooks, globals) is identical.
- The `reporters` array MUST keep these entries (in this order): `'spec'`, `[TestRailReporter, {...}]`, `[CqmReporter, {...}]`. Do not remove the reporters even when `*_INTEGRATION` is off — they no-op cleanly when disabled.

## Recipes

### Add a new test to an existing feature

1. Edit the existing `<feature>.test.cjs`. Add an `it('TC-MOBILE-NNN ...', async () => { ... })` block. No new file needed.
2. Append the new TC to `testrail/testcases.md` using the same flat schema as existing entries.
3. Run:
   ```bash
   npm run testrail:import           # syncs testcases.md -> caseMapping.json (creates new TR cases)
   npm run testrail:create-run       # only if you want a fresh TR run
   npm run android
   ```

### Add a brand-new feature (page + tests)

For Android feature `Foo`:

1. Create the three files following the table above:
   ```
   tests/android/foo/fooLocators.cjs
   tests/android/foo/fooScreen.cjs        (extends LandingScreen if reachable from landing)
   tests/android/foo/foo.test.cjs
   ```
   Mirror the existing `echobox/` files for structure.
2. The test file is automatically picked up by the `specs: ['./tests/android/**/*.test.cjs']` glob in `wdio.android.conf.cjs` — no registration step needed.
3. Add TC entries for each test method to `testrail/testcases.md`.
4. Run the import + create-run + test sequence above.

### Add an iOS-only feature

Same as above but under `tests/ios/<feature>/` with the iOS-flavoured locators (NSPredicate / Class Chain / XPath), automatically picked up by `wdio.ios.conf.cjs`.

### Add a missing helper (e.g. `swipe`, `pinch`, `longPress`)

Add it to `src/utilities/appium/userSimulations.cjs`. Follow the existing helper pattern: log the action, wait for the element appropriately, then act. Tests should never bypass this module.

## Reporting integration rules (TestRail + CQM)

- **Both are off by default.** They activate only when `.env` has `TESTRAIL_INTEGRATION=true` and/or `CQM_INTEGRATION=1`. A vanilla `npm run android` with no `.env` works.
- **TestRail run reuse:** `npm run android` posts to whichever runId is in `testrail/runContext.json`. To start a fresh execution, run `npm run testrail:create-run` first. To start with a fresh case-set, run `npm run testrail:import` first.
- **CQM never reuses:** every `npm run android` insertions a new `automation_run` row. There's no concept of overwriting.
- **CQM routing precedence** (do not change):
  1. `CQM_DIRECT_DB=1` → DIRECT only, skip AWS
  2. AWS env complete → AWS first; on failure fall back to DIRECT iff `DB_*` env populated and `CQM_DIRECT_DB` is not `0`
  3. AWS env incomplete + `DB_*` populated → DIRECT only
  4. Neither path usable → log warning, skip publish (the test run still passes)
- **`COMPONENT_KEY` must exist in CQM's `repo_component`.** Use `npm run cqm:lookup -- <substring>` to find what's registered before inventing new keys.
- **Skipped tests are not posted to TestRail** (TR rejects `status_id=3`). The reporter logs `Filtered N skipped record(s)` — that's expected behaviour, not a bug.

## Build & test commands (the only ones you need)

| Goal | Command |
| --- | --- |
| Run Android tests | `npm run android` |
| Run iOS tests (macOS only) | `npm run ios` |
| Sync TR case mapping | `npm run testrail:import` |
| Create new TR run | `npm run testrail:create-run` |
| CQM smoke (no Appium) | `npm run cqm:smoke` |
| CQM component lookup | `npm run cqm:lookup -- eduseekr` |
| CQM recent runs | `npm run cqm:recent -- 15 vend_eduseekr_platform_be` |
| List all scripts | `npm run` |

## Forbidden actions

Things you must NOT do without explicit user instruction:

1. **Don't commit secrets.** `.env`, `.env.local`, `*.pem`, and `testrail/runContext.json` are git-ignored. Never `git add -f` them.
2. **Don't hardcode** TestRail URLs, TestRail API keys, AWS keys, SSH hosts, DB credentials, or component keys in source. Everything reads from `envLoader.cjs` (which loads `.env` and falls back to system env).
3. **Don't lower the integration toggles.** `TESTRAIL_INTEGRATION` and `CQM_INTEGRATION` must default to `false` / `0` so a casual `npm run android` does not push to production-tracked systems.
4. **Don't swap module systems.** No ESM, no TypeScript, no `.mjs`. CommonJS `.cjs` only — matches BE-Automation/api-js.
5. **Don't bypass `userSimulations.cjs`.** Tests that do `$('selector').click()` directly will pass locally and rot quickly.
6. **Don't push tests without TC-IDs in `it()` titles.** They will execute but will be invisible to TestRail forever.
7. **Don't change column names in `cqmDb.cjs`** unless the CQM schema actually changed. Names are fixed; any drift will silently break `automation_run` / `test_case_execution` inserts.
8. **Don't delete `caseMapping.json`.** It is the source-of-truth join table between local TC-IDs and TestRail case IDs. If it gets corrupted, regenerate via `npm run testrail:import` (which preserves existing IDs and only adds new ones).

## Common gotchas (in priority order)

1. `it()` ran but no TestRail update → check the title contains `TC-MOBILE-NNN`. Without it, the reporter has nothing to match against `caseMapping.json`.
2. `caseMapping.json is empty` from `npm run testrail:create-run` → you skipped `npm run testrail:import`. The bootstrap order is **import → create-run → android**, in that order, every time you change `testcases.md`.
3. TestRail run "missing" → it's actually the run id from `runContext.json` and it's reused, not recreated. Tests posted there as new result entries.
4. CQM publish "didn't happen" → check VPN. The bastion is in a private subnet. Logs will show SSH connection timeout.
5. CQM AWS path always fails → AWS session token is expired. Either refresh `AWS_SESSION_TOKEN` or set `CQM_DIRECT_DB=1`.
6. CQM publish errors with `No row in repo_component with venturedive_id or component_key = "..."` → `COMPONENT_KEY` in `.env` doesn't exist in CQM. Run `npm run cqm:lookup`.
7. Dashboard shows stale data even after a successful publish → CQM dashboards refresh on a schedule. Use `npm run cqm:recent` to query the DB directly.
8. iOS tests on Windows → not supported. iOS requires Xcode, which is macOS-only. Run on a Mac.
9. `Activity name '.com.<pkg>.MainActivity' used to start the app doesn't exist` → wrong `ANDROID_APP_PACKAGE` or `ANDROID_APP_ACTIVITY` in `.env` for the APK actually being launched. Verify the real values with `aapt dump badging path/to/your.apk` and update **both** vars together. The included sample app is `com.appiumpro.the_app` (not `com.cloudgrey.the_app`).
10. `Error: The waitForClickable command is only available for desktop and mobile browsers` → you wrote a helper that uses `waitForClickable`. WDIO 9 restricts that command to browser sessions. Use `waitForDisplayed` + `waitForEnabled` instead — the existing helpers in `userSimulations.cjs` already do this.
11. Test #2/#3 starts on the wrong screen → the per-test reset isn't running, or it's only foregrounding. WDIO config-level `afterEach` doesn't exist; use `afterTest`. For Android resets, use `terminateApp` + `mobile: startActivity`, not just `activateApp` (which only foregrounds).

## When in doubt

- Re-read **Project setup** at the top of this file — most "broken environment" reports trace back to a step that was skipped.
- Imitate the existing Echo Box trio (`echoBoxLocators.cjs` + `echoBoxScreen.cjs` + `echoBox.test.cjs`). It is the canonical example.
- Read `documents/TestRail_CQM.md` before touching anything in `src/reporting/`.
- Run `npm run` to see every script before inventing new ones.
