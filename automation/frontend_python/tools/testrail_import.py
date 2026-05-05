#!/usr/bin/env python3
"""Import markdown cases into TestRail — replaces `npm run testrail:import`."""

from __future__ import annotations

import logging
import sys
from pathlib import Path

_PKG = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(_PKG))

from integrations.testrail.case_importer import CaseImporter  # noqa: E402
from integrations.testrail.client import TestRailClient  # noqa: E402
from integrations.testrail.config import load_testrail_paths, testrail_config_dict  # noqa: E402
from integrations.testrail.mapping_store import MappingStore  # noqa: E402
from integrations.testrail.markdown_parser import MarkdownTestCaseParser  # noqa: E402
from integrations.testrail.schema_validator import TestCaseSchemaValidator  # noqa: E402

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("testrail_import")


def main() -> None:
    paths = load_testrail_paths()
    cfg = testrail_config_dict(paths)
    missing = [k for k in ("url", "username", "password", "project_id") if not cfg[k]]
    if missing:
        raise SystemExit(f"Missing TestRail config: {', '.join(missing)}")

    if not paths.test_cases_file.exists():
        raise SystemExit(f"Test cases file not found: {paths.test_cases_file}")

    parser = MarkdownTestCaseParser()
    cases = parser.parse_file(paths.test_cases_file)
    TestCaseSchemaValidator().validate_all(cases)

    client = TestRailClient(cfg["url"], cfg["username"], cfg["password"])
    store = MappingStore(paths.mapping_file, paths.run_context_file)
    importer = CaseImporter(client=client, project_id=cfg["project_id"], mapping_store=store)
    mapping = importer.import_cases(cases)
    logger.info("[TestRail] Imported %s case mapping(s).", len(mapping))


if __name__ == "__main__":
    try:
        main()
    except (SystemExit, KeyboardInterrupt):
        raise
    except (OSError, RuntimeError, ValueError) as exc:
        logger.error("[TestRail] Import failed: %s", exc)
        raise SystemExit(1) from exc
