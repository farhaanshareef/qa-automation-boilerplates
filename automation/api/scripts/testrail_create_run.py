"""Create a fresh TestRail run.

Two modes:

* **Default** (no flag) — *live* mode behaviour. Scans
  ``automation/api/tests/**/*.py`` for ``TC-REQRES-NNN`` ids and creates a
  run that includes every active mapping. This mirrors the JS layer.

* ``--from-junit`` — *report* mode behaviour. Reads the pytest JUnit
  XML (``TESTRAIL_JUNIT_OUT`` or ``automation/reports/pytest-api-junit.xml``),
  filters down to executed-status records (``passed`` / ``failed`` /
  ``rate_limited`` — see :mod:`utils.publish_mode`), extracts the
  ``TC-REQRES-NNN`` ids from each record's title, and creates a run
  sized to the executed set. Refuses to create an empty run.

Used by ``scripts.testrail_execute`` — in *live* mode the orchestrator
calls this script before pytest with no flag; in *report* mode it calls
it AFTER pytest with ``--from-junit`` so the new run contains only the
TC-IDs that actually executed.
"""
from __future__ import annotations

import argparse
import logging
import pathlib
import re
import sys

from . import _bootstrap  # noqa: F401  (loads .env + sys.path)
from testrail.client import TestRailClient
from testrail.config import api_layer_root, load_testrail_config
from testrail.mapping_store import MappingStore
from testrail.publish import extract_automation_ids
from testrail.run_creator import RunCreator
from utils.publish_mode import filter_executed, summarize_dropped

logger = logging.getLogger("testrail.create_run")

TC_ID_PATTERN = re.compile(r"TC-REQRES-\d+")


def collect_active_tc_ids(tests_dir: pathlib.Path) -> list[str]:
    if not tests_dir.is_dir():
        return []
    found: set[str] = set()
    for path in sorted(tests_dir.rglob("*.py")):
        if path.name.startswith("__"):
            continue
        text = path.read_text(encoding="utf-8")
        for match in TC_ID_PATTERN.findall(text):
            found.add(match)
    return sorted(found)


def collect_executed_tc_ids_from_junit() -> tuple[list[str], pathlib.Path]:
    """Return (tc_ids_in_executed_order, junit_path).

    Empty list when the JUnit file is missing, unparseable, or contained
    no executed (passed/failed/rate_limited) rows. The caller is
    responsible for treating an empty list as "refuse to create an empty
    run" per the report-mode contract.
    """
    # Imported lazily so the default path doesn't pay the JUnit XML
    # import cost when the user is just doing the today's-behaviour run.
    from scripts.testrail_publish_from_junit import (
        _read_records_with_retry,
        _resolve_junit_path,
    )

    junit_path = _resolve_junit_path()
    if not junit_path.exists():
        logger.warning(
            "[TestRail] --from-junit: JUnit file missing at %s.", junit_path
        )
        return [], junit_path

    records = _read_records_with_retry(junit_path)
    if not records:
        logger.warning(
            "[TestRail] --from-junit: JUnit at %s had no parsable <testcase> "
            "rows.",
            junit_path,
        )
        return [], junit_path

    executed, dropped = filter_executed(records)
    logger.info(
        "[TestRail] --from-junit: %d executed row(s) in %s; dropping %s.",
        len(executed),
        junit_path,
        summarize_dropped(dropped),
    )

    seen: set[str] = set()
    ordered: list[str] = []
    for record in executed:
        title = record.get("full_title") or record.get("title") or ""
        for tc_id in extract_automation_ids(title):
            if tc_id not in seen:
                seen.add(tc_id)
                ordered.append(tc_id)
    return ordered, junit_path


def _parse_args(argv: list[str] | None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        prog="testrail_create_run",
        description=(
            "Create a fresh TestRail run. Default: scan tests/ for every "
            "active TC-ID. With --from-junit: read the pytest JUnit XML "
            "and create a run containing only the TC-IDs that actually "
            "executed (passed/failed)."
        ),
    )
    parser.add_argument(
        "--from-junit",
        action="store_true",
        help=(
            "Build the run from the pytest JUnit XML (path resolved from "
            "TESTRAIL_JUNIT_OUT or automation/reports/pytest-api-junit.xml). "
            "Refuses to create an empty run."
        ),
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    args = _parse_args(argv if argv is not None else sys.argv[1:])

    config = load_testrail_config()
    missing = config.missing_required()
    if missing:
        logger.error("[TestRail] Missing TestRail config: %s", ", ".join(missing))
        return 1

    mapping_store = MappingStore(config.mapping_file, config.run_context_file)
    mapping = mapping_store.load_mapping()
    if not mapping:
        logger.error(
            "[TestRail] No TestRail case mapping found. "
            "Run `python -m scripts.testrail_import` first."
        )
        return 1

    if args.from_junit:
        active_tc_ids, junit_path = collect_executed_tc_ids_from_junit()
        if not active_tc_ids:
            logger.error(
                "[TestRail] --from-junit produced 0 executed TC-ID(s) in %s. "
                "Refusing to create an empty TestRail run "
                "(PUBLISH_MODE=report contract).",
                junit_path,
            )
            return 1
        source_label = f"executed set from {junit_path.name}"
    else:
        tests_dir = api_layer_root() / "tests"
        active_tc_ids = collect_active_tc_ids(tests_dir)
        if not active_tc_ids:
            logger.error(
                "[TestRail] No active TC-REQRES-* ids found under %s. "
                "Refusing to create an empty TestRail run.",
                tests_dir,
            )
            return 1
        source_label = f"active set under {tests_dir.name}/"

    case_ids: list[int] = []
    missing_tc_ids: list[str] = []
    for tc_id in active_tc_ids:
        if tc_id in mapping:
            case_ids.append(int(mapping[tc_id]))
        else:
            missing_tc_ids.append(tc_id)

    if missing_tc_ids:
        logger.warning(
            "[TestRail] Skipping %d TC-ID(s) present in %s but not in mapping "
            "(run testrail_import first): %s",
            len(missing_tc_ids),
            source_label,
            ", ".join(missing_tc_ids),
        )
    if not case_ids:
        logger.error(
            "[TestRail] None of the %s ids resolved to a TestRail case id. "
            "Run testrail_import first.",
            source_label,
        )
        return 1

    logger.info(
        "[TestRail] Creating run with %d case(s) from %s "
        "(filtered from %d total in mapping): %s",
        len(case_ids),
        source_label,
        len(mapping),
        ", ".join(active_tc_ids),
    )

    client = TestRailClient(
        url=config.url, username=config.username, password=config.password
    )
    run_creator = RunCreator(
        client=client,
        project_id=config.project_id,
        mapping_store=mapping_store,
        run_name=config.run_name,
        environment=config.environment,
    )
    run_context = run_creator.create_run(case_ids)
    suffix = f": {run_context['runUrl']}" if run_context.get("runUrl") else ""
    logger.info("[TestRail] Created run %s%s", run_context["runId"], suffix)
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:
        logging.basicConfig(level=logging.INFO, format="%(message)s")
        logging.getLogger("testrail.create_run").error(
            "[TestRail] Run creation failed: %s", exc
        )
        sys.exit(1)
