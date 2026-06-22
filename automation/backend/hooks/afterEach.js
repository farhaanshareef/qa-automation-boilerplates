import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach } from 'vitest';
import { getEvidence, resetEvidence } from '../utils/evidence/testEvidence.js';

const EVIDENCE_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  'reports',
  'backend-evidence'
);

function slugify(name) {
  return String(name)
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 180);
}

afterEach((ctx) => {
  const task = ctx.task;
  const result = task?.result;
  const evidence = getEvidence();
  evidence.meta = {
    testName: task?.name ?? 'unknown',
    fullName: task?.fullName ?? task?.name ?? 'unknown',
    file: task?.file?.filepath ?? '',
    status: result?.state ?? 'unknown',
    durationMs: result?.duration ?? 0,
    errors: (result?.errors ?? []).map((err) => ({
      message: err.message,
      stack: err.stack
    }))
  };

  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  const fileName = `${slugify(evidence.meta.fullName)}.json`;
  fs.writeFileSync(path.join(EVIDENCE_DIR, fileName), JSON.stringify(evidence, null, 2), 'utf8');
  resetEvidence();
});

export { EVIDENCE_DIR };
