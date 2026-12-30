"""Builds the folder that goes online: the game, the voiced cases, and the calendar that says which case is which day's.

  cd backend && python -m casegen.publish --first 2026-12-28          writes dist/ at the repo root
  cd backend && python -m casegen.publish --first 2026-12-28 --voice  records what is missing first (this PC only)

The answers are split off into a small server function, so a player's browser never holds them.

Only whole cases go in: checked, stocked, and with every one of their lines recorded. Days already in the calendar keep
their case, so publishing again only ever adds days to the end.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import secrets
import shutil
import subprocess
from pathlib import Path

from casegen.nightly import ROOT, STOCK, stocked
from casegen.release import release
from casegen.write_case import TOON, check

DIST = ROOT / "dist"
SPEAKER = Path("C:/Users/juant/Tools/qwen_tts/venv/Scripts/python.exe")


def spoken(case: Path) -> dict[str, str]:
    """Every recording this case plays, and the words it must say."""
    shots = subprocess.run(
        ["node", str(TOON / "src" / "opening.js"), str(case)],
        capture_output=True, check=True, encoding="utf-8", timeout=30,
    )  # fmt: skip
    c = json.loads(case.read_text(encoding="utf-8"))
    out = {s["clip"]: s["say"] for s in json.loads(shots.stdout)}
    for who, s in c["suspects"].items():
        out |= {f"{who}_{k}": s[k] for k in ("hello", "caught", "miss")}
        out |= {f"{who}_{k}": said["line"] for k, said in s["says"].items()}
    return out | {"confession": c["ending"]["confession"]}


def needed(case: Path) -> set[str]:
    """The name of every recording this case plays."""
    return set(spoken(case))


def missing(case: Path, voice: Path = TOON / "voice") -> list[str]:
    """What is not recorded, or was recorded before its words were changed."""
    said = {}
    for home in (voice / "every", voice / case.stem):
        if (home / "words.json").exists():
            said |= json.loads((home / "words.json").read_text(encoding="utf-8"))
    at = lambda k: voice / f"{k}.mp3" if k.startswith("every/") else voice / case.stem / f"{k}.mp3"  # noqa: E731
    return sorted(
        k
        for k, text in spoken(case).items()
        if not at(k).exists() or said.get(k, ["", ""])[1] != text
    )


def calendar(
    old: dict | None, first: str, ready: list[str], alike: dict[str, set[str]] | None = None
) -> dict:
    """Keep every day already promised, then add the new cases, keeping the ones that look alike apart.

    `alike` holds what a player would notice coming back: the place, the victim, the title.
    """
    order, alike = list((old or {}).get("order", [])), alike or {}
    left = [c for c in ready if c not in order]
    while left:
        near = [alike.get(c, set()) for c in order[-5:]]
        clash = lambda c: sum(  # noqa: E731
            (n + 1) * len(alike.get(c, set()) & x)
            for n, x in enumerate(near)  # noqa: B023
        )
        order.append(left.pop(left.index(min(left, key=clash))))
    return {"first": (old or {}).get("first", first), "order": order}


def split(case: Path, salt: str) -> tuple[dict, dict]:
    """The half everybody may read, and the half only the server holds. Secret recordings get unguessable names."""
    who = json.loads(case.read_text(encoding="utf-8"))["suspects"]
    name = lambda k: "s-" + hashlib.sha256(f"{salt}{case.stem}{k}".encode()).hexdigest()[:24]  # noqa: E731
    clips = {k: name(k) for k in (*(f"{i}_caught" for i in who), "confession")}
    run = subprocess.run(
        ["node", str(TOON / "build" / "split_case.mjs"), str(case), json.dumps(clips)],
        capture_output=True, check=True, encoding="utf-8", timeout=30,
    )  # fmt: skip
    halves = json.loads(run.stdout)
    return halves["open"], halves["sealed"]


def put(case: Path, salt: str, site: Path) -> dict:
    """Copy one case into the site, without its answers. Returns the sealed half."""
    open_, sealed = split(case, salt)
    (site / "case").mkdir(parents=True, exist_ok=True)
    (site / "case" / case.name).write_text(json.dumps(open_, ensure_ascii=False), "utf-8")
    home = site / "voice" / case.stem
    home.mkdir(parents=True, exist_ok=True)
    (site / "poster").mkdir(exist_ok=True)
    for name in (f"{case.stem}.webp", f"{case.stem}-wide.webp"):
        shutil.copy2(TOON / "poster" / name, site / "poster")
    keys = sorted(k for k in needed(case) if "/" not in k)
    for k in keys:
        shutil.copy2(
            TOON / "voice" / case.stem / f"{k}.mp3", home / f"{sealed['clips'].get(k, k)}.mp3"
        )
    # the page only needs to know which recordings exist, never what the secret ones say
    listed = {k: 1 for k in keys if k not in sealed["clips"]}
    (home / "words.json").write_text(json.dumps(listed), encoding="utf-8")
    return sealed


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--first", required=True, help="the first day, as 2026-12-28")
    parser.add_argument("--stock", type=Path, default=STOCK)
    parser.add_argument(
        "--restart",
        action="store_true",
        help="before launch only: forget the days already given out",
    )
    parser.add_argument("--voice", action="store_true")
    args = parser.parse_args()
    # never the two cases in web/toon/case: their answers are in the public repo
    files = [args.stock / f"{d['case']}.json" for d in stocked(args.stock)]
    ready = []
    for f in files:
        if problems := check(f):
            print(f"left out {f.stem}: {problems[0]}")
            continue
        if args.voice and missing(f):
            speak = [str(SPEAKER), str(TOON / "build" / "voice.py"), str(f), "--takes", "2"]
            subprocess.run(speak, check=False)
        if gone := missing(f):
            print(f"left out {f.stem}: {len(gone)} lines are not recorded yet")
            continue
        if len(list((TOON / "poster").glob(f"{f.stem}*.webp"))) < 2:
            print(f"left out {f.stem}: it has no poster (web/toon/build/pictures.py cases)")
            continue
        ready.append(f)
    kept = (
        args.stock / "calendar.json"
    )  # beside the stock, so rebuilding dist can never move a promised day
    old = (
        json.loads(kept.read_text(encoding="utf-8"))
        if kept.exists()
        else {"salt": secrets.token_hex(16)}
    )
    if args.restart:
        old = {"salt": old["salt"]}
    site, lib, api = DIST / "site", DIST / "lib", DIST / "functions" / "api"
    if site.exists():  # so a case that was dropped does not linger online
        shutil.rmtree(site)
    for d in (site, lib, api):
        d.mkdir(parents=True, exist_ok=True)
    shutil.copy2(TOON / "index.html", site)
    for name in ("src", "sound", "app"):
        shutil.copytree(TOON / name, site / name, dirs_exist_ok=True)
    release(site)
    shutil.copytree(TOON / "voice" / "every", site / "voice" / "every", dirs_exist_ok=True)
    sealed = {f.stem: put(f, old["salt"], site) for f in ready}
    (lib / "cases.js").write_text(
        f"export const CASES = {json.dumps(sealed, ensure_ascii=False)};\n", "utf-8"
    )
    for name in ("seal.js", "server.js"):
        shutil.copy2(TOON / "src" / name, lib)
    shutil.copy2(TOON / "src" / "ask.js", api)
    (DIST / "package.json").write_text('{ "type": "module" }\n', encoding="utf-8")
    cases = {f.stem: json.loads(f.read_text(encoding="utf-8")) for f in ready}
    alike = {k: {c.get("world", k), c["victim"]["look"], c["title"]} for k, c in cases.items()}
    plan = calendar(old, args.first, [f.stem for f in ready], alike)
    about = {k: [c["title"], c["tagline"]] for k, c in cases.items()}
    args.stock.mkdir(parents=True, exist_ok=True)
    kept.write_text(json.dumps(plan | {"salt": old["salt"]}), encoding="utf-8")
    (site / "days.json").write_text(json.dumps(plan | {"about": about}) + "\n", encoding="utf-8")
    size = sum(p.stat().st_size for p in DIST.rglob("*") if p.is_file()) / 1e6
    print(f"{len(plan['order'])} days ready from {plan['first']}, {size:.0f} MB in {DIST}")


if __name__ == "__main__":
    main()
