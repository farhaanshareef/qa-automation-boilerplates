"""Create a fresh TestRail run that includes every active TC-* in tests/.

Python equivalent of ``automation/api-js/scripts/testrail-create-run.cjs``.
Discovers ``TC-REQRES-NNN`` ids by scanning ``automation/api/tests/*.py`` and
filters them against the existing TestRail mapping.
"""
from __future__ import annotations

import logging
import pathlib
import re
import sys

from . import _bootstrap  # noqa: F401  (loads .env + sys.path)
from testrail.client import TestRailClient
from testrail.config import api_layer_root, load_testrail_config
from testrail.mapping_store import MappingStore
from testrail.run_creator import RunCreator

logger = logging.getLogger("testrail.create_run")

TC_ID_PATTERN = re.compile(r"TC-REQRES-\d+")


def collect_active_tc_ids(tests_dir: pathlib.Path) -> list[str]:
    if not tests_dir.is_dir():
        return []
    found: set[str] = set()
    for path in sorted(tests_dir.glob("*.py")):
        if path.name.startswith("__"):
            continue
        text = path.read_text(encoding="utf-8")
        for match in TC_ID_PATTERN.findall(text):
            found.add(match)
    return sorted(found)


def main() -> int:
    logging.basicConfig(level=logging.INFO, format="%(message)s")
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

    tests_dir = api_layer_root() / "tests"
    active_tc_ids = collect_active_tc_ids(tests_dir)
    if not active_tc_ids:
        logger.error(
            "[TestRail] No active TC-REQRES-* ids found under %s. "
            "Refusing to create an empty TestRail run.",
            tests_dir,
        )
        return 1

    case_ids: list[int] = []
    missing_tc_ids: list[str] = []
    for tc_id in active_tc_ids:
        if tc_id in mapping:
            case_ids.append(int(mapping[tc_id]))
        else:
            missing_tc_ids.append(tc_id)

    if missing_tc_ids:
        logger.warning(
            "[TestRail] Skipping %d TC-ID(s) present in tests/ but not in mapping "
            "(run testrail_import first): %s",
            len(missing_tc_ids),
            ", ".join(missing_tc_ids),
        )
    if not case_ids:
        logger.error(
            "[TestRail] None of the active TC-REQRES-* ids resolved to a TestRail case id. "
            "Run testrail_import first."
        )
        return 1

    logger.info(
        "[TestRail] Creating run with %d active case(s) (filtered from %d total in mapping): %s",
        len(case_ids),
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
