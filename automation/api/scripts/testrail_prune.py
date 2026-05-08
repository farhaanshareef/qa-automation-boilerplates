"""Drop orphan TC mappings + delete the TestRail cases when permitted.

Python equivalent of ``automation/api-js/scripts/testrail-prune.cjs``.
"""
from __future__ import annotations

import logging
import re
import sys

from . import _bootstrap  # noqa: F401  (loads .env + sys.path)
from testrail.client import TestRailClient
from testrail.config import api_layer_root, load_testrail_config
from testrail.mapping_store import MappingStore
from testrail.parser import MarkdownTestCaseParser
from testrail.validator import TestCaseSchemaValidator

logger = logging.getLogger("testrail.prune")
_HTTP_404_RE = re.compile(r"\bfailed:\s*404\b")
_HTTP_403_RE = re.compile(r"\bfailed:\s*403\b")


def main() -> int:
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    config = load_testrail_config()
    missing = config.missing_required()
    if missing:
        logger.error("[TestRail] Missing TestRail config: %s", ", ".join(missing))
        return 1

    test_cases_path = api_layer_root() / config.test_cases_file
    parser = MarkdownTestCaseParser()
    validator = TestCaseSchemaValidator()
    test_cases = parser.parse_file(test_cases_path)
    validator.validate_all(test_cases)

    desired_ids = {tc.case_id for tc in test_cases}
    mapping_store = MappingStore(config.mapping_file, config.run_context_file)
    mapping = mapping_store.load_mapping()

    client = TestRailClient(
        url=config.url, username=config.username, password=config.password
    )
    removed: list[str] = []
    kept: list[str] = []
    saw_403 = False

    for tc_id in list(mapping.keys()):
        if tc_id in desired_ids:
            kept.append(tc_id)
            continue
        numeric_id = mapping[tc_id]
        try:
            client.delete_case(numeric_id)
            removed.append(f"{tc_id} ({numeric_id})")
        except Exception as exc:
            message = str(exc)
            if _HTTP_404_RE.search(message):
                removed.append(f"{tc_id} ({numeric_id}) — already deleted in TestRail")
            elif _HTTP_403_RE.search(message):
                saw_403 = True
                removed.append(
                    f"{tc_id} ({numeric_id}) — mapping-only "
                    "(API user cannot delete_case); remove manually in TestRail if needed"
                )
            else:
                raise
        del mapping[tc_id]

    mapping_store.save_mapping(mapping)

    if saw_403:
        logger.warning(
            "[TestRail] One or more delete_case calls returned HTTP 403 "
            "(insufficient permissions). Orphan TC rows were removed from "
            "caseMapping.json only. Ask a TestRail admin to delete those cases "
            "in the UI or grant delete_case for this API user."
        )

    logger.info(
        "[TestRail] Prune complete — kept %d case(s), removed %d orphan mapping entr(y/ies).",
        len(kept),
        len(removed),
    )
    if removed:
        logger.info("[TestRail] Removed: %s", "; ".join(removed))
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:
        logging.basicConfig(level=logging.INFO, format="%(message)s")
        logging.getLogger("testrail.prune").error("[TestRail] Prune failed: %s", exc)
        sys.exit(1)
