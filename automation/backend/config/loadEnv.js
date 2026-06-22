import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import dotenv from 'dotenv';

const ENV_SEARCH_PATHS = [
  resolve(process.cwd(), '.env'),
  resolve(process.cwd(), '.env.local'),
  resolve(process.cwd(), '..', 'shared', 'config', '.env'),
  resolve(process.cwd(), '..', '..', '.env')
];

let envLoaded = false;

/** Load .env + .env.local from the kit search order (idempotent). */
export function loadEnv() {
  if (envLoaded) {
    return;
  }
  for (const envPath of ENV_SEARCH_PATHS) {
    if (existsSync(envPath)) {
      dotenv.config({ path: envPath, override: false });
    }
  }
  envLoaded = true;
}

loadEnv();
