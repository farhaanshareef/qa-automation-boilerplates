'use strict';

// Tiny console-backed logger so the framework looks consistent in stdout/stderr
// without pulling in winston/pino. Format mirrors the structured shape used by
// every other file: `YYYY-MM-DD HH:mm:ss | [caller] | message`.

function timestamp() {
  const d = new Date();
  const pad = (n, w = 2) => String(n).padStart(w, '0');
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ` +
    `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
  );
}

function callerTag() {
  // Look two frames up from the log call (skip Error + this fn).
  const stack = new Error().stack || '';
  const lines = stack.split('\n').slice(3);
  for (const line of lines) {
    const m = line.match(/at (?:async )?(?:([\w$.<>]+) )?\(?([^()]+):(\d+):\d+\)?$/);
    if (m && m[1]) return m[1].split('.').pop();
  }
  return 'main';
}

function format(level, message) {
  return `${timestamp()} | [${callerTag()}] | ${level} | ${message}`;
}

module.exports = {
  info(message) {
    process.stdout.write(`${format('INFO', message)}\n`);
  },
  warn(message) {
    process.stderr.write(`${format('WARN', message)}\n`);
  },
  error(message) {
    process.stderr.write(`${format('ERROR', message)}\n`);
  },
  debug(message) {
    if (process.env.LOG_LEVEL === 'debug') {
      process.stdout.write(`${format('DEBUG', message)}\n`);
    }
  }
};
