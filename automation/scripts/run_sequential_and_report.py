#!/usr/bin/env python3
"""
Sequential test execution (API → Frontend → Mobile) with consolidated reports.
Writes: automation/reports/EXECUTION_SUMMARY.md, DETAILED_REPORT.md, COVERAGE_REPORT.md
"""

from __future__ import annotations

import json
import re
import shutil
import subprocess
import sys
import time
from dataclasses import dataclass, asdict
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPORTS = ROOT / "reports"
API_DIR = ROOT / "api"
FRONT_DIR = ROOT / "frontend"
MOB_DIR = ROOT / "mobile"


def playwright_test_cmd(extra: list[str]) -> list[str]:
    """Invoke Playwright via local `node` + CLI (avoid `npx` / running `.js` with Python)."""
    cli = FRONT_DIR / "node_modules" / "@playwright" / "test" / "cli.js"
    if cli.is_file():
        node = shutil.which("node") or shutil.which("node.exe")
        if not node:
            raise FileNotFoundError(
                "Node.js not found on PATH; install Node or use `npx playwright test` from automation/frontend."
            )
        return [node, str(cli), "test", *extra]
    return ["npx", "playwright", "test", *extra]


@dataclass
class Row:
    suite: str
    test_id: str
    status: str
    seconds: float
    detail: str


def run_cmd(cmd: list[str], cwd: Path, log_path: Path) -> int:
    log_path.parent.mkdir(parents=True, exist_ok=True)
    with log_path.open("w", encoding="utf-8") as log:
        log.write(f"$ {' '.join(cmd)}\n(cwd={cwd})\n\n")
        log.flush()
        p = subprocess.run(cmd, cwd=str(cwd), stdout=log, stderr=subprocess.STDOUT, text=True)
    return p.returncode


def flush_report_artifacts() -> None:
    """Remove prior kit report outputs so each orchestrator execution starts clean."""
    to_remove: list[Path] = [
        REPORTS / "playwright-html",
        REPORTS / "pytest-api-report.html",
        REPORTS / "EXECUTION_SUMMARY.md",
        REPORTS / "DETAILED_REPORT.md",
        REPORTS / "COVERAGE_REPORT.md",
        REPORTS / "last_run.json",
    ]
    for p in to_remove:
        if p.is_dir():
            shutil.rmtree(p, ignore_errors=True)
        elif p.is_file():
            try:
                p.unlink()
            except OSError:
                pass
    fe_json = FRONT_DIR / "reports" / "last-run.json"
    if fe_json.is_file():
        try:
            fe_json.unlink()
        except OSError:
            pass


def collect_pytest_nodes(api_dir: Path) -> list[str]:
    p = subprocess.run(
        [sys.executable, "-m", "pytest", "--collect-only", "tests"],
        cwd=str(api_dir),
        capture_output=True,
        text=True,
    )
    nodes: list[str] = []
    for line in p.stdout.splitlines():
        line = line.strip()
        if line.startswith("tests/") and "::" in line and " " not in line.split("::")[0]:
            nodes.append(line)
    return nodes


def main() -> int:
    REPORTS.mkdir(parents=True, exist_ok=True)
    flush_report_artifacts()
    rows: list[Row] = []
    ts = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    # --- API: sequential per test node ---
    api_log_dir = API_DIR / "logs"
    api_log_dir.mkdir(parents=True, exist_ok=True)
    nodes = collect_pytest_nodes(API_DIR)
    if not nodes:
        # fallback: run whole file
        rows.append(
            Row("api", "collect", "Fail", 0.0, "No pytest nodes collected; check automation/api/tests")
        )
    for node in nodes:
        t0 = time.perf_counter()
        log_f = api_log_dir / f"seq_{node.replace('::', '_').replace('/', '_')}.log"
        code = run_cmd(
            [sys.executable, "-m", "pytest", node, "-v", "--tb=short"],
            API_DIR,
            log_f,
        )
        elapsed = time.perf_counter() - t0
        detail = log_f.read_text(encoding="utf-8", errors="replace")[-2000:]
        status = "Pass" if code == 0 else "Fail"
        tc = node.split("::")[-1]
        rows.append(Row("api", tc, status, round(elapsed, 3), f"log: {log_f.relative_to(ROOT)}"))

    # --- Frontend: sequential Playwright tests ---
    fe_log = FRONT_DIR / "logs" / "playwright_sequential.log"
    fe_log.parent.mkdir(parents=True, exist_ok=True)
    # list tests
    pl = subprocess.run(
        playwright_test_cmd(["--list"]),
        cwd=str(FRONT_DIR),
        capture_output=True,
        text=True,
    )
    fe_tests: list[str] = []
    for line in pl.stdout.splitlines():
        if ".spec.ts:" in line or line.endswith(".spec.ts"):
            # e.g. "catalog.pom.spec.ts:3:5 › ..."
            parts = line.strip().split()
            if parts:
                fe_tests.append(line.strip())

    t0 = time.perf_counter()
    code_fe = run_cmd(playwright_test_cmd(["--workers=1"]), FRONT_DIR, fe_log)
    fe_elapsed = time.perf_counter() - t0
    fe_status = "Pass" if code_fe == 0 else "Fail"
    rows.append(
        Row(
            "frontend",
            "playwright suite (sequential workers=1)",
            fe_status,
            round(fe_elapsed, 3),
            f"log: {fe_log.relative_to(ROOT)}; list stderr: {pl.stderr[:500]!r}",
        )
    )

    # --- Mobile ---
    mob_log = MOB_DIR / "logs" / "pytest_mobile.log"
    mob_log.parent.mkdir(parents=True, exist_ok=True)
    t0 = time.perf_counter()
    code_m = run_cmd([sys.executable, "-m", "pytest", "tests", "-v"], MOB_DIR, mob_log)
    mob_elapsed = time.perf_counter() - t0
    mob_text = mob_log.read_text(encoding="utf-8", errors="replace")
    if re.search(r"\d+\s+skipped", mob_text) and "FAIL" not in mob_text and code_m == 0:
        mob_status = "Skipped"
    else:
        mob_status = "Pass" if code_m == 0 else "Fail"
    rows.append(
        Row(
            "mobile",
            "pytest mobile suite",
            mob_status,
            round(mob_elapsed, 3),
            f"log: {mob_log.relative_to(ROOT)}",
        )
    )

    passed = sum(1 for r in rows if r.status == "Pass")
    failed = sum(1 for r in rows if r.status == "Fail")
    skipped_rows = sum(1 for r in rows if r.status == "Skipped")
    skipped = 0
    if mob_log.exists():
        mob_text = mob_log.read_text(encoding="utf-8", errors="replace")
        m = re.search(r"(\d+)\s+skipped", mob_text)
        if m:
            skipped = int(m.group(1))

    summary = f"""# Test Execution Summary

- **Run timestamp (UTC):** {ts}
- **Total rows:** {len(rows)}
- **Passed:** {passed}
- **Failed:** {failed}
- **Skipped (pytest tests):** {skipped} (from pytest summary lines)
- **Skipped (suite rows):** {skipped_rows} (e.g. mobile when Appium not enabled)

## Notes

- API tests use **responses** mocks (`http://catalog-mock.test`) — no live backend required.
- Frontend tests use **Playwright** with deterministic `page.setContent` HTML.
- Mobile tests require `RUN_APPIUM=1` and `APPIUM_URL` for real execution; otherwise skipped inside pytest.

## Reporting standard

For human summaries, tickets, and triage: follow **`rules/reporting.rules`** — include **total / passed / failed / skipped**, and for each **failed** item document **expected vs actual** plus **evidence** (log paths above, layered HTML under `playwright-html/`, `pytest-api-report.html`).

"""
    (REPORTS / "EXECUTION_SUMMARY.md").write_text(summary, encoding="utf-8")

    detailed = ["# Detailed Report\n", f"- Generated: {ts}\n\n", "| Suite | Test | Status | Seconds | Detail |\n", "|---|---|---|---:|---|\n"]
    for r in rows:
        detailed.append(f"| {r.suite} | {r.test_id} | {r.status} | {r.seconds} | {r.detail.replace('|', '/')} |\n")
    (REPORTS / "DETAILED_REPORT.md").write_text("".join(detailed), encoding="utf-8")

    coverage = f"""# Coverage Report

## Covered scenarios (this run)

- API: mocked happy/negative paths for categories, products, suggestions, auth ({len(nodes)} sequential nodes).
- UI: POM + locators + deterministic DOM smoke.
- Mobile: skip path unless Appium enabled.

## Missed / not automated here

- Live end-to-end against real `API_URL` / `BASE_URL` (set `API_MOCK=0` and point URLs — extend suite).
- Full JSON Schema validation (install `jsonschema`, load `api/schemas/`).
- Cross-browser matrices beyond default Chromium for Playwright.
- Device lab gestures and offline — see `mobile/gestures/`.

"""
    (REPORTS / "COVERAGE_REPORT.md").write_text(coverage, encoding="utf-8")

    (REPORTS / "last_run.json").write_text(
        json.dumps([asdict(r) for r in rows], indent=2),
        encoding="utf-8",
    )

    return 0 if failed == 0 else 1  # skipped suites do not fail the runner


if __name__ == "__main__":
    raise SystemExit(main())
