# Project context — template for QA Kit

**Purpose:** Stable, project-wide facts the **Senior QA Automation Lead** agent should read alongside PM specs. Reduces repeated questions about stack, environments, and naming.

**How to use:** Copy → fill every `[ bracket ]` → save as **`documents/input/PROJECT_CONTEXT.md`** (recommended) **or** **`CONTEXT.md`** at repo root. Keep secrets out; reference vault/key names only.

---

## 1. Project identity

| Field | Value |
|--------|--------|
| **Project / product name** | [Name] |
| **One-line description** | [What the product does] |
| **Primary users** | [e.g. B2B admins, mobile consumers] |
| **Current release / phase** | [e.g. MVP, 2.1 hardening] |

---

## 2. Primary QA automation surface (stack & skill routing)

*This section tells the QA Kit **where to generate automation** and **which project skill** to follow. Pick **one** primary value; use **Mixed** only when you need multiple layers in the same repo.*

| Field | Value |
|--------|--------|
| **Primary automation surface** | **`Web`** — browser UI (Playwright) \| **`Mobile`** — device UI (Appium) \| **`API`** — services/REST only (pytest) \| **`Mixed`** — more than one (see next row) |
| **If Mixed — priority order** | [e.g. `1) Mobile  2) API  3) Web` — agent implements in this order unless the feature spec says otherwise] |
| **Secondary surfaces (optional)** | [e.g. “API contract tests only”; “no web in v1”] |

**Skill / folder routing (agent should follow this table):**

| When primary is… | Generate automation under… | Apply project skill / rules |
|------------------|------------------------------|------------------------------|
| **`Web`** | `automation/frontend/` | **`.cursor/skills/qa-playwright-automation`** + `.cursor/rules/frontend-automation.rules.mdc` |
| **`Mobile`** | `automation/mobile/` | **`.cursor/skills/qa-appium-automation`** + `.cursor/rules/mobile-automation.rules.mdc` |
| **`API`** | `automation/api/` | **`.cursor/skills/qa-api-automation`** + **`.cursor/rules/TESTCASE_TO_AUTOMATION.prompt.md`** + `.cursor/rules/api-automation.rules.mdc` |
| **`Mixed`** | Match each module in the spec to the rows above | Combine skills/rules per layer |

**Placeholder locators (Mobile / Appium):**  
If real **resource-id** or **accessibility id** values are not known yet, the agent may generate **stub locators** that compile and run once wired, for example:

- **Accessibility id** matching the spec label (e.g. `"Sign In"` until `content-desc` is confirmed).
- **Android UIAutomator2 text** (e.g. `new UiSelector().text("Sign In")`) where ids are unknown.
- **Named constants** in screen objects (e.g. `LOGIN_BUTTON_A11Y = "TODO_replace_with_real_a11y_id"`) with a **`# PLACEHOLDER`** comment.

**Replace placeholders** after a device dump, Maestro capture, or dev handoff — do not treat dummy values as production truth.

---

## 3. Repository & code layout

| Topic | Detail |
|--------|--------|
| **Monorepo vs polyrepo** | [Describe; link sibling repos if any] |
| **Application code paths** | [e.g. `apps/web`, `services/api` — or “automation-only repo”] |
| **This QA kit root** | [Confirm folder containing `automation/`, `testcases/`, `.cursor/rules/`] |
| **Automation stack detail** | [Expand beyond §2 if needed — e.g. “iOS + Android”, “Playwright component tests only”] |

---

## 4. Technology stack

| Layer | Technologies | Notes |
|--------|----------------|-------|
| **Frontend** | [e.g. React 18, Next.js] | [Build command, node version] |
| **Backend** | [e.g. .NET 8, Node, Python] | [Main service entry] |
| **Mobile** | [e.g. Android Kotlin, iOS Swift] | [Package id / bundle id pattern] |
| **Database** | [e.g. Postgres 15] | [Migrations tool] |
| **Auth** | [e.g. OIDC, JWT, API keys] | [How QA obtains tokens — not the secret itself] |
| **Messaging / cache** | [Redis, Kafka, …] | [How QA verifies or mocks] |

---

## 5. Environments

*URLs only; no passwords. Align with `automation/shared/config/env.example` when possible.*

| Name | Base URL (web) | API base URL | Mobile / deep link | Purpose |
|------|----------------|--------------|---------------------|---------|
| Local | [http://localhost:3000] | [http://localhost:3040] | [n/a or scheme] | Dev |
| QA | [https://…] | [https://…] | […] | Primary QA |
| Staging | [https://…] | [https://…] | […] | Pre-prod |

**Default env for automation in CI:** [QA / Staging / mock-only]

**Feature flags (common):**  
| Flag | Meaning when ON | QA default |
|------|-------------------|------------|
| [flag-name] | […] | [on/off] |

---

## 6. Domains & vocabulary

*Terms the spec uses — avoids wrong assumptions in test names and data.*

| Term | Definition / usage in this product |
|------|--------------------------------------|
| [e.g. “Workspace”] | [Meaning] |
| [e.g. “Tenant”] | [Meaning] |

---

## 7. Identifiers & conventions

| Topic | Convention |
|--------|------------|
| **Requirement / story IDs** | [e.g. JIRA PROJ-123 — cite in specs and traceability] |
| **Test case ID pattern** | [e.g. TC-CAT-001 — or “follow existing testcases/”] |
| **API versioning** | [e.g. `/v1/` prefix] |
| **Locale / timezone** | [e.g. UTC storage, UI local TZ] |
| **Test user roles** | [list role names as used in app / token claims] |

---

## 8. Test data & accounts

*Never paste real passwords. Describe where QA gets creds.*

| Role / persona | How QA obtains account | Notes |
|----------------|-------------------------|--------|
| [Admin] | [Vault / shared QA user / seeded] | [Restrictions] |
| [Customer] | […] | […] |

**Seeded fixtures:** [e.g. “SKU-001 always in QA seed”]

**Data reset:** [e.g. “Nightly DB refresh at …” — affects test independence]

---

## 9. Integrations & third parties

| Integration | Used for | QA behavior |
|-------------|----------|-------------|
| [e.g. Stripe] | [Payments] | [Test mode / sandbox key location — not the key] |
| [e.g. SendGrid] | [Email] | [How to assert — logs, mailhog, etc.] |

---

## 10. Quality & release expectations

| Topic | Expectation |
|--------|-------------|
| **Regression scope** | [What must pass before release] |
| **Smoke subset** | [List flows or tag names if defined] |
| **Known flaky areas** | [Screens or APIs — document workarounds] |
| **Compliance** | [GDPR, PCI, HIPAA — affects test data rules] |

---

## 11. Links & contacts

| Resource | URL or path |
|----------|-------------|
| **Design / Figma** | [Link] |
| **OpenAPI / Swagger** | [Link or path] |
| **Runbook / on-call** | [Link] |
| **Slack / Teams channel** | [Name — for escalations, not for agent] |

---

## 12. Agent instructions (project-specific)

*Optional overrides — keep short.*

- **Always assume:** [e.g. “English UI only for v1”]
- **Never automate in this repo:** [e.g. “Load tests — separate repo”]
- **Preferred case file naming:** [e.g. `TC-<MODULE>.md`]
- **Test plans:** On first kit use, the agent saves **`documents/output/Test Plan/PROJECT_TEST_PLAN.md`** from this file; feature plans go to **`documents/output/Test Plan/TEST_PLAN_<FEATURE>.md`** (see **`.cursor/rules/qa-automation-agent.mdc`** / **`.cursor/rules/execution.rules.mdc`**).

---

*Template version: 1.1 — §2 drives Web / Mobile / API automation and skill choice; placeholder mobile locators allowed until real ids are known.*
