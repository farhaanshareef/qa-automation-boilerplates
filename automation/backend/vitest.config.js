import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import { defaultJunitReportPath } from './config/reportPaths.js';

const layerRoot = path.dirname(fileURLToPath(import.meta.url));

const reporters = [
  'default',
  'junit',
  './reporters/htmlEvidenceReporter.cjs',
  './reporters/testrailReporter.cjs',
  './reporters/cqmReporter.cjs'
];

export default defineConfig({
  resolve: {
    alias: {
      '@config': path.resolve(layerRoot, 'config'),
      '@endpoints': path.resolve(layerRoot, 'all-endpoints'),
      '@payloads': path.resolve(layerRoot, 'payloads'),
      '@helpers': path.resolve(layerRoot, 'helpers'),
      '@fixtures': path.resolve(layerRoot, 'fixtures')
    }
  },
  test: {
    environment: 'node',
    globals: true,
    setupFiles: ['./hooks/registerHooks.js'],
    include: ['test-suites/**/*.test.js'],
    reporters,
    outputFile: {
      junit: process.env.TESTRAIL_JUNIT_OUT || defaultJunitReportPath()
    },
    testTimeout: 20000,
    tags: [
      { name: 'smoke', description: 'Critical-path API checks — fast P0 sanity.' },
      { name: 'regression', description: 'Broader API coverage — negatives and write flows.' }
    ],
    coverage: {
      reporter: ['text', 'lcov'],
      reportsDirectory: 'coverage',
      include: [
        'config/**/*.js',
        'utils/**/*.js',
        'helpers/**/*.js',
        'payloads/**/*.js',
        'all-endpoints/**/*.js'
      ],
      exclude: ['schemas/**']
    }
  }
});
