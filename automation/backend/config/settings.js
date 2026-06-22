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
