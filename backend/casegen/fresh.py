"""Keeps one case from sounding like the last: no spoken line may share five words in a row with a case already stocked."""

from __future__ import annotations

import json
import re
from pathlib import Path

from casegen.blanks import SPOKEN, Blank

RUN = 5


def runs(text: str) -> set[tuple[str, ...]]:
    w = re.sub(r"[^a-z' ]", " ", text.lower()).split()
    return {tuple(w[i : i + RUN]) for i in range(len(w) - RUN + 1)}


def heard(stock: Path, last: int = 40) -> frozenset[tuple[str, ...]]:
    """Every run of five words somebody has said in the newest cases in stock."""
    out: set[tuple[str, ...]] = set()
    files = sorted(stock.glob("*-[0-9]*.words"), key=lambda f: f.stat().st_mtime)[-last:]
    for f in files:
        words = json.loads(f.read_text(encoding="utf-8"))["words"]
        out.update(*(runs(t) for k, t in words.items() if k.endswith(SPOKEN)))
    return frozenset(out)


def repeats(form_: dict[str, Blank], words: dict[str, str], old: frozenset) -> dict[str, str]:
    """Blank -> the phrase it shares with an older case, or with somebody else in this one."""
    out: dict[str, str] = {}
    here: dict[tuple[str, ...], str] = {}
    for key, b in form_.items():
        if not key.endswith(SPOKEN) or not isinstance(words.get(key), str):
            continue
        forced = runs(" ".join(b.must))
        for run in sorted(runs(words[key]) - forced):
            if run in old or here.get(run, key) != key:
                out[key] = (
                    f'repeats "{" ".join(run)}", which somebody has already said; put it another way'
                )
                break
            here[run] = key
    return out
