"""The robot player: how it looks, walks, taps and checks. noel.py tells it what to do."""

from __future__ import annotations

import socket
import time
from contextlib import contextmanager
from pathlib import Path

from playwright.sync_api import Page

TOUCH = {"has_touch": True, "is_mobile": True}
SCREENS = {
    "desktop": {"viewport": {"width": 1280, "height": 720}},
    "phone": {"viewport": {"width": 390, "height": 844}, "device_scale_factor": 2, **TOUCH},
    "landscape": {"viewport": {"width": 844, "height": 390}, "device_scale_factor": 2, **TOUCH},
}
FLAGS = ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"]
QUESTIONS = ("Where were you", "When did you last speak", "What did you see")
ORDER = """() => Object.keys(noel.C.rooms).flatMap((r) => [
  ...Object.entries(noel.C.suspects).filter(([, s]) => s.now === r).map(([id]) => [id, r]),
  ...Object.entries(noel.C.exhibits).filter(([, x]) => x.room === r).map(([id]) => [id, r])])"""
# the killer, the weapon, a pair that proves nothing and a pair that earns a hint
PLAN = """() => { const C = window.answers, k = C.killer, i = Object.keys(C.suspects).find((s) => s !== k), near = Object.keys(C.near)[0].split('|');
  const e = Object.keys(C.exhibits).find((e) => C.exhibits[e].kind === 'weapon' && e !== C.weapon && !C.near[`${i}.last|${e}`]);
  return [k, C.weapon, [`${i}.last`, e], near, i, Object.keys(C.suspects)]; }"""
OUTSIDE = """() => [...document.querySelectorAll('button, #goal, #card, #caption')].filter((n) => { const r = n.getBoundingClientRect(); if (!r.width || n.closest('.cork, .accuse, #card') && n.id !== 'card') return false; return r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1; }).map((n) => n.id || n.textContent)"""
WIDE = "() => document.documentElement.scrollWidth > innerWidth + 1"
FPS = "async () => { let n = 0; const end = performance.now() + 1500; while (performance.now() < end) { await new Promise(requestAnimationFrame); n++; } return Math.round(n / 1.5); }"


@contextmanager
def alone():
    """Wait for any other robot to finish: two at once have hung this laptop's graphics driver. Holding a port is the
    lock, because the system lets go of it even if a robot is killed."""
    with socket.socket() as turn:
        while True:
            try:
                turn.bind(("127.0.0.1", 8099))
                break
            except OSError:
                time.sleep(2)
        yield


class Play:
    def __init__(self, page: Page, name: str, shots: Path) -> None:
        self.page, self.name, self.shots, self.bad = page, name, shots, []
        page.on("pageerror", lambda e: self.bad.append(f"page error: {e}"))
        page.on("console", lambda m: self.bad.append(m.text) if m.type == "error" else None)

    def shot(self, label: str, wait: int = 0) -> None:
        self.page.wait_for_timeout(wait)
        self.page.screenshot(path=str(self.shots / f"{self.name}_{label}.png"))
        self.bad += [f"{label}: outside the screen: {x}" for x in self.page.evaluate(OUTSIDE)]
        if self.page.evaluate(WIDE):
            self.bad.append(f"{label}: the page scrolls sideways")

    def mode(self, want: str, timeout: int = 9000) -> None:
        self.page.wait_for_function(f"noel.mode === '{want}'", timeout=timeout)

    def press(self, text: str) -> None:
        self.page.locator("#card button", has_text=text).first.click()

    def rim(self, button: str) -> None:
        """Tap a button on its top edge. It sinks when pressed, and taps there used to be lost."""
        box = self.page.locator(button).bounding_box()
        self.page.mouse.move(box["x"] + box["width"] / 2, box["y"] + 0.6)
        self.page.mouse.down()
        self.page.wait_for_timeout(120)
        self.page.mouse.up()

    def visit(self, thing: str, room: str) -> float:
        """Tap a room, then tap the thing itself. The walk must end in its card."""
        start = time.monotonic()
        self.page.locator(f"#rooms button[data-room={room}]").click()
        self.page.wait_for_function("!noel.me.route.length", timeout=9000)
        self.page.wait_for_timeout(350)
        where = f"(() => {{ const t = noel.things().find((t) => t.id === '{thing}'); return noel.screen(t.x, t.y, t.z); }})()"
        x, y = self.page.evaluate(where)
        wide = SCREENS[self.name]["viewport"]["width"]
        for _ in range(4):  # off the screen: walk that way
            if 20 < x < wide - 20:
                break
            # a blind tap on the floor could land on something else, so just walk
            self.page.evaluate(
                f"(() => {{ const t = noel.things().find((t) => t.id === '{thing}'); noel.me.go([t.x, 0.8]); }})()"
            )
            self.page.wait_for_function("!noel.me.route.length", timeout=9000)
            self.page.wait_for_timeout(500)
            x, y = self.page.evaluate(where)
        self.page.mouse.click(x, y)
        self.mode("card")
        title = self.page.locator("#cardtitle").inner_text()
        want = self.page.evaluate(
            f"(noel.C.suspects['{thing}'] ?? noel.C.exhibits['{thing}']).name"
        )
        if title != want:
            self.bad.append(f"tapped {want} but got {title}")
        return time.monotonic() - start

    def test(self, key: str, exhibit: str) -> str:
        if self.page.evaluate("noel.mode") != "board":
            self.page.locator("#openboard").click()
        self.page.locator(f"[data-key='{key}']").click()
        self.page.locator(f"[data-exhibit='{exhibit}']").click()
        self.page.locator("#test").click()
        self.page.wait_for_function("cardtitle.textContent !== 'One moment'", timeout=9000)
        return self.page.locator("#cardtitle").inner_text()


def set_time(play: Play) -> None:
    """Where the watch lied, the player must say when it really happened before anybody can be accused."""
    real = play.page.evaluate("answers.exhibits.BODY.times && answers.exhibits.BODY.reallyAt")
    if not real:
        return
    if play.page.locator("#name").is_enabled():
        play.bad.append("the killer can be named before the real time is known")
    wrong = play.page.evaluate("answers.moment")
    play.page.locator(f"[data-time='{wrong}']").click()
    play.page.locator(".when p", has_text="doesn't fit").wait_for(timeout=9000)
    play.page.locator(f"[data-time='{real}']").click()
    play.page.locator(".plan h3", has_text=real).wait_for(timeout=9000)
    play.shot("33_real_time", 300)


def expect(play: Play, got: str, want: str, what: str) -> None:
    if got != want:
        play.bad.append(f"{what}: expected '{want}', got '{got}'")


def film(play: Play) -> None:
    seen: set[str] = set()
    play.page.wait_for_function("noel.film.on", timeout=9000)  # it waits for its voices
    end = time.monotonic() + 95
    while time.monotonic() < end and play.page.evaluate("noel.film.on"):
        now = play.page.evaluate("noel.film.shot")
        if now and now not in seen:
            seen.add(now)
            play.shot(f"film_{len(seen):02}_{now}", 1500)
            if now == "dark":
                play.shot("film_dark_late", 1700)
            play.page.evaluate("noel.film.hurry()")
        play.page.wait_for_timeout(40)
    outside = play.page.evaluate("noel.C.set === 'church'")
    if len(seen) != 14 + outside:  # 16 shots, three of them close-ups called 'look'
        play.bad.append(f"the film showed {len(seen)} kinds of shot")
