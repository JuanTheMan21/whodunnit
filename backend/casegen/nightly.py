"""One command for the night: plan, write, judge, repair, play, stock. Nobody has to watch it.

  cd backend && python -m casegen.nightly --until 30 --tries 12          (needs the game served on port 8091)

A case reaches the stock only if every gate says yes: the form's rules, the fairness checker, the AI readers and a robot
that plays it from the film to the arrest. If one says no, the next case is tried. variety.py picks which crime to write.
"""

from __future__ import annotations

import argparse
import json
import time
from datetime import UTC, datetime
from pathlib import Path

from casegen.blanks import faults
from casegen.editor import edit
from casegen.fill import ask_for, fill, load_parts, store, write
from casegen.fresh import heard
from casegen.grammar import garbled
from casegen.judge import judge, load
from casegen.plan import Plan
from casegen.proof import proofread
from casegen.robot import play
from casegen.stock import stocked, tried
from casegen.taste import add, only_taste
from casegen.variety import alike, freshest, ingredients, remembered
from casegen.write_case import TOON, patient_client, use_model
from casegen.writers import Writers
from llm.client import LLMError

ROOT = TOON.parents[1]
STOCK = ROOT / "casegen_out" / "stock"
GOES = 4  # at one case, when the models keep being busy
JUDGES = ("particle-ai/particle-1:free", "nvidia/nemotron-3.5-super-vl:free")  # never the writer
EDITOR = "nvidia/nemotron-3.5-super-vl:free"
PROOFREADER = "particle-ai/particle-1:free"
EARS = ("nvidia/nemotron-3.5-super-vl:free", "particle-ai/particle-1:free")
REPAIRS = 3


def heard_aloud(p: Plan, words: dict[str, str]) -> dict[str, str]:
    """The first free model that can answer says which lines are not sound English."""
    for model in EARS[:-1]:
        use_model(model)
        try:
            return garbled(patient_client(), p, words)
        except LLMError:
            continue
    use_model(EARS[-1])
    return garbled(patient_client(), p, words)


def judged(p: Plan, words: dict[str, str], out: Path, judges: tuple[str, ...]) -> dict[str, str]:
    """Two judges read it for holes, the editor for story, and the proofreader compares its lines with each other. One
    objection is enough to send a line back to the writer."""
    found: dict[str, str] = {}
    for model in judges:
        use_model(model)
        add(found, judge(patient_client(), p, words))
    use_model(EDITOR)
    said = edit(patient_client(), json.loads(out.read_text(encoding="utf-8")), p.theme)
    add(found, {k: why for k, why in said.items() if k in words})
    use_model(PROOFREADER)
    add(found, proofread(patient_client(), p, words))
    add(found, heard_aloud(p, words))
    return found


def mend(
    p: Plan, words: dict[str, str], parts: dict, out: Path, report: dict, judges: tuple
) -> bool:
    """Judge, rewrite what they object to, judge again. True when both judges pass the same final text."""
    blanks, talk = ask_for(p, parts["people"])
    report["objections"], before = [], []
    for turn in range(REPAIRS + 1):
        found = judged(p, words, out, judges)
        report["objections"].append(found)
        if not found:
            return True
        if turn == REPAIRS:
            report["let_go"] = only_taste(found, words, before)
            if report["let_go"]:
                return True
            break
        before.append((found, dict(words)))
        fill(Writers(), blanks, talk, words, 2, found)
        if faults(blanks, words) or store(p, words, parts, out):
            report["why"] = "a repair broke a rule"
            return False
    report["why"] = "the judges were never satisfied"
    return False


def half_done(out: Path, parts: dict) -> Plan | None:
    """The plan of a case already written here, if it still passes today's rules."""
    if not out.with_suffix(".words").exists():
        return None
    p, words = load(out.with_suffix(".words"))
    return (
        None if faults(ask_for(p, parts["people"])[0], words) or store(p, words, parts, out) else p
    )


def one(seed: int, parts: dict, stock: Path, judges: tuple[str, ...], robot: bool = True) -> dict:
    start = time.monotonic()
    kept = stocked(stock)
    old = remembered(stock, kept)
    p = freshest(seed, parts, kept, old)
    work = stock / "work"
    work.mkdir(parents=True, exist_ok=True)
    out = work / f"case_{seed}.json"
    half = half_done(out, parts)  # a model was busy last time: carry on where it stopped
    if half:
        p, report = half, {"outcome": "pass"}
    else:
        used = tuple(s for d in kept[-12:] for s in d["secrets"])
        report = write(
            Writers(),
            p,
            parts,
            out,
            used=used,
            titles=tuple(d["title"] for d in kept if "title" in d),
            old=heard(stock),
        )
    done = {
        "seed": seed, "world": p.world, "pattern": p.pattern, "shape": p.shape, "motives": list(p.motives.values()),
        "cast": p.cast, "weapon": p.weapons[0], "victim": p.victim_look, "resumed": bool(half), "alike": alike(ingredients(p), old),
    }  # fmt: skip
    done["writer"] = {k: report[k] for k in ("outcome", "rounds", "problems") if k in report}
    done["outcome"] = {"api": "api", "logic": "logic"}.get(report["outcome"], "")
    if not done["outcome"]:
        words = json.loads(out.with_suffix(".words").read_text(encoding="utf-8"))["words"]
        done["secrets"] = [words[f"{i}.secret"] for i in p.cast]
        try:
            if not mend(p, words, parts, out, done, judges):
                done["outcome"] = "judged"
        except LLMError as exc:
            done |= {"outcome": "api", "why": str(exc)[:200]}
    if not done["outcome"]:
        done["secrets"] = [words[f"{i}.secret"] for i in p.cast]
        wrong = play(out, work / f"shots_{seed}") if robot else []
        done["outcome"] = "played" if wrong else "stocked"
        if wrong:
            done["why"] = wrong[0]
        else:
            case = json.loads(out.read_text(encoding="utf-8"))
            name, done["title"] = case["id"], case["title"]
            for end in (".json", ".words"):
                (stock / f"{name}{end}").write_bytes(out.with_suffix(end).read_bytes())
            done["case"] = name
    done |= {"seconds": round(time.monotonic() - start), "at": datetime.now(UTC).isoformat()[:19]}
    with (stock / "log.jsonl").open("a", encoding="utf-8") as f:
        f.write(json.dumps(done, ensure_ascii=False) + "\n")
    return done


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--until", type=int, default=30, help="stop when the stock holds this many")
    parser.add_argument("--tries", type=int, default=6, help="cases to attempt tonight")
    parser.add_argument("--first-seed", type=int, default=1000)
    parser.add_argument("--stock", type=Path, default=STOCK)
    parser.add_argument("--judges", nargs="+", default=list(JUDGES))
    parser.add_argument(
        "--drafts", action="store_true", help="skip the robot, into another --stock"
    )
    args = parser.parse_args()
    if args.drafts and args.stock == STOCK:
        parser.error("drafts are unplayed, so they may not go into the real stock: give --stock")
    args.stock.mkdir(parents=True, exist_ok=True)
    parts, seen = load_parts(), tried(args.stock)
    seed, busy = args.first_seed, 0
    for _ in range(args.tries):
        if len(stocked(args.stock)) >= args.until:
            break
        while seed in seen:
            seed += 1
        seen.add(seed)
        try:
            done = one(seed, parts, args.stock, tuple(args.judges), not args.drafts)
        except Exception as exc:  # whatever went wrong, it costs this case and not the night
            done = {"seed": seed, "outcome": "crash", "why": f"{type(exc).__name__}: {exc}"[:300]}
            with (args.stock / "log.jsonl").open("a", encoding="utf-8") as f:
                f.write(json.dumps(done, ensure_ascii=False) + "\n")
        print(json.dumps(done, ensure_ascii=False), flush=True)
        if done["outcome"] == "api":  # the models are busy: give them ten minutes
            time.sleep(600)
            busy = (busy + 1) % GOES
            if busy:
                seen.discard(seed)
        else:
            busy = 0


if __name__ == "__main__":
    main()
