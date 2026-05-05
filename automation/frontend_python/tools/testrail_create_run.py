#!/usr/bin/env python3
"""Create a TestRail run from caseMapping.json — replaces `npm run testrail:create-run`."""

from __future__ import annotations

import logging
import sys
from pathlib import Path

_PKG = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(_PKG))

from integrations.testrail.client import TestRailClient  # noqa: E402
from integrations.testrail.config import load_testrail_paths, testrail_config_dict  # noqa: E402
from integrations.testrail.mapping_store import MappingStore  # noqa: E402
from integrations.testrail.run_creator import RunCreator  # noqa: E402

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("testrail_create_run")


def main() -> None:
    paths = load_testrail_paths()
    cfg = testrail_config_dict(paths)
    missing = [k for k in ("url", "username", "password", "project_id") if not cfg[k]]
    if missing:
        raise SystemExit(f"Missing TestRail config: {', '.join(missing)}")

    store = MappingStore(paths.mapping_file, paths.run_context_file)
    mapping = store.load_mapping()
    case_ids = list(mapping.values())
    if not case_ids:
        raise SystemExit("No TestRail case mapping found. Run testrail_import.py first.")

    client = TestRailClient(cfg["url"], cfg["username"], cfg["password"])
    creator = RunCreator(
        client=client,
        project_id=cfg["project_id"],
        mapping_store=store,
        run_name=cfg["run_name"],
        environment=cfg["environment"],
    )
    run_ctx = creator.create_run(case_ids)
    rid = run_ctx.get("runId")
    url = run_ctx.get("runUrl") or ""
    logger.info("[TestRail] Created run %s%s", rid, f": {url}" if url else "")


if __name__ == "__main__":
    try:
        main()
    except (SystemExit, KeyboardInterrupt):
        raise
    except (OSError, RuntimeError, ValueError) as exc:
        logger.error("[TestRail] Run creation failed: %s", exc)
        raise SystemExit(1) from exc
