"""Sync ``testrail/testcases.md`` to TestRail.

Creates missing sections + cases. Updates the title/preconditions/steps of
existing cases. Writes ``testrail/case_mapping.json`` (TC-id -> case id).

Run:  ``python scripts/testrail_import.py``
"""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any

# Make `src.*` importable when executed as `python scripts/testrail_import.py`.
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from src.reporting.env_loader import project_root  # noqa: E402
from src.reporting.testrail import testrail_config as config  # noqa: E402
from src.reporting.testrail.mapping_store import MappingStore  # noqa: E402
from src.reporting.testrail.markdown_test_case_parser import TestCaseDoc, parse_file  # noqa: E402
from src.reporting.testrail.testrail_client import TestRailClient  # noqa: E402


def _log(msg: str) -> None:
    sys.stderr.write(f"[testRailImport] {msg}\n")


def _ensure_section(client: TestRailClient, project_id: str, sections_index: dict[str, dict], name: str) -> int:
    if name in sections_index:
        return int(sections_index[name]["id"])
    _log(f'Creating section "{name}"…')
    section = client.add_section(project_id, {"name": name})
    sections_index[name] = section
    return int(section["id"])


def _build_payload(case: TestCaseDoc, cfg: config.TestRailConfig) -> dict[str, Any]:
    payload: dict[str, Any] = case.to_payload()
    if cfg.template_id:
        try:
            payload["template_id"] = int(cfg.template_id)
        except ValueError:
            payload["template_id"] = cfg.template_id
    if cfg.custom_qaname:
        try:
            payload["custom_qaname"] = int(cfg.custom_qaname)
        except ValueError:
            payload["custom_qaname"] = cfg.custom_qaname
    return payload


def main() -> None:
    cfg = config.load()
    if not config.has_required(cfg):
        raise SystemExit(
            "Missing TESTRAIL_URL / TESTRAIL_USERNAME / TESTRAIL_PASSWORD / TESTRAIL_PROJECT_ID — populate .env first."
        )

    src_path = Path(cfg.test_cases_file)
    if not src_path.is_absolute():
        src_path = (project_root() / src_path).resolve()
    if not src_path.exists():
        raise SystemExit(f"Source file not found: {src_path}")

    _log(f"Reading test cases from {src_path}")
    cases = parse_file(src_path)
    _log(f"Parsed {len(cases)} case definition(s).")
    if not cases:
        raise SystemExit("No test cases parsed — check the markdown format in testcases.md.")

    client = TestRailClient(cfg.url, cfg.username, cfg.password)
    _log(f"Fetching existing TestRail sections for project {cfg.project_id}…")
    sections = client.get_sections(cfg.project_id)
    sections_index = {s["name"]: s for s in sections}

    store = MappingStore(config.DEFAULT_MAPPING_FILE, config.DEFAULT_RUN_CONTEXT_FILE)
    mapping = store.load_mapping()

    # Group cases by section so we minimise add_section calls.
    by_section: dict[str, list[TestCaseDoc]] = {}
    for case in cases:
        by_section.setdefault(case.section, []).append(case)

    created = 0
    updated = 0

    for section_name, group in by_section.items():
        section_id = _ensure_section(client, cfg.project_id, sections_index, section_name)
        # Build a lookup of existing cases in that section by title — that's how
        # we re-attach previously-created cases to their TC-id if mapping was lost.
        existing_cases = client.get_cases(cfg.project_id, section_id=section_id)
        existing_by_title = {c["title"]: c for c in existing_cases}

        for case in group:
            payload = _build_payload(case, cfg)
            existing_id = mapping.get(case.tc_id)
            if existing_id is None and case.title in existing_by_title:
                existing_id = int(existing_by_title[case.title]["id"])

            if existing_id:
                client.update_case(existing_id, payload)
                mapping[case.tc_id] = int(existing_id)
                updated += 1
                _log(f'UPDATED {case.tc_id} -> case {existing_id} — "{case.title}"')
            else:
                created_case = client.add_case(section_id, payload)
                mapping[case.tc_id] = int(created_case["id"])
                created += 1
                _log(f'CREATED {case.tc_id} -> case {created_case["id"]} — "{case.title}"')

    store.save_mapping(mapping)
    _log(f"Done. created={created} updated={updated} mappingSize={len(mapping)}")
    _log(f"Wrote {config.DEFAULT_MAPPING_FILE}")


if __name__ == "__main__":
    try:
        main()
    except Exception as err:  # noqa: BLE001
        sys.stderr.write(f"[testRailImport] FAILED: {err}\n")
        sys.exit(1)
