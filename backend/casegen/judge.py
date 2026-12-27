"""The judges: two models check every written line against the one fact the plan says it must carry.

  cd backend && python -m casegen.judge CASE.words [CASE.words ...] --model prime-intellect/intellect-4:free

A judge only points. Code decides: a complaint counts when its kind is on the blocking list and its quote is really in
the line. That keeps a model's taste, and its imagination, out of the decision.
"""

from __future__ import annotations

import argparse
import json
import re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from casegen.facts import hushed, proof_ask, saw_kind, seen_by, truth, vouches_for
from casegen.form import victim
from casegen.motives import MOTIVES
from casegen.plan import Plan, clock
from casegen.weapons import WEAPONS
from casegen.write_case import patient_client, read_json, use_model
from llm.client import LLMClient, LLMError

BLOCKING = ("CONTRADICTS", "MISSING", "EXTRA_FACT", "GIVES_AWAY")

TASK = """You check the lines of a murder mystery before it is printed. Players solve it by comparing lines, so a line that
says the wrong thing makes the game unfair. You are not judging jokes, style or taste.

WHAT REALLY HAPPENED
{plot}

THE LINES. Each has a name, what the line MUST do, and the line itself.
{lines}

Go through every line in order. Report a line only for one of these faults:
CONTRADICTS: it says something different from what it must do, or from what really happened (except the marked lies),
  or two lines by the same person tell different secrets.
MISSING: it does not do what it must do, so a player reading only this line would not learn it.
EXTRA_FACT: a suspect's line adds a fact a player could use as evidence: who else was in a room, that a room was empty,
  that somebody moved about or slipped out in the dark, an alibi, a wound, another weapon, another witness, or that a
  clock or a time was wrong.
GIVES_AWAY: before the end, a line shows who the killer is, or a speaker admits their own lie or secret
  too early. The .caught lines are said after being caught, so admitting the secret there is right.
Exaggeration, jokes, odd props, insults and vague grumbling are NOT faults. Most cases have no fault at all, or one.
Reply with one JSON object only:
{{"faults": [{{"line": "its name", "kind": "MISSING", "quote": "the exact words at fault", "why": "one sentence"}}]}}
No faults: {{"faults": []}}"""


def duties(p: Plan, words: dict[str, str]) -> dict[str, str]:
    """What each line must do, for the lines where being wrong would hurt."""
    n = p.called
    v = victim(p)[0]
    out: dict[str, str] = {}
    for i in p.cast:
        me, lie, secret = n[i], p.lies[i], words[f"{i}.secret"]
        place = p.outside if p.claims[i] == "outside" else f"in the {p.names[p.claims[i]]}"
        out[f"{i}.secret"] = (
            f"names one wrong {me} did, serious enough to kill for: {MOTIVES[p.motives[i]][0]}"
        )
        out[f"{i}.act"] = f"shows {me} busy before the murder, without stating the secret outright"
        out[f"{i}.hello"] = (
            "is the first thing said to the detective (no hello needed) and may grumble about any object in the building; says nothing about "
            "where anybody was when the murder happened (what people do on other days is fine), how the victim "
            "died, the secret, or that they are going to lie"
        )
        lied = " (a marked lie, so it is allowed to be false)"
        out[f"{i}.where"] = (
            f"answers where {me} was when the lights went out: {place}, with nothing about leaving it. "
            f"The question names the moment, so the line need not mention the dark{lied if lie == 'where' else ''}"
        )
        t, mood = p.said_last[i]
        how = "a friendly talk" if mood == "friendly" else "an argument or cross words"
        out[f"{i}.last"] = (
            f"says they last spoke at {clock(t)} and that it was {how}{lied if lie == 'last' else ''}"
        )
        out[f"{i}.saw"] = _saw(p, i, n) + (lied if lie == "saw" else "")
        out[f"{i}.miss"] = (
            "brushes the detective off; admits nothing and names no weapon or clue (coins, hats and the like are fine)"
        )
        if i in hushed(p):
            out[f"{i}.caught"] = (
                f"admits not having been {place}, says alone, will not say where; does not admit the killing"
            )
        if f"{i}.doing" in words:
            out[f"{i}.doing"] = (
                f"something {me} could do in the {p.names[truth(p, i)]}, that fits the secret; players read it only after the confession, so it may show the secret"
            )
        if i not in hushed(p):
            out[f"{i}.caught"] = f'admits this secret and no other: "{secret}"'
        about = proof_ask(p, i).format(me=me, v=v)
        out[f"{i}.proof"] = (
            f'is {about}. The gist of this secret must be in it, not every detail: "{secret}"'
        )
    k = p.who("K")
    out["confession"] = (
        f'is {n[k]} admitting the killing, because of this secret: "{words[f"{k}.secret"]}"'
    )
    return out


def _saw(p: Plan, i: str, n: dict[str, str]) -> str:
    kind = saw_kind(p, i)
    if kind == "sight":
        return f"claims this: {p.sight[1]}"
    if kind == "vouch":
        return f"claims to have been awake and to have noticed {n[vouches_for(p)]}, and may say what they were doing"
    if kind == "noticed":
        return f"says {n[i]} heard or noticed {n[seen_by(p, i)]} close by in the dark, and may say what they were doing"
    if kind == "drag":
        return "says something heavy was dragged along the floor, and took it for furniture; does not say it was a body"
    if kind == "dark":
        return "says only that it was dark; to claim to have met or heard nobody is NOT allowed"
    return "says nobody was seen or heard (true: they were too busy to notice who was near)"


def truth_told(p: Plan) -> str:
    n = p.called
    v = victim(p)[0]
    out = [
        f"{v} was hit once with the {WEAPONS[p.weapons[0]].word} at {clock(p.real)}, in the dark, in the {p.names[p.crime]}."
    ]
    if p.fast:
        out.append(
            f"{v}'s watch ran {p.fast} minutes fast, so everybody is asked about {clock(p.moment)} instead."
        )
    if p.crime != p.scene:
        out.append(f"The killer then dragged the body to the {p.names[p.scene]}, where it was found.")  # fmt: skip
    out += [f"{n[i]} was in the {p.names[truth(p, i)]} at {clock(p.moment)}." for i in p.cast]
    out.append(f"{n[p.who('K')]} did it. {n[p.who('B')]} and {n[p.who('C')]} were together.")
    return "\n".join(out)


def prompt(p: Plan, words: dict[str, str]) -> str:
    must = duties(p, words)
    lines = "\n".join(f'{k} | MUST: {m}. | LINE: "{words[k]}"' for k, m in must.items())
    return TASK.format(plot=truth_told(p), lines=lines)


def _plain(s: object) -> str:
    return re.sub(r"[^a-z0-9]+", " ", str(s).lower()).strip()


def blocking(found: list[dict], words: dict[str, str]) -> dict[str, str]:
    """The fixed rules: only a known line, a known kind, and words that are really there."""
    out: dict[str, str] = {}
    for f in found:
        if not isinstance(f, dict):
            continue
        key, kind = f.get("line"), f.get("kind")
        if key not in words or kind not in BLOCKING:
            continue
        quote = _plain(f.get("quote", ""))
        if kind != "MISSING" and (not quote or quote not in _plain(words[key])):
            continue
        out.setdefault(key, f"{str(kind).lower().replace('_', ' ')}: {f.get('why', '')}")
    return out


def judge(client: LLMClient, p: Plan, words: dict[str, str]) -> dict[str, str]:
    """Line -> why it blocks the case. Empty means this judge lets it through. Raises LLMError."""
    ask = prompt(p, words)
    for last in (False, True):
        try:
            found = read_json(client.complete(ask)).get("faults")
            return blocking(found if isinstance(found, list) else [], words)
        except ValueError as exc:
            if last:
                raise LLMError(f"unreadable verdict: {exc}") from exc
    return {}


def load(path: Path) -> tuple[Plan, dict[str, str]]:
    kept = json.loads(path.read_text(encoding="utf-8"))
    return Plan(**kept["plan"]), kept["words"]


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("cases", type=Path, nargs="+")
    parser.add_argument("--model")
    parser.add_argument("--at-once", type=int, default=4)
    args = parser.parse_args()
    use_model(args.model)

    def run(path: Path) -> dict:
        try:
            return {"case": path.stem, "blocks": judge(patient_client(), *load(path))}
        except LLMError as exc:
            return {"case": path.stem, "api_error": str(exc)[:200]}

    with ThreadPoolExecutor(args.at_once) as pool:
        for done in pool.map(run, args.cases):
            print(json.dumps(done, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()
