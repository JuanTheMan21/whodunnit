"""The robot player: opens the real game in a real browser and plays one case from the film to the arrest."""

from __future__ import annotations

import os
import re
import subprocess
import sys
from pathlib import Path

from casegen.write_case import TOON


def play(case: Path, shots: Path) -> list[str]:
    """As `played`, but a dead browser says nothing about the case, so it gets one more go, and a line in the output."""
    bad = played(case, shots)
    if bad and re.search("Target crashed|Connection closed", bad[0]):
        print(f"the browser crashed on {case.stem}: playing it again", file=sys.stderr, flush=True)
        bad = played(case, shots)
    return bad or unseen(case)


def unseen(case: Path) -> list[str]:
    """Anything a clue describes that a player could not see on the object."""
    look = [sys.executable, str(TOON / "test" / "drawn.py"), str(case)]
    done = subprocess.run(look, capture_output=True, encoding="utf-8", timeout=900, check=False)
    return [] if done.returncode == 0 else [(done.stdout + done.stderr)[-600:]]


def played(case: Path, shots: Path) -> list[str]:
    """The robot plays the whole case on two screens. Returns what went wrong."""
    robot = [sys.executable, str(TOON / "test" / "noel.py"), str(shots), "phone", "desktop"]
    try:
        done = subprocess.run(
            [*robot, f"case={case}"],
            capture_output=True,
            encoding="utf-8",
            errors="replace",  # one odd character in an error message must not end the night
            env=os.environ | {"PYTHONIOENCODING": "utf-8"},
            timeout=900,  # it may first wait its turn behind another robot
            check=False,
        )
    except subprocess.TimeoutExpired:
        return ["the robot never finished"]
    passed = len(re.findall(r": PASS", done.stdout))
    return [] if done.returncode == 0 and passed == 2 else [(done.stdout + done.stderr)[-600:]]
