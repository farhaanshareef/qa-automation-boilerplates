# Automation — Playwright (JavaScript)

**Branch:** `FE-Boilerplate` — frontend UI automation only under **`automation/frontend/`**. No API or mobile layers.

## Layout

```
automation/
  frontend/          # Playwright JS — pages, locators, tests, TestRail, CQM
  reports/           # Generated HTML + evidence (git-ignored)
```

## Quick start

```bash
cd automation/frontend
npm install
npx playwright install
cp .env.example .env
npm test
```

| Command | Description |
|---------|-------------|
| `npm test` | Run all specs (TestRail + CQM reporters when enabled in `.env`) |
| `npm run test:smoke` | `@smoke` tagged tests |
| `npm run test:headed` | Visible browser |
| `npm run testrail:execute` | Import → create run → execute → publish |

Reports: **`automation/reports/playwright-html/`**

See **`automation/frontend/README.md`** (if present) or repo **`README.md`** for TestRail/CQM setup.
