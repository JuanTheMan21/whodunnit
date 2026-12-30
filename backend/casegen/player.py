"""Can somebody who only sees what a player sees solve it? A model plays each case from the screen text alone.

  cd backend && python -m casegen.player CASE.json [CASE.json ...] --model z-ai/glm-5.3:free

It pairs answers with evidence, then names the weapon and the killer. As a control it also guesses from the suspects' words
alone, with no evidence at all. Four suspects, so that should come out near one in four; much more, and the writing leaks.
"""

from __future__ import annotations

import argparse
import json
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from casegen.write_case import patient_client, read_json, use_model
from llm.client import LLMError

ASKS = {"where": "Where were you", "last": "When did you last speak to the victim", "saw": "What did you see or hear"}  # fmt: skip

LIES = """You are playing a murder mystery. Each suspect tells exactly one lie. Exactly one exhibit breaks each lie best.
{seen}

Reply with one JSON object only: {{"suspect id": {{"lie": "where, last or saw", "exhibit": "exhibit id"}}, ...}} for all four."""

WHO = """You are playing a murder mystery. All four lies are now broken; the truth that came out is listed.
{seen}

WHAT CAME OUT
{out}

Look again at the body and the weapons. Only one weapon made the wound, and only one person fits everything.
Do not guess from character or motive. If the evidence leaves more than one person, say so.
Reply with one JSON object only:
{{"weapon": "exhibit id", "possible": ["ids of everybody the evidence still allows"], "killer": "suspect id", "because": "one sentence"}}"""


TALK = """You are playing a murder mystery. No evidence has been found yet: all you have is what the four suspects do and say.
Each of them tells exactly one lie.
{seen}

Who killed them? You must choose. Reply with one JSON object only: {{"killer": "suspect id", "because": "one sentence"}}"""


def seen(c: dict, evidence: bool = True) -> str:
    rows = [
        c["film"]["inside"],
        c["setup"],
        f"Rooms: {', '.join(c['rooms'].values())}.",
        "",
        "SUSPECTS",
    ]
    for i, s in c["suspects"].items():
        worn = f", always seen with: {s['sign']}" if s.get("sign") else ""
        rows.append(f"{i} = {s['name']}, {s['job']}{worn}")
        if not evidence:
            rows += [f"  before the murder: {s['intro']}", f'  first words: "{s["hello"]}"']
        rows += [f'  {t} ({ASKS[t]}?): "{x["line"]}"' for t, x in s["says"].items()]
    if evidence:
        rows += ["", "EXHIBITS"]
        for e, x in c["exhibits"].items():
            rows.append(f"{e} = {x['name']}, found in the {c['rooms'][x['room']]}: {x['text']}")
    return "\n".join(rows)


def came_out(c: dict) -> str:
    rows = []
    for i, s in c["suspects"].items():
        so = next(x["so"] for x in c["exhibits"].values() if x.get("breaks") == f"{i}.{s['lie']}")
        rows.append(f"{s['name']}: {so} {s['caught']} Now says: {s['after']}.")
    return "\n".join(rows)


def person(c: dict, said: object) -> str:
    """The id of whoever was meant: a player taps a face, but a model may write the name instead."""
    text = str(said).strip().lower()
    return next((i for i, s in c["suspects"].items() if text in (i, s["name"].lower())), text)


def ask(prompt: str) -> dict:
    for last in (False, True):
        try:
            return read_json(patient_client().complete(prompt))
        except ValueError as exc:
            if last:
                raise LLMError(f"unreadable answer: {exc}") from exc
    return {}


def play(c: dict, mode: str) -> dict:
    """mode: lies, who or talk."""
    if mode == "lies":
        got = {person(c, k): v for k, v in ask(LIES.format(seen=seen(c))).items()}
        right = 0
        for i, s in c["suspects"].items():
            g = got.get(i) if isinstance(got.get(i), dict) else {}
            x = c["exhibits"].get(str(g.get("exhibit")), {})
            key = f"{i}.{g.get('lie')}"
            right += g.get("lie") == s["lie"] and (
                x.get("breaks") == key or key in x.get("also", {})
            )
        return {"lies_right": right, "said": got}
    talk = mode == "talk"
    got = ask(
        TALK.format(seen=seen(c, False)) if talk else WHO.format(seen=seen(c), out=came_out(c))
    )
    possible = got.get("possible") if isinstance(got.get("possible"), list) else []
    return {
        "killer_right": person(c, got.get("killer")) == c["killer"],
        "weapon_right": got.get("weapon") == c["weapon"],
        "sure": len(possible) == 1 and not talk,
        "because": got.get("because"),
        "said": got.get("killer"),
    }


def report(rows: list[dict]) -> dict:
    out: dict = defaultdict(dict)
    for mode in ("lies", "who", "talk"):
        mine = [r for r in rows if r["mode"] == mode]
        ok = [r for r in mine if "api_error" not in r]
        d = {"read": len(ok), "api_failures": len(mine) - len(ok)}
        if mode == "lies":
            d["lies_paired"] = f"{sum(r['lies_right'] for r in ok)}/{4 * len(ok)}"
        else:
            d["killer_named"] = sum(r["killer_right"] for r in ok)
            d["and_sure_of_it"] = sum(r["killer_right"] and r["sure"] for r in ok)
            d["weapon_named"] = sum(r["weapon_right"] for r in ok)
        out[mode] = d
    return dict(out)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("cases", type=Path, nargs="+")
    parser.add_argument("--model", required=True)
    parser.add_argument("--at-once", type=int, default=4)
    args = parser.parse_args()
    use_model(args.model)
    cases = [json.loads(f.read_text(encoding="utf-8")) for f in args.cases]
    jobs = [(c, m) for c in cases for m in ("lies", "who", "talk")]

    def run(job: tuple[dict, str]) -> dict:
        c, mode = job
        row = {"case": c["id"], "pattern": c["pattern"], "mode": mode}
        try:
            return row | play(c, mode)
        except LLMError as exc:
            return row | {"api_error": str(exc)[:160]}

    with ThreadPoolExecutor(args.at_once) as pool:
        rows = []
        for r in pool.map(run, jobs):
            rows.append(r)
            print(json.dumps(r, ensure_ascii=False), flush=True)
    print(json.dumps(report(rows), indent=1))


if __name__ == "__main__":
    main()
