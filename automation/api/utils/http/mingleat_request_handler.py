"""Mingleat transport — Bearer auth against MINGLEAT_BASE_URL."""
from __future__ import annotations

from typing import Any

from settings import mingleat_base_url, mingleat_bearer_token
from utils.http.request_handler import HttpResponse, send_request


def mingleat_get(path: str, **options: Any) -> HttpResponse:
    token = mingleat_bearer_token()
    if not token:
        raise RuntimeError("MINGLEAT_BEARER_TOKEN is not set in automation/api/.env")
    return send_request(
        method="GET",
        path=path,
        base_url=mingleat_base_url(),
        bearer_token=token,
        api_key="",
        **options,
    )
