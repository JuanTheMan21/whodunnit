"""Red/green proof for the audit checks: reintroduce each known bug in a COPY of the game, run a fast flow and require the
matching finding kind; the unmutated copy must report nothing.

  python qa/qa_mutations.py [--game masala|spike] [--devices iphone_se,iphone_15_land]

The real source is never touched. Exit 1 if any mutation is not caught or the baseline is not clean.
"""

import argparse
import json
import os
import pathlib
import shutil
import subprocess
import sys
import tempfile

import qa_mutations_data as data
import qa_mutations_needles as needles
import qa_mutations_v2 as v2
import qa_mutations_v3 as v3

QA = pathlib.Path(__file__).resolve().parent


def run(copy: pathlib.Path, flow: str, devices: str, out: pathlib.Path, extra: list[str] | None = None) -> list[dict]:
    cmd = [
        sys.executable,
        str(QA / "qa_run.py"),
        str(copy / "index.html"),
        "--flow",
        flow,
        "--devices",
        devices,
        "--out",
        str(out),
        *(extra or []),
    ]
    subprocess.run(
        cmd,
        cwd=QA.parent,
        capture_output=True,
        text=True,
        env={**os.environ, "PYTHONIOENCODING": "utf-8"},
    )
    rep = json.loads((out / "report.json").read_text(encoding="utf-8"))
    res = rep["results"].values()
    return [f for r in res for s in r["states"] for f in s["findings"]] + [
        {"kind": "error", "msg": e} for r in res for e in r["errors"]
    ]


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--game", default="masala", choices=["masala", "masala_v2", "masala_v3", "spike"])
    ap.add_argument("--devices", default="iphone_se")
    ap.add_argument("--only", help="comma list of mutation names to run (substring match)")
    a = ap.parse_args()
    game, flow, muts = {
        "masala": (QA.parent / "masala", "mut_game", data.MASALA),
        "masala_v2": (QA.parent / "masala_v2", "mut_game", v2.MASALA_V2),
        "masala_v3": (QA.parent / "masala_v3", "mut_v3", v3.MASALA_V3),
        "spike": (QA.parent / "feel_spike", "mut_board", data.SPIKE),
    }[a.game]
    if a.only:
        want = [w.strip() for w in a.only.split(",")]
        muts = [m for m in muts if any(w in m[0] for w in want)]
    tmp = pathlib.Path(tempfile.mkdtemp(prefix="qa_mut_"))
    bad, lines = 0, []
    try:
        base = tmp / "base"
        shutil.copytree(game, base)
        f = run(base, flow, a.devices, tmp / "out_base")
        lines.append(
            f"GREEN baseline: {len(f)} findings"
            + (
                ""
                if not f
                else f" <-- expected 0: {[x['kind'] + ' ' + x['msg'][:70] for x in f[:3]]}"
            )
        )
        bad += bool(f)
        for i, (name, kind, edits, *opt) in enumerate(muts):
            o = opt[0] if opt else {}  # {flow, devices, args}: a mutation may need another flow (e.g. real sound)
            copy = tmp / f"m{i}"
            shutil.copytree(game, copy)
            for file, fixed, bug in edits:
                p = copy / file
                src = p.read_text(encoding="utf-8")
                if fixed not in src:
                    raise SystemExit(f"mutation '{name}': text not found in {file}: {fixed[:60]}")
                p.write_text(src.replace(fixed, bug), encoding="utf-8")
            f = run(copy, o.get("flow", flow), o.get("devices", a.devices), tmp / f"out_m{i}", o.get("args"))
            needle = ({**needles.NEEDLE, **v2.NEEDLE, **v3.NEEDLE}.get(name, "")) if a.game != "spike" else ""
            hits = [x for x in f if x["kind"] == kind and needle in x["msg"]]
            bad += not hits
            lines.append(
                f"{'RED ok ' if hits else 'MISSED'} {name}: expected '{kind}', got {sorted({x['kind'] for x in f}) or 'nothing'}"
                + (f" e.g. {hits[0]['msg'][:110]}" if hits else "")
            )
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    print("\n".join(lines))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
