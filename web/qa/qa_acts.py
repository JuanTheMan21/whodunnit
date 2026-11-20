"""Low-level actions for one device page: screenshots, taps, drags, torch aiming, evals. DeviceRun (qa_steps.py) adds the step loop."""

import pathlib


class Acts:
    def __init__(self, page, dev: dict, touch: bool, out: pathlib.Path, sound: bool):
        self.page, self.dev, self.touch, self.out, self.sound = page, dev, touch, out, sound
        self.n, self.states, self.fps = 0, [], None
        out.mkdir(parents=True, exist_ok=True)
        for old in out.glob("*.png"):  # a rerun must not leave screenshots of an older flow behind
            old.unlink()

    # ---- helpers -------------------------------------------------------------------------
    def shot(self, label: str) -> tuple[str, bytes]:
        self.n += 1
        name = f"{self.n:02d}_{label}.png"
        png = self.page.screenshot(scale="css")
        (self.out / name).write_bytes(png)
        return name, png

    def ev(self, js: str, arg=None):
        return self.page.evaluate(js, arg) if arg is not None else self.page.evaluate(js)

    def tap_xy(self, x: float, y: float):
        if self.touch:
            self.page.touchscreen.tap(x, y)
        else:
            self.page.mouse.click(x, y)

    def target(self, t: str) -> dict | None:
        return self.ev("(t) => window.__qa.target(t)", t)

    # ---- actions -------------------------------------------------------------------------
    def act(self, s: dict, findings: list):
        if "call" in s:
            self.ev("([n, a]) => window.__qa.step(n, ...a)", [s["call"], s.get("args", [])])
        act = s.get("act")
        if act == "tap" and "sel" in s:
            sel = s["sel"].replace("#go-silent", "#go-sound") if self.sound else s["sel"]
            loc = self.page.locator(sel)
            loc.tap(force=True) if self.touch else loc.click(force=True)
        elif act == "tap" and "at" in s:  # tap a viewport fraction (used to tap a modal's scrim)
            vw, vh = self.page.viewport_size["width"], self.page.viewport_size["height"]
            self.tap_xy(s["at"][0] * vw, s["at"][1] * vh)
        elif act == "tap":
            t = self.target(s["target"])
            if not t:
                findings.append({"kind": "step", "msg": f"target {s['target']} not found"})
                return
            if s.get("torch"):
                self.aim_torch(t)
            self.tap_xy(t["x"], t["y"])
        elif act == "drag":
            vw, vh = self.page.viewport_size["width"], self.page.viewport_size["height"]
            (fx, fy), (tx, ty) = s["from"], s["to"]
            self.ev(
                "([a, b, c, d]) => window.__qa.drag(a, b, c, d, 14)",
                [fx * vw, fy * vh, tx * vw, ty * vh],
            )
        elif act == "viewport":  # swap width and height: an orientation change (or resize back)
            vs = self.page.viewport_size
            self.page.set_viewport_size({"width": vs["height"], "height": vs["width"]})
        elif act == "drag_target":
            a, b = self.target(s["from_target"]), self.target(s["to_target"])
            if not a or not b:
                findings.append(
                    {
                        "kind": "step",
                        "msg": f"drag target missing: {s['from_target']} -> {s['to_target']}",
                    }
                )
                return
            if self.touch:
                self.ev(
                    "([a, b, c, d]) => window.__qa.drag(a, b, c, d, 14)",
                    [a["x"], a["y"], b["x"], b["y"] + 48],
                )
            else:  # a mouse drag: the real press, move and release
                self.page.mouse.move(a["x"], a["y"])
                self.page.mouse.down()
                self.page.mouse.move(b["x"], b["y"], steps=14)
                self.page.mouse.up()
        elif act == "eval" and "assert" in s:
            r = self.ev(s["js"])
            res = self.ev("([r, f]) => (0, eval)(f)(r)", [r, s["assert"]])
            if res is not True:
                findings.append(
                    {"kind": s.get("kind", "assert"), "msg": f"{s['js'][:80]} -> {str(res)[:200]}"}
                )
        elif act == "eval":
            got = self.ev(s["js"])
            if got != s["expect"]:
                findings.append(
                    {"kind": "step", "msg": f"{s['js']} -> {got!r}, expected {s['expect']!r}"}
                )

    def aim_torch(self, t: dict):
        """Move the torch over the target (a touch drag puts it 60 px above the finger), then let it ease in."""
        if self.touch:
            vw, vh = self.page.viewport_size["width"], self.page.viewport_size["height"]
            self.ev(
                "([a, b, c, d]) => window.__qa.drag(a, b, c, d, 14)",
                [vw / 2, vh * 0.6, t["x"], t["fy"]],
            )
        else:
            self.page.mouse.move(t["x"], t["y"], steps=10)
        self.page.wait_for_timeout(700)
