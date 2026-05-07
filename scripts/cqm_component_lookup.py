"""Read-only CQM helper — search ``repo_component`` for keys matching a substring.

Run:  ``python scripts/cqm_component_lookup.py eduseekr``
"""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from src.reporting.cqm.cqm_session import cqm_session  # noqa: E402


def _log(msg: str) -> None:
    sys.stderr.write(f"[cqmLookup] {msg}\n")


def _pad(value, width: int) -> str:
    return ("<null>" if value is None else str(value)).ljust(width)


def main() -> None:
    if len(sys.argv) < 2:
        raise SystemExit("Usage: python scripts/cqm_component_lookup.py <substring>")

    needle = sys.argv[1]
    sql = (
        "SELECT id, component_key, venturedive_id, name FROM repo_component "
        "WHERE component_key LIKE %s OR venturedive_id LIKE %s OR name LIKE %s "
        "ORDER BY component_key"
    )
    like = f"%{needle}%"

    with cqm_session() as (conn, _port):
        with conn.cursor() as cursor:
            cursor.execute(sql, (like, like, like))
            rows = cursor.fetchall()

    _log(f"Matches for '{needle}':")
    _log(
        f"  {_pad('id', 6)} | {_pad('component_key', 50)} | "
        f"{_pad('venturedive_id', 42)} | {_pad('name', 40)}"
    )
    _log(f"  {'-' * 150}")
    for row in rows:
        _log(
            f"  {_pad(row['id'], 6)} | {_pad(row['component_key'], 50)} | "
            f"{_pad(row['venturedive_id'], 42)} | {_pad(row['name'], 40)}"
        )
    _log(f"{len(rows)} row(s).")


if __name__ == "__main__":
    try:
        main()
    except Exception as err:  # noqa: BLE001
        sys.stderr.write(f"[cqmLookup] FAILED: {err}\n")
        sys.exit(1)
