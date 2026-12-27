"""Ask the model for cases, gate each one with the game's own fairness checker, and report the pass rate.

  cd backend && python -m casegen.write_case OUT_DIR --cases 8 --repairs 3

API failures and logic failures are counted separately and never merged.
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import time
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from dataclasses import asdict, dataclass, field
from pathlib import Path

from casegen.prompt import first, repair
from llm.client import LLMClient, LLMError

TOON = Path(__file__).resolve().parents[2] / "web" / "toon"
THEMES = [
    "a hill station tea estate during a monsoon power cut",
    "a houseboat hotel in a storm",
    "a wedding hall just before the photographs",
    "a small cinema on opening night",
    "a night train stuck between stations",
    "a village cricket pavilion at the tea interval",
    "a museum after closing time",
    "a radio station during a live quiz",
]


@dataclass
class Result:
    theme: str
    outcome: str = "logic"  # "pass", "logic" or "api"
    rounds: list[int] = field(default_factory=list)  # how many problems were left after each reply
    problems: list[str] = field(default_factory=list)
    seconds: float = 0.0
    prompt_tokens: int = 0
    completion_tokens: int = 0
    api_error: str = ""


def read_json(reply: str) -> dict:
    """The outermost object in the reply; models like to wrap it in fences or chatter."""
    found = json.loads(reply[reply.index("{") : reply.rindex("}") + 1])
    if not isinstance(found, dict):
        raise ValueError("not an object")
    return found


def toolkit() -> dict[str, list[str]]:
    """What the game can build, read from the game itself so the two can never disagree."""
    names = "colours:c.COLOURS,furniture:c.FURNITURE,props:c.PROPS,victims:c.VICTIM_LOOKS"
    code = f"import(process.argv[1]).then((c)=>console.log(JSON.stringify({{{names}}})))"
    cmd = ["node", "-e", code, (TOON / "src" / "catalog.js").as_uri()]
    done = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", timeout=30)
    return json.loads(done.stdout)


def check(path: Path) -> list[str]:
    cmd = ["node", str(TOON / "src" / "fair.js"), str(path)]
    done = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", timeout=30)
    return json.loads(done.stdout)["problems"]


def write_one(
    client: LLMClient,
    theme: str,
    path: Path,
    repairs: int,
    gate: Callable[[Path], list[str]] = check,
    opening: list[dict[str, str]] | None = None,
) -> Result:
    if opening is None:
        example = json.loads((TOON / "case" / "fog-warning.json").read_text(encoding="utf-8"))
        opening = first(example, theme, toolkit())
    result, talk, start = Result(theme), opening, time.monotonic()
    for _ in range(repairs + 1):
        try:
            reply = client.complete(talk)
        except LLMError as exc:
            result.outcome, result.api_error = "api", str(exc)
            break
        try:
            path.write_text(
                json.dumps(read_json(reply), ensure_ascii=False, indent=1), encoding="utf-8"
            )
            result.problems = gate(path)
        except ValueError as exc:
            result.problems = [f"the reply was not one JSON object: {exc}"]
        result.rounds.append(len(result.problems))
        if not result.problems:
            result.outcome = "pass"
            break
        # keep only the latest draft, so the conversation does not grow with every repair
        talk = [talk[0], {"role": "assistant", "content": reply}, repair(result.problems)]
    result.seconds = round(time.monotonic() - start, 1)
    result.prompt_tokens = client.usage.prompt_tokens
    result.completion_tokens = client.usage.completion_tokens
    return result


def summary(results: list[Result]) -> dict[str, object]:
    answered = [r for r in results if r.outcome != "api"]
    passed = [r for r in answered if r.outcome == "pass"]
    return {
        "cases": len(results),
        "api_failures": len(results) - len(answered),
        "logic_failures": len(answered) - len(passed),
        "passed": len(passed),
        "passed_first_try": sum(r.rounds == [0] for r in passed),
        "tokens_in": sum(r.prompt_tokens for r in results),
        "tokens_out": sum(r.completion_tokens for r in results),
    }


def patient_client() -> LLMClient:
    """A night job can wait: free models are often busy for a minute or two at a time."""
    return LLMClient(timeout_s=600, max_retries=7, max_backoff_s=90)


def use_model(model: str | None) -> None:
    """Load the key and choose the model. The one place in casegen that knows where the key lives."""
    from dotenv import load_dotenv

    load_dotenv(Path(__file__).resolve().parents[1] / ".env")
    if model:
        os.environ["OPENROUTER_MODEL_HEAVY"] = model


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("out", type=Path)
    parser.add_argument("--cases", type=int, default=8)
    parser.add_argument("--repairs", type=int, default=3)
    parser.add_argument("--at-once", type=int, default=4, help="cases written side by side")
    parser.add_argument(
        "--model", help="an OpenRouter model id; default is the client's heavy tier"
    )
    args = parser.parse_args()
    use_model(args.model)
    args.out.mkdir(parents=True, exist_ok=True)

    def run(i: int) -> Result:
        client = patient_client()
        result = write_one(
            client, THEMES[i % len(THEMES)], args.out / f"case_{i}.json", args.repairs
        )
        print(json.dumps(asdict(result), ensure_ascii=False), flush=True)
        return result

    with ThreadPoolExecutor(args.at_once) as pool:
        results = list(pool.map(run, range(args.cases)))
    report = {"summary": summary(results), "results": [asdict(r) for r in results]}
    (args.out / "report.json").write_text(json.dumps(report, indent=1), encoding="utf-8")
    print(json.dumps(report["summary"], indent=1))


if __name__ == "__main__":
    main()
