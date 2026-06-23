#!/usr/bin/env python3
"""
Sequential API test execution with consolidated reports.

Writes: automation/reports/EXECUTION_SUMMARY.md, DETAILED_REPORT.md,
COVERAGE_REPORT.md, last_run.json
"""

from __future__ import annotations

import json
import subprocess
import sys
import time
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPORTS = ROOT / "reports"
API_DIR = ROOT / "api"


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
        proc = subprocess.run(cmd, cwd=str(cwd), stdout=log, stderr=subprocess.STDOUT, text=True)
    return proc.returncode


def flush_report_artifacts() -> None:
    for path in (
        REPORTS / "EXECUTION_SUMMARY.md",
        REPORTS / "DETAILED_REPORT.md",
        REPORTS / "COVERAGE_REPORT.md",
        REPORTS / "last_run.json",
        REPORTS / "pytest-api-junit.xml",
        REPORTS / "pytest-api-report.html",
    ):
        if path.is_file():
            path.unlink(missing_ok=True)


def collect_pytest_nodes(api_dir: Path) -> list[str]:
    proc = subprocess.run(
        [sys.executable, "-m", "pytest", "--collect-only", "-q", "tests"],
        cwd=str(api_dir),
        capture_output=True,
        text=True,
    )
    nodes: list[str] = []
    for line in proc.stdout.splitlines():
        line = line.strip()
        if line.startswith("tests/") and "::" in line:
            nodes.append(line.split()[0] if " " in line else line)
    return nodes


def main() -> int:
    REPORTS.mkdir(parents=True, exist_ok=True)
    flush_report_artifacts()
    rows: list[Row] = []
    ts = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    api_log_dir = API_DIR / "logs"
    api_log_dir.mkdir(parents=True, exist_ok=True)
    nodes = collect_pytest_nodes(API_DIR)
    if not nodes:
        rows.append(Row("api", "collect", "Fail", 0.0, "No pytest nodes collected; check automation/api/tests"))

    for node in nodes:
        started = time.perf_counter()
        log_file = api_log_dir / f"seq_{node.replace('::', '_').replace('/', '_')}.log"
        code = run_cmd(
            [sys.executable, "-m", "pytest", node, "-v", "--tb=short"],
            API_DIR,
            log_file,
        )
        elapsed = time.perf_counter() - started
        status = "Pass" if code == 0 else "Fail"
        test_id = node.split("::")[-1]
        rows.append(
            Row(
                "api",
                test_id,
                status,
                round(elapsed, 3),
                f"log: {log_file.relative_to(ROOT)}",
            )
        )

    passed = sum(1 for row in rows if row.status == "Pass")
    failed = sum(1 for row in rows if row.status == "Fail")

    summary = f"""# Test Execution Summary

- **Run timestamp (UTC):** {ts}
- **Layer:** API (pytest) only
- **Total rows:** {len(rows)}
- **Passed:** {passed}
- **Failed:** {failed}

## Notes

- Live Reqres tests require `REQRES_API_KEY` in `automation/api/.env`.
- Mingleat tests require `RUN_MINGLEAT=1` plus `MINGLEAT_BASE_URL` and `MINGLEAT_BEARER_TOKEN`.

"""
    (REPORTS / "EXECUTION_SUMMARY.md").write_text(summary, encoding="utf-8")

    detailed = [
        "# Detailed Report\n",
        f"- Generated: {ts}\n\n",
        "| Suite | Test | Status | Seconds | Detail |\n",
        "|---|---|---|---:|---|\n",
    ]
    for row in rows:
        detail = row.detail.replace("|", "/")
        detailed.append(f"| {row.suite} | {row.test_id} | {row.status} | {row.seconds} | {detail} |\n")
    (REPORTS / "DETAILED_REPORT.md").write_text("".join(detailed), encoding="utf-8")

    coverage = f"""# Coverage Report

## Covered in this run

- API: {len(nodes)} sequential pytest node(s) under `automation/api/tests/`.

## Out of scope on this branch

- Web UI (Playwright), Vitest (`api-js`), Appium mobile — not present in `BE-Automation-Python`.

"""
    (REPORTS / "COVERAGE_REPORT.md").write_text(coverage, encoding="utf-8")
    (REPORTS / "last_run.json").write_text(json.dumps([asdict(row) for row in rows], indent=2), encoding="utf-8")

    return 0 if failed == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
