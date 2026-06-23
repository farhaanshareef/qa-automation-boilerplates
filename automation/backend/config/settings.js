import { loadEnv } from './loadEnv.js';

loadEnv();

export class MissingBaseUrlError extends Error {
  constructor(variableName) {
    super(
      `${variableName} is not set. Copy automation/backend/.env.example to automation/backend/.env and populate it.`
    );
    this.name = 'MissingBaseUrlError';
  }
}

function requiredEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new MissingBaseUrlError(name);
  }
  return value;
}

function numberEnv(name, fallback) {
  const raw = process.env[name]?.trim();
  if (!raw) {
    return fallback;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`${name} must be a positive number.`);
  }
  return parsed;
}

export function reqresBaseUrl() {
  return requiredEnv('REQRES_BASE_URL').replace(/\/+$/, '');
}

export function reqresApiKey() {
  return process.env.REQRES_API_KEY?.trim() || undefined;
}

export function hasReqresApiKey() {
  return Boolean(reqresApiKey());
}

export function requestTimeoutMs() {
  return numberEnv('REQUEST_TIMEOUT_S', 15) * 1000;
}

export function maxResponseTimeMs() {
  return numberEnv('MAX_RESPONSE_TIME_S', 3) * 1000;
}

export function mingleatBaseUrl() {
  return requiredEnv('MINGLEAT_BASE_URL').replace(/\/+$/, '');
}

export function mingleatBearerToken() {
  return process.env.MINGLEAT_BEARER_TOKEN?.trim() || undefined;
}

export function hasMingleatBearerToken() {
  return Boolean(mingleatBearerToken());
}

function flagEnabled(name) {
  const value = process.env[name]?.trim().toLowerCase();
  return value === '1' || value === 'true' || value === 'yes';
}

/** When false, Mingleat suites skip so Reqres-only contributors are unaffected. */
export function runMingleatEnabled() {
  return flagEnabled('RUN_MINGLEAT');
}

export function mingleatSuiteEnabled() {
  if (!runMingleatEnabled()) {
    return false;
  }
  try {
    mingleatBaseUrl();
  } catch {
    return false;
  }
  return hasMingleatBearerToken();
}

export function mingleatSkipReason() {
  if (!runMingleatEnabled()) {
    return 'RUN_MINGLEAT is not 1 in automation/backend/.env';
  }
  if (!process.env.MINGLEAT_BASE_URL?.trim()) {
    return 'MINGLEAT_BASE_URL is not set in automation/backend/.env';
  }
  if (!hasMingleatBearerToken()) {
    return 'MINGLEAT_BEARER_TOKEN is not set in automation/backend/.env';
  }
  return undefined;
}
