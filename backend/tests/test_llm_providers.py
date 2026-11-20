"""Unit tests for backend/llm/client.py's provider chain construction.

No network, no API key. These are what CI runs (`pytest -m "not integration"`).
"""

from __future__ import annotations

from llm.client import build_providers

PROVIDER_ENV_VARS = (
    "OPENROUTER_API_KEY",
    "OPENROUTER_BASE_URL",
    "OPENROUTER_MODEL_HEAVY",
    "OPENROUTER_MODEL_LIGHT",
)
MODEL = "nvidia/nemotron-3-ultra-550b-a55b:free"


def _clear_provider_env(monkeypatch):
    for name in PROVIDER_ENV_VARS:
        monkeypatch.delenv(name, raising=False)


def test_no_provider_when_key_is_unset(monkeypatch):
    _clear_provider_env(monkeypatch)
    assert build_providers() == []


def test_openrouter_included_once_key_is_set(monkeypatch):
    _clear_provider_env(monkeypatch)
    monkeypatch.setenv("OPENROUTER_API_KEY", "a-key")
    assert [p.name for p in build_providers()] == ["openrouter"]


def test_tier_to_model_mapping_defaults(monkeypatch):
    _clear_provider_env(monkeypatch)
    monkeypatch.setenv("OPENROUTER_API_KEY", "a-key")
    (p,) = build_providers()
    assert p.models == {"heavy": MODEL, "light": MODEL}


def test_tier_models_overridable(monkeypatch):
    _clear_provider_env(monkeypatch)
    monkeypatch.setenv("OPENROUTER_API_KEY", "a-key")
    monkeypatch.setenv("OPENROUTER_MODEL_HEAVY", "x/heavy")
    monkeypatch.setenv("OPENROUTER_MODEL_LIGHT", "x/light")
    (p,) = build_providers()
    assert p.models == {"heavy": "x/heavy", "light": "x/light"}


def test_blank_override_envs_fall_back_to_defaults(monkeypatch):
    """A `KEY=` line with nothing after it must not beat the default."""
    _clear_provider_env(monkeypatch)
    monkeypatch.setenv("OPENROUTER_API_KEY", "a-key")
    monkeypatch.setenv("OPENROUTER_BASE_URL", "")
    monkeypatch.setenv("OPENROUTER_MODEL_HEAVY", "")
    monkeypatch.setenv("OPENROUTER_MODEL_LIGHT", "")

    (p,) = build_providers()

    assert p.base_url == "https://openrouter.ai/api/v1"
    assert p.models == {"heavy": MODEL, "light": MODEL}


def test_blank_api_key_is_treated_as_unset(monkeypatch):
    _clear_provider_env(monkeypatch)
    monkeypatch.setenv("OPENROUTER_API_KEY", "")
    assert build_providers() == []


def test_api_key_hidden_from_repr(monkeypatch):
    _clear_provider_env(monkeypatch)
    monkeypatch.setenv("OPENROUTER_API_KEY", "sekrit-value")
    (p,) = build_providers()
    assert "sekrit-value" not in repr(p)
