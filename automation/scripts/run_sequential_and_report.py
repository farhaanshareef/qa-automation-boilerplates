#!/usr/bin/env python3
"""
Sequential backend (Vitest) test execution with consolidated reports.
Writes: automation/reports/EXECUTION_SUMMARY.md, DETAILED_REPORT.md, COVERAGE_REPORT.md
"""

from __future__ import annotations

import json
import shutil
import subprocess
import time
from dataclasses import dataclass, asdict
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPORTS = ROOT / "reports"
BACKEND_DIR = ROOT / "backend"
RUN_VITEST = BACKEND_DIR / "scripts" / "run-vitest.cjs"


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
        REPORTS / "backend-junit.xml",
        REPORTS / "backend-report.html",
        REPORTS / "backend-html",
        REPORTS / "backend-evidence",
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


def collect_vitest_files(backend_dir: Path) -> list[Path]:
    suites_dir = backend_dir / "test-suites"
    if not suites_dir.is_dir():
        return []
    return sorted(suites_dir.rglob("*.test.js"))


def vitest_launcher() -> list[str]:
    node = shutil.which("node") or shutil.which("node.exe")
    if not node:
        raise FileNotFoundError(
            "Node.js not found on PATH; install Node 20+ to run automation/backend."
        )
    if not RUN_VITEST.is_file():
        raise FileNotFoundError(
            f"Vitest launcher missing at {RUN_VITEST}; run 'npm install' in automation/backend."
        )
    return [node, str(RUN_VITEST)]


def main() -> int:
    REPORTS.mkdir(parents=True, exist_ok=True)
    flush_report_artifacts()
    rows: list[Row] = []
    ts = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    log_dir = BACKEND_DIR / "logs"
    log_dir.mkdir(parents=True, exist_ok=True)
    test_files = collect_vitest_files(BACKEND_DIR)

    try:
        launcher = vitest_launcher()
    except FileNotFoundError as exc:
        rows.append(Row("backend", "setup", "Fail", 0.0, str(exc)))
        test_files = []

    if not test_files and not rows:
        rows.append(
            Row(
                "backend",
                "collect",
                "Fail",
                0.0,
                "No Vitest files collected; check automation/backend/test-suites",
            )
        )

    for test_file in test_files:
        rel = test_file.relative_to(BACKEND_DIR).as_posix()
        t0 = time.perf_counter()
        log_f = log_dir / f"seq_{test_file.stem}.log"
        code = run_cmd([*launcher, rel], BACKEND_DIR, log_f)
        elapsed = time.perf_counter() - t0
        detail = log_f.read_text(encoding="utf-8", errors="replace")[-2000:]
        status = "Pass" if code == 0 else "Fail"
        rows.append(Row("backend", test_file.name, status, round(elapsed, 3), f"log: {log_f.relative_to(ROOT)}"))

    passed = sum(1 for r in rows if r.status == "Pass")
    failed = sum(1 for r in rows if r.status == "Fail")

    summary = f"""# Test Execution Summary

- **Run timestamp (UTC):** {ts}
- **Total rows:** {len(rows)}
- **Passed:** {passed}
- **Failed:** {failed}

## Notes

- API tests run under **Vitest** in `automation/backend/` against reqres.in (live; requires `REQRES_API_KEY` in `.env`).
- JUnit output: `automation/reports/backend-junit.xml`.
- HTML report: `automation/reports/backend-report.html` (payload, response, assertions per test).

## Reporting standard

For human summaries, tickets, and triage: follow **`.cursor/rules/reporting.rules.mdc`** — include **total / passed / failed / skipped**, and for each **failed** item document **expected vs actual** plus **evidence** (log paths above, JUnit XML).

"""
    (REPORTS / "EXECUTION_SUMMARY.md").write_text(summary, encoding="utf-8")

    detailed = ["# Detailed Report\n", f"- Generated: {ts}\n\n", "| Suite | Test | Status | Seconds | Detail |\n", "|---|---|---|---:|---|\n"]
    for r in rows:
        detailed.append(f"| {r.suite} | {r.test_id} | {r.status} | {r.seconds} | {r.detail.replace('|', '/')} |\n")
    (REPORTS / "DETAILED_REPORT.md").write_text("".join(detailed), encoding="utf-8")

    coverage = f"""# Coverage Report

## Covered scenarios (this run)

- Backend: reqres.in users + auth ({len(test_files)} Vitest files, sequential).

## Missed / not automated here

- Cases skipped when `REQRES_API_KEY` is unset.
- Full TestRail / CQM publish — use `npm run testrail:execute` in `automation/backend/`.

"""
    (REPORTS / "COVERAGE_REPORT.md").write_text(coverage, encoding="utf-8")

    (REPORTS / "last_run.json").write_text(
        json.dumps([asdict(r) for r in rows], indent=2),
        encoding="utf-8",
    )

    return 0 if failed == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
