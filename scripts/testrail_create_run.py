"""Create a fresh TestRail run that includes every case in ``case_mapping.json``.

Writes the new run id + URL to ``testrail/run_context.json`` so subsequent
``pytest`` invocations publish their results to that run.

Run:  ``python scripts/testrail_create_run.py``
"""

from __future__ import annotations

import datetime as dt
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from src.reporting.testrail import testrail_config as config  # noqa: E402
from src.reporting.testrail.mapping_store import MappingStore  # noqa: E402
from src.reporting.testrail.testrail_client import TestRailClient  # noqa: E402


def _log(msg: str) -> None:
    sys.stderr.write(f"[testRailCreateRun] {msg}\n")


def _timestamp() -> str:
    return dt.datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def main() -> None:
    cfg = config.load()
    if not config.has_required(cfg):
        raise SystemExit(
            "Missing TESTRAIL_URL / TESTRAIL_USERNAME / TESTRAIL_PASSWORD / TESTRAIL_PROJECT_ID — populate .env first."
        )

    store = MappingStore(config.DEFAULT_MAPPING_FILE, config.DEFAULT_RUN_CONTEXT_FILE)
    mapping = store.load_mapping()
    case_ids = list(mapping.values())
    if not case_ids:
        raise SystemExit(
            f"case_mapping.json is empty. Run `python scripts/testrail_import.py` first to populate it from {cfg.test_cases_file}."
        )

    client = TestRailClient(cfg.url, cfg.username, cfg.password)
    run_name = f"{cfg.run_name} - {cfg.environment} - {_timestamp()}"
    _log(f'Creating TestRail run "{run_name}" with {len(case_ids)} case(s)…')

    run = client.add_run(
        cfg.project_id,
        {"name": run_name, "include_all": False, "case_ids": case_ids},
    )
    if not run or "id" not in run:
        raise SystemExit(f"add_run did not return an id. Response: {run}")

    run_url = f"{cfg.url.rstrip('/')}/index.php?/runs/view/{run['id']}"
    ctx = {
        "runId": int(run["id"]),
        "runUrl": run_url,
        "runName": run_name,
        "caseIds": case_ids,
        "createdAt": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%f") + "Z",
    }
    store.save_run_context(ctx)
    _log(f"Created run {run['id']}: {run_url}")
    _log(f"Wrote {config.DEFAULT_RUN_CONTEXT_FILE}")


if __name__ == "__main__":
    try:
        main()
    except Exception as err:  # noqa: BLE001
        sys.stderr.write(f"[testRailCreateRun] FAILED: {err}\n")
        sys.exit(1)
