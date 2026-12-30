"""The proofreader: a fourth reader, for the faults a person used to find by reading a case that had passed everything.

  cd backend && python -m casegen.proof CASE.words [CASE.words ...] --model particle-ai/particle-1:free
  cd backend && python -m casegen.proof --exam CASE.words [...] --model ...    (how many old mistakes does it find?)

The judges check one line against one fact. This reader compares lines with each other, and reads the title knowing who
did it. As with the others, the model only points: code decides what counts.
What it finds goes back to the writer, so nobody mends a line by hand.
"""

from __future__ import annotations

import argparse
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from casegen.exam import planted
from casegen.judge import _plain, load
from casegen.plan import Plan
from casegen.write_case import patient_client, read_json, use_model
from llm.client import LLMClient, LLMError

KINDS = {
    "SPOILER": ("title", "tagline"),
    "TWIN": (".last", ".miss", ".saw", ".where"),
    "OBSCURE": ("",),
}

TASK = """You are the proofreader of a daily cartoon murder mystery. Everybody else has approved this case. You do three jobs.

The killer is {killer} ({job}). The other suspects are {others}.

{lines}

JOB 1. PAIRS. Each pair is one innocent person at one moment: what they say they were doing, and what they really were
doing. Players see both and expect one activity. For every pair, name the main object in each, then answer same: true if
both could describe one person busy with one thing, false if the objects or the activities differ. Counting napkins and
stacking napkins, or weighing shrimp and sorting shrimp, are the same: true. Drying socks and darning one are not: false.
{pairs}

JOB 2. FAULTS. Report a line only for one of these.
SPOILER: only the title or tagline. It holds a word or a pun that belongs to one suspect's job, tool or secret
  and to nobody else, so it points at that person before the game has begun. "Paint" when one suspect is the painter is
  one. A word about the place, the weather or the victim is not.
TWIN: two suspects tell the same small story: the same thing done with the same object (two thrown hats, two slammed doors).
  Report the second one. Sharing only a mood or a form of words is not a twin.
OBSCURE: a word or a phrase that most fifteen-year-olds would not understand, or would read as a mistake, such as a trade
  word that looks like an everyday word used wrongly. Jokes, exaggeration and odd behaviour are not faults.

JOB 3. CRIMES. Two papers tell each person's old crime. For every person, name who was hurt in each, then answer same:
false only if they cannot be one crime: another victim (a boiler man in one, a mechanic in the other), another thing stolen,
or another deed. A shorter telling that leaves something out, or adds a detail, is the same: true.
{crimes}

Most cases have no fault, or one. Do not look for anything else. Reply with one JSON object only:
{{"pairs": [{{"who": "the name before the dot", "says": "its object", "really": "its object", "same": true}}],
"crimes": [{{"who": "the name before the colon", "first": "who was hurt", "second": "who was hurt", "same": true}}],
"faults": [{{"line": "its name", "kind": "TWIN", "quote": "the exact words at fault", "why": "one sentence"}}]}}"""


def pairs(p: Plan, words: dict[str, str]) -> list[str]:
    """Who tells the truth about where they were, and was awake to do something there."""
    return [
        i for i in p.cast
        if p.lies[i] != "where" and "asleep" not in words.get(f"{i}.doing", "asleep")
    ]  # fmt: skip


def prompt(p: Plan, words: dict[str, str]) -> str:
    k = p.who("K")
    out = [f'{x}: "{words[x]}"' for x in ("title", "tagline", "place") if x in words]
    for i in p.cast:
        out.append(f"\n{p.called[i]}, who {words[f'{i}.job']}")
        for t in ("secret", "hello", "where", "last", "saw", "miss", "caught"):
            if (key := f"{i}.{t}") in words:
                out.append(f'{key}: "{words[key]}"')
    others = ", ".join(p.called[i] for i in p.cast if i != k)
    return TASK.format(
        killer=p.called[k],
        job=words[f"{k}.job"],
        others=others,
        lines="\n".join(out),
        pairs="\n".join(
            f'{i}: says "{words[f"{i}.where"]}" | really "{words[f"{i}.doing"]}"'
            for i in pairs(p, words)
        )
        or "none",
        crimes="\n".join(
            f'{i}: first "{words[f"{i}.secret"]}" | second "{words[f"{i}.proof"]}"' for i in p.cast
        ),
    )


def counts(got: dict, p: Plan, words: dict[str, str]) -> dict[str, str]:
    """The fixed rules: a real pair, or a known kind on a line it may be about, with words that are really there."""
    out: dict[str, str] = {}
    asked = pairs(p, words)
    for f in got.get("pairs") or []:
        if isinstance(f, dict) and f.get("who") in asked and f.get("same") is False:
            said = words[
                f"{f['who']}.where"
            ]  # recorded and judged already, so the other line gives way
            out[f"{f['who']}.doing"] = (
                f'clash: they say, truthfully, "{said}" It must be that same activity, with the same object'
            )
    for f in got.get("crimes") or []:
        if isinstance(f, dict) and f.get("who") in p.cast and f.get("same") is False:
            secret = words[f"{f['who']}.secret"]
            out[f"{f['who']}.proof"] = (
                f'another crime: the secret is "{secret}" Tell that same crime, with the same person hurt'
            )
    for f in got.get("faults") or []:
        if not isinstance(f, dict):
            continue
        key, kind, quote = (str(f.get(x, "")) for x in ("line", "kind", "quote"))
        if key not in words or not any(key.endswith(end) for end in KINDS.get(kind, ())):
            continue
        if _plain(quote) and _plain(quote) in _plain(words[key]):
            out.setdefault(key, f"{kind.lower()}: {f.get('why', '')}")
    return out


def proofread(client: LLMClient, p: Plan, words: dict[str, str]) -> dict[str, str]:
    """Line -> what is wrong with it. Raises LLMError."""
    ask = prompt(p, words)
    for last in (False, True):
        try:
            return counts(read_json(client.complete(ask)), p, words)
        except ValueError as exc:
            if last:
                raise LLMError(f"unreadable proof: {exc}") from exc
    return {}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("cases", type=Path, nargs="+")
    parser.add_argument("--model", required=True)
    parser.add_argument("--exam", action="store_true", help="plant the old mistakes first")
    parser.add_argument("--at-once", type=int, default=4)
    args = parser.parse_args()
    use_model(args.model)
    jobs = [(path.stem, *load(path), "", ()) for path in args.cases]
    if args.exam:
        jobs = [(n, p, w | new, kind, lines) for n, p, w, *_ in jobs for kind, lines, new in planted(n, p, w)]  # fmt: skip

    def run(job: tuple) -> dict:
        name, p, words, kind, lines = job
        try:
            found = proofread(patient_client(), p, words)
        except LLMError as exc:
            return {"case": name, "fault": kind, "api_error": str(exc)[:160]}
        return {"case": name, "fault": kind, "caught": any(x in found for x in lines), "found": found}  # fmt: skip

    with ThreadPoolExecutor(args.at_once) as pool:
        for done in pool.map(run, jobs):
            print(json.dumps(done, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()
