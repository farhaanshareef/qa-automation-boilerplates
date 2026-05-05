# `automation/frontend/resources/`

Local-only test assets. **Never commit binary images** to this folder unless you authored them and they are properly licensed.

## Required for the OrangeHRM demo specs

Two files are referenced from `automation/frontend/.env` but are not shipped with this kit:

| Env variable | Default `.env.example` path | Purpose |
|---|---|---|
| `PIM_EMPLOYEE_PHOTO_PATH` | `resources/PROFILE.jpg` | Avatar uploaded by `tests/orangehrm/pim-add-employee.spec.ts` (TC-WEB-PIM-001) |
| `BUZZ_PHOTO_PATH` | `resources/f50.jpg` | Photo attached to the Buzz post in `tests/orangehrm/buzz-post.spec.ts` (TC-WEB-BUZZ-001) |

## How specs behave when the file is missing

The Page Object specs use the `requireFile(test, ...)` helper from `automation/frontend/tests/fixtures/orangehrm.fixtures.ts`. When the env variable is unset OR the file does not exist on disk, the spec **calls `test.skip(...)`** with a clear reason that names the env variable. The suite is **not failed** because of a missing demo asset.

## How to supply the assets locally

1. Put any small JPEG/PNG (≤ 1 MB recommended) at the paths above.
2. Make sure the `.env` values point at them — relative paths are resolved against `automation/frontend/`, so the default values (`resources/PROFILE.jpg`, `resources/f50.jpg`) work out of the box once the files exist.
3. Re-run: `cd automation/frontend && npx playwright test tests/orangehrm/`.

## What NOT to do

- ❌ Do not commit real avatar / photo binaries to this repo.
- ❌ Do not change the spec to silently pass when the file is absent — it must skip with a reason (per `.cursor/rules/secrets-and-env.rules.mdc` §3 and the kit's frontend-automation agent contract).
- ❌ Do not put credentials, tokens, or any secret-bearing file here. Secrets belong in `automation/frontend/.env` only.
