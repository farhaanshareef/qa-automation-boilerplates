const fs = require('node:fs');
const path = require('node:path');

const LAYER_ROOT = path.resolve(__dirname, '..');
const REPORTS_ROOT = path.resolve(LAYER_ROOT, '..', 'reports');
const EVIDENCE_DIR = path.resolve(REPORTS_ROOT, 'backend-evidence');
const HTML_REPORT = path.resolve(REPORTS_ROOT, 'backend-report.html');
const HTML_DIR = path.resolve(REPORTS_ROOT, 'backend-html');

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function prettyJson(value) {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function loadEvidenceFiles() {
  if (!fs.existsSync(EVIDENCE_DIR)) {
    return [];
  }
  return fs
    .readdirSync(EVIDENCE_DIR)
    .filter((name) => name.endsWith('.json'))
    .map((name) => {
      const raw = fs.readFileSync(path.join(EVIDENCE_DIR, name), 'utf8');
      return JSON.parse(raw);
    })
    .sort((a, b) => String(a.meta?.fullName).localeCompare(String(b.meta?.fullName)));
}

function renderRequestBlock(request, index) {
  const payloadBlock =
    request.payload || Object.keys(request.query ?? {}).length
      ? `<h4>Payload / query</h4>
         <pre>${escapeHtml(
           prettyJson({
             query: request.query,
             body: request.payload
           })
         )}</pre>`
      : '<p><em>No request body (GET/DELETE or empty payload)</em></p>';

  return `<section class="request">
    <h3>Request ${index + 1}: ${escapeHtml(request.method)} ${escapeHtml(request.path)}</h3>
    ${payloadBlock}
    <h4>Response</h4>
    <pre>${escapeHtml(
      prettyJson({
        status: request.response.status,
        durationMs: request.response.durationMs,
        headers: request.response.headers,
        body: request.response.body
      })
    )}</pre>
  </section>`;
}

function renderAssertions(assertions) {
  if (!assertions?.length) {
    return '<p><em>No assertions recorded</em></p>';
  }
  const rows = assertions
    .map(
      (item) => `<tr class="${item.passed ? 'pass' : 'fail'}">
      <td>${escapeHtml(item.name)}</td>
      <td><pre>${escapeHtml(display(item.expected))}</pre></td>
      <td><pre>${escapeHtml(display(item.actual))}</pre></td>
      <td>${escapeHtml(item.message || '')}</td>
      <td>${item.passed ? 'PASS' : 'FAIL'}</td>
    </tr>`
    )
    .join('\n');

  return `<table class="assertions">
    <thead>
      <tr><th>Assertion</th><th>Expected</th><th>Actual</th><th>Detail</th><th>Status</th></tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>`;
}

function display(value) {
  if (value === undefined) {
    return 'undefined';
  }
  if (typeof value === 'object') {
    return prettyJson(value);
  }
  return String(value);
}

function renderTestCase(evidence) {
  const meta = evidence.meta ?? {};
  const status = meta.status ?? 'unknown';
  const requests = (evidence.requests ?? []).map(renderRequestBlock).join('\n');
  const errors = (meta.errors ?? [])
    .map((err) => `<pre class="error">${escapeHtml(err.message)}\n${escapeHtml(err.stack ?? '')}</pre>`)
    .join('\n');

  return `<article class="test ${status}">
    <header>
      <h2>${escapeHtml(meta.fullName ?? meta.testName ?? 'Unknown test')}</h2>
      <p class="meta">Status: <strong>${escapeHtml(status)}</strong> · Duration: ${meta.durationMs ?? 0}ms</p>
      ${meta.file ? `<p class="meta">File: ${escapeHtml(meta.file)}</p>` : ''}
    </header>
    <section class="requests"><h3>HTTP exchanges</h3>${requests || '<p><em>No requests recorded</em></p>'}</section>
    <section class="assertions-block"><h3>Assertions</h3>${renderAssertions(evidence.assertions)}</section>
    ${errors ? `<section class="errors"><h3>Errors</h3>${errors}</section>` : ''}
  </article>`;
}

function buildHtml(evidenceList, summary) {
  const body = evidenceList.map(renderTestCase).join('\n');
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Backend API Test Report</title>
  <style>
    :root { --pass: #1b7f4f; --fail: #b42318; --bg: #f6f8fb; --card: #fff; --border: #d8dee9; }
    body { font-family: Calibri, Arial, sans-serif; margin: 0; background: var(--bg); color: #1f2937; }
    header.page { background: #0f3d63; color: #fff; padding: 1.25rem 1.5rem; }
    main { padding: 1.5rem; max-width: 1200px; margin: 0 auto; }
    .summary { display: flex; gap: 1rem; flex-wrap: wrap; margin-bottom: 1.5rem; }
    .summary .card { background: var(--card); border: 1px solid var(--border); border-radius: 8px; padding: 1rem 1.25rem; min-width: 140px; }
    article.test { background: var(--card); border: 1px solid var(--border); border-radius: 10px; padding: 1rem 1.25rem; margin-bottom: 1.25rem; }
    article.test.passed { border-left: 5px solid var(--pass); }
    article.test.failed { border-left: 5px solid var(--fail); }
    h2,h3,h4 { margin: 0.75rem 0 0.5rem; }
    pre { background: #f3f4f6; border: 1px solid var(--border); border-radius: 6px; padding: 0.75rem; overflow: auto; white-space: pre-wrap; word-break: break-word; }
    table.assertions { width: 100%; border-collapse: collapse; font-size: 0.95rem; }
    table.assertions th, table.assertions td { border: 1px solid var(--border); padding: 0.5rem; vertical-align: top; }
    table.assertions th { background: #e8eef5; text-align: left; }
    tr.pass td:last-child { color: var(--pass); font-weight: 700; }
    tr.fail td:last-child { color: var(--fail); font-weight: 700; }
    .meta { color: #4b5563; font-size: 0.92rem; }
    .error { color: var(--fail); }
  </style>
</head>
<body>
  <header class="page">
    <h1>Backend API Test Report</h1>
    <p>Generated: ${escapeHtml(summary.generatedAt)}</p>
  </header>
  <main>
    <section class="summary">
      <div class="card"><strong>Total</strong><div>${summary.total}</div></div>
      <div class="card"><strong>Passed</strong><div>${summary.passed}</div></div>
      <div class="card"><strong>Failed</strong><div>${summary.failed}</div></div>
      <div class="card"><strong>Skipped</strong><div>${summary.skipped}</div></div>
    </section>
    ${body || '<p>No evidence files found.</p>'}
  </main>
</body>
</html>`;
}

function summarize(evidenceList) {
  const counts = { total: evidenceList.length, passed: 0, failed: 0, skipped: 0 };
  for (const item of evidenceList) {
    const status = item.meta?.status ?? 'unknown';
    if (status === 'pass' || status === 'passed') {
      counts.passed += 1;
    } else if (status === 'fail' || status === 'failed') {
      counts.failed += 1;
    } else if (status === 'skip' || status === 'skipped') {
      counts.skipped += 1;
    }
  }
  return counts;
}

class HtmlEvidenceReporter {
  onInit() {
    fs.mkdirSync(REPORTS_ROOT, { recursive: true });
    fs.mkdirSync(HTML_DIR, { recursive: true });
    if (fs.existsSync(EVIDENCE_DIR)) {
      for (const name of fs.readdirSync(EVIDENCE_DIR)) {
        if (name.endsWith('.json')) {
          fs.unlinkSync(path.join(EVIDENCE_DIR, name));
        }
      }
    } else {
      fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
    }
  }

  onTestRunEnd() {
    const evidenceList = loadEvidenceFiles();
    const summary = {
      ...summarize(evidenceList),
      generatedAt: new Date().toISOString()
    };
    const html = buildHtml(evidenceList, summary);
    fs.writeFileSync(HTML_REPORT, html, 'utf8');
    fs.writeFileSync(path.join(HTML_DIR, 'index.html'), html, 'utf8');
    // eslint-disable-next-line no-console
    console.log(`[HtmlEvidenceReporter] HTML report: ${HTML_REPORT}`);
  }
}

module.exports = HtmlEvidenceReporter;
module.exports.default = HtmlEvidenceReporter;
