# Backend API automation (Vitest)

Layer root for reqres.in contract tests. Folder layout matches the kit **backend** scaffold:

```
backend/
├── .env                         # TestRail + API + CQM (git-ignored)
├── config/
│   ├── loadEnv.js               # loads .env + .env.local
│   ├── settings.js              # typed env accessors
│   ├── reportPaths.js           # reports/YYYY-MM-DD/
│   ├── env.cjs                  # CJS bridge for reporters/scripts
│   ├── usersConstants.js
│   └── authConstants.js
├── all-endpoints/               # @endpoints — path constants only
│   ├── auth.endpoints.js
│   └── users.endpoints.js
├── payloads/                    # @payloads — module files + index facade
│   ├── index.js
│   ├── auth.js
│   └── user-management.js
├── schemas/                     # JSON Schema + schema.js per module
│   ├── auth/schema.js
│   └── users/schema.js
├── helpers/                     # @helpers — path builders, setup
│   └── usersHelpers.js
├── utils/
│   ├── http/requestHandler.js   # HTTP transport + evidence
│   └── assertions/              # core + module assertions
├── fixtures/admin/              # @fixtures — optional admin/runtime fixtures
├── hooks/                       # registerHooks.js, beforeEach.js, afterEach.js
├── test-suites/
│   └── reqres/
│       ├── users/users.test.js
│       └── auth/auth.test.js
├── testrail/reqres/
│   ├── testcases.md
│   └── mappingStore/caseMapping.json
├── reporters/
└── scripts/
```

## Path aliases (Vitest)

| Alias | Folder |
|-------|--------|
| `@config` | `config/` |
| `@endpoints` | `all-endpoints/` |
| `@payloads` | `payloads/` |
| `@helpers` | `helpers/` |
| `@fixtures` | `fixtures/` |

## Commands

```bash
cd automation/backend
npm install
cp .env.example .env    # set REQRES_BASE_URL + REQRES_API_KEY
```

| Command | What runs |
|---------|-----------|
| `npm test` | **All** tests (smoke + regression) |
| `npm run test:smoke` | **Smoke** only — critical-path reads + auth (3 tests) |
| `npm run test:regression` | **Regression** only — 404 + create/update/delete chain (4 tests) |
| `npm run test:coverage` | Full suite with coverage report |
| `npm run testrail:execute` | Import → create run → full suite → publish results to TestRail |
| `npm run traceability:generate` | Regenerate backend traceability artifact |
| `npm run sonar:scan` | SonarScanner analysis (requires `SONAR_TOKEN` in `.env`) |

### SonarQube / SonarScanner

Config: **`sonar-project.properties`** in this folder (`projectKey=backend-boilerplate`).

```bash
cd automation/backend
cp .env.example .env          # add SONAR_HOST_URL + SONAR_TOKEN (never commit token)
npm run test:coverage         # writes coverage/lcov.info
npm run sonar:scan
```

Equivalent CLI (token from env, not in properties file):

```bash
export SONAR_HOST_URL=http://localhost:9000
export SONAR_TOKEN=<your-token>
sonar-scanner \
  -Dproject.settings=sonar-project.properties \
  -Dsonar.host.url="$SONAR_HOST_URL" \
  -Dsonar.token="$SONAR_TOKEN"
```

Equivalent Vitest filters (via `run-vitest.cjs`):

```bash
npm run test:smoke          # --tags-filter=smoke
npm run test:regression     # --tags-filter=regression
npm test                    # no filter — smoke and regression together
```

### Test tags (smoke vs regression)

| Tag | TC-IDs | Scope |
|-----|--------|-------|
| **smoke** | TC-REQRES-001, TC-REQRES-005, TC-REQRES-020 | List users, get known user, register — fast P0 sanity |
| **regression** | TC-REQRES-008, TC-REQRES-009, TC-REQRES-011, TC-REQRES-015 | 404 negative + sequential create → update → delete |

Tags are defined in **`vitest.config.js`** and set per test with `{ tags: ['smoke'] }` or `{ tags: ['regression'] }` in **`test-suites/`**.

Copy **`automation/backend/.env.example`** → **`.env`** and set `REQRES_BASE_URL` and `REQRES_API_KEY`.

After any test run, open **`automation/reports/backend-report.html`** for per-test **payload**, **response**, and **assertions** detail.
