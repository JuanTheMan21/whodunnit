"""Unit tests for backend/llm/client.py's `complete()` — mocked transport,
injected sleep. No network, no API key. These are what CI runs
(`pytest -m "not integration"`).
"""

from __future__ import annotations

import httpx
import pytest

from llm.client import AllProvidersFailed, LLMClient, Provider, _retry_delay


def _ok_response(content: str = "ok", prompt_tokens: int = 1, completion_tokens: int = 1):
    return httpx.Response(
        200,
        json={
            "choices": [{"message": {"content": content}}],
            "usage": {"prompt_tokens": prompt_tokens, "completion_tokens": completion_tokens},
        },
    )


class TestComplete:
    def test_429_backoff_then_success(self):
        calls: list[httpx.Request] = []

        def handler(request: httpx.Request) -> httpx.Response:
            calls.append(request)
            if len(calls) == 1:
                return httpx.Response(429, headers={"Retry-After": "2"})
            return _ok_response("hi", prompt_tokens=3, completion_tokens=4)

        sleeps: list[float] = []
        provider = Provider(
            name="p1", base_url="https://x.test", api_key="k", models={"heavy": "m"}
        )
        client = LLMClient(
            providers=[provider], transport=httpx.MockTransport(handler), sleep=sleeps.append
        )

        result = client.complete("hello", tier="heavy")

        assert result == "hi"
        assert len(calls) == 2
        assert sleeps == [2.0]
        assert client.usage.requests == 2
        assert client.usage.prompt_tokens == 3
        assert client.usage.completion_tokens == 4
        assert client.usage.by_provider["p1"]["requests"] == 2

    def test_429_exhausted_raises_all_providers_failed(self):
        sleeps: list[float] = []

        def handler(request: httpx.Request) -> httpx.Response:
            return httpx.Response(429)

        failing = Provider(
            name="failing", base_url="https://fail.test", api_key="k", models={"heavy": "m"}
        )
        client = LLMClient(
            providers=[failing],
            transport=httpx.MockTransport(handler),
            sleep=sleeps.append,
            max_retries=2,
        )

        with pytest.raises(AllProvidersFailed) as exc_info:
            client.complete("hello")

        assert exc_info.value.reasons["failing"]
        # Exponential backoff: 2**0, 2**1 for the two retries before giving up.
        assert sleeps == [1.0, 2.0]
        assert client.usage.by_provider["failing"]["requests"] == 3  # max_retries + 1
        assert client.usage.by_provider["failing"]["failures"] == 1

    def test_401_fails_without_retrying(self):
        def handler(request: httpx.Request) -> httpx.Response:
            return httpx.Response(401)

        denied = Provider(
            name="denied", base_url="https://denied.test", api_key="k", models={"heavy": "m"}
        )
        client = LLMClient(
            providers=[denied],
            transport=httpx.MockTransport(handler),
            sleep=lambda _s: None,
        )

        with pytest.raises(AllProvidersFailed) as exc_info:
            client.complete("hello")

        assert exc_info.value.reasons["denied"]
        assert client.usage.by_provider["denied"]["requests"] == 1
        assert client.usage.by_provider["denied"]["failures"] == 1

    def test_all_providers_failed_carries_a_reason_per_provider(self):
        def handler(_request: httpx.Request) -> httpx.Response:
            return httpx.Response(500)

        p1 = Provider(name="p1", base_url="https://a.test", api_key="k", models={"heavy": "m"})
        p2 = Provider(name="p2", base_url="https://b.test", api_key="k", models={"heavy": "m"})
        client = LLMClient(
            providers=[p1, p2], transport=httpx.MockTransport(handler), sleep=lambda _s: None
        )

        with pytest.raises(AllProvidersFailed) as exc_info:
            client.complete("hello")

        assert set(exc_info.value.reasons) == {"p1", "p2"}

    def test_timeout_falls_through_without_retrying(self):
        def handler(_request: httpx.Request) -> httpx.Response:
            raise httpx.TimeoutException("too slow")

        p1 = Provider(name="p1", base_url="https://a.test", api_key="k", models={"heavy": "m"})
        client = LLMClient(
            providers=[p1], transport=httpx.MockTransport(handler), sleep=lambda _s: None
        )

        with pytest.raises(AllProvidersFailed) as exc_info:
            client.complete("hello")

        assert exc_info.value.reasons["p1"] == "TimeoutException"
        assert client.usage.by_provider["p1"]["requests"] == 1

    def test_connect_error_falls_through_without_retrying(self):
        """Also proves no URL leaks into the failure reason (just the type name)."""

        def handler(_request: httpx.Request) -> httpx.Response:
            raise httpx.ConnectError("connection refused")

        p1 = Provider(name="p1", base_url="https://a.test", api_key="k", models={"heavy": "m"})
        client = LLMClient(
            providers=[p1], transport=httpx.MockTransport(handler), sleep=lambda _s: None
        )

        with pytest.raises(AllProvidersFailed) as exc_info:
            client.complete("hello")

        assert exc_info.value.reasons["p1"] == "ConnectError"

    def test_provider_without_the_requested_tier_is_skipped(self):
        def handler(_request: httpx.Request) -> httpx.Response:
            return _ok_response("light-reply")

        heavy_only = Provider(
            name="heavy-only", base_url="https://a.test", api_key="k", models={"heavy": "m"}
        )
        client = LLMClient(
            providers=[heavy_only], transport=httpx.MockTransport(handler), sleep=lambda _s: None
        )

        with pytest.raises(AllProvidersFailed) as exc_info:
            client.complete("hello", tier="light")

        assert exc_info.value.reasons == {}

    def test_token_accounting_sums_across_calls(self):
        def handler(_request: httpx.Request) -> httpx.Response:
            return _ok_response(prompt_tokens=10, completion_tokens=5)

        p1 = Provider(name="p1", base_url="https://a.test", api_key="k", models={"heavy": "m"})
        client = LLMClient(
            providers=[p1], transport=httpx.MockTransport(handler), sleep=lambda _s: None
        )

        client.complete("one")
        client.complete("two")

        assert client.usage.requests == 2
        assert client.usage.prompt_tokens == 20
        assert client.usage.completion_tokens == 10

    def test_missing_usage_counts_as_a_response_without_usage(self):
        def handler(_request: httpx.Request) -> httpx.Response:
            return httpx.Response(200, json={"choices": [{"message": {"content": "hi"}}]})

        p1 = Provider(name="p1", base_url="https://a.test", api_key="k", models={"heavy": "m"})
        client = LLMClient(
            providers=[p1], transport=httpx.MockTransport(handler), sleep=lambda _s: None
        )

        result = client.complete("hello")

        assert result == "hi"
        assert client.usage.responses_without_usage == 1
        assert client.usage.prompt_tokens == 0


def test_waits_grow_even_when_the_service_keeps_saying_one_second():
    busy = httpx.Response(429, headers={"Retry-After": "1"})
    assert [_retry_delay(busy, n, 60.0) for n in range(1, 9)] == [1, 2, 4, 8, 16, 32, 60, 60]
    assert _retry_delay(httpx.Response(429, headers={"Retry-After": "30"}), 1, 60.0) == 30
