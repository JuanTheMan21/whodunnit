"""Builds report.json / report.md from per-device results."""

import json
import pathlib


def count(results: dict) -> int:
    n = 0
    for r in results.values():
        n += sum(len(s["findings"]) for s in r["states"]) + len(r["errors"])
    return n


def _cell(findings: list) -> str:
    if not findings:
        return "ok"
    kinds = sorted({f["kind"] for f in findings})
    return f"{len(findings)} ({', '.join(kinds)})"


def write(out: pathlib.Path, flow: str, devices: list, results: dict) -> int:
    out.mkdir(parents=True, exist_ok=True)
    total = count(results)
    (out / "report.json").write_text(
        json.dumps({"flow": flow, "findings": total, "results": results}, indent=2),
        encoding="utf-8",
    )
    ids = [d["id"] for d in devices if d["id"] in results]
    states: list[str] = []
    for i in ids:
        for s in results[i]["states"]:
            if s["name"] not in states:
                states.append(s["name"])
    md = [
        f"# QA report: {flow}",
        "",
        f"Total findings: **{total}**",
        "",
        "| state | " + " | ".join(ids) + " |",
        "|---|" + "---|" * len(ids),
    ]
    for st in states:
        row = []
        for i in ids:
            hit = [s for s in results[i]["states"] if s["name"] == st]
            row.append(_cell(hit[0]["findings"]) if hit else "-")
        md.append(f"| {st} | " + " | ".join(row) + " |")
    md.append(
        "| console / page errors | "
        + " | ".join(_cell([{"kind": "error"}] * len(results[i]["errors"])) for i in ids)
        + " |"
    )
    md += [
        "",
        "## Frame rate (informational: headless rendering is slow)",
        "",
        "| device | fps over 2 s |",
        "|---|---|",
    ]
    md += [f"| {i} | {results[i]['fps']} |" for i in ids]
    md += ["", "## Findings", ""]
    for i in ids:
        for s in results[i]["states"]:
            for f in s["findings"]:
                md.append(f"- `{i}` / `{s['name']}` / **{f['kind']}**: {f['msg']}")
        for e in results[i]["errors"]:
            md.append(f"- `{i}` / **error**: {e}")
    if total == 0:
        md.append("None.")
    (out / "report.md").write_text("\n".join(md) + "\n", encoding="utf-8")
    return total
