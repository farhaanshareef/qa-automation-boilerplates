'use strict';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function extractTcId(title) {
  const match = String(title).match(/TC-(?:API|MAN)-[A-Z0-9-]+/);
  return match ? match[0] : '';
}

function statusClass(status) {
  if (status === 'passed') return 'pass';
  if (status === 'failed') return 'fail';
  return 'skip';
}

function formatJson(value) {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function renderHttpExchanges(exchanges) {
  if (!Array.isArray(exchanges) || exchanges.length === 0) return '';

  const blocks = exchanges
    .map((exchange, index) => {
      const req = exchange.request || {};
      const res = exchange.response || {};
      return `<details class="http-block">
  <summary>HTTP ${index + 1}: ${escapeHtml(req.method || '—')} ${escapeHtml(req.url || '')} → ${escapeHtml(String(res.status ?? '—'))}</summary>
  <div class="http-grid">
    <div>
      <h4>Request</h4>
      <pre class="json">${escapeHtml(formatJson({ method: req.method, url: req.url, headers: req.headers, body: req.body }))}</pre>
    </div>
    <div>
      <h4>Response</h4>
      <pre class="json">${escapeHtml(formatJson({ status: res.status, durationMs: res.durationMs, body: res.body }))}</pre>
    </div>
  </div>
</details>`;
    })
    .join('\n');

  return `<div class="http-section"><h4>API traffic (${exchanges.length})</h4>${blocks}</div>`;
}

function renderAssertionChecks(checks) {
  if (!Array.isArray(checks) || checks.length === 0) return '';

  const summary = checks.filter((check) =>
    ['status', 'schema', 'payload_match', 'list_sort'].includes(check.category)
  );
  if (summary.length === 0) return '';

  const labels = {
    status: 'Status code',
    schema: 'Schema validation',
    payload_match: 'Values matching payload',
    list_sort: 'List sort order',
  };

  const blocks = summary
    .map((check) => {
      const passed = check.passed !== false;
      const cardClass = passed ? 'assert-pass' : 'assert-fail';
      const title = check.description || labels[check.category] || check.category;
      return `<div class="assert-card ${cardClass}">
  <div class="assert-card-title">${escapeHtml(title)}</div>
  <div class="assert-kv"><span class="assert-k">Expected</span><pre class="assert-v">${escapeHtml(String(check.expected ?? '—'))}</pre></div>
  <div class="assert-kv"><span class="assert-k">Actual</span><pre class="assert-v">${escapeHtml(String(check.actual ?? '—'))}</pre></div>
</div>`;
    })
    .join('\n');

  return `<div class="assert-section">
  <h4>Assertions (${summary.length})</h4>
  <div class="assert-cards">${blocks}</div>
</div>`;
}

/**
 * @param {{ records: Array<Record<string, unknown>>, meta: Record<string, unknown> }} input
 */
function generateVitestHtmlReport({ records, meta }) {
  const rows = records.map((record) => ({
    tcId: extractTcId(record.fullTitle || record.title),
    title: record.fullTitle || record.title || '(unnamed)',
    status: record.status || 'failed',
    durationMs: Number(record.durationMs || record.duration || 0),
    filePath: record.filePath || '',
    errorMessage: record.errorMessage || '',
    httpExchanges: record.httpExchanges || [],
    assertionChecks: record.assertionChecks || [],
  }));

  const totals = rows.reduce(
    (acc, row) => {
      acc.total += 1;
      if (row.status === 'passed') acc.passed += 1;
      else if (row.status === 'failed') acc.failed += 1;
      else acc.skipped += 1;
      return acc;
    },
    { total: 0, passed: 0, failed: 0, skipped: 0 }
  );

  const durationSec = (Number(meta.durationMs || 0) / 1000).toFixed(2);
  const tableRows = rows
    .map((row) => {
      const errorDetail =
        row.status === 'failed' && row.errorMessage
          ? `<pre class="err">${escapeHtml(row.errorMessage)}</pre>`
          : '';
      const httpDetail = renderHttpExchanges(row.httpExchanges);
      const assertDetail = renderAssertionChecks(row.assertionChecks);
      const detailClass = statusClass(row.status);
      const detail = [errorDetail, assertDetail, httpDetail].filter(Boolean).join('');
      return `<tr class="${statusClass(row.status)}">
  <td>${escapeHtml(row.tcId || '—')}</td>
  <td>${escapeHtml(row.title)}</td>
  <td><span class="badge ${statusClass(row.status)}">${escapeHtml(row.status)}</span></td>
  <td>${row.durationMs} ms</td>
  <td class="path">${escapeHtml(row.filePath)}</td>
</tr>
${detail ? `<tr class="detail ${detailClass}"><td colspan="5">${detail}</td></tr>` : ''}`;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(meta.title || 'Backend API test report')}</title>
  <style>
    :root { --pass:#0d7d4d; --fail:#b42318; --skip:#6b7280; --bg:#f8fafc; --card:#fff; --border:#e2e8f0; }
    * { box-sizing: border-box; }
    body { font-family: system-ui, Segoe UI, Roboto, sans-serif; margin: 0; background: var(--bg); color: #0f172a; }
    header { background: #0f172a; color: #f8fafc; padding: 1.25rem 1.5rem; }
    header h1 { margin: 0 0 .35rem; font-size: 1.35rem; }
    header p { margin: .15rem 0; opacity: .9; font-size: .9rem; }
    main { padding: 1.25rem 1.5rem 2rem; max-width: 1400px; margin: 0 auto; }
    .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: .75rem; margin-bottom: 1.25rem; }
    .card { background: var(--card); border: 1px solid var(--border); border-radius: 8px; padding: .85rem 1rem; }
    .card strong { display: block; font-size: 1.6rem; }
    .card span { font-size: .8rem; color: #64748b; text-transform: uppercase; letter-spacing: .04em; }
    .card.pass strong { color: var(--pass); }
    .card.fail strong { color: var(--fail); }
    .card.skip strong { color: var(--skip); }
    table { width: 100%; border-collapse: collapse; background: var(--card); border: 1px solid var(--border); border-radius: 8px; overflow: hidden; }
    th, td { padding: .55rem .65rem; text-align: left; border-bottom: 1px solid var(--border); vertical-align: top; font-size: .88rem; }
    th { background: #f1f5f9; font-size: .78rem; text-transform: uppercase; letter-spacing: .03em; color: #475569; }
    tr.pass td { border-left: 3px solid var(--pass); }
    tr.fail td { border-left: 3px solid var(--fail); }
    tr.skip td { border-left: 3px solid var(--skip); }
    tr.detail.pass td { background: #f0fdf4; border-left: 3px solid var(--pass); }
    tr.detail.fail td { background: #fff7f7; border-left: 3px solid var(--fail); }
    tr.detail.skip td { background: #f8fafc; border-left: 3px solid var(--skip); }
    .badge { display: inline-block; padding: .15rem .45rem; border-radius: 4px; font-size: .75rem; font-weight: 600; text-transform: uppercase; }
    .badge.pass { background: #dcfce7; color: var(--pass); }
    .badge.fail { background: #fee2e2; color: var(--fail); }
    .badge.skip { background: #f1f5f9; color: var(--skip); }
    .path { color: #64748b; font-size: .78rem; word-break: break-all; }
    pre.err { margin: 0; white-space: pre-wrap; word-break: break-word; font-size: .8rem; color: #7f1d1d; }
    pre.json { margin: 0; white-space: pre-wrap; word-break: break-word; font-size: .75rem; color: #0f172a; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: .5rem; max-height: 320px; overflow: auto; }
    .http-section { margin-top: .5rem; }
    .http-section h4 { margin: .35rem 0; font-size: .82rem; color: #334155; }
    .http-block { margin: .35rem 0; border: 1px solid #e2e8f0; border-radius: 6px; padding: .35rem .5rem; background: #fff; }
    .http-block summary { cursor: pointer; font-size: .8rem; font-weight: 600; color: #1e293b; }
    .http-grid { display: grid; grid-template-columns: 1fr 1fr; gap: .5rem; margin-top: .35rem; }
    .assert-section { margin-top: .5rem; }
    .assert-section h4 { margin: .35rem 0; font-size: .82rem; color: #334155; }
    .assert-cards { display: grid; gap: .5rem; margin-top: .35rem; }
    .assert-card { border: 1px solid #e2e8f0; border-radius: 8px; padding: .55rem .65rem; background: #fff; }
    .assert-card.assert-pass { border-left: 3px solid var(--pass); }
    .assert-card.assert-fail { border-left: 3px solid var(--fail); background: #fff7f7; }
    .assert-card-title { font-size: .8rem; font-weight: 700; color: #0f172a; margin-bottom: .35rem; }
    .assert-kv { display: grid; grid-template-columns: 72px 1fr; gap: .35rem .5rem; align-items: start; margin-top: .2rem; }
    .assert-k { font-size: .72rem; font-weight: 600; text-transform: uppercase; letter-spacing: .03em; color: #64748b; padding-top: .15rem; }
    .assert-v { margin: 0; white-space: pre-wrap; word-break: break-word; font-size: .75rem; color: #0f172a; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: .35rem .45rem; max-height: 160px; overflow: auto; }
    @media (max-width: 900px) { .http-grid { grid-template-columns: 1fr; } }
    .filters { margin-bottom: .75rem; display: flex; gap: .5rem; flex-wrap: wrap; }
    .filters button { border: 1px solid var(--border); background: #fff; padding: .35rem .7rem; border-radius: 6px; cursor: pointer; }
    .filters button.active { background: #0f172a; color: #fff; border-color: #0f172a; }
    tr.hidden { display: none; }
  </style>
</head>
<body>
  <header>
    <h1>${escapeHtml(meta.title || 'MinglEat Backend API (Vitest)')}</h1>
    <p>Run at ${escapeHtml(meta.finishedAt || '')} · Duration ${escapeHtml(durationSec)}s</p>
    <p>Command: ${escapeHtml(meta.command || 'npm test')}</p>
    <p>API_BASE_URL: ${escapeHtml(meta.apiBaseUrl || 'not set')}</p>
  </header>
  <main>
    <div class="cards">
      <div class="card"><strong>${totals.total}</strong><span>Total</span></div>
      <div class="card pass"><strong>${totals.passed}</strong><span>Passed</span></div>
      <div class="card fail"><strong>${totals.failed}</strong><span>Failed</span></div>
      <div class="card skip"><strong>${totals.skipped}</strong><span>Skipped</span></div>
    </div>
    <div class="filters">
      <button type="button" class="active" data-filter="all">All</button>
      <button type="button" data-filter="pass">Passed</button>
      <button type="button" data-filter="fail">Failed</button>
      <button type="button" data-filter="skip">Skipped</button>
    </div>
    <table id="results">
      <thead>
        <tr>
          <th>TC-ID</th>
          <th>Test</th>
          <th>Status</th>
          <th>Duration</th>
          <th>File</th>
        </tr>
      </thead>
      <tbody>
        ${tableRows || '<tr><td colspan="5">No test results collected.</td></tr>'}
      </tbody>
    </table>
  </main>
  <script>
    const buttons = document.querySelectorAll('.filters button');
    const rows = document.querySelectorAll('#results tbody tr:not(.detail)');
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        buttons.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const filter = btn.dataset.filter;
        rows.forEach((row) => {
          const show = filter === 'all' || row.classList.contains(filter);
          row.classList.toggle('hidden', !show);
          const next = row.nextElementSibling;
          if (next && next.classList.contains('detail')) {
            next.classList.toggle('hidden', !show);
          }
        });
      });
    });
  </script>
</body>
</html>`;
}

module.exports = { generateVitestHtmlReport, extractTcId, escapeHtml };
