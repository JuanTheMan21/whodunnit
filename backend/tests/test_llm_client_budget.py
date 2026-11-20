"""Unit tests for backend/llm/client.py's daily request cap.

No network, no API key. These are what CI runs (`pytest -m "not integration"`).
"""

from __future__ import annotations

import httpx
import pytest

from llm.client import BudgetExceeded, LLMClient, Provider


def _ok_response(content: str = "ok"):
    return httpx.Response(
        200,
        json={
            "choices": [{"message": {"content": content}}],
            "usage": {"prompt_tokens": 1, "completion_tokens": 1},
        },
    )


def test_budget_exceeded_sends_no_request():
    calls: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        calls.append(request)
        return _ok_response()

    p1 = Provider(name="p1", base_url="https://a.test", api_key="k", models={"heavy": "m"})
    client = LLMClient(
        providers=[p1],
        transport=httpx.MockTransport(handler),
        sleep=lambda _s: None,
        daily_request_cap=0,
    )

    with pytest.raises(BudgetExceeded):
        client.complete("hello")

    assert calls == []


def test_budget_cap_cannot_be_overshot_by_retries():
    """The cap is checked before every attempt, not just once per `complete()`
    call, so a 429 retry loop can't push requests past the cap."""
    calls: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        calls.append(request)
        if len(calls) == 1:
            return httpx.Response(429, headers={"Retry-After": "0"})
        return _ok_response("hi")

    p1 = Provider(name="p1", base_url="https://a.test", api_key="k", models={"heavy": "m"})
    client = LLMClient(
        providers=[p1],
        transport=httpx.MockTransport(handler),
        sleep=lambda _s: None,
        daily_request_cap=1,
    )

    with pytest.raises(BudgetExceeded):
        client.complete("hello")

    assert len(calls) == 1
