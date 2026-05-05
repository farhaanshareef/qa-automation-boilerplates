/**
 * Typed environment accessor for the Playwright suite.
 *
 * Single source for every base URL and credential the UI tests use. Page objects,
 * locators, fixtures, and tests must read URLs through this module — never via
 * `process.env.*` directly and never as hardcoded literals — per
 * `.cursor/rules/secrets-and-env.rules.mdc` (§1a, §3).
 *
 * Loading order for `.env` files (first match wins; later files do NOT override):
 *   1. automation/frontend/.env            (preferred — module-local)
 *   2. automation/frontend/.env.local      (developer override)
 *   3. automation/shared/config/.env       (cross-suite shared)
 *   4. repository root .env                (last resort)
 */

import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';

const HERE = path.resolve(__dirname, '..');

const ENV_CANDIDATES = [
  path.join(HERE, '.env'),
  path.join(HERE, '.env.local'),
  path.join(HERE, '..', 'shared', 'config', '.env'),
  path.join(HERE, '..', '..', '.env'),
];

let _loaded = false;
function loadEnvOnce(): void {
  if (_loaded) return;
  for (const file of ENV_CANDIDATES) {
    if (fs.existsSync(file)) {
      dotenv.config({ path: file, override: false });
    }
  }
  _loaded = true;
}
loadEnvOnce();

/** Read a required env var. Fails loud at config/test time if absent. */
function required(name: string, hint?: string): string {
  const raw = (process.env[name] ?? '').trim();
  if (!raw) {
    const where = 'automation/frontend/.env';
    const msg =
      `Missing required env var ${name}. Set it in ${where} ` +
      `(see automation/frontend/.env.example).` +
      (hint ? ` ${hint}` : '');
    throw new Error(msg);
  }
  return raw.replace(/\/+$/, '');
}

/** Read an optional env var; returns `null` when unset/blank. */
function optional(name: string): string | null {
  const raw = (process.env[name] ?? '').trim();
  return raw ? raw.replace(/\/+$/, '') : null;
}

// ---------------- Base URLs (per .cursor/rules/secrets-and-env.rules.mdc §1a) ----------------

/** Primary URL Playwright opens. Required. */
export function baseUrl(): string {
  return required('E2E_BASE_URL', 'e.g. https://app.example.test');
}

/** Optional admin console URL. Returns `null` when unset. */
export function adminBaseUrl(): string | null {
  return optional('WEB_ADMIN_BASE_URL');
}

/** Optional API URL the UI suite may hit directly. */
export function webApiBaseUrl(): string | null {
  return optional('WEB_API_BASE_URL');
}

/**
 * Read a feature-specific URL from `.env` with a clear error when missing.
 * Use for landing pages or target URLs that a single feature suite pins.
 *
 * Example:
 *   const start = featureUrl('CONTACT_START_URL');
 */
export function featureUrl(name: string): string {
  return required(name);
}

// ---------------- Credentials (sensitive) ----------------

/** Optional admin credentials; tests must skip when absent, never fail. */
export function adminEmail(): string | null {
  return optional('WEB_ADMIN_EMAIL');
}

export function adminPassword(): string | null {
  return optional('WEB_ADMIN_PASSWORD');
}

// ============================================================================
// OrangeHRM demo (testcases/TC-WEB-ORANGEHRM.md)
// ----------------------------------------------------------------------------
// Single typed accessor namespace. Page Objects + specs read every value
// through `env.orangeHrm.*`; raw `process.env.*` reads in tests/pages/locators
// are forbidden per `.cursor/rules/secrets-and-env.rules.mdc` §1a / §3.
//
// `baseUrl()` is REQUIRED (fail-loud at config time, no localhost fallback).
// Credentials and per-feature data return `null` when unset; specs must
// `test.skip(...)` with a reason that names the missing variable — never fail
// because of missing demo data.
// ============================================================================

function _resolveResource(rel: string): string {
  // Resolve relative paths against `automation/frontend/` so the .env value
  // `resources/PROFILE.jpg` lands at `automation/frontend/resources/PROFILE.jpg`
  // regardless of where Playwright is launched from.
  return path.isAbsolute(rel) ? rel : path.resolve(HERE, rel);
}

export const env = {
  orangeHrm: {
    /** Required base URL. Fails loud when missing. */
    baseUrl(): string {
      return required(
        'ORANGEHRM_BASE_URL',
        'e.g. https://opensource-demo.orangehrmlive.com',
      );
    },
    /** Optional — spec must `test.skip(...)` when null. */
    username(): string | null {
      return optional('ORANGEHRM_USERNAME');
    },
    /** Optional — spec must `test.skip(...)` when null. */
    password(): string | null {
      return optional('ORANGEHRM_PASSWORD');
    },
    /** Optional — spec must `test.skip(...)` when null. */
    newPassword(): string | null {
      return optional('ORANGEHRM_NEW_PASSWORD');
    },

    admin: {
      searchUsername(): string | null {
        return optional('ADMIN_SEARCH_USERNAME');
      },
      updatedUsername(): string | null {
        return optional('ADMIN_UPDATED_USERNAME');
      },
    },

    pim: {
      firstName(): string | null {
        return optional('PIM_EMPLOYEE_FIRST_NAME');
      },
      middleName(): string | null {
        return optional('PIM_EMPLOYEE_MIDDLE_NAME');
      },
      lastName(): string | null {
        return optional('PIM_EMPLOYEE_LAST_NAME');
      },
      employeeId(): string | null {
        return optional('PIM_EMPLOYEE_ID');
      },
      /** Absolute path to the photo file, or `null` when unset. Spec must
       *  also verify the file exists on disk before using it. */
      photoPath(): string | null {
        const raw = optional('PIM_EMPLOYEE_PHOTO_PATH');
        return raw ? _resolveResource(raw) : null;
      },
    },

    buzz: {
      postText(): string | null {
        return optional('BUZZ_POST_TEXT');
      },
      photoPath(): string | null {
        const raw = optional('BUZZ_PHOTO_PATH');
        return raw ? _resolveResource(raw) : null;
      },
    },
  },
} as const;
