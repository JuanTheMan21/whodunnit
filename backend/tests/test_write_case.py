"""The writer loop: repairs, bad replies, and keeping API and logic failures apart. No network."""

from __future__ import annotations

from pathlib import Path

import httpx
import pytest
from casegen.write_case import TOON, Result, check, read_json, summary, write_one

from llm.client import AllProvidersFailed, LLMClient, Provider, Usage


class FakeClient:
    def __init__(self, replies: list[str | Exception]) -> None:
        self.replies, self.asked, self.usage = replies, [], Usage()

    def complete(self, talk: list[dict[str, str]]) -> str:
        self.asked.append(talk)
        reply = self.replies.pop(0)
        if isinstance(reply, Exception):
            raise reply
        return reply


def test_reads_json_out_of_chatter() -> None:
    assert read_json('Here you go:\n```json\n{"a": {"b": 1}}\n```') == {"a": {"b": 1}}


def test_problems_are_sent_back_until_the_gate_is_empty(tmp_path: Path) -> None:
    client, found = FakeClient(['{"n": 1}', "sorry", '{"n": 3}']), [["bob has no alibi"], []]
    result = write_one(client, "a ferry", tmp_path / "c.json", 3, lambda _: found.pop(0))
    assert (result.outcome, result.rounds) == ("pass", [1, 1, 0])
    assert "bob has no alibi" in client.asked[1][-1]["content"]
    assert "not one JSON object" in client.asked[2][-1]["content"]


def test_an_api_failure_is_not_a_logic_failure(tmp_path: Path) -> None:
    client = FakeClient([AllProvidersFailed({"openrouter": "429"})])
    api = write_one(client, "a ferry", tmp_path / "c.json", 3, lambda _: [])
    totals = summary([api, Result("x"), Result("y", "pass", [0])])
    assert (api.outcome, totals["api_failures"], totals["logic_failures"]) == ("api", 1, 1)
    assert totals["passed_first_try"] == 1


def test_the_providers_own_reason_reaches_the_report() -> None:
    body = {"error": {"message": "No endpoints found matching your data policy", "code": 404}}
    client = LLMClient(
        [Provider("openrouter", "https://x.test", "k", {"heavy": "m"})],
        transport=httpx.MockTransport(lambda _: httpx.Response(404, json=body)),
    )
    with pytest.raises(AllProvidersFailed, match="http 404: No endpoints found"):
        client.complete("hi")


def test_the_prompt_offers_what_the_game_can_build(tmp_path: Path) -> None:
    client = FakeClient(['{"n": 1}'])
    write_one(client, "a ferry", tmp_path / "c.json", 0, lambda _: [])
    asked = client.asked[0][0]["content"]
    assert "candlestick" in asked and "shelves" in asked and "victim.look is one of santa" in asked


def test_the_real_gate_passes_the_example_and_catches_a_break(tmp_path: Path) -> None:
    good = TOON / "case" / "fog-warning.json"
    assert check(good) == []
    broken = tmp_path / "broken.json"
    text = good.read_text(encoding="utf-8").replace('"killer": "feba"', '"killer": "bob"')
    broken.write_text(text, encoding="utf-8")
    assert check(broken)
