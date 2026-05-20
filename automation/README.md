# Hybrid automation (`automation/`)

Run all commands from this **`automation/`** folder (not the parent `Hybrid-Framework/` root).

```
automation/
├── integration/              ← shared TestRail + CQM (was core/)
│   ├── .npmrc
│   ├── bastionhost-ohio.pem
│   ├── frameworks.json
│   ├── cli/                    ← npm run testrail:execute, etc.
│   ├── testrail/  cqm/  reporters/  env/
├── backend/                    ← Vitest (API)
├── frontend/                   ← Playwright (OrangeHRM) — rename from OrangeHRM-Automation if needed
├── mobile/                     ← WDIO + Appium
├── test-filter.example.txt     ← template (committed)
├── test-filter.txt             ← your ID list (git-ignored; copy from example)
└── reports/                    ← shared JUnit (backend)
```

> **Note:** If `frontend/` does not exist yet, close the IDE and rename `OrangeHRM-Automation` → `frontend`, then set `"root": "frontend"` in `integration/frameworks.json`.

## Sub-frameworks at a glance

| ID | Aliases | Runner | TC ID pattern | TestRail project | CQM `COMPONENT_KEY` |
|----|---------|--------|---------------|------------------|---------------------|
| `backend` | `be`, `api`, `vitest` | Vitest | `TC-REQRES-NNN` | 107 | `vend_eduseekr_platform_be` |
| `orangehrm` | `fe`, `web`, `playwright` | Playwright | `WEB-XXX-NNN` | 88 | `vend_eduseekr_platform_fe` |
| `mobile` | `wdio`, `appium` | WDIO + Mocha | `TC-MOBILE-NNN` | 107 | `vend_eduseekr_platform_be` |

Project IDs and component keys come from each sub-framework’s `.env`.

---

## Were all 3 frameworks added to TestRail and CQM?

**Yes — when you run the full pipeline, all three participate.**

### TestRail

| What | All 3? |
|------|--------|
| **Import** (`testrail:import`) | Yes — each framework’s `testcases.md` is synced to **its** TestRail project and `caseMapping.json` is updated. |
| **Combined runs** (`testrail:create-run`) | **Backend + Mobile** share **project 107** → **one** TestRail run (union of all mapped cases). **OrangeHRM** uses **project 88** → **its own** run. |
| **Publish results** (`testrail:execute`) | Yes — each framework’s reporter posts results to the run in its `runContext.json` (Backend and Mobile use the **same** `runId` when grouped). |

Last verified collective run (example):

- [Run 9614](https://vdqa.testrail.io/index.php?/runs/view/9614) — project **107**, **backend + mobile** (13 cases in run; mobile published 3 results from the Android Echo Box suite that executed)
- [Run 9615](https://vdqa.testrail.io/index.php?/runs/view/9615) — project **88**, **orangehrm** (5 results published)

### CQM (Sonar metrics DB)

| Framework | CQM publish |
|-----------|-------------|
| **Backend** | Yes — `automation_run` row + per-test rows (e.g. run `773` in last test) |
| **OrangeHRM** | Yes — separate row per run (e.g. `774`; includes pass/fail counts even when some UI tests fail) |
| **Mobile** | Yes — when tests finish and `CQM_INTEGRATION=1`; uses **direct DB** via `core/bastionhost-ohio.pem` if AWS tokens are expired |

CQM groups by **`COMPONENT_KEY` + `COMMIT_ID`** from each framework’s `.env`. Backend and Mobile can share the same component key but still get **separate** `automation_run` rows if `COMMIT_ID` differs.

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

### 2. Shared files in `core/`

These should already be in the repo (do **not** commit secrets):

| File | Purpose |
|------|---------|
| `integration/.npmrc` | Private npm registry for `@test/integrations` |
| `integration/bastionhost-ohio.pem` | SSH key for CQM direct DB tunnel |

### 3. Install all dependencies

From the **workspace root** (installs `core/` first using `core/.npmrc`, then all three sub-frameworks):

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

**SSH key:** `.env` can use `SSH_KEY_PATH=bastionhost-ohio.pem`; the hybrid layer resolves it from `core/`, the framework folder, or workspace root.

### 5. Playwright browsers (OrangeHRM only)

```powershell
cd OrangeHRM-Automation
npx playwright install chromium
cd ..
```

### 6. Mobile — Appium (required before mobile / full hybrid execute)

**Terminal 1** — leave Appium running:

```powershell
cd Mobile-Automation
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

All hybrid commands use `node core/cli/...`. Sub-framework `npm run testrail:*` scripts are thin wrappers around the same CLIs.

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

1. **Import** — all frameworks → TestRail cases + `caseMapping.json`
2. **Create run(s)** — grouped by `TESTRAIL_PROJECT_ID` (Backend+Mobile → one run; OrangeHRM → another)
3. **Execute** — Vitest → Playwright → WDIO; reporters publish to TestRail and CQM

**Tests only (no TestRail/CQM publish):**

```powershell
npm test
# same as: npm run testrail:execute -- --no-publish
```

**Skip import or create-run** (re-use existing `runContext.json`):

```powershell
npm run testrail:execute -- --no-import
npm run testrail:execute -- --no-create-run
npm run testrail:execute -- --no-import --no-create-run
```

### Test filter (run only selected test case IDs)

Run a subset of tests by automation ID (`TC-REQRES-015`, `WEB-ADMIN-001`, `TC-MOBILE-002`, …). No extra root `.env` — the on/off switch is in code.

| File | Role |
|------|------|
| [`integration/testFilter.cjs`](./integration/testFilter.cjs) | `FILTER_ENABLED` toggle (`true` / `false`) |
| `test-filter.example.txt` | Committed template |
| `test-filter.txt` | Your active list (git-ignored) |

**Setup (once):**

```cmd
cd C:\path\to\Hybrid-Framework\automation
copy test-filter.example.txt test-filter.txt
```

Edit `test-filter.txt` — one ID per line (see example for backend / frontend / mobile samples).

**Enable filter:**

1. Open `integration/testFilter.cjs` and set `const FILTER_ENABLED = true;`
2. Run as usual: `npm run testrail:execute`

**Disable filter:** set `FILTER_ENABLED = false` (default).

**CLI overrides** (no code change):

```cmd
npm run testrail:execute -- --test-filter
npm run testrail:execute -- --no-test-filter
```

**Behaviour:**

- Each framework only runs IDs that match its prefix (`TC-REQRES-*`, `WEB-*`, `TC-MOBILE-*`).
- A full hybrid run still starts all three frameworks; frameworks with no matching IDs skip.
- Mobile: Android-only IDs (`TC-MOBILE-001`–`099`) run Android; iOS IDs (`100+`) run iOS.
- **CQM** counts only filtered tests (plus runtime skips within that set), not the whole suite.
- **TestRail** create-run includes only filtered mapped cases when the filter is on.

Optional: `TEST_FILTER_FILE` env var to use a different list file path.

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
npm run testrail:create-run -- -f fe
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
| `npm run install:all` | Install `core/` + all sub-frameworks (uses `core/.npmrc`) |
| `npm run testrail:import` | Sync `testcases.md` → TestRail for all (or `-f` one) |
| `npm run testrail:create-run` | Create grouped TestRail run(s) |
| `npm run testrail:execute` | Import + create-run + execute + publish |
| `npm run testrail:prune` | Remove orphan TestRail cases (**backend only** today) |
| `npm run cqm:smoke` | Test CQM SSH/DB per framework |

---

## Per-sub-framework commands (still work)

These delegate to `core/cli/` with the correct `--framework` preset.

### Backend-Automation

```powershell
cd Backend-Automation
npm run test                  # Vitest only
npm run testrail:import
npm run testrail:create-run
npm run testrail:execute      # full pipeline for backend only
npm run testrail:prune
```

### OrangeHRM-Automation

```powershell
cd OrangeHRM-Automation
npm run test
npm run test:smoke
npm run testrail:import
npm run testrail:create-run
npm run testrail:execute
```

### Mobile-Automation

```powershell
cd Mobile-Automation
npm run android               # WDIO Android only (Appium must be running)
npm run ios
npm run testrail:import
npm run testrail:create-run
npm run testrail:execute
npm run cqm:smoke
npm run cqm:lookup -- eduseekr
npm run cqm:recent 20
```

---

## How grouping works

### TestRail — by `TESTRAIL_PROJECT_ID`

When you run `testrail:create-run` for multiple frameworks:

- Same **URL + project id** → **one** run with the **union** of all mapped case IDs.
- Each member’s `runContext.json` gets the **same** `runId`.

Today: **Backend + Mobile** → project **107** (one run). **OrangeHRM** → project **88** (separate run).

### CQM — by `COMPONENT_KEY` + `COMMIT_ID`

Each framework run inserts an `automation_run` row for its component + commit. Same pair → same logical grouping; different `COMMIT_ID` → separate rows.

Publish path: **AWS Secrets Manager** first if configured; falls back to **direct DB** (`DB_*` + SSH via `core/bastionhost-ohio.pem`).

---

## Where files live

| Framework | `testcases.md` | `caseMapping.json` | `runContext.json` |
|-----------|----------------|--------------------|-------------------|
| Backend | `backend/testcases.md` | `testrail/mappingStore/caseMapping.json` | `testrail/mappingStore/runContext.json` |
| Frontend | `frontend/testcases.md` (or `OrangeHRM-Automation/` until renamed) | `testrail/mappingStore/caseMapping.json` | `testrail/mappingStore/runContext.json` |
| Mobile | `mobile/testrail/testcases.md` | `testrail/caseMapping.json` | `testrail/runContext.json` |

Paths are defined in [`core/frameworks.json`](./core/frameworks.json).

---

## Environment loading

Test filter **does not** use `automation/.env`. Toggle it in `integration/testFilter.cjs` only.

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
| Mobile: `Unable to connect to http://127.0.0.1:4723` | Start Appium: `cd Mobile-Automation && npx appium` |
| Mobile: no device | `adb devices` — start emulator or plug in device |
| TestRail: invalid `custom_qaname` / `custom_executionername` | Set both to `1` in Backend/Mobile `.env` |
| CQM: AWS token expired | Refresh AWS keys in `.env` or rely on direct DB (`DB_*` + bastion PEM in `core/`) |
| CQM: SSH key not found | Use `SSH_KEY_PATH=bastionhost-ohio.pem` or absolute path to `core/bastionhost-ohio.pem` |
| OrangeHRM timeouts | Demo site slowness; results still publish if reporters run |
| `@test/integrations` install fails | Ensure `core/.npmrc` exists and `npm run install:all` was run from root |

---

## Code map

| File | Role |
|------|------|
| [`integration/cli/execute.cjs`](./integration/cli/execute.cjs) | Full hybrid pipeline |
| [`integration/cli/createRun.cjs`](./integration/cli/createRun.cjs) | Grouped TestRail runs |
| [`integration/testFilter.cjs`](./integration/testFilter.cjs) | Selective run toggle + ID list parsing |
| [`integration/testrail/publishRecords.cjs`](./integration/testrail/publishRecords.cjs) | TestRail result publish |
| [`integration/cqm/publishRecords.cjs`](./integration/cqm/publishRecords.cjs) | CQM publish + routing |
| [`integration/frameworks.json`](./integration/frameworks.json) | Sub-framework registry |
