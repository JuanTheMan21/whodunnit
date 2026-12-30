"""The ear: does every line hold together as English, the first time it is heard?

  cd backend && python -m casegen.grammar CASE.words [...] --model particle-ai/particle-1:free

A writer who is short of words drops the small ones, and "hiding the slack net took his life" passes every rule about
facts. The proofreader was asked to report bad lines and did not. This reader has to give a verdict on every line.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from casegen.judge import load
from casegen.plan import Plan
from casegen.write_case import patient_client, read_json, use_model
from llm.client import LLMClient, LLMError

LINES = ("secret", "proof", "hello", "where", "last", "saw", "miss", "caught")
ALONE = ("tagline", "place", "habit", "confession")

TASK = """You are the last reader of a daily mystery game. Each line below is read once, by a fifteen-year-old.
Decide for every line whether it is sound English.

BAD, only for one of these:
- a small word is missing ("sold it at fair", "took it from heir", "left crew drowning")
- two sentences run together with no mark at all between them ("the last time was 8:17 friendly she laughed")
- it cannot be worked out who did what to whom, or what a word belongs to ("hiding the net took his life")

GOOD: everything else. People speak in short pieces ("Friendly. Two minutes."), leave out "I" or "the" at the start of
an answer ("Last time was 9:17.", "Same three notes."), join two sentences with only a comma ("Sit down, you look tired"), joke, exaggerate and have odd habits. None of that is bad.

{lines}

Reply with one JSON object only, with every line's name in it. The value is "ok", or for a bad line one short sentence
that quotes the words at fault and says what is missing:
{{"b.last": "ok", "b.secret": "\\"at fair\\" needs \\"the\\""}}"""


def shown(p: Plan, words: dict[str, str]) -> dict[str, str]:
    """Every line as the player meets it."""
    out = {k: words[k] for k in ALONE if k in words}
    for i in p.cast:
        for t in LINES:
            if (key := f"{i}.{t}") in words:
                text = words[key]
                if t == "secret":  # the board puts "He" or "She" in front
                    text = f"{p.they[i].capitalize()} {text[:1].lower()}{text[1:]}"
                out[key] = text
    return out


def garbled(client: LLMClient, p: Plan, words: dict[str, str]) -> dict[str, str]:
    """Line -> what is wrong with it. A verdict that leaves out half the lines is no verdict. Raises LLMError."""
    lines = shown(p, words)
    ask = TASK.format(lines="\n".join(f"{k}: {v}" for k, v in lines.items()))
    why = ""
    for _ in range(2):
        try:
            got = read_json(client.complete(ask))
        except ValueError as exc:
            why = str(exc)
            continue
        said = {k: str(v).strip() for k, v in got.items() if k in lines}
        if len(said) >= 0.9 * len(lines):
            return {k: f"garbled: {v}" for k, v in said.items() if v.lower().strip(". ") != "ok"}
        why = f"only {len(said)} of {len(lines)} lines were read"
    raise LLMError(f"unreadable verdict: {why}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("cases", type=Path, nargs="+")
    parser.add_argument("--model", required=True)
    args = parser.parse_args()
    use_model(args.model)
    for path in args.cases:
        p, words = load(path)
        try:
            found = garbled(patient_client(), p, words)
        except LLMError as exc:
            found = {"api_error": str(exc)[:160]}
        print(json.dumps({"case": path.stem, "found": found}, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()
