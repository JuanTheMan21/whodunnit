// The torch. An unsolved case is dark, and one round beam wanders over it until a finger or a mouse takes hold of it.
// The page draws each picture twice, dark and lit; this only moves the hole in the dark one (--bx, --by, --br).

const ease = (t) => 1 - (1 - t) ** 4;

/** `scene()` says which picture is on show right now, or null when there is none and the torch can rest. */
export function createTorch(scene, calm) {
  let el = null, w = 0, h = 0, x = 0, y = 0, r = 0, hold = null, wide = false, eye = 0.5, opening = null, frame = 0, held = 0;

  const usual = () => Math.min(w * 0.29, h * 0.24, 210);
  function measure() { ({ clientWidth: w, clientHeight: h } = el); }
  const sized = new ResizeObserver(() => el && measure());

  function take(next) {
    if (el) sized.unobserve(el);
    el = next; hold = null; wide = false; opening = null; r = 0;
    if (!el) return;
    eye = el.closest(".hero") ? 0.62 : 0.5; // where the people stand in this crop
    sized.observe(el); measure(); x = w * 0.3; y = h * eye;
  }
  function draw() { el.style.setProperty("--bx", `${x.toFixed(1)}px`); el.style.setProperty("--by", `${y.toFixed(1)}px`); el.style.setProperty("--br", `${r.toFixed(1)}px`); }

  function tick(t) {
    frame = 0;
    const now = scene();
    if (now !== el) take(now);
    if (!el) return;
    if (opening) {
      const k = Math.min(1, (t - opening.t0) / 620);
      r = opening.from + (Math.hypot(w, h) - opening.from) * ease(k); draw();
      if (k === 1) { opening.done(); return; }
    } else {
      if (hold && !hold.stay && t - held > 2600) hold = null; // a finger has let go: wander again
      const s = t / 1000, to = hold ?? (calm.matches ? { x: w * 0.3, y: h * eye } : { x: w * (0.46 + 0.3 * Math.sin(s * 0.42 - 1)), y: h * (eye + 0.06 * Math.sin(s * 0.71)) });
      const k = calm.matches ? 1 : hold ? 0.2 : 0.03, size = usual() * (wide ? 1.7 : 1);
      x += (to.x - x) * k; y += (to.y - y) * k; r += (size - r) * (calm.matches ? 1 : 0.1); draw();
      if (calm.matches && !hold) return;
    }
    frame = requestAnimationFrame(tick);
  }
  const wake = () => { frame ||= requestAnimationFrame(tick); };

  function point(e) {
    if (!el || opening) return;
    const b = el.getBoundingClientRect(), px = e.clientX - b.left, py = e.clientY - b.top;
    if (px < 0 || py < 0 || px > b.width || py > b.height) { if (hold) hold.stay = false; return; }
    hold = { x: px, y: py, stay: e.pointerType === "mouse" }; held = performance.now(); wake();
  }
  addEventListener("pointermove", point, { passive: true });
  addEventListener("pointerdown", point, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { if (hold) hold.stay = false; });

  return {
    wake,
    /** Play is under the finger: the beam leans in. */
    lean(on) { wide = on; if (el && !opening) wake(); },
    /** Open the beam until the whole room is lit. */
    open() {
      const now = scene(); if (now !== el) take(now);
      if (!el || calm.matches || el.classList.contains("on")) return Promise.resolve();
      return new Promise((done) => { opening = { t0: performance.now(), from: r, done }; wake(); setTimeout(done, 900); });
    },
    /** Back from the game: dark again. */
    reset() { take(null); wake(); },
  };
}

/** The colour of the night over a case, so the whole app can take it. Returns an OKLCH hue and chroma. */
export async function sky(src) {
  const i = new Image(); i.src = src; await i.decode();
  const c = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }), g = c.getContext("2d");
  g.drawImage(i, 0, i.height * 0.05, i.width * 0.5, i.height * 0.15, 0, 0, 1, 1);
  const [R, G, B] = [...g.getImageData(0, 0, 1, 1).data].map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122 * R + 0.5363 * G + 0.0514 * B), m = Math.cbrt(0.2119 * R + 0.6807 * G + 0.1074 * B), s = Math.cbrt(0.0883 * R + 0.2817 * G + 0.63 * B);
  const a = 1.978 * l - 2.4286 * m + 0.4506 * s, b = 0.0259 * l + 0.7828 * m - 0.8087 * s;
  return { hue: Math.round(((Math.atan2(b, a) * 180) / Math.PI + 360) % 360), chroma: Math.min(0.065, Math.max(0.03, Math.hypot(a, b) * 0.8)).toFixed(3) };
}
