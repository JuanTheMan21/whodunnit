"""Runs one flow (list of steps from flows/<name>.json) on one device page, auditing every settled state.

Step fields (all optional except name):
  act        tap | drag | eval | call-only (default)   how the step starts
  sel        CSS selector to tap              target   "scene.key" from window.__qa.target
  torch      true: aim the torch at the target first (search scene)
  call/args  window.__qa.step(call, ...args)
  from/to    drag between viewport fractions  js/expect  eval a JS expression, expect its value (or js + assert: a JS arrow
             (r) => true | "failure message" run on the result)    drag_target  real touch drag from_target -> to_target (scene targets)
  exit       true: also require that no voice clip is playing and no tween targets a dead object (the scene just changed)
  scene_change  true: also shoot 300 ms after the scene switches
  wait       settled (default) | scene:<name> | none      mark/mark_shot  pause at a mark, shoot, resume
  shot       false: no screenshot/state  audit  false to skip the audit          early      [ms, [kinds]] audit + shot before settling
  act viewport swaps the viewport width and height; initial_view may list device ids.
  fps        true: measure fps over 2 s       only       list of device ids that run this step
"""

import json
import pathlib

import qa_acts
import qa_pixels

SETTLE_MS = 80000


class DeviceRun(qa_acts.Acts):
    # ---- one step ------------------------------------------------------------------------
    def run_step(self, s: dict):
        if s.get("only") and self.dev["id"] not in s["only"]:
            return
        page, findings, name = self.page, [], s["name"]
        self.ev(
            "() => { window.__qa.snapshot && window.__qa.snapshot(); window.__qa_settled = false; window.__qa_mark = null; }"
        )
        before = self.ev("() => window.__qa_scene || null")
        self.act(s, findings)
        if s.get("scene_change"):
            try:
                page.wait_for_function("(b) => window.__qa_scene !== b", arg=before, timeout=8000)
                page.wait_for_timeout(300)
                self.shot(f"{name}_t300")  # 300 ms after the scene change: the transition frame
            except Exception:
                findings.append({"kind": "step", "msg": "scene did not change"})
        if s.get("mark"):
            page.wait_for_function("(m) => window.__qa_mark === m", arg=s["mark"], timeout=20000)
            self.shot(s.get("mark_shot", name + "_mark"))
            self.ev("() => window.__qa.step('board.resume')")
        if s.get("early"):
            page.wait_for_timeout(s["early"][0])
            f, png = self.shot(name + "_early")
            kinds = set(s["early"][1])
            early = [
                x
                for x in self.ev("() => window.__qa.audit()")
                if x["kind"] in kinds and x["kind"] != "not-settled"
            ]
            self.states.append({"name": name + "_early", "file": f, "findings": early})
        wait = s.get("wait", "settled")
        try:
            if wait == "settled":
                page.wait_for_function("() => window.__qa_settled === true", timeout=SETTLE_MS)
                for _ in range(
                    3
                ):  # stay settled: a late settle from the step before must not count
                    page.wait_for_timeout(250)
                    if not self.ev("() => window.__qa_settled === true"):
                        page.wait_for_function(
                            "() => window.__qa_settled === true", timeout=SETTLE_MS
                        )
            elif wait.startswith("scene:"):
                page.wait_for_function(
                    "(w) => window.__qa_scene === w", arg=wait[6:], timeout=SETTLE_MS
                )
        except Exception:
            findings.append({"kind": "never-settled", "msg": f"scene never settled after '{name}'"})
        page.wait_for_timeout(120)
        if s.get("shot") is False:
            if findings:  # an assertion step without a screenshot must still report its findings
                self.states.append({"name": name, "file": None, "findings": findings})
            return
        f, png = self.shot(name)
        if s.get("audit", True) and wait == "settled":
            findings += self.ev(
                "(o) => window.__qa.audit(o)",
                {**self.audit_opts, "partial": self.initial_view(s), "exit": bool(s.get("exit"))},
            )
        if wait == "settled":
            findings += self.stale(png)
        if s.get("fps"):
            self.fps = round(self.ev("() => window.__qa.fps(2000)"), 1)
        self.states.append({"name": name, "file": f, "findings": findings})

    def initial_view(self, s: dict) -> bool:
        """initial_view: true, or a list of device ids (a phone's board is a scroll surface; a wide screen's must fit)."""
        iv = s.get("initial_view")
        return self.dev["id"] in iv if isinstance(iv, list) else bool(iv)

    def stale(self, png: bytes) -> list:
        """Stale frame: wipe/flash colour covers >2% AND hiding the overlays changes the picture by >2%."""
        sus = qa_pixels.suspicious(png)
        if not sus:
            return []
        op = self.ev(
            "() => Math.max(...['#wipe', '#flash'].map((s) => parseFloat(getComputedStyle(document.querySelector(s)).opacity)))"
        )
        if (
            op < 0.01
        ):  # overlays fully transparent: matching colours are the art's own, not a stale frame
            return []
        self.ev(
            "() => document.querySelectorAll('#wipe, #flash').forEach((e) => (e.style.visibility = 'hidden'))"
        )
        clean = self.page.screenshot(scale="css")
        self.ev(
            "() => document.querySelectorAll('#wipe, #flash').forEach((e) => (e.style.visibility = ''))"
        )
        again = self.page.screenshot(
            scale="css"
        )  # same screen, overlays shown: measures ambient motion between shots
        d = qa_pixels.changed(png, clean) - qa_pixels.changed(png, again)
        return (
            [
                {
                    "kind": "stale-frame",
                    "msg": f"{'/'.join(sus)} overlay still changes {d:.1f}% of the screen after settling",
                }
            ]
            if d > qa_pixels.LIMIT
            else []
        )

    def run(self, flow: dict):
        self.audit_opts = flow.get(
            "audit_opts", {}
        )  # flow-level audit options, e.g. {"tiny": false} for an older prototype
        for s in flow["steps"]:
            try:
                self.run_step(s)
            except Exception as e:  # a crashed step is a finding, not a harness crash
                self.states.append(
                    {
                        "name": s["name"],
                        "file": None,
                        "findings": [
                            {"kind": "step", "msg": f"{type(e).__name__}: {str(e)[:200]}"}
                        ],
                    }
                )
        return self.states


def load_flow(qa_dir: pathlib.Path, name: str) -> dict:
    return json.loads((qa_dir / "flows" / f"{name}.json").read_text(encoding="utf-8"))
