"""Device matrix for the QA harness: WebKit iPhones (Playwright presets) plus two Chromium profiles."""

CHROMIUM_ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]

DEVICES = [
    {"id": "iphone_se", "label": "iPhone SE (WebKit)", "browser": "webkit", "preset": "iPhone SE"},
    {"id": "iphone_15", "label": "iPhone 15 (WebKit)", "browser": "webkit", "preset": "iPhone 15"},
    {
        "id": "iphone_15_land",
        "label": "iPhone 15 landscape (WebKit)",
        "browser": "webkit",
        "preset": "iPhone 15 landscape",
    },
    {
        "id": "desktop_1440",
        "label": "Desktop 1440x800 (Chromium)",
        "browser": "chromium",
        "viewport": {"width": 1440, "height": 800},
        "touch": False,
    },
    {
        "id": "galaxy_s",
        "label": "Galaxy S 360x780 (Chromium, Android)",
        "browser": "chromium",
        "viewport": {"width": 360, "height": 780},
        "touch": True,
        "scale": 3,
        "ua": "Mozilla/5.0 (Linux; Android 14; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36",
    },
    {
        "id": "small_reduced",
        "label": "375x667 reduced motion (Chromium)",
        "browser": "chromium",
        "viewport": {"width": 375, "height": 667},
        "touch": True,
        "reduced_motion": "reduce",
    },
]


def select(ids: str | None) -> list[dict]:
    if not ids:
        return DEVICES
    want = {i.strip() for i in ids.split(",")}
    return [d for d in DEVICES if d["id"] in want]


def context_kwargs(pw, dev: dict) -> dict:
    """Keyword arguments for browser.new_context()."""
    if "preset" in dev:
        kw = dict(pw.devices[dev["preset"]])
        kw.pop("default_browser_type", None)
        return kw
    kw = {"viewport": dev["viewport"], "device_scale_factor": 1}
    if dev.get("touch"):
        kw.update(has_touch=True, is_mobile=True, device_scale_factor=dev.get("scale", 2))
    if dev.get("ua"):
        kw["user_agent"] = dev["ua"]
    if dev.get("reduced_motion"):
        kw["reduced_motion"] = dev["reduced_motion"]
    return kw


def launch(pw, dev: dict, cache: dict):
    """One browser per engine, reused across devices."""
    b = dev["browser"]
    if b not in cache:
        cache[b] = pw.webkit.launch() if b == "webkit" else pw.chromium.launch(args=CHROMIUM_ARGS)
    return cache[b]


def is_touch(dev: dict) -> bool:
    return "preset" in dev or bool(dev.get("touch"))
