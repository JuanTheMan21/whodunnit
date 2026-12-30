"""Bring finished cases up to date after a rule or a wording in the toolkit changes, without writing them again.

  cd backend && python -m casegen.retouch FROM/*.words --stock STOCK [--redo proof:WATCH "why it must change"]

Each case is built again. Only lines that break a rule today, that repeat a case already in the stock, or that --redo
names, go back to the writer. Then both judges and the editor read all of it, as on any other night.
"""

from __future__ import annotations

import argparse
import json
import random
from pathlib import Path

from casegen.blanks import Blank, faults
from casegen.dress import dress
from casegen.facts import proof_at
from casegen.fill import ask_for, fill, load_parts, store
from casegen.fresh import heard, repeats
from casegen.judge import load
from casegen.nightly import STOCK, mend, stocked
from casegen.plan import Plan
from casegen.readers import JUDGES
from casegen.writers import Writers
from llm.client import LLMError


def stale(
    p: Plan, words: dict[str, str], blanks: dict[str, Blank], stock: Path, redo: dict[str, str]
) -> dict[str, str]:
    """Blank -> why it has to be written again. A redo is "hello" for that line of everybody, or "proof:WATCH"."""
    out = {}
    for what, why in redo.items():
        key, _, at = what.partition(":")
        out |= {f"{i}.{key}": why for i in p.cast if not at or proof_at(p, i) == at}
        out[key] = why  # "place", say, belongs to nobody
    out = {k: v for k, v in out.items() if k in blanks}
    return out | repeats(blanks, words, heard(stock)) | faults(blanks, words)


def one(path: Path, stock: Path, parts: dict, redo: dict[str, str]) -> dict:
    p, words = load(path)
    if (
        not p.signs
    ):  # planned before dress.py: the same crime, in clothes and with clues a player can tell apart
        p.called = {i: f"L{n[1:]}" if n[0] == "I" else n for i, n in p.called.items()}
        if not dress(random.Random(f"dress{p.seed}"), p, parts, 400):
            return {
                "seed": p.seed,
                "outcome": "logic",
                "problems": ["this crime cannot be shown well"],
            }
    work = stock / "work"
    work.mkdir(parents=True, exist_ok=True)
    out = work / path.with_suffix(".json").name
    blanks, talk = ask_for(p, parts["people"])
    words = {k: v for k, v in words.items() if k in blanks}  # an older form asked for more
    done = {
        "seed": p.seed, "world": p.world, "pattern": p.pattern, "shape": p.shape, "motives": list(p.motives.values()),
        "cast": p.cast, "weapon": p.weapons[0], "victim": p.victim_look, "retouched": True, "outcome": "logic",
    }  # fmt: skip
    try:
        bad = stale(p, words, blanks, stock, redo)
        done["rewritten"] = sorted(bad)
        if bad:
            fill(Writers(), blanks, talk, words, 5, bad, heard(stock))
        left = [f"{k} {v}" for k, v in faults(blanks, words).items()]
        done["problems"] = left or store(p, words, parts, out)
        if not done["problems"]:
            done["outcome"] = "stocked" if mend(p, words, parts, out, done, JUDGES) else "judged"
    except LLMError as exc:
        done |= {"outcome": "api", "why": str(exc)[:200]}
    if done["outcome"] == "stocked":
        case = json.loads(out.read_text(encoding="utf-8"))
        done |= {"case": case["id"], "title": case["title"]}
        done["secrets"] = [words[f"{i}.secret"] for i in p.cast]
        for end in (".json", ".words"):
            (stock / f"{case['id']}{end}").write_bytes(out.with_suffix(end).read_bytes())
    return done


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("words", type=Path, nargs="+")
    parser.add_argument("--stock", type=Path, required=True)
    parser.add_argument("--redo", nargs=2, action="append", default=[], metavar=("LINE", "WHY"))
    args = parser.parse_args()
    if args.stock.resolve() == STOCK.resolve():
        parser.error("no robot has played a retouched case, so it may not go into the real stock")
    args.stock.mkdir(parents=True, exist_ok=True)
    parts, have = load_parts(), {d["seed"] for d in stocked(args.stock)}
    for path in args.words:
        if load(path)[0].seed in have:
            continue
        done = one(path, args.stock, parts, dict(args.redo))
        with (args.stock / "log.jsonl").open("a", encoding="utf-8") as f:
            f.write(json.dumps(done, ensure_ascii=False) + "\n")
        print(json.dumps(done, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()
