# Hybrid automation (`automation/`)

Run all commands from this **`automation/`** folder (not the parent `qa-automation-boilerplates/` root).

```
automation/
├── integration/              ← shared TestRail + CQM publish layer
│   ├── .npmrc
│   ├── bastionhost-ohio.pem
│   ├── frameworks.json         ← sub-framework registry (read by every CLI)
│   ├── cli/                    ← npm run testrail:execute, install:all, etc.
│   └── testrail/  cqm/  reporters/  env/
├── backend/                    ← Vitest (API)
├── frontend/                   ← Playwright (Web UI)
├── mobile/                     ← WDIO + Appium
├── prompts/                    ← reusable prompts (e.g. sync-testcases.md)
└── reports/                    ← shared JUnit (backend)
```

> **QA Lead Kit lives one level up at the repo root** (`../.cursor/`, `../AGENTS.md`, `../documents/`, `../prompts/`). The kit provides Cursor agents (`/qa-pipeline-orchestrator`, `/api-automation-js`, `/qa-testrail-cqm-sync`, etc.) that read specs from `../documents/input/SPEC*.md` and author test cases + automation code under the framework folders above. See `../AGENTS.md` § "Hybrid framework adaptation" for the cross-link contract.

## Sub-frameworks at a glance

| ID | Aliases | Runner | TC ID pattern | TestRail project | CQM `COMPONENT_KEY` |
|----|---------|--------|---------------|------------------|---------------------|
| `backend` | `be`, `api`, `vitest` | Vitest | `TC-REQRES-NNN` | 107 | `vend_eduseekr_platform_be` |
| `orangehrm` | `fe`, `web`, `playwright` | Playwright | `WEB-XXX-NNN` | 88 | `vend_eduseekr_platform_fe` |
| `mobile` | `wdio`, `appium` | WDIO + Mocha | `TC-MOBILE-NNN` | 107 | `vend_eduseekr_platform_be` |

Project IDs and component keys come from each sub-framework’s `.env`.

---

## How TestRail + CQM publishing works

All three frameworks participate when `testrail:execute` runs the full pipeline.

### TestRail

| Step | What happens |
|------|--------------|
| **Import** (`testrail:import`) | Each framework's `testcases.md` is synced to **its** TestRail project. `caseMapping.json` records the TC-ID → TestRail numeric case-id link. |
| **Run creation** | **Lazy** — the reporter creates a TestRail run **at the end of each framework's suite** containing exactly the TC-IDs that actually ran. No upfront create-run step. |
| **Publish results** | Each framework's reporter posts pass/fail/skip results to the run it just created. |

Behavioral note: backend + mobile both target TestRail project 107. With lazy creation, running both in sequence produces **two TestRail runs in project 107** (one per framework) instead of one combined run. Frontend has project 88 and creates a third.

This means: if you run any subset (single test, smoke, IDE click, framework-only), the TestRail run is automatically scoped to that subset. There is no `test-filter.txt` — see "Running a subset of tests" below.

### CQM (Sonar metrics DB)

| Framework | CQM publish |
|-----------|-------------|
| **Backend** | Yes — one `automation_run` row + per-test rows per run |
| **Frontend** | Yes — separate row per run; includes pass/fail counts even when some UI tests fail |
| **Mobile** | Yes — when tests finish and `CQM_INTEGRATION=1`; uses **direct DB** via `integration/bastionhost-ohio.pem` if AWS tokens are expired |

CQM groups by **`COMPONENT_KEY` + `COMMIT_ID`** from each framework's `.env`. Backend and Mobile can share the same component key but still get **separate** `automation_run` rows if `COMMIT_ID` differs.

**Requirement:** `CQM_INTEGRATION=1` and reachable DB (SSH bastion + `DB_*` in `.env`, or valid AWS credentials). Run `npm run cqm:smoke` to verify before a full execute.

---

## First-time setup

### Prerequisites

- **Node.js** ≥ 18
- **Git** (optional)
- **Backend:** nothing extra (HTTP API tests)
- **OrangeHRM:** Playwright browsers — installed in step below
- **Mobile:**
  - Android SDK / emulator **or** physical device (`adb devices` shows a device)
  - **Appium 2** started before mobile tests (see below)

### 1. Clone and open the workspace

```powershell
cd C:\path\to\Hybrid-Framework\automation
```

### 2. Shared files in `integration/`

These should already be in the repo (do **not** commit secrets):

| File | Purpose |
|------|---------|
| `integration/.npmrc` | Private npm registry for `@test/integrations` |
| `integration/bastionhost-ohio.pem` | SSH key for CQM direct DB tunnel |

### 3. Install all dependencies

From the **workspace root** (installs `integration/` first using `integration/.npmrc`, then all three sub-frameworks):

```powershell
npm run install:all
```

Single framework only:

```powershell
npm run install:all -- --framework backend
npm run install:all -- --framework orangehrm
npm run install:all -- --framework mobile
```

### 4. Configure environment (per sub-framework)

Copy each framework’s `.env.example` to `.env` (or edit existing `.env`) and fill in:

- TestRail: `TESTRAIL_URL`, `TESTRAIL_USERNAME`, `TESTRAIL_PASSWORD`, `TESTRAIL_PROJECT_ID`, …
- CQM: `CQM_INTEGRATION`, `COMPONENT_KEY`, `COMMIT_ID`, `DB_*`, `SSH_*`, optional AWS keys
- Runner-specific: `REQRES_*`, `ORANGEHRM_*`, `ANDROID_*`, etc.

**Project 107 (Backend / Mobile)** — if import or publish fails on custom fields, set:

```env
TESTRAIL_CUSTOM_QANAME=1
TESTRAIL_CUSTOM_EXECUTIONERNAME=1
```

(Only options `1` and `2` are valid for the current TestRail template.)

**SSH key:** `.env` can use `SSH_KEY_PATH=bastionhost-ohio.pem`; the hybrid layer resolves it from `integration/`, the framework folder, or workspace root.

### 5. Playwright browsers (frontend only)

```powershell
cd frontend
npx playwright install chromium
cd ..
```

### 6. Mobile — Appium (required before mobile / full hybrid execute)

**Terminal 1** — leave Appium running:

```powershell
cd mobile
npx appium
```

First time only, if Appium asks for a driver:

```powershell
npx appium driver install uiautomator2
```

**Terminal 2** — confirm device/emulator:

```powershell
adb devices
```

You should see e.g. `emulator-5554    device`.

### 7. Verify integrations (optional but recommended)

```powershell
# CQM connectivity (all frameworks)
npm run cqm:smoke

# TestRail import only (no test run)
npm run testrail:import
```

---

## Commands (run from workspace root)

All hybrid commands use `node integration/cli/...`. Sub-framework `npm run testrail:*` scripts are thin wrappers around the same CLIs.

### Run all three frameworks (full pipeline)

```powershell
# Recommended env for project 107 custom fields (PowerShell)
$env:TESTRAIL_CUSTOM_QANAME='1'
$env:TESTRAIL_CUSTOM_EXECUTIONERNAME='1'
$env:HEADLESS='true'          # Playwright headless
$env:CQM_INTEGRATION='1'      # publish to CQM (set 0 to skip)

npm run testrail:execute
```

This runs, in order:

1. **Import** — sync each framework's `testcases.md` to TestRail; update `caseMapping.json`
2. **Execute** — Vitest → Playwright → WDIO. At end of each framework's suite, the reporter **lazily creates a TestRail run** containing only the TC-IDs that actually ran, then publishes results to that run + CQM

**Tests only (skips TestRail import, reporters still publish if their `.env` has `TESTRAIL_INTEGRATION=true`):**

```powershell
npm test
# same as: npm run testrail:execute -- --no-publish
```

**Skip import** (re-use existing TestRail case mapping):

```powershell
npm run testrail:execute -- --no-import
```

### Running a subset of tests (smoke, single test, IDE, etc.)

There is **no `test-filter.txt`** anymore. The TestRail run is now created **lazily** by the reporter at end-of-suite, scoped to exactly the TC-IDs that executed in this session. So any way you narrow the run — Vitest `-t pattern`, Playwright `--grep`, WDIO `--spec`, IDE "run this test" buttons — works automatically, and only the tests that ran get published.

Examples:

```powershell
# Backend — run only tests whose title matches a substring (Vitest -t)
cd backend
npx vitest run -t "TC-REQRES-001"

# Backend — run a single spec file
npx vitest run tests/reqresUsersList.test.js

# Frontend — Playwright grep
cd frontend
npx playwright test --grep "WEB-LOGIN-001"

# Mobile — WDIO grep + spec
cd mobile
npx wdio run wdio.android.conf.cjs --spec tests/android/echobox/echoBox.test.cjs

# Or from your IDE / Vitest extension / Playwright UI — same thing
```

For each path above, the reporter:

1. Observes which TC-IDs the runner emitted events for (the ones that actually ran).
2. Creates a TestRail run in the framework's project with **only those** case IDs.
3. Publishes the results to that run.
4. Publishes to CQM, with `automation_run` counts scoped to what ran.

If you want full coverage (run everything), just `npm run testrail:execute` — the lazy creation still happens, just with all cases instead of a subset.

> **Note on grouping.** Each framework creates its **own** TestRail run from its observed TC-IDs. Backend and mobile share TestRail project 107; running both in sequence creates two runs in project 107 (one per framework). Frontend has project 88 and creates a third.

### Run a single framework

Use `--framework <id>` or `-f <alias>`:

```powershell
npm run testrail:execute -- --framework backend
npm run testrail:execute -- -f be

npm run testrail:execute -- --framework orangehrm
npm run testrail:execute -- -f fe

npm run testrail:execute -- --framework mobile
npm run testrail:execute -- -f mobile
```

Same flag for other steps:

```powershell
npm run testrail:import -- -f mobile
npm run cqm:smoke -- -f be
npm run install:all -- -f mobile
```

### Mobile — Android / iOS / both

Default is **auto**: Android if `adb` sees a device, iOS if a booted simulator (macOS), else Android.

```powershell
npm run testrail:execute -- -f mobile
npm run testrail:execute -- -f mobile --target android
npm run testrail:execute -- -f mobile --target ios
npm run testrail:execute -- -f mobile --target both
```

### Other root commands

| Command | Description |
|---------|-------------|
| `npm run install:all` | Install `integration/` + all sub-frameworks (uses `integration/.npmrc`) |
| `npm run testrail:import` | Sync `testcases.md` → TestRail for all (or `-f` one) |
| `npm run testrail:execute` | Import + execute all frameworks + lazy publish |
| `npm test` | Same as `testrail:execute --no-publish` — skips the import step |
| `npm run testrail:prune` | Remove orphan TestRail cases (**backend only** today) |
| `npm run cqm:smoke` | Test CQM SSH/DB per framework |

---

## Per-sub-framework commands (still work)

These delegate to `integration/cli/` with the correct `--framework` preset.

### backend

```powershell
cd backend
npm run test                  # Vitest only (no TestRail import; reporter still publishes if TESTRAIL_INTEGRATION=true)
npm run testrail:import
npm run testrail:execute      # full pipeline for backend only
npm run testrail:prune
```

### frontend

```powershell
cd frontend
npm run test
npm run test:smoke
npm run testrail:import
npm run testrail:execute
```

### mobile

```powershell
cd mobile
npm run android               # WDIO Android only (Appium must be running)
npm run ios
npm run testrail:import
npm run testrail:execute
npm run cqm:smoke
npm run cqm:lookup -- eduseekr
npm run cqm:recent 20
```

---

## How runs are scoped

### TestRail — one run per framework, per execution session

Each framework's reporter creates a TestRail run at the end of its suite, containing **only the TC-IDs that actually ran** in that session. A single `testrail:execute` invocation that runs backend + frontend + mobile produces **three runs** (backend in project 107, frontend in project 88, mobile in project 107).

If you run a subset — Vitest `-t pattern`, Playwright `--grep`, WDIO `--spec`, IDE click — the lazy run contains only the subset. No flag, no filter file.

### CQM — by `COMPONENT_KEY` + `COMMIT_ID`

Each framework run inserts an `automation_run` row for its component + commit. Same pair → same logical grouping; different `COMMIT_ID` → separate rows.

Publish path: **AWS Secrets Manager** first if configured; falls back to **direct DB** (`DB_*` + SSH via `integration/bastionhost-ohio.pem`).

---

## Where files live

| Framework | `testcases.md` | `caseMapping.json` | `runContext.json` |
|-----------|----------------|--------------------|-------------------|
| backend | `backend/testcases.md` | `backend/testrail/mappingStore/caseMapping.json` | `backend/testrail/mappingStore/runContext.json` (regenerated per run) |
| frontend | `frontend/testcases.md` | `frontend/testrail/mappingStore/caseMapping.json` | `frontend/testrail/mappingStore/runContext.json` |
| mobile | `mobile/testrail/testcases.md` | `mobile/testrail/caseMapping.json` | `mobile/testrail/runContext.json` |

Paths are defined in [`integration/frameworks.json`](./integration/frameworks.json).

---

## Environment loading

Per framework (TestRail, CQM, Appium, etc.), in order:

1. `<framework>/.env.local`
2. `<framework>/.env` (overrides previous framework when the orchestrator switches frameworks)
3. `<workspace>/.env.local` (optional)
4. `<workspace>/.env` (optional; fills missing keys only)

When the orchestrator runs `testrail:execute`, it sets `TESTRAIL_INTEGRATION=true` for child processes; that value is **preserved** even after reloading framework `.env`.

---

## Troubleshooting

| Issue | What to do |
|-------|------------|
| Mobile: `Unable to connect to http://127.0.0.1:4723` | Start Appium: `cd mobile && npx appium` |
| Mobile: no device | `adb devices` — start emulator or plug in device |
| TestRail: invalid `custom_qaname` / `custom_executionername` | Set both to `1` in backend/mobile `.env` |
| TestRail: `case ... unknown or not part of the test run` | Stale `runContext.json` — delete `<fw>/testrail/.../runContext.json` and re-run; the reporter will lazily create a fresh run |
| CQM: AWS token expired | Refresh AWS keys in `.env` or rely on direct DB (`DB_*` + bastion PEM in `integration/`) |
| CQM: SSH key not found | Use `SSH_KEY_PATH=bastionhost-ohio.pem` or absolute path to `integration/bastionhost-ohio.pem` |
| CQM: `connect ETIMEDOUT` to bastion | Connect VPN; the bastion is private |
| Frontend timeouts | Demo site slowness; results still publish if reporters run |
| `@test/integrations` install fails | Ensure `integration/.npmrc` exists and `npm run install:all` was run from this folder |

---

## Code map

| File | Role |
|------|------|
| [`integration/cli/execute.cjs`](./integration/cli/execute.cjs) | Hybrid pipeline: `testrail:import` then run every framework |
| [`integration/testrail/publishRecords.cjs`](./integration/testrail/publishRecords.cjs) | TestRail result publish + **lazy run creation** scoped to TC-IDs that actually ran |
| [`integration/testrail/runCreator.cjs`](./integration/testrail/runCreator.cjs) | Wraps the TestRail `add_run` API with a fixed case list |
| [`integration/cqm/publishRecords.cjs`](./integration/cqm/publishRecords.cjs) | CQM publish + routing (AWS or direct DB) |
| [`integration/frameworks.json`](./integration/frameworks.json) | Sub-framework registry — runner, paths, TC-ID prefix per framework |
| [`integration/cli/_cli.cjs`](./integration/cli/_cli.cjs) | Shared CLI helpers: arg parse, framework select, Windows-safe spawn |
| [`prompts/sync-testcases.md`](./prompts/sync-testcases.md) | Reusable prompt: audit untagged tests, allocate TC-IDs, append `testcases.md` blocks, verify (offline) |

---

## Adding new tests (spec → code → publish)

The repo root ships the **QA Lead Kit** Cursor plugin (`../.cursor/`, `../AGENTS.md`, `../documents/`, `../prompts/`, etc.). The kit's agents read product specs and author manual test cases + automation code under `automation/<framework>/`, then hand off to `/qa-testrail-cqm-sync` to wire each new test into the framework's `testcases.md`.

### Recommended workflow

1. **Author or update a spec** at `../documents/input/SPEC-<FEATURE>.md` (kit's expected intake; filename must start with `SPEC`).
2. **In Cursor** at the repo root, paste one of:
   ```
   @../documents/input/SPEC-<FEATURE>.md /qa-pipeline-orchestrator
   ```
   …or, for a single layer (skipping spec authoring):
   ```
   @../documents/input/SPEC-<FEATURE>.md /api-automation-js
   @../documents/input/SPEC-<FEATURE>.md /frontend-automation-js
   @../documents/input/SPEC-<FEATURE>.md /mobile-automation-js
   ```
3. The agent:
   - Reads `integration/frameworks.json` to discover the framework's `tcIdPrefix`, `testCasesFile`, and `testsDir`.
   - Gap-analyses against existing `testcases.md` + tests (never modifies an existing test that already has a valid TC-ID).
   - Allocates next-available TC-IDs strictly above the current max.
   - Writes new blocks to the framework's `testcases.md` and Vitest / Playwright / WDIO test code under `<framework>/tests/`.
   - Hands off to `/qa-testrail-cqm-sync` for offline verification (parser round-trip + `node --check`).
   - **Stops** before execution. You run `npm run testrail:execute` when ready.
4. From `automation/`, run the pipeline or just the framework you changed:
   ```powershell
   npm run testrail:execute -- --framework backend
   ```
   The reporter lazily creates a TestRail run with the new TC-IDs (plus any others that ran) and publishes results + CQM rows.

### If you authored tests manually (no agent)

Add the TC-ID to the test title yourself (`test('TC-REQRES-NNN — …', …)` style), then run the sync agent — or follow `prompts/sync-testcases.md` manually — to append a matching block to `testcases.md`. Then run `npm run testrail:execute` as usual.

### TC-ID conventions (read from `integration/frameworks.json`)

| Framework | Prefix | Example | Convention |
|-----------|--------|---------|------------|
| backend | `TC-REQRES-` | `TC-REQRES-021` | em-dash separator in title: `'TC-REQRES-021 — ...'` |
| frontend | `WEB-<MODULE>-` | `WEB-ADMIN-002` | space separator; preserve any `@smoke` / tags |
| mobile | `TC-MOBILE-` | `TC-MOBILE-004` | space separator; 001–099 Android, 100+ iOS |

These are stored in `integration/frameworks.json` — agents read them from there. If you fork the framework for a different SUT, update `tcIdPrefix` and `tcIdRegex` there.
