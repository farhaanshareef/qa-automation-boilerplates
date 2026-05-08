"""Quick import / parser smoke check (used during the JS→Python conversion).

Run from ``automation/api`` with: ``python -m scripts._smoke_check``.
"""
from __future__ import annotations

from . import _bootstrap  # noqa: F401  (loads .env + sys.path)
from cqm.aws import resolve_aws_config  # noqa: F401
from cqm.direct import direct_db_available, resolve_direct_db_config  # noqa: F401
from cqm.reporter import decide_cqm_path  # noqa: F401
from cqm.utils import cqm_enabled, format_datetime  # noqa: F401
from testrail.client import TestRailClient  # noqa: F401
from testrail.config import api_layer_root, load_testrail_config  # noqa: F401
from testrail.importer import CaseImporter  # noqa: F401
from testrail.mapping_store import MappingStore  # noqa: F401
from testrail.parser import MarkdownTestCaseParser
from testrail.publish import AUTOMATION_ID_PATTERN, publish_records_to_testrail  # noqa: F401
from testrail.publisher import ResultPublisher  # noqa: F401
from testrail.run_creator import RunCreator  # noqa: F401
from testrail.validator import TestCaseSchemaValidator


def main() -> None:
    print("[smoke] all TestRail + CQM module imports OK")

    parser = MarkdownTestCaseParser()
    cases = parser.parse_file(api_layer_root() / "testcases.md")
    TestCaseSchemaValidator().validate_all(cases)
    print(f"[smoke] parsed + validated {len(cases)} test case(s):")
    for case in cases:
        print(f"  - {case.case_id}  module={case.module}  title={case.title}")

    cfg = load_testrail_config()
    print(f"[smoke] TestRail config — enabled={cfg.enabled}, url='{cfg.url}', "
          f"project_id='{cfg.project_id}', missing={cfg.missing_required()}")

    decision = decide_cqm_path()
    print(f"[smoke] CQM routing — primary={decision.primary}, "
          f"fallback={decision.fallback}, reason={decision.reason}")


if __name__ == "__main__":
    main()
