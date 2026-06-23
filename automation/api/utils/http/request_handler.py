"""HTTP transport — single entry for live API calls."""
from __future__ import annotations

import json
import time
from dataclasses import dataclass
from typing import Any

import requests

from settings import reqres_api_key, reqres_base_url, request_timeout_s


@dataclass(frozen=True)
class HttpResponse:
    status: int
    headers: dict[str, str]
    body: Any
    text: str
    duration_ms: float
    method: str
    path: str
    url: str


def _build_headers(*, has_json_body: bool, api_key: str | None, bearer_token: str | None) -> dict[str, str]:
    headers = {"Accept": "application/json"}
    if has_json_body:
        headers["Content-Type"] = "application/json"
    if bearer_token:
        headers["Authorization"] = f"Bearer {bearer_token}"
    if api_key:
        headers["x-api-key"] = api_key
    return headers


def _parse_body(text: str) -> Any:
    if not text:
        return None
    return json.loads(text)


def send_request(
    *,
    method: str,
    path: str,
    query: dict[str, Any] | None = None,
    body: dict[str, Any] | None = None,
    base_url: str | None = None,
    api_key: str | None = None,
    bearer_token: str | None = None,
) -> HttpResponse:
    resolved_base = (base_url or reqres_base_url()).rstrip("/")
    resolved_key = api_key if api_key is not None else reqres_api_key() or None
    params = {key: value for key, value in (query or {}).items() if value is not None}
    url = f"{resolved_base}{path}"
    started = time.perf_counter()
    response = requests.request(
        method=method,
        url=url,
        params=params,
        json=body,
        headers=_build_headers(
            has_json_body=body is not None,
            api_key=resolved_key,
            bearer_token=bearer_token,
        ),
        timeout=request_timeout_s(),
    )
    duration_ms = (time.perf_counter() - started) * 1000.0
    text = response.text
    parsed_path = response.request.path_url if response.request is not None else path
    return HttpResponse(
        status=response.status_code,
        headers={key: value for key, value in response.headers.items()},
        body=_parse_body(text),
        text=text,
        duration_ms=duration_ms,
        method=method,
        path=parsed_path,
        url=response.url,
    )


def get(path: str, **options: Any) -> HttpResponse:
    return send_request(method="GET", path=path, **options)


def post(path: str, body: dict[str, Any] | None = None, **options: Any) -> HttpResponse:
    return send_request(method="POST", path=path, body=body, **options)


def put(path: str, body: dict[str, Any] | None = None, **options: Any) -> HttpResponse:
    return send_request(method="PUT", path=path, body=body, **options)


def delete(path: str, **options: Any) -> HttpResponse:
    return send_request(method="DELETE", path=path, **options)
