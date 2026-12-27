"""Mistakes for the proofreader to find: the real ones a person once had to mend, and new ones of the same four kinds."""

from __future__ import annotations

import json

from casegen.plan import Plan
from casegen.write_case import TOON

# case -> [kind, lines that count as finding it, the words as they were]. Kept out of the public repo: they hold answers
KEPT = TOON.parents[1] / "casegen_out" / "exam" / "real.json"


def planted(
    name: str, p: Plan, words: dict[str, str]
) -> list[tuple[str, tuple[str, ...], dict[str, str]]]:
    """Every mistake to try on this case: its real ones if it had any, and one made up of each of two kinds."""
    real = json.loads(KEPT.read_text(encoding="utf-8")) if KEPT.exists() else {}
    out = [(kind, tuple(lines), was) for kind, lines, was in real.get(name, [])]
    first, second = p.cast[0], p.cast[-1]
    said = words[f"{second}.last"].split(".")[0]
    story = "She stamped on my best umbrella and threw it out of the window."
    clock_at = words[f"{first}.last"].split(".")[0]
    out.append(
        ("TWIN", (f"{first}.last", f"{second}.last"), {
            f"{first}.last": f"{clock_at}. We argued. {story}",
            f"{second}.last": f"{said}. We had words. {story.replace('stamped on', 'jumped on')}",
        })
    )  # fmt: skip
    honest = [i for i in p.cast if p.lies[i] != "where" and f"{i}.doing" in words]
    if honest:
        i = honest[0]
        out.append(("CLASH", (f"{i}.where", f"{i}.doing"), {f"{i}.doing": "peeling a large bowl of potatoes"}))  # fmt: skip
    return out
