"""Unit tests for backend/llm/client.py's handling of malformed 2xx bodies.

Every shape here must raise `_ProviderFailed` internally (never escape as a
plain `KeyError`/`TypeError`) and fall through to the next provider. No
network, no API key. These are what CI runs (`pytest -m "not integration"`).
"""

from __future__ import annotations

import httpx
import pytest

from llm.client import AllProvidersFailed, LLMClient, Provider

MALFORMED_BODIES = [
    pytest.param({"error": {"message": "boom"}}, id="error-field-present"),
    pytest.param({"choices": []}, id="empty-choices"),
    pytest.param({"choices": [{"message": {"content": None}}]}, id="null-content"),
    pytest.param({"choices": [{"message": {"content": ""}}]}, id="empty-content"),
    pytest.param({"choices": [{"message": {"content": "hi"}}], "usage": None}, id="null-usage"),
    pytest.param(["not", "an", "object"], id="body-not-a-dict"),
]


@pytest.mark.parametrize("body", MALFORMED_BODIES)
def test_malformed_200_body_falls_through(body):
    def handler(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json=body)

    p1 = Provider(name="p1", base_url="https://a.test", api_key="k", models={"heavy": "m"})
    client = LLMClient(
        providers=[p1], transport=httpx.MockTransport(handler), sleep=lambda _s: None
    )

    with pytest.raises(AllProvidersFailed) as exc_info:
        client.complete("hello")

    assert "malformed body" in exc_info.value.reasons["p1"]
    empty = (
        isinstance(body, dict)
        and body.get("choices")
        and not body["choices"][0]["message"]["content"]
    )
    assert client.usage.by_provider["p1"]["failures"] == (2 if empty else 1)  # empty: asked twice


def test_non_json_200_body_falls_through():
    def handler(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, content=b"not json at all")

    p1 = Provider(name="p1", base_url="https://a.test", api_key="k", models={"heavy": "m"})
    client = LLMClient(
        providers=[p1], transport=httpx.MockTransport(handler), sleep=lambda _s: None
    )

    with pytest.raises(AllProvidersFailed) as exc_info:
        client.complete("hello")

    assert "malformed body" in exc_info.value.reasons["p1"]
    assert client.usage.by_provider["p1"]["failures"] == 1


def test_an_empty_answer_is_asked_for_once_more():
    said = ["", "hello"]

    def handler(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json={"choices": [{"message": {"content": said.pop(0)}}]})

    p1 = Provider(name="p1", base_url="https://a.test", api_key="k", models={"heavy": "m"})
    client = LLMClient([p1], transport=httpx.MockTransport(handler), sleep=lambda _s: None)
    assert client.complete("x") == "hello"
    assert (client.usage.requests, client.usage.failures) == (2, 1)
