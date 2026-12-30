"""The whole night in one command: top up the stock, record, publish, put it online, and play it there.

  cd backend && python -m casegen.tonight            does whatever is needed; most nights that is one new case
  cd backend && python -m casegen.tonight --look     only says how many days are left and what it would do

It keeps AHEAD days of finished cases in hand, so a night when the models are busy or this PC is off costs nothing. Any
step that fails stops the night before the site is touched, and players keep what is already online. The voices need this
PC's graphics card, which is why it runs here; .github/workflows/watch.yml looks at the live site every day from outside.
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import urllib.request
from collections.abc import Callable
from contextlib import contextmanager
from datetime import date, datetime
from pathlib import Path

from casegen.nightly import ROOT
from casegen.publish import DIST
from casegen.stock import stocked
from casegen.write_case import TOON

LIVE = ROOT / "casegen_out" / "drafts"  # the cases that are online, and their calendar
LOG = ROOT / "casegen_out" / "tonight.jsonl"
SITE = "https://whodunit-daily.pages.dev/"
AHEAD, MOST = 21, 2  # days to keep in hand; new cases in one night
FIRST_SEED = 7000
GAME = "http://localhost:8091/"


class Stopped(Exception):
    """A step failed. The site has not been changed."""


def days_ahead(calendar: dict, today: date) -> int:
    """How many days after today already have a case of their own."""
    gone = (today - date.fromisoformat(calendar["first"])).days
    return len(calendar["order"]) - 1 - gone


def wanted(ahead: int) -> int:
    return min(MOST, max(0, AHEAD - ahead))


def run(name: str, cmd: list[str], cwd: Path, hours: float = 1) -> str:
    """One step. Its output is kept only if it fails."""
    print(f"{datetime.now():%H:%M} {name}", flush=True)
    env = os.environ | {"PYTHONIOENCODING": "utf-8", "WRANGLER_HIDE_BANNER": "true"}
    try:
        done = subprocess.run(
            cmd, cwd=cwd, env=env, timeout=hours * 3600, capture_output=True, encoding="utf-8",
            errors="replace", stdin=subprocess.DEVNULL, check=False,
        )  # fmt: skip
    except (subprocess.TimeoutExpired, OSError) as exc:
        raise Stopped(f"{name}: {exc}"[:400]) from exc
    if done.returncode:
        raise Stopped(f"{name}: {(done.stdout + done.stderr)[-400:]}")
    return done.stdout


def get(url: str) -> bytes:
    ask = urllib.request.Request(url, headers={"User-Agent": "whodunit-night"})
    with urllib.request.urlopen(ask, timeout=30) as r:
        return r.read()


@contextmanager
def served():
    """The game on port 8091 for the robots, started here only if nobody serves it already."""
    npx = shutil.which("npx") or "npx"
    mine = None
    try:
        get(GAME)
    except OSError:
        mine = subprocess.Popen(
            [npx, "http-server", str(TOON), "-p", "8091", "-c-1", "-s"], stdin=subprocess.DEVNULL
        )
        time.sleep(6)
    try:
        yield
    finally:
        if mine:  # npx starts node as a child, so the whole tree has to go
            subprocess.run(["taskkill", "/PID", str(mine.pid), "/T", "/F"], capture_output=True, check=False)  # fmt: skip


def posters(py: str) -> None:
    """A picture of every case that has none, taken from the game."""
    new = [d["case"] for d in stocked(LIVE) if not (TOON / "poster" / f"{d['case']}-wide.webp").exists()]  # fmt: skip
    if new:
        with tempfile.TemporaryDirectory() as t:
            for c in new:
                shutil.copy2(LIVE / f"{c}.json", t)
            run(f"take {len(new)} posters", [py, str(TOON / "build" / "pictures.py"), "cases", t], ROOT)  # fmt: skip


def online(today: date) -> None:
    """What players get is what was just built, and the robot can play today's case there."""
    built = json.loads((DIST / "site" / "days.json").read_text(encoding="utf-8"))
    for wait in (10, 30, 60, 0):
        if json.loads(get(f"{SITE}days.json?{time.time():.0f}"))["order"] == built["order"]:
            break
        if not wait:
            raise Stopped("the site still shows the old calendar")
        time.sleep(wait)
    gone = (today - date.fromisoformat(built["first"])).days
    case = built["order"][gone % len(built["order"])]
    with tempfile.TemporaryDirectory() as shots:
        noel = [sys.executable, str(TOON / "test" / "noel.py"), shots, "phone", f"case={case}", f"port={SITE}"]  # fmt: skip
        for left in (1, 0):  # an update takes a few minutes to reach every corner
            time.sleep(120)
            try:
                if ": PASS" in run("play today's case on the live site", noel, ROOT):
                    return
            except Stopped:
                if not left:
                    raise
        raise Stopped("the robot did not finish today's case on the live site")


def shown(calendar: dict) -> set[str]:
    """The cases that are really online. The calendar is written before the upload, so after a failed one it is ahead."""
    try:
        return set(json.loads(get(f"{SITE}days.json?{time.time():.0f}"))["order"])
    except (OSError, ValueError, KeyError):
        return set(calendar["order"])


def night(today: date, report: dict, step: Callable = run) -> None:
    py, backend = sys.executable, ROOT / "backend"
    calendar = json.loads((LIVE / "calendar.json").read_text(encoding="utf-8"))
    report["ahead"] = ahead = days_ahead(calendar, today)
    promised = shown(calendar)
    # finished on an earlier night that stopped before the site: those go out first
    waiting = lambda: [d["case"] for d in stocked(LIVE) if d["case"] not in promised]  # noqa: E731
    have, early = len(stocked(LIVE)), len(waiting())
    report["wanted"] = short = max(0, wanted(ahead) - early)
    with served():
        if short:
            more = [py, "-m", "casegen.nightly", "--stock", str(LIVE), "--until", str(have + short),
                    "--tries", str(short * 4), "--first-seed", str(FIRST_SEED)]  # fmt: skip
            step(f"write up to {short} cases", more, backend, 8)
        report["made"] = len(stocked(LIVE)) - have
        if not waiting():
            return
        posters(py)
        out = step("record and build", [py, "-m", "casegen.publish", "--first", calendar["first"],
                   "--stock", str(LIVE), "--voice"], backend, 6)  # fmt: skip
        if "left out" in out:
            raise Stopped(out[-400:])
        npx = shutil.which("npx") or "npx"
        step("put it online", [npx, "wrangler", "pages", "deploy", "site", "--project-name", "whodunit-daily",
             "--branch", "main", "--commit-dirty=true"], DIST, 0.5)  # fmt: skip
        online(today)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--look", action="store_true")
    args = parser.parse_args()
    today = date.today()
    if args.look:
        ahead = days_ahead(json.loads((LIVE / "calendar.json").read_text(encoding="utf-8")), today)
        print(f"{ahead} days in hand; tonight would write {wanted(ahead)} cases")
        return
    with (
        socket.socket() as turn
    ):  # one night at a time; the system lets go of it even after a crash
        try:
            turn.bind(("127.0.0.1", 8098))
        except OSError:
            sys.exit("a night is already running")
        report = {"day": today.isoformat(), "outcome": "done"}
        try:
            night(today, report)
        except Exception as exc:
            report |= {"outcome": "stopped", "why": f"{type(exc).__name__}: {exc}"[:500]}
        with LOG.open("a", encoding="utf-8") as f:
            f.write(json.dumps(report, ensure_ascii=False) + "\n")
        print(json.dumps(report, ensure_ascii=False))
        sys.exit(report["outcome"] != "done")


if __name__ == "__main__":
    main()
