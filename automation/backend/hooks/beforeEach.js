import { beforeEach } from 'vitest';
import { loadEnv } from '../config/loadEnv.js';
import { resetEvidence } from '../utils/evidence/testEvidence.js';

beforeEach(() => {
  loadEnv();
  resetEvidence();
});
