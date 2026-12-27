"""How good are the judges? Holes caught, and good cases wrongly blocked, with API failures counted apart.

  cd backend && python -m casegen.measure OUT.jsonl --part final --cases DIR/*.words --model MODEL:free

Each reading is one line in OUT.jsonl, and a rerun only fills in what is missing. `--report` prints the score.
"""

from __future__ import annotations

import argparse
import json
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from casegen.fill import load_parts
from casegen.judge import judge, load
from casegen.plant import KINDS, plant, seen_by_code
from casegen.write_case import patient_client, use_model
from llm.client import LLMError

WORDINGS = {"tune": [0], "final": [1, 2]}


def jobs(part: str, cases: list[Path], clean_reads: int) -> list[dict]:
    out, i = [], 0
    for wording in WORDINGS[part]:
        for kind in KINDS:
            out.append({"case": str(cases[i % len(cases)]), "kind": kind, "wording": wording})
            i += 1
    out += [
        {"case": str(c), "kind": "clean", "wording": r} for c in cases for r in range(clean_reads)
    ]
    return out


def read(job: dict, people: dict) -> dict:
    p, words = load(Path(job["case"]))
    key, code = "", False
    if job["kind"] != "clean":
        key, text = plant(job["kind"], job["wording"], p, words, people)
        words = words | {key: text}
        code = seen_by_code(p, words, people, key)
    try:
        blocks = judge(patient_client(), p, words, people)
    except LLMError as exc:
        return job | {"api_error": str(exc)[:160]}
    return job | {"line": key, "code": code, "caught": key in blocks, "blocks": blocks}


def rate(done: list[dict]) -> dict:
    holes = [d for d in done if d["kind"] != "clean" and "api_error" not in d]
    clean = [d for d in done if d["kind"] == "clean" and "api_error" not in d]
    return {
        "holes_read": len(holes),
        "caught": sum(d["caught"] for d in holes),
        "clean_read": len(clean),
        "wrongly_blocked": sum(bool(d["blocks"]) for d in clean),
        "api_failures": sum("api_error" in d for d in done),
    }


def report(done: list[dict]) -> dict:
    """Each judge alone, then together: blocked if either says so, and blocked only if both do."""
    by_model, by_job = defaultdict(list), defaultdict(dict)
    for d in done:
        by_model[d["model"]].append(d)
        if "api_error" not in d:
            by_job[(d["case"], d["kind"], d["wording"])][d["model"]] = d
    both = [list(v.values()) for v in by_job.values() if len(v) == len(by_model) > 1]
    joined = {}
    for name, how in (("either", any), ("both", all)):
        rows = [
            {"kind": v[0]["kind"], "caught": how(x["caught"] for x in v),
             "blocks": how(bool(x["blocks"]) for x in v)} for v in both
        ]  # fmt: skip
        joined[name] = rate(rows)
    missed = sorted(
        f"{d['kind']}/{d['wording']} missed by {d['model'].split('/')[-1]}"
        for d in done
        if d["kind"] != "clean" and not d.get("caught", True)
    )
    alone = {m: rate(v) for m, v in by_model.items()}
    holes = [d for d in done if "code" in d and d["kind"] != "clean"]
    return {
        **alone,
        **joined,
        "stopped_by_code_too": sum(d["code"] for d in holes),
        "missed": missed,
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("out", type=Path)
    parser.add_argument("--part", choices=list(WORDINGS), default="tune")
    parser.add_argument("--cases", type=Path, nargs="+", default=[])
    parser.add_argument("--clean-reads", type=int, default=1)
    parser.add_argument("--model", default="")
    parser.add_argument("--at-once", type=int, default=3)
    parser.add_argument("--only", choices=["holes", "clean"])
    parser.add_argument("--report", action="store_true")
    args = parser.parse_args()
    kept = args.out.read_text(encoding="utf-8").splitlines() if args.out.exists() else []
    done = [json.loads(line) for line in kept]
    if args.report:
        print(json.dumps(report(done), indent=1))
        return
    use_model(args.model)
    people = load_parts()["people"]
    have = {(d["model"], d["case"], d["kind"], d["wording"]) for d in done if "api_error" not in d}
    todo = [
        j
        for j in jobs(args.part, args.cases, args.clean_reads)
        if (not args.only or (j["kind"] == "clean") == (args.only == "clean"))
        and (args.model, j["case"], j["kind"], j["wording"]) not in have
    ]
    with ThreadPoolExecutor(args.at_once) as pool, args.out.open("a", encoding="utf-8") as f:
        for d in pool.map(lambda j: read(j, people), todo):
            f.write(json.dumps(d | {"model": args.model}, ensure_ascii=False) + "\n")
            f.flush()


if __name__ == "__main__":
    main()
