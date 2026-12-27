"""One blank of the form, and the rules code can check about what was written in it."""

from __future__ import annotations

import re
from dataclasses import dataclass


@dataclass(frozen=True)
class Blank:
    ask: str
    most: int  # words
    must: tuple[str, ...] = ()
    ban: tuple[str, ...] = ()


def tidy(text: object) -> str:
    """One line, plain dashes and quotes, so the voices and the screen read it the same way."""
    s = " ".join(str(text).split())
    for a, b in {
        " \u2014 ": ", ",
        "\u2014": ", ",
        "\u2013": "-",
        "\u2019": "'",
        "\u201c": '"',
        "\u201d": '"',
    }.items():
        s = s.replace(a, b)
    return " ".join(re.sub(r"([.!?]) ?,", r"\1", s).split())


NARRATED = ("tagline", "place", "habit")
SPOKEN = (".hello", ".where", ".last", ".saw", ".caught", ".miss", "confession")


EARLY = ("job", "act", "hello", "where", "last", "saw", "miss")


def _told_early(i: str, words: dict[str, str], form_: dict, out: dict) -> dict[str, str]:
    """The word on the victim's list must be explained by the evidence, and by nothing a player hears before it."""
    word = words[f"{i}.word"].lower()
    stem = word[: max(4, len(word) - 2)]
    has = lambda key: stem in str(words.get(key, "")).lower()  # noqa: E731
    bad = {
        f"{i}.{k}": f'uses "{word}", which would give the secret away before anybody has found it'
        for k in EARLY
        if f"{i}.{k}" in form_ and has(f"{i}.{k}")
    }
    for k in ("secret", "proof"):
        if f"{i}.{k}" in form_ and not has(f"{i}.{k}"):
            bad[f"{i}.{k}"] = f'must contain the word "{word}"'
    return {k: v for k, v in bad.items() if k not in out}


def faults(form_: dict[str, Blank], words: dict[str, str]) -> dict[str, str]:
    """Blank -> what is wrong with it. Everything here can be mended one blank at a time."""
    out: dict[str, str] = {}
    for key, b in form_.items():
        text = words.get(key)
        if not isinstance(text, str) or not text.strip():
            out[key] = "is empty"
            continue
        low = f" {re.sub(r'[^a-z0-9: ]', ' ', text.lower())} "
        if (count := len(text.split())) > b.most:
            out[key] = f"is {count} words; the most is {b.most}"
        elif missing := [m for m in b.must if m.lower() not in text.lower()]:
            out[key] = f'must contain "{missing[0]}"'
        elif banned := [x for x in b.ban if re.search(rf"\b{re.escape(x.lower())}", low)]:
            out[key] = f'must not mention "{banned[0]}"'
        elif key.endswith(".word") and not re.fullmatch(r"[A-Z]{3,12}", text):
            out[key] = "must be one plain word in capitals"
        elif key in NARRATED or key.endswith(".act"):
            if re.search(r"\b(I|me|my|we|us)\b", text):
                out[key] = "is the narrator speaking, so it must not say I, me, my, we or us"
        elif key.endswith(SPOKEN) and re.search(
            r"(^|\s)['\"][A-Z]|[,.?!]['\"](\s|$)|,? (she|he) said,", text
        ):
            out[key] = "must be only the words spoken aloud, with no quote marks and no description"
        elif re.search(r"\b(the|a|an|and|or|of|to|for|from|with|their)[.!?\"']*$", text):
            out[key] = "stops in the middle of a sentence"
        elif re.search(r"[{}\[\]<>_*]", text):
            out[key] = "must be plain words, without symbols"
    for key in form_:
        if key.endswith(".word") and key not in out:
            out |= _told_early(key.split(".")[0], words, form_, out)
    said = [words.get(k, "") for k in form_ if k.endswith(".word")]
    for key in form_:
        if key.endswith(".word") and key not in out and said.count(words[key]) > 1:
            out[key] = "is the same as somebody else's word"
    return out
