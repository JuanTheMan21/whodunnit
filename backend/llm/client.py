"""One OpenAI-compatible LLM client shared by every call site.

Provider chain: OpenRouter only (a one-element list, so the fall-through
code path stays). The provider is built from env and skipped if its key is unset. Callers never
name a model, only a tier ("heavy" or "light"); `get_client()` is the only way
in, so accounting spans a whole run.
"""

from __future__ import annotations

import math
import os
import time
from collections.abc import Callable
from dataclasses import dataclass, field

import httpx

DEFAULT_TIMEOUT_S = 120.0
DEFAULT_MAX_RETRIES = 3
DEFAULT_DAILY_REQUEST_CAP = 1000
DEFAULT_MAX_BACKOFF_S = 30.0


def _env(name: str, default: str | None = None) -> str | None:
    """os.getenv, but a blank value (`KEY=` with nothing after it in .env) is
    treated as unset too, so it can't silently override a default with ""."""
    value = os.getenv(name)
    return value if value else default


def _or_env(explicit: float | None, cast: type, name: str, default: float) -> float:
    """`explicit` if given, else `cast(env[name])`, else `default` (also when
    blank). Used for every numeric constructor override in `LLMClient`."""
    if explicit is not None:
        return explicit
    return cast(_env(name, str(default)))


class LLMError(Exception):
    """Base for every error this client raises to a caller."""


class BudgetExceeded(LLMError):
    """Raised before a request once the daily request cap is reached."""


class AllProvidersFailed(LLMError):
    """Every provider in the chain failed. `reasons` maps provider name to why."""

    def __init__(self, reasons: dict[str, str]) -> None:
        self.reasons = reasons
        super().__init__(f"all providers failed: {reasons}")


class _ProviderFailed(Exception):
    """Internal: one provider gave up. Caught by `complete` to try the next."""


class _Empty(_ProviderFailed):
    """It thought until its tokens ran out and said nothing. The same question usually works the second time."""


@dataclass(frozen=True)
class Provider:
    name: str
    base_url: str
    api_key: str = field(repr=False)
    models: dict[str, str]


def _provider_or_none(
    name: str,
    key_env: str,
    base_url_default: str,
    heavy_default: str | None,
    light_default: str | None,
) -> Provider | None:
    api_key = _env(key_env)
    if not api_key:
        return None
    prefix = name.upper()
    base_url = _env(f"{prefix}_BASE_URL", base_url_default)
    heavy = _env(f"{prefix}_MODEL_HEAVY", heavy_default)
    light = _env(f"{prefix}_MODEL_LIGHT", light_default)
    models = {k: v for k, v in (("heavy", heavy), ("light", light)) if v}
    if not models:
        return None
    return Provider(name=name, base_url=base_url, api_key=api_key, models=models)


def build_providers() -> list[Provider]:
    """The provider chain: OpenRouter, or empty if OPENROUTER_API_KEY is unset."""
    candidates = [
        _provider_or_none(
            "openrouter",
            "OPENROUTER_API_KEY",
            "https://openrouter.ai/api/v1",
            "nvidia/nemotron-3-ultra-550b-a55b:free",
            "nvidia/nemotron-3-ultra-550b-a55b:free",
        ),
    ]
    return [p for p in candidates if p is not None]


@dataclass
class Usage:
    """Per-client-instance accounting, broken down per provider so a harness
    report can split API failures from logic failures."""

    requests: int = 0
    prompt_tokens: int = 0
    completion_tokens: int = 0
    failures: int = 0
    responses_without_usage: int = 0
    by_provider: dict[str, dict[str, int]] = field(default_factory=dict)

    def _bucket(self, provider: str) -> dict[str, int]:
        return self.by_provider.setdefault(
            provider, {"requests": 0, "prompt_tokens": 0, "completion_tokens": 0, "failures": 0}
        )

    def record_attempt(self, provider: str) -> None:
        self.requests += 1
        self._bucket(provider)["requests"] += 1

    def record_success(
        self, provider: str, prompt_tokens: int, completion_tokens: int, had_usage: bool = True
    ) -> None:
        self.prompt_tokens += prompt_tokens
        self.completion_tokens += completion_tokens
        if not had_usage:
            self.responses_without_usage += 1
        bucket = self._bucket(provider)
        bucket["prompt_tokens"] += prompt_tokens
        bucket["completion_tokens"] += completion_tokens

    def record_failure(self, provider: str) -> None:
        self.failures += 1
        self._bucket(provider)["failures"] += 1


def _retry_delay(response: httpx.Response, attempt: int, max_backoff_s: float) -> float | None:
    """The 429 backoff for this attempt, or None if this provider should fail
    immediately instead of retrying (a Retry-After above `max_backoff_s`)."""
    retry_after = response.headers.get("Retry-After")
    if retry_after is not None:
        try:
            delay = float(retry_after)
        except ValueError:
            delay = None
        if delay is not None and math.isfinite(delay) and delay >= 0:
            if delay > max_backoff_s:
                return None
            # "retry in 1 s" from a busy free model is often wrong seven times running, so still wait longer each time
            return min(max(delay, float(2 ** (attempt - 1))), max_backoff_s)
    return float(2 ** (attempt - 1))


def _error_text(response: httpx.Response) -> str:
    """The provider's own reason, e.g. a 404 caused by an account privacy setting."""
    try:
        error = response.json()["error"]
        message = str(error["message"])[:200]
    except (ValueError, KeyError, TypeError):
        return ""
    meta = error.get("metadata")
    raw = meta.get("raw") if isinstance(meta, dict) else None
    return f": {message}" + (f" ({str(raw)[:200]})" if raw else "")


def _parse_success(body: object) -> tuple[str, int, int, bool]:
    """Extracts (content, prompt_tokens, completion_tokens, had_usage) from a
    2xx body. Raises `_ProviderFailed` for any shape a real completion can't have."""
    if not isinstance(body, dict):
        raise _ProviderFailed("malformed body: not an object")
    if body.get("error"):
        raise _ProviderFailed("malformed body: error field present")
    try:
        content = body["choices"][0]["message"]["content"]
    except (KeyError, IndexError, TypeError) as exc:
        raise _ProviderFailed(f"malformed body: {type(exc).__name__}") from exc
    if not content:
        raise _Empty("malformed body: empty content")
    if "usage" in body and body["usage"] is None:
        raise _ProviderFailed("malformed body: usage field is null")
    usage = body.get("usage") or {}
    had_usage = bool(usage)
    prompt_tokens = int(usage.get("prompt_tokens") or 0)
    completion_tokens = int(usage.get("completion_tokens") or 0)
    return content, prompt_tokens, completion_tokens, had_usage


class LLMClient:
    """`complete(prompt, tier)` is the only path to an LLM. Inject `transport`
    and `sleep` in tests so no unit test hits the network or a real clock."""

    def __init__(
        self,
        providers: list[Provider] | None = None,
        *,
        transport: httpx.BaseTransport | None = None,
        sleep: Callable[[float], None] = time.sleep,
        timeout_s: float | None = None,
        max_retries: int | None = None,
        daily_request_cap: int | None = None,
        max_backoff_s: float | None = None,
    ) -> None:
        self.providers = providers if providers is not None else build_providers()
        self._transport = transport
        self._sleep = sleep
        self.timeout_s = _or_env(timeout_s, float, "LLM_TIMEOUT_S", DEFAULT_TIMEOUT_S)
        self.max_retries = _or_env(max_retries, int, "LLM_MAX_RETRIES", DEFAULT_MAX_RETRIES)
        self.daily_request_cap = _or_env(
            daily_request_cap, int, "LLM_DAILY_REQUEST_CAP", DEFAULT_DAILY_REQUEST_CAP
        )
        self.max_backoff_s = _or_env(
            max_backoff_s, float, "LLM_MAX_BACKOFF_S", DEFAULT_MAX_BACKOFF_S
        )
        self.usage = Usage()

    @property
    def _verify(self) -> bool:
        return _env("INSECURE_TLS", "0") != "1"

    def complete(self, prompt: str | list[dict[str, str]], tier: str = "heavy") -> str:
        reasons: dict[str, str] = {}
        for provider in self.providers:
            if tier not in provider.models:
                continue
            try:
                return self._complete_with_provider(provider, tier, prompt)
            except _ProviderFailed as exc:
                reasons[provider.name] = str(exc)
        raise AllProvidersFailed(reasons)

    def _complete_with_provider(
        self, provider: Provider, tier: str, prompt: str | list[dict[str, str]]
    ) -> str:
        messages = prompt if isinstance(prompt, list) else [{"role": "user", "content": prompt}]
        attempt, asked_again = 0, False
        while True:
            if self.usage.requests >= self.daily_request_cap:
                raise BudgetExceeded(f"daily request cap of {self.daily_request_cap} reached")
            self.usage.record_attempt(provider.name)
            try:
                response = self._post(provider, tier, messages)
            except httpx.TransportError as exc:
                self.usage.record_failure(provider.name)
                raise _ProviderFailed(type(exc).__name__) from exc

            if response.status_code == 429:
                attempt += 1
                if attempt > self.max_retries:
                    self.usage.record_failure(provider.name)
                    raise _ProviderFailed(f"429: retries exhausted{_error_text(response)}")
                delay = _retry_delay(response, attempt, self.max_backoff_s)
                if delay is None:
                    self.usage.record_failure(provider.name)
                    raise _ProviderFailed("429: retry-after exceeds max backoff")
                self._sleep(delay)
                continue

            if response.status_code >= 400:
                self.usage.record_failure(provider.name)
                raise _ProviderFailed(f"http {response.status_code}{_error_text(response)}")

            try:
                body = response.json()
            except ValueError as exc:
                self.usage.record_failure(provider.name)
                raise _ProviderFailed(f"malformed body: {type(exc).__name__}") from exc

            try:
                content, prompt_tokens, completion_tokens, had_usage = _parse_success(body)
            except _ProviderFailed as exc:
                self.usage.record_failure(provider.name)
                if isinstance(exc, _Empty) and not asked_again:
                    asked_again = True
                    continue
                raise

            self.usage.record_success(provider.name, prompt_tokens, completion_tokens, had_usage)
            return content

    def _post(
        self, provider: Provider, tier: str, messages: list[dict[str, str]]
    ) -> httpx.Response:
        client_kwargs: dict = {"timeout": self.timeout_s, "verify": self._verify}
        if self._transport is not None:
            client_kwargs["transport"] = self._transport
        with httpx.Client(**client_kwargs) as http:
            return http.post(
                f"{provider.base_url}/chat/completions",
                headers={"Authorization": f"Bearer {provider.api_key}"},
                json={"model": provider.models[tier], "messages": messages},
            )


_client: LLMClient | None = None


def get_client() -> LLMClient:
    """Process-wide singleton, so accounting spans a whole run."""
    global _client
    if _client is None:
        _client = LLMClient()
    return _client
