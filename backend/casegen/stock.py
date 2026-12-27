"""What the finished cases already hold, so tonight's is a change from them."""

from __future__ import annotations

import json
import random
from pathlib import Path

from casegen.patterns import PATTERNS


def stocked(stock: Path) -> list[dict]:
    """The log lines of every case that shipped, oldest first."""
    log = stock / "log.jsonl"
    lines = log.read_text(encoding="utf-8").splitlines() if log.exists() else []
    return [d for d in map(json.loads, lines) if d["outcome"] == "stocked"]


def tried(stock: Path) -> set[int]:
    log = stock / "log.jsonl"
    lines = log.read_text(encoding="utf-8").splitlines() if log.exists() else []
    # a case that failed only because a model was unavailable gets another go on a later night
    return {d["seed"] for d in map(json.loads, lines) if d["outcome"] != "api"}


def lately(kept: list[dict]) -> set[str]:
    """What the last few cases used: no world or victim twice in five nights, no way of solving it or real weapon twice
    in three, no face or kind of motive two nights running."""
    return (
        {x for d in kept[-5:] for x in (d["world"], d["victim"])}
        | {x for d in kept[-3:] for x in (d["pattern"], d["weapon"])}
        | {x for d in kept[-1:] for x in (*d["cast"], *d["motives"])}
    )


def rarest(kept: list[dict], seed: int) -> str:
    """The way of solving a case that the stock has least of, leaving out the last three nights' ways."""
    free = [w for w in PATTERNS if w not in {d["pattern"] for d in kept[-3:]}]
    count = {w: sum(d["pattern"] == w for d in kept) for w in free}
    return random.Random(seed).choice([w for w in free if count[w] == min(count.values())])
