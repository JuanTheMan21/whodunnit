"""Unit tests for backend/llm/client.py's env handling, TLS plumbing, and the
Provider secret. No network, no API key. These are what CI runs
(`pytest -m "not integration"`).
"""

from __future__ import annotations

import httpx
import pytest

from llm.client import (
    DEFAULT_DAILY_REQUEST_CAP,
    DEFAULT_MAX_BACKOFF_S,
    DEFAULT_MAX_RETRIES,
    DEFAULT_TIMEOUT_S,
    AllProvidersFailed,
    LLMClient,
    Provider,
)


def _ok_response(content: str = "ok"):
    return httpx.Response(
        200,
        json={
            "choices": [{"message": {"content": content}}],
            "usage": {"prompt_tokens": 1, "completion_tokens": 1},
        },
    )


def _capture_httpx_client_kwargs(monkeypatch: pytest.MonkeyPatch) -> dict:
    """Patches `httpx.Client` so a test can assert exactly what kwargs
    `LLMClient._post` passed it — not just what the `_verify` property computes."""
    captured: dict = {}

    class _FakeHTTPXClient:
        def __init__(self, **kwargs):
            captured.update(kwargs)

        def __enter__(self):
            return self

        def __exit__(self, *exc_info):
            return False

        def post(self, *args, **kwargs):
            return _ok_response()

    monkeypatch.setattr(httpx, "Client", _FakeHTTPXClient)
    return captured


class TestInsecureTLS:
    def test_unset_passes_verify_true_to_httpx_client(self, monkeypatch):
        monkeypatch.delenv("INSECURE_TLS", raising=False)
        captured = _capture_httpx_client_kwargs(monkeypatch)
        provider = Provider(
            name="p1", base_url="https://a.test", api_key="k", models={"heavy": "m"}
        )

        LLMClient(providers=[provider], sleep=lambda _s: None).complete("hello")

        assert captured["verify"] is True

    def test_set_to_1_passes_verify_false_to_httpx_client(self, monkeypatch):
        monkeypatch.setenv("INSECURE_TLS", "1")
        captured = _capture_httpx_client_kwargs(monkeypatch)
        provider = Provider(
            name="p1", base_url="https://a.test", api_key="k", models={"heavy": "m"}
        )

        LLMClient(providers=[provider], sleep=lambda _s: None).complete("hello")

        assert captured["verify"] is False

    def test_blank_value_means_verify_is_on(self, monkeypatch):
        monkeypatch.setenv("INSECURE_TLS", "")
        assert LLMClient(providers=[])._verify is True


class TestProviderSecrecy:
    def test_repr_hides_the_api_key(self):
        provider = Provider(
            name="p1", base_url="https://a.test", api_key="super-secret-key", models={"heavy": "m"}
        )
        assert "super-secret-key" not in repr(provider)


class TestBlankNumericEnvOverrides:
    def test_blank_values_fall_back_to_defaults(self, monkeypatch):
        monkeypatch.setenv("LLM_TIMEOUT_S", "")
        monkeypatch.setenv("LLM_MAX_RETRIES", "")
        monkeypatch.setenv("LLM_DAILY_REQUEST_CAP", "")
        monkeypatch.setenv("LLM_MAX_BACKOFF_S", "")

        client = LLMClient(providers=[])

        assert client.timeout_s == DEFAULT_TIMEOUT_S
        assert client.max_retries == DEFAULT_MAX_RETRIES
        assert client.daily_request_cap == DEFAULT_DAILY_REQUEST_CAP
        assert client.max_backoff_s == DEFAULT_MAX_BACKOFF_S


class TestRetryAfterEdgeCases:
    def test_above_max_backoff_fails_the_provider_immediately(self):
        sleeps: list[float] = []

        def handler(_request: httpx.Request) -> httpx.Response:
            return httpx.Response(429, headers={"Retry-After": "9999"})

        p1 = Provider(name="p1", base_url="https://a.test", api_key="k", models={"heavy": "m"})
        client = LLMClient(
            providers=[p1],
            transport=httpx.MockTransport(handler),
            sleep=sleeps.append,
            max_backoff_s=30,
        )

        with pytest.raises(AllProvidersFailed) as exc_info:
            client.complete("hello")

        assert sleeps == []
        assert exc_info.value.reasons["p1"] == "429: retry-after exceeds max backoff"
        assert client.usage.by_provider["p1"]["requests"] == 1

    def test_negative_value_falls_back_to_exponential(self):
        self._assert_falls_back_to_exponential("-5")

    def test_non_finite_value_falls_back_to_exponential(self):
        self._assert_falls_back_to_exponential("nan")

    def test_unparseable_value_falls_back_to_exponential(self):
        self._assert_falls_back_to_exponential("soon")

    @staticmethod
    def _assert_falls_back_to_exponential(retry_after: str):
        calls: list[httpx.Request] = []
        sleeps: list[float] = []

        def handler(request: httpx.Request) -> httpx.Response:
            calls.append(request)
            if len(calls) == 1:
                return httpx.Response(429, headers={"Retry-After": retry_after})
            return _ok_response("hi")

        p1 = Provider(name="p1", base_url="https://a.test", api_key="k", models={"heavy": "m"})
        client = LLMClient(
            providers=[p1], transport=httpx.MockTransport(handler), sleep=sleeps.append
        )

        result = client.complete("hello")

        assert result == "hi"
        assert sleeps == [1.0]
