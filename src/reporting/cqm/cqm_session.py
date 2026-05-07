"""Shared CQM session context manager used by the standalone CLIs.

Mirrors the routing in :class:`src.reporting.cqm.cqm_plugin.CqmPlugin`:

  1. ``CQM_DIRECT_DB=1`` -> DIRECT only.
  2. AWS env complete -> AWS first; on **entry** failure, fall back to DIRECT
     iff DB_* env populated and ``CQM_DIRECT_DB`` is not ``0``.
  3. AWS env incomplete + DB_* populated -> DIRECT only.
  4. Neither path usable -> raises ``RuntimeError``.

Why this isn't done inline in each CLI: the AWS publisher only raises when
its ``@contextmanager`` is *entered*, so a naive ``try: return aws.open_session()``
will never catch the AWS error. ``ExitStack`` lets us enter the AWS context
explicitly so we can fall back if entry fails, while still safely propagating
any errors raised inside the user's ``with`` block.
"""

from __future__ import annotations

import contextlib
from typing import Iterator

from src.reporting.cqm import aws_cqm_publisher as aws
from src.reporting.cqm import direct_cqm_publisher as direct
from src.utilities.logger import log


@contextlib.contextmanager
def cqm_session() -> Iterator[tuple]:
    """AWS-first, DIRECT-fallback context manager — yields ``(connection, local_port)``."""
    if direct.is_forced():
        log.info("[cqmSession] CQM_DIRECT_DB=1 -> using DIRECT path only.")
        with direct.open_session() as session:
            yield session
        return

    if aws.is_configured():
        stack = contextlib.ExitStack()
        try:
            session = stack.enter_context(aws.open_session())
        except Exception as err:  # noqa: BLE001
            stack.close()
            log.warning(f"[cqmSession] AWS path failed: {err}")
            if not direct.is_available() or direct.is_disabled_explicitly():
                raise
            log.info("[cqmSession] Falling back to DIRECT.")
        else:
            try:
                yield session
            finally:
                stack.close()
            return

    if not direct.is_available() or direct.is_disabled_explicitly():
        raise RuntimeError("No usable CQM path. Check AWS_* / DB_* env.")

    log.info("[cqmSession] Mode: DIRECT (no AWS env).")
    with direct.open_session() as session:
        yield session


__all__ = ["cqm_session"]
