"""The story editor: a third reader, who asks whether the case is any good, not whether it is fair.

  cd backend && python -m casegen.editor CASE.json [CASE.json ...] --model z-ai/glm-5.3:free

As with the judges, the model only points and code decides: only three kinds of complaint count, and only with a quote
that is really there.
"""

from __future__ import annotations

import argparse
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from casegen.judge import _plain
from casegen.write_case import patient_client, read_json, use_model
from llm.client import LLMClient, LLMError

KINDS = ("WEAK_MOTIVE", "OUT_OF_PLACE", "MAKES_NO_SENSE")

TASK = """You are the story editor of a daily cartoon murder mystery, in the tradition of Agatha Christie, told with dry
humour. You read one case before it is printed. Setting: {theme}.

{lines}

Report a line only for one of these faults:
WEAK_MOTIVE: only for lines named .secret. Nobody would kill to hide this: it is embarrassing or petty, and nobody was
  robbed, ruined, betrayed, hurt or killed by it.
OUT_OF_PLACE: an object, job or event that could not be in this setting even in a cartoon.
MAKES_NO_SENSE: a reader could not say what the line means, or it does not follow from itself.
The clock time in the place line is when the story opens; the victim lives and talks to people for half an hour after it.
Odd humour, exaggeration, strange hobbies and rude remarks are NOT faults. A good case has no faults.

Reply with one JSON object only:
{{"faults": [{{"line": "its name", "kind": "WEAK_MOTIVE", "quote": "the exact words at fault", "why": "one sentence"}}]}}
No faults: {{"faults": []}}"""


def lines(c: dict) -> dict[str, str]:
    out = {"title": c["title"], "place": c["film"]["place"]}
    for i, s in c["suspects"].items():
        out |= {
            f"{i}.job": f"{s['name']}: {s['job']}",
            f"{i}.act": s["intro"],
            f"{i}.hello": s["hello"],
        }
        out |= {f"{i}.{t}": x["line"] for t, x in s["says"].items()}
        out |= {
            f"{i}.caught": s["caught"],
            f"{i}.miss": s["miss"],
            f"{i}.secret": s["secret"]["text"],
        }
    return out | {"confession": c["ending"]["confession"]}


def edit(client: LLMClient, c: dict, theme: str) -> dict[str, str]:
    """Line -> what is wrong with it. Raises LLMError."""
    said = lines(c)
    prompt = TASK.format(theme=theme, lines="\n".join(f'{k}: "{t}"' for k, t in said.items()))
    for last in (False, True):
        try:
            found = read_json(client.complete(prompt)).get("faults")
            break
        except ValueError as exc:
            if last:
                raise LLMError(f"unreadable notes: {exc}") from exc
    out: dict[str, str] = {}
    for f in found if isinstance(found, list) else []:
        key, kind, quote = (
            (str(f.get(x, "")) for x in ("line", "kind", "quote"))
            if isinstance(f, dict)
            else ("",) * 3
        )
        if (
            key not in said
            or kind not in KINDS
            or (kind == "WEAK_MOTIVE") != key.endswith(".secret")
        ):
            continue
        if _plain(quote) and _plain(quote) in _plain(said[key]):
            out.setdefault(key, f"{kind.lower().replace('_', ' ')}: {f.get('why', '')}")
    return out


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("cases", type=Path, nargs="+")
    parser.add_argument("--model", required=True)
    parser.add_argument("--at-once", type=int, default=4)
    args = parser.parse_args()
    use_model(args.model)

    def run(path: Path) -> dict:
        c = json.loads(path.read_text(encoding="utf-8"))
        try:
            return {"case": c["id"], "notes": edit(patient_client(), c, c["setup"].split(".")[0])}
        except LLMError as exc:
            return {"case": c["id"], "api_error": str(exc)[:160]}

    with ThreadPoolExecutor(args.at_once) as pool:
        for done in pool.map(run, args.cases):
            print(json.dumps(done, ensure_ascii=False), flush=True)


if __name__ == "__main__":
    main()
