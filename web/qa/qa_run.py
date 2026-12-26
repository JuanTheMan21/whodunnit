"""WHODUNIT visual QA runner.

  python qa/qa_run.py <path-to-index.html> --flow spike [--devices iphone_se,desktop_1440] [--sound]

Serves the game's folder over local HTTP (file:// breaks fetch), injects qa/audit.js, drives flows/<flow>.json on every
device, and writes qa/out/<flow>/<device>/NN_<state>.png plus report.json / report.md. Exits 1 on any finding.
"""

import argparse
import functools
import http.server
import json
import pathlib
import shutil
import subprocess
import sys
import threading

import qa_devices
import qa_report
import qa_steps
from playwright.sync_api import sync_playwright

QA = pathlib.Path(__file__).resolve().parent
IGNORED = ("Failed to load resource: the server responded with a status of 404 (File not found)",)


def serve(folder: pathlib.Path) -> tuple[http.server.ThreadingHTTPServer, int]:
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass

    srv = http.server.ThreadingHTTPServer(
        ("127.0.0.1", 0), functools.partial(Quiet, directory=str(folder))
    )
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, srv.server_address[1]


def watch(page, errors: list):
    page.on(
        "console",
        lambda m: m.type == "error"
        and not any(i in m.text for i in IGNORED)
        and errors.append(f"console: {m.text[:200]}"),
    )
    page.on("pageerror", lambda e: errors.append(f"pageerror: {str(e)[:200]}"))
    page.on("requestfailed", lambda r: errors.append(f"request failed: {r.url[:120]} {r.failure}"))
    page.on(
        "response", lambda r: r.status >= 400 and errors.append(f"HTTP {r.status}: {r.url[:120]}")
    )


def run_device(pw, dev, cache, url, flow, out, sound, base):
    browser = qa_devices.launch(pw, dev, cache)
    ctx = browser.new_context(**qa_devices.context_kwargs(pw, dev))
    page, errors = ctx.new_page(), []
    watch(page, errors)
    page.add_init_script(path=str(QA / "audit.js"))
    page.add_init_script(
        "window.addEventListener('unhandledrejection', e => (window.__qa_rej = window.__qa_rej || []).push(String(e.reason)));"
    )
    page.goto(url, timeout=120000)
    page.wait_for_function("() => window.__spike && window.__spike.ready", timeout=120000)
    run = qa_steps.DeviceRun(page, dev, qa_devices.is_touch(dev), out / dev["id"], sound)
    states = run.run(flow)
    errors += [
        f"page: {e}"
        for e in page.evaluate("() => (window.__errors || []).concat(window.__qa_rej || [])")
    ]
    ctx.close()
    return {"label": dev["label"], "states": states, "errors": errors, "fps": run.fps}


def parallel(a, html, flow, out) -> int:
    """Run every device in its own process (own browser, own port), then merge the per-device reports."""
    devices, procs, wave = qa_devices.select(a.devices), [], []
    for d in devices:  # at most 3 browsers at once: software rendering under heavier load starves the animation clock
        part = out / f"_part_{d['id']}"
        cmd = [
            sys.executable,
            str(QA / "qa_run.py"),
            str(html),
            "--flow",
            a.flow,
            "--devices",
            d["id"],
            "--out",
            str(part),
        ]
        p = subprocess.Popen(
            cmd + (["--sound"] if a.sound else []),
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        procs.append((d, part, p))
        wave.append(p)
        if len(wave) == 3:
            wave.pop(0).wait()
    results = {}
    for d, part, p in procs:
        p.wait()
        rep = part / "report.json"
        results[d["id"]] = (
            json.loads(rep.read_text(encoding="utf-8"))["results"][d["id"]]
            if rep.exists()
            else {"label": d["label"], "states": [], "errors": ["runner crashed"], "fps": None}
        )
        if (part / d["id"]).exists():
            shutil.rmtree(out / d["id"], ignore_errors=True)
            shutil.move(str(part / d["id"]), str(out / d["id"]))
        shutil.rmtree(part, ignore_errors=True)
    total = qa_report.write(out, a.flow, devices, results)
    print(f"{total} findings. Report: {out / 'report.md'}")
    return 1 if total else 0


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument(
        "html",
        nargs="?",
        help="page to audit (default: game/index_ffiles.html for ffiles_* flows, else game/index.html)",
    )
    ap.add_argument("--flow", default="spike")
    ap.add_argument("--devices")
    ap.add_argument("--out", help="output folder (default qa/out/<flow>)")
    ap.add_argument(
        "--sound", action="store_true", help="tap 'Sound on' at the gate instead of 'Play silent'"
    )
    ap.add_argument("--parallel", action="store_true", help="one process per device, merged report")
    a = ap.parse_args()
    html = pathlib.Path(
        a.html
        or QA.parent
        / "game"
        / ("index_ffiles.html" if a.flow.startswith("ffiles") else "index.html")
    ).resolve()
    flow, out = (
        qa_steps.load_flow(QA, a.flow),
        (pathlib.Path(a.out) if a.out else QA / "out" / a.flow),
    )
    if a.parallel and len(qa_devices.select(a.devices)) > 1:
        return parallel(a, html, flow, out)
    srv, port = serve(html.parent)
    url = f"http://127.0.0.1:{port}/{html.name}?qa=1"
    devices, results, cache = qa_devices.select(a.devices), {}, {}
    with sync_playwright() as pw:
        for dev in devices:
            print(f"== {dev['label']}", flush=True)
            try:
                results[dev["id"]] = run_device(
                    pw, dev, cache, url, flow, out, a.sound, html.parent
                )
            except Exception as e:
                results[dev["id"]] = {
                    "label": dev["label"],
                    "states": [],
                    "errors": [f"runner: {type(e).__name__}: {str(e)[:300]}"],
                    "fps": None,
                }
        for b in cache.values():
            b.close()
    srv.shutdown()
    total = qa_report.write(out, a.flow, devices, results)
    print(f"{total} findings. Report: {out / 'report.md'}")
    return 1 if total else 0


if __name__ == "__main__":
    sys.exit(main())
