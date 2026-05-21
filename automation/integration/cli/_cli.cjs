'use strict';

// Shared CLI helpers: argv parsing, framework selection, logging banner.

const path = require('node:path');
const { spawnSync } = require('node:child_process');
const frameworks = require('../frameworks.cjs');

function parseArgs(argv = process.argv.slice(2)) {
  const out = { _: [], flags: {} };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--framework' || arg === '-f') {
      out.flags.framework = argv[i + 1];
      i += 1;
    } else if (arg === '--target') {
      out.flags.target = argv[i + 1];
      i += 1;
    } else if (arg === '--test-filter') {
      out.flags['test-filter'] = true;
    } else if (arg === '--no-test-filter') {
      out.flags['test-filter'] = false;
    } else if (arg.startsWith('--')) {
      const [key, value] = arg.slice(2).split('=');
      out.flags[key] = value === undefined ? true : value;
    } else {
      out._.push(arg);
    }
  }
  return out;
}

function selectFrameworks(args) {
  const requested = args.flags.framework;
  if (!requested) {
    return { selected: frameworks.listAll(), explicit: false };
  }
  const fw = frameworks.byId(requested);
  if (!fw) {
    const known = frameworks
      .listAll()
      .map((f) => `${f.id}${f.aliases ? ` (aka ${f.aliases.join(', ')})` : ''}`)
      .join(', ');
    throw new Error(`Unknown --framework "${requested}". Known: ${known}.`);
  }
  return { selected: [fw], explicit: true };
}

function banner(text) {
  const line = '═'.repeat(Math.max(60, text.length + 2));
  process.stderr.write(`\n${line}\n  ${text}\n${line}\n`);
}

function step(text) {
  process.stderr.write(`\n──▶ ${text}\n`);
}

// Spawn a child process inside a sub-framework root with the workspace
// environment inherited. Normalises Windows drive-letter casing so Vitest 4
// + Vite path resolution works (see Backend's run-vitest.cjs).
function spawnIn(framework, command, args, extraEnv = {}) {
  const cwd = normalizeWindowsDriveLetter(framework.rootAbs);
  const isWin = process.platform === 'win32';
  // On Windows with shell:true, Node passes the command line to cmd.exe
  // verbatim and does NOT quote the command itself. If `command` is an
  // absolute path containing spaces (typically `process.execPath` =
  // "C:\Program Files\nodejs\node.exe"), cmd.exe sees:
  //     C:\Program Files\nodejs\node.exe ...
  // and tries to run `C:\Program` as a literal command, yielding
  //     'C:\Program' is not recognized as an internal or external command.
  // Quote it ourselves before handing off to the shell.
  const finalCommand =
    isWin && /\s/.test(command) && !/^".*"$/.test(command) ? `"${command}"` : command;
  const result = spawnSync(finalCommand, args, {
    stdio: 'inherit',
    cwd,
    env: { ...process.env, ...extraEnv },
    shell: isWin
  });
  if (result.error) {
    throw result.error;
  }
  if (result.signal) return 1;
  return result.status === null ? 1 : result.status;
}

function normalizeWindowsDriveLetter(absolutePath) {
  if (process.platform !== 'win32') return absolutePath;
  if (/^[a-z]:[\\/]/.test(absolutePath)) {
    return absolutePath.charAt(0).toUpperCase() + absolutePath.slice(1);
  }
  return absolutePath;
}

function asBoolEnv(value) {
  const v = String(value || '').trim().toLowerCase();
  return v === '1' || v === 'true' || v === 'yes';
}

function relative(absolutePath) {
  return path.relative(frameworks.workspaceRoot(), absolutePath);
}

module.exports = {
  parseArgs,
  selectFrameworks,
  banner,
  step,
  spawnIn,
  normalizeWindowsDriveLetter,
  asBoolEnv,
  relative
};
