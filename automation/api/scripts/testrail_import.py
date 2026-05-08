"""Import / update TestRail cases from ``automation/api/testcases.md``.

Python equivalent of ``automation/api-js/scripts/testrail-import.cjs``.
"""
from __future__ import annotations

import logging
import sys

from . import _bootstrap  # noqa: F401  (loads .env + sys.path)
from testrail.client import TestRailClient
from testrail.config import api_layer_root, load_testrail_config
from testrail.importer import CaseImporter
from testrail.mapping_store import MappingStore
from testrail.parser import MarkdownTestCaseParser
from testrail.validator import TestCaseSchemaValidator

logger = logging.getLogger("testrail.import")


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

    client = TestRailClient(
        url=config.url, username=config.username, password=config.password
    )
    mapping_store = MappingStore(config.mapping_file, config.run_context_file)
    importer = CaseImporter(
        client=client,
        project_id=config.project_id,
        mapping_store=mapping_store,
        custom_qaname_id=config.custom_qaname_id,
        template_id=config.template_id,
    )
    mapping = importer.import_cases(test_cases)
    logger.info("[TestRail] Imported %d case mapping(s).", len(mapping))
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:  # surface as the JS reference does
        logging.basicConfig(level=logging.INFO, format="%(message)s")
        logging.getLogger("testrail.import").error("[TestRail] Import failed: %s", exc)
        sys.exit(1)
