#!/usr/bin/env python3
"""
Fetch CQM rows for one automation_run by primary key ``id`` (the value printed after insert).

Usage:
  python3 scripts/fetch_cqm_run.py [id]

If ``id`` is omitted, uses env ``CQM_FETCH_RUN_ID`` or defaults to ``619``.
"""
from __future__ import annotations

import json
import os
import sys
from pathlib import Path

from dotenv import load_dotenv

_ROOT = Path(__file__).resolve().parents[1]


def main() -> int:
    load_dotenv(_ROOT / ".env", override=True)

    if len(sys.argv) >= 2:
        run_id = int(sys.argv[1])
    else:
        raw = (os.environ.get("CQM_FETCH_RUN_ID") or "619").strip()
        run_id = int(raw)
        print(f"# Using automation_run.id={run_id} (arg or CQM_FETCH_RUN_ID; default 619)\n", file=sys.stderr)
    sys.path.insert(0, str(_ROOT))

    from cqm.dbhelper import DBHelper
    from cqm.env_vars import (
        resolve_db_host,
        resolve_db_name,
        resolve_db_password,
        resolve_db_port,
        resolve_db_user,
        resolve_ssh_host,
        resolve_ssh_pem_path,
        resolve_ssh_user,
    )

    pem = resolve_ssh_pem_path(_ROOT).strip()
    cfg = {
        "ssh_host": resolve_ssh_host(),
        "ssh_user": resolve_ssh_user(),
        "ssh_pkey": pem,
        "db_host": resolve_db_host(),
        "db_port": resolve_db_port(),
        "db_user": resolve_db_user(),
        "db_pass": resolve_db_password(),
        "db_name": resolve_db_name(),
    }
    if not all([cfg["ssh_host"], cfg["ssh_user"], pem, cfg["db_host"], cfg["db_user"], cfg["db_name"]]):
        print("Missing SSH or DB settings in .env.", file=sys.stderr)
        return 1
    if not Path(pem).is_file():
        print(f"SSH key not found: {pem!r}", file=sys.stderr)
        return 1

    db = DBHelper(cfg)
    db.connect()
    try:
        with db.conn.cursor() as cur:
            cur.execute("SELECT * FROM automation_run WHERE id = %s", (run_id,))
            run_row = cur.fetchone()
            print(f"=== automation_run id={run_id} ===")
            print(json.dumps(run_row, default=str, indent=2) if run_row else "(no row)")

            cur.execute(
                "SELECT * FROM test_case_execution WHERE automation_run_id = %s ORDER BY id",
                (run_id,),
            )
            rows = cur.fetchall()
            print(f"\n=== test_case_execution (automation_run_id={run_id}) n={len(rows)} ===")
            print(json.dumps(rows, default=str, indent=2))
    finally:
        db.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
