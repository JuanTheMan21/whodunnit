"""The only creative step of the night: a model fills in the form. It never decides a fact, and never sees code.

  cd backend && python -m casegen.fill OUT_DIR --seeds 1 2 3 --model prime-intellect/intellect-4:free

Blanks that break a rule go back on their own, with the reason, so one bad line never costs a whole case.
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess
import time
from concurrent.futures import ThreadPoolExecutor
from dataclasses import asdict, replace
from pathlib import Path

from casegen.blanks import SPOKEN, Blank, faults, tidy
from casegen.build import build
from casegen.facts import truth
from casegen.form import form, victim
from casegen.plan import Plan, clock, make
from casegen.write_case import TOON, check, patient_client, read_json, use_model
from llm.client import LLMClient, LLMError

TASK = """You write the words for a daily cartoon murder mystery. The plot is already worked out and must not change.
You fill in the blanks. Style: Agatha Christie told by a very dry comedian. Short, concrete, spoken words a
twelve-year-old understands. Each person sounds different. Funny through odd detail, never through puns alone.

THE CASE
{plot}

FIRST decide the four secrets. Each must be a real reason to want {victim} silenced, belong to that person's job
and to this place, and be nothing like the other three. Then every blank about a person uses that same secret.
Never add a fact that is not in the blank: no other people, places, times, weapons, wounds or alibis.
Never hint in any blank who the killer is.
Secrets already used in other cases, so choose nothing like them: {used}.

THE BLANKS: name | most words | what to write
{blanks}

Reply with one JSON object only: every blank's name as a key, and your text as the value."""

AGAIN = """These blanks break a rule. Write each of them again and keep to the same secrets and plot.
{bad}

Reply with one JSON object only, holding just these blanks."""

TOPIC = {"where": "where they were", "last": "the last talk", "saw": "what they saw"}


def plot(p: Plan, people: dict) -> str:
    n = {i: people[i]["name"] for i in p.cast}
    v, role, he = victim(p)
    out = [
        f"Place: {p.theme}. Rooms: {', '.join(p.names.values())}.",
        f"Victim: {v} ({he}). {role}. Wrote down one secret about each suspect and was going to tell at midnight.",
        f"At {clock(p.moment)}, in the dark, {n[p.who('K')]} killed {v} in the {p.names[p.scene]}. Nobody else knows.",
    ]
    for i in p.cast:
        who = people[i]
        out.append(
            f"{n[i]} ({who['they']}): {who['nature']}. Dressed as a {p.outfits[i]}. "
            f"Really in the {p.names[truth(p, i)]}. Lies only about: {TOPIC[p.lies[i]]}."
        )
    return "\n".join(out)


def _line(key: str, b: Blank) -> str:
    must = f" Must contain: {', '.join(repr(m) for m in b.must)}." if b.must else ""
    ban = f" Must not mention: {', '.join(b.ban)}." if b.ban else ""
    aloud = "SPEECH, first person, only the words said aloud: " if key.endswith(SPOKEN) else ""
    return f"{key} | {b.most} | {aloud}{b.ask}.{must}{ban}"


USED = ("Kept half the ticket money", "Sold fake autographs")


def ask_for(
    p: Plan, people: dict, used: tuple[str, ...] = ()
) -> tuple[dict[str, Blank], list[dict[str, str]]]:
    blanks = form(p, people)
    listed = "\n".join(_line(k, b) for k, b in blanks.items())
    text = TASK.format(
        plot=plot(p, people), victim=victim(p)[0], blanks=listed, used="; ".join((*USED, *used))
    )
    return blanks, [{"role": "user", "content": text}]


def fill(
    client: LLMClient,
    blanks: dict[str, Blank],
    talk: list[dict[str, str]],
    words: dict[str, str],
    repairs: int,
    complaints: dict[str, str] | None = None,
) -> list[int]:
    """Fill `words` in place. Returns how many blanks were still wrong after each reply.

    `complaints` are blanks a judge turned down: the model is asked for those first.
    """
    bad, rounds = dict(complaints or {}), []
    for _ in range(repairs + 1):
        ask = talk
        if words:
            listed = "\n".join(
                f"{_line(k, blanks[k])} You wrote: {words.get(k)!r}. That {why}."
                for k, why in bad.items()
            )
            ask = [
                talk[0],
                {"role": "assistant", "content": json.dumps(words, ensure_ascii=False)},
                {"role": "user", "content": AGAIN.format(bad=listed)},
            ]
        try:
            got = read_json(client.complete(ask))
        except ValueError:
            rounds.append(len(blanks))
            continue
        words.update({k: tidy(v) for k, v in got.items() if k in blanks})
        bad = faults(blanks, words)
        rounds.append(len(bad))
        if not bad:
            break
    return rounds


def load_parts() -> dict:
    cmd = ["node", str(TOON / "src" / "parts.js")]
    done = subprocess.run(cmd, capture_output=True, check=True, encoding="utf-8", timeout=30)
    parts = json.loads(done.stdout)
    for f in sorted((Path(__file__).parent / "worlds").glob("*.json")):  # made by world_form.py
        parts["worlds"][f.stem] = json.loads(f.read_text(encoding="utf-8"))
    return parts


def store(p: Plan, words: dict[str, str], parts: dict, out: Path) -> list[str]:
    """Build the case file, keep the words beside it, and return what the fairness checker says."""
    case = build(p, words, parts["people"], parts["worlds"][p.world])
    out.write_text(json.dumps(case, ensure_ascii=False, indent=1), encoding="utf-8")
    kept = json.dumps({"plan": asdict(p), "words": words}, ensure_ascii=False, indent=1)
    out.with_suffix(".words").write_text(kept, encoding="utf-8")
    return check(out)


def write(
    client: LLMClient,
    p: Plan,
    parts: dict,
    out: Path,
    repairs: int = 5,
    used: tuple[str, ...] = (),
    titles: tuple[str, ...] = (),
) -> dict:
    """Plan to checked case file. The outcome is "pass", "logic" or "api"; api is never a logic failure."""
    start, words = time.monotonic(), {}
    report = {"seed": p.seed, "world": p.world, "shape": p.shape, "outcome": "logic"}
    blanks, talk = ask_for(p, parts["people"], used)
    taken = tuple(re.sub(r"[^a-z0-9: ]", " ", t.lower()) for t in titles)  # as faults() reads it
    blanks["title"] = replace(blanks["title"], ban=blanks["title"].ban + taken)
    try:
        report["rounds"] = fill(client, blanks, talk, words, repairs)
        left = [f"{k} {why}" for k, why in faults(blanks, words).items()]
        report["problems"] = left or store(p, words, parts, out)
        if not report["problems"]:
            report["outcome"] = "pass"
    except LLMError as exc:
        report |= {"outcome": "api", "problems": [str(exc)[:300]]}
    took = round(time.monotonic() - start)
    return report | {"seconds": took, "tokens": client.usage.completion_tokens}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("out", type=Path)
    parser.add_argument("--seeds", type=int, nargs="+", required=True)
    parser.add_argument("--model")
    parser.add_argument("--at-once", type=int, default=3)
    args = parser.parse_args()
    use_model(args.model)
    args.out.mkdir(parents=True, exist_ok=True)
    parts = load_parts()

    def run(seed: int) -> None:
        plan = make(seed, parts)
        done = write(patient_client(), plan, parts, args.out / f"case_{seed}.json")
        print(json.dumps(done, ensure_ascii=False), flush=True)

    with ThreadPoolExecutor(args.at_once) as pool:
        list(pool.map(run, args.seeds))


if __name__ == "__main__":
    main()
