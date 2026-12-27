"""One command for the night: plan, write, judge, repair, play, stock. Nobody has to watch it.

  cd backend && python -m casegen.nightly --until 30 --tries 12          (needs the game served on port 8091)

A case reaches the stock only if every gate says yes: the form's rules, the fairness checker, both judges, and a robot
that plays it from the film to the arrest. Anything else, a busy model included, means that case is thrown away and the
next one is tried. The stock, not tonight's luck, is what players get.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
import time
from datetime import UTC, datetime
from pathlib import Path

from casegen.blanks import faults
from casegen.fill import ask_for, fill, load_parts, store, write
from casegen.judge import judge
from casegen.plan import Plan, make
from casegen.write_case import TOON, patient_client, use_model
from llm.client import LLMError

ROOT = TOON.parents[1]
STOCK = ROOT / "casegen_out" / "stock"
WRITER = "prime-intellect/intellect-4:free"
JUDGES = ("particle-ai/particle-1:free", "nvidia/nemotron-3.5-super-vl:free")  # never the writer
REPAIRS = 3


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
    """What the last few cases used: no world or victim twice in five nights, no face or weapon two nights running."""
    return {x for d in kept[-5:] for x in (d["world"], d.get("victim", ""))} | {
        x for d in kept[-1:] for x in (*d["cast"], d["weapon"])
    }


def judged(p: Plan, words: dict[str, str], parts: dict, judges: tuple[str, ...]) -> dict[str, str]:
    """Every judge reads the case. One objection from either is enough to send a line back."""
    found: dict[str, str] = {}
    for model in judges:
        use_model(model)
        for key, why in judge(patient_client(), p, words, parts["people"]).items():
            found.setdefault(key, why)
    return found


def mend(
    p: Plan, words: dict[str, str], parts: dict, out: Path, report: dict, judges: tuple
) -> bool:
    """Judge, rewrite what they object to, judge again. True when both judges pass the same final text."""
    blanks, talk = ask_for(p, parts["people"])
    report["objections"] = []
    for turn in range(REPAIRS + 1):
        found = judged(p, words, parts, judges)
        report["objections"].append(found)
        if not found:
            return True
        if turn == REPAIRS:
            break
        use_model(WRITER)
        fill(patient_client(), blanks, talk, words, 2, found)
        if faults(blanks, words) or store(p, words, parts, out):
            report["why"] = "a repair broke a rule"
            return False
    report["why"] = "the judges were never satisfied"
    return False


def play(case: Path, shots: Path) -> list[str]:
    """As `played`, but a dead browser says nothing about the case, so it gets one more go, and a line in the output."""
    bad = played(case, shots)
    if bad and re.search("Target crashed|Connection closed", bad[0]):
        print(f"the browser crashed on {case.stem}: playing it again", file=sys.stderr, flush=True)
        bad = played(case, shots)
    return bad


def played(case: Path, shots: Path) -> list[str]:
    """The robot plays the whole case on two screens. Returns what went wrong."""
    robot = [sys.executable, str(TOON / "test" / "noel.py"), str(shots), "phone", "desktop"]
    try:
        done = subprocess.run(
            [*robot, f"case={case}"],
            capture_output=True,
            encoding="utf-8",
            errors="replace",  # one odd character in an error message must not end the night
            env=os.environ | {"PYTHONIOENCODING": "utf-8"},
            timeout=900,  # it may first wait its turn behind another robot
            check=False,
        )
    except subprocess.TimeoutExpired:
        return ["the robot never finished"]
    passed = len(re.findall(r": PASS", done.stdout))
    return [] if done.returncode == 0 and passed == 2 else [(done.stdout + done.stderr)[-600:]]


def one(seed: int, parts: dict, stock: Path, judges: tuple[str, ...]) -> dict:
    start = time.monotonic()
    kept = stocked(stock)
    p = make(seed, parts, frozenset(lately(kept)))
    work = stock / "work"
    work.mkdir(parents=True, exist_ok=True)
    out = work / f"case_{seed}.json"
    use_model(WRITER)
    used = tuple(s for d in kept[-12:] for s in d["secrets"])
    report = write(
        patient_client(),
        p,
        parts,
        out,
        used=used,
        titles=tuple(d["title"] for d in kept if "title" in d),
    )
    done = {
        "seed": seed,
        "world": p.world,
        "shape": p.shape,
        "cast": p.cast,
        "weapon": p.weapons[0],
        "victim": p.victim_look,
    }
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
        wrong = play(out, work / f"shots_{seed}")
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
    args = parser.parse_args()
    args.stock.mkdir(parents=True, exist_ok=True)
    parts, seen = load_parts(), tried(args.stock)
    seed = args.first_seed
    for _ in range(args.tries):
        if len(stocked(args.stock)) >= args.until:
            break
        while seed in seen:
            seed += 1
        seen.add(seed)
        try:
            done = one(seed, parts, args.stock, tuple(args.judges))
        except Exception as exc:  # whatever went wrong, it costs this case and not the night
            done = {"seed": seed, "outcome": "crash", "why": f"{type(exc).__name__}: {exc}"[:300]}
            with (args.stock / "log.jsonl").open("a", encoding="utf-8") as f:
                f.write(json.dumps(done, ensure_ascii=False) + "\n")
        print(json.dumps(done, ensure_ascii=False), flush=True)
        if done["outcome"] == "api":  # the models are busy: give them ten minutes
            time.sleep(600)


if __name__ == "__main__":
    main()
