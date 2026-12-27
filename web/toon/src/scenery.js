// Painted backdrops, one per back wall, drawn like a cartoon cel: flat colours and one fat ink line.
// Every painter gets (p, W, H, wall): p is the brush below, 100 units to a metre, y runs down from the ceiling.
// The lowest 80 units sit behind the skirting, so nothing important goes there.
import * as THREE from "three";
import { INK } from "./style.js";

const css = (c, dim = 1) => (c.startsWith("#") ? c : `#${new THREE.Color(INK[c]).multiplyScalar(dim).getHexString()}`);
// every murder is at night, so every view outside is a night view
const NIGHT = "#26439a", DUSK = "#4b3f9c", CLOUD = "#8f9bd8";
const LINE = "#1d1030";

function brush(g) {
  const p = {
    g,
    shape(fill, draw, line = 5) { g.beginPath(); draw(g); if (fill) { g.fillStyle = css(fill); g.fill(); } if (line) { g.lineWidth = line; g.strokeStyle = LINE; g.lineJoin = g.lineCap = "round"; g.stroke(); } },
    rect: (fill, x, y, w, h, line, r = 0) => p.shape(fill, () => g.roundRect(x, y, w, h, r), line),
    disc: (fill, x, y, rx, ry = rx, line, turn = 0) => p.shape(fill, () => g.ellipse(x, y, rx, ry, turn, 0, 7), line),
    poly: (fill, pts, line) => p.shape(fill, () => { pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); }, line),
    path: (pts, w = 5, color = LINE) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineWidth = w; g.strokeStyle = css(color); g.lineCap = "round"; g.stroke(); },
    /** A hilly band from height y down to the floor. */
    hills(fill, y, tall, wide, W, H, shift = 0, line = 5) { p.shape(fill, () => { g.moveTo(-20, H + 20); g.lineTo(-20, y); for (let x = -20; x < W + 20; x += 8) g.lineTo(x, y - Math.abs(Math.sin((x + shift) / wide)) * tall); g.lineTo(W + 20, H + 20); g.closePath(); }, line); },
    inside(draw, then) { g.save(); g.beginPath(); draw(g); g.clip(); then(); g.restore(); },
    /** The same scatter every time, so a wall never changes between two visits. */
    each(n, fn) { for (let i = 0; i < n; i++) fn(i, ((i * 7919) % 101) / 101, ((i * 5323 + 37) % 97) / 97); },
  };
  return p;
}
const sheet = (p, W, H, fill) => p.rect(fill, -10, -10, W + 20, H + 20, 0);
const cloud = (p, x, y, s) => p.shape(CLOUD, (g) => { g.moveTo(x - 60 * s, y); g.arc(x - 35 * s, y - 12 * s, 26 * s, 2.6, 5); g.arc(x, y - 26 * s, 34 * s, 3.6, 5.9); g.arc(x + 38 * s, y - 10 * s, 26 * s, 4.4, 7); g.closePath(); });
const leaf = (p, x, y, long, turn, fill) => { p.g.save(); p.g.translate(x, y); p.g.rotate(turn); p.shape(fill, (g) => { g.moveTo(0, 0); g.quadraticCurveTo(long * 0.5, -long * 0.3, long, 0); g.quadraticCurveTo(long * 0.5, long * 0.3, 0, 0); }); p.path([[8, 0], [long * 0.8, 0]], 3); p.g.restore(); };
/** The same view through a row of windows, so half the outside worlds cost one line each. */
function windows(p, W, n, wide, y, tall, round, view) {
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) * W) / n - wide / 2, r = round ? wide / 2 : 14, frame = (k) => p.g.roundRect(x - k, y - k, wide + 2 * k, tall + 2 * k, r + k);
    p.shape("cream", () => frame(15)); p.inside(() => frame(0), view); p.shape(null, () => frame(0));
  }
}
const waves = (p, W, H, y) => { sheet(p, W, H, NIGHT); p.hills("navy", y + 14, 12, 28, W, H); p.hills("#1c3f86", y + 60, 12, 36, W, H, 40); };
const street = (p, W, H, low) => {
  sheet(p, W, H, "#26439a"); p.disc("cream", W * 0.78, 70, 34);
  p.each(Math.ceil(W / 70), (i, a, b) => {
    const top = low - 60 - a * 170, x = i * 74 - 10;
    p.rect(["plum", "navy", "teal"][i % 3], x, top, 80, H);
    for (let y = top + 18, r = 0; y < H - 90; y += 34, r++) for (const k of [0, 1]) if ((i + r * 2 + k) % 5) p.rect(b > 0.5 ? "turmeric" : "cream", x + 14 + k * 30, y, 18, 18, 0);
  });
};
const snowfield = (p, W, H, y) => { sheet(p, W, H, "#26439a"); p.hills("sky", y + 40, 70, 95, W, H); p.hills("white", y + 95, 34, 70, W, H, 50); p.each(40, (_i, a, b) => p.disc("white", a * W, b * H, 4, 4, 0)); };

const PAINT = {
  portholes(p, W, H) { p.each(5, (i) => p.path([[0, 60 + i * 95], [W, 60 + i * 95]], 3)); windows(p, W, Math.round(W / 230), 110, 95, 110, true, () => waves(p, W, H, 150)); },
  sea(p, W, H) { waves(p, W, H, H * 0.5); p.disc("cream", W * 0.86, 84, 38); cloud(p, W * 0.25, 110, 1.2); cloud(p, W * 0.7, 160, 0.9); p.rect("white", W * 0.5 + 30, H * 0.44, 34, 36); p.poly("chilli", [[W * 0.5, H * 0.51], [W * 0.5 + 90, H * 0.51], [W * 0.5 + 72, H * 0.59], [W * 0.5 + 14, H * 0.59]]); },
  jungle(p, W, H) {
    sheet(p, W, H, "#1f5a63"); p.disc("cream", W * 0.7, 90, 38); p.hills("#1f7a4a", H * 0.5, 70, 80, W, H);
    p.each(Math.ceil(W / 150), (i, a) => { const x = i * 160 + a * 60; p.poly("brown", [[x - 28, H], [x - 16, -10], [x + 16, -10], [x + 28, H]]); });
    p.hills("#14603a", H * 0.78, 60, 46, W, H, 30);
    p.each(Math.ceil(W / 34), (i, a, b) => leaf(p, i * 36, -6, 90 + a * 60, 0.7 + b * 1.7, i % 2 ? "leaf" : "teal"));
    p.each(4, (i, a) => p.disc(i % 2 ? "chilli" : "pink", W * (0.1 + a * 0.8), H * 0.72 - i * 14, 15));
  },
  canvas(p, W, H) {
    p.each(Math.ceil(W / 90), (i) => { if (i % 2) p.rect("white", i * 90, -10, 90, H + 20, 0); p.path([[i * 90, 0], [i * 90, H]], 3); });
    p.rect("brown", -10, -10, W + 20, 36);
    p.each(Math.ceil(W / 90), (i) => p.shape("chilli", (g) => { g.moveTo(i * 90, 26); g.arc(i * 90 + 45, 26, 45, Math.PI, 0, true); g.closePath(); }));
  },
  treetops(p, W, H) { sheet(p, W, H, NIGHT); p.disc("cream", W * 0.56, 76, 36); cloud(p, W * 0.3, 100, 1.1); cloud(p, W * 0.8, 170, 0.8); p.hills("#1f5f8a", H * 0.5, 80, 110, W, H); p.hills("#1f7a4a", H * 0.66, 60, 60, W, H, 20); p.hills("#14603a", H * 0.8, 44, 36, W, H, 50); for (const [k, y] of [[0.5, 120], [0.58, 150]]) p.path([[W * k - 22, y - 10], [W * k, y], [W * k + 22, y - 10]]); },
  stars(p, W, H) {
    sheet(p, W, H, "#15204f");
    p.each(Math.ceil(W / 7), (i, a, b) => p.disc(i % 6 ? "white" : "turmeric", a * W, ((b * 53) % 1) * H, i % 9 ? 3 : 6, undefined, 0));
    const x = W * 0.68, y = H * 0.42;
    p.disc("#c8462c", x, y, 115);
    p.inside((g) => g.arc(x, y, 112, 0, 7), () => { p.disc("#a93520", x - 40, y - 30, 26, 16, 0); p.disc("#a93520", x + 44, y + 34, 38, 20, 0); p.disc("#e2694a", x + 20, y - 62, 60, 16, 0); });
    const n = Math.round(W / 220);
    for (let i = 0; i <= n; i++) p.rect("steel", (i * W) / n - 13, -10, 26, H + 20);
    p.rect("steel", -10, -10, W + 20, 42);
  },
  podwall(p, W, H) { sheet(p, W, H, "steel"); const n = Math.round(W / 150), w = W / n; for (let i = 0; i < n; i++) { const x = i * w; p.rect(i % 2 ? "white" : "cream", x + 10, 24, w - 20, H * 0.42, 5, 22); p.rect(i % 2 ? "teal" : "sky", x + 10, H * 0.42 + 44, w - 20, H * 0.3, 5, 22); p.disc("chilli", x + 36, 50, 7); p.disc("turmeric", x + 58, 50, 7); } p.path([[0, H * 0.42 + 34], [W, H * 0.42 + 34]], 12, "chilli"); },
  panels(p, W, H, wall) { const n = Math.round(W / 130), w = W / n; for (let i = 0; i < n; i++) for (const y of [40, H * 0.34 + 64]) p.rect(css(wall, 0.72), i * w + 14, y, w - 28, H * 0.34, 5, 6); p.rect("turmeric", -10, 8, W + 20, 16); },
  portraits(p, W, H, wall) {
    for (let x = 0; x < W; x += 52) p.rect(css(wall, 0.82), x, -10, 26, H + 20, 0);
    const n = Math.round(W / 210);
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * W) / n, y = 135 + (i % 2) * 22;
      p.rect("turmeric", x - 62, y - 80, 124, 160, 6, 8); p.rect(["teal", "chilli", "leaf"][i % 3], x - 46, y - 64, 92, 128);
      p.inside((g) => g.rect(x - 46, y - 64, 92, 128), () => { p.disc("ink", x, y + 72, 44, 40); p.disc(["skinA", "skinC", "skinB"][i % 3], x, y, 28, 34); p.disc("ink", x, y - 28, 30, 13); p.path([[x - 16, y + 12], [x, y + 6], [x + 16, y + 12]], 7); for (const k of [-10, 10]) p.disc("white", x + k, y - 5, 6); });
    }
  },
  planks(p, W, H, wall) { p.each(Math.ceil(W / 62), (i, a) => { p.rect(css(wall, i % 2 ? 1 : 0.86), i * 62, -10, 62, H + 20, 4); p.disc("ink", i * 62 + 31, 60 + a * 140, 4, 7, 0); }); p.rect("brown", -10, 96, W + 20, 22); p.disc("chilli", W * 0.5, 170, 48); for (const a of [0.8, 2.4, 3.9, 5.5]) p.disc("white", W * 0.5 + Math.cos(a) * 36, 170 + Math.sin(a) * 36, 11, 11, 0); p.disc(css(wall), W * 0.5, 170, 24); },
  boards(p, W, H, wall) { p.each(Math.ceil(W / 62), (i, a) => { p.rect(css(wall, i % 2 ? 1 : 0.86), i * 62, -10, 62, H + 20, 4); p.disc("ink", i * 62 + 31, 60 + a * 140, 4, 7, 0); }); p.rect("brown", -10, 96, W + 20, 22); },
  nightsky(p, W, H) { sheet(p, W, H, "#1b2a63"); p.each(Math.ceil(W / 14), (i, a, b) => p.disc(i % 5 ? "white" : "turmeric", a * W, ((b * 53) % 1) * H * 0.6, i % 7 ? 3 : 6, undefined, 0)); p.disc("cream", W * 0.72, 92, 44); p.hills("navy", H * 0.62, 40, 90, W, H); p.hills("teal", H * 0.72, 26, 60, W, H, 40); },
  river(p, W, H) { sheet(p, W, H, DUSK); p.disc("cream", W * 0.35, H * 0.38, 52); p.hills("plum", H * 0.44, 50, 100, W, H); p.hills("#14603a", H * 0.5, 30, 44, W, H, 30); p.rect("#2f6fc4", -10, H * 0.52, W + 20, H); p.each(12, (_i, a, b) => { const y = H * 0.57 + b * H * 0.2; p.path([[a * W, y], [a * W + 50, y]], 5, "white"); }); },
  riverwindow(p, W, H, wall) { p.each(Math.ceil(W / 60), (i) => p.disc(css(wall, 0.84), i * 60 + 30, 40 + (i % 2) * 260, 10, 10, 0)); windows(p, W, Math.max(2, Math.round(W / 300)), 170, 75, 150, false, () => { sheet(p, W, H, NIGHT); p.disc("cream", W * 0.5, 105, 20); p.hills("#14603a", 165, 30, 40, W, H); p.rect("#1f5f8a", -10, 175, W + 20, H); }); },
  skyline(p, W, H) { windows(p, W, Math.max(1, Math.round(W / 380)), 280, 60, 190, false, () => street(p, W, H, 230)); },
  city(p, W, H) { street(p, W, H, H * 0.62); const wire = (x) => 60 + Math.abs(Math.sin((x / W) * Math.PI * 2)) * 44; p.path(Array.from({ length: 40 }, (_, i) => [(i * W) / 39, wire((i * W) / 39)])); p.each(Math.round(W / 60) + 1, (i) => p.disc(["chilli", "turmeric", "pink", "sky"][i % 4], i * 60, wire(i * 60) + 14, 12, 15)); },
  trainwindows(p, W, H, wall) { p.rect(css(wall, 0.8), -10, H - 150, W + 20, 200); p.rect("turmeric", -10, 18, W + 20, 14); windows(p, W, Math.round(W / 210), 145, 62, 125, false, () => snowfield(p, W, H, 62)); },
  pipes(p, W, H) { p.each(Math.ceil(W / 110), (i, a) => { p.rect(["chilli", "steel", "teal"][i % 3], i * 116 + 20, -10, 30, H + 20); p.rect("ink", i * 116 + 14, 80 + a * 120, 42, 16); }); p.rect("steel", -10, 90, W + 20, 34); for (const k of [0.3, 0.7]) { p.disc("white", W * k, 107, 44); for (const a of [2.4, 3.1, 3.9, 4.7, 5.5, 6.3, 7]) p.disc("ink", W * k + Math.cos(a) * 32, 107 + Math.sin(a) * 32, 3, 3, 0); p.path([[W * k, 107], [W * k + 22, 84]], 7, "chilli"); } },
  hieroglyphs(p, W, H) {
    p.each(5, (i) => p.path([[0, 20 + i * 92], [W, 20 + i * 92]], 4));
    const signs = [(x, y) => { p.disc("white", x, y, 24, 14); p.disc("ink", x, y, 9); }, (x, y) => p.poly("teal", [[x - 22, y + 20], [x, y - 24], [x + 22, y + 20]]), (x, y) => { p.disc("chilli", x, y - 14, 11, 13); p.path([[x, y], [x, y + 26]], 8); p.path([[x - 16, y + 6], [x + 16, y + 6]], 8); }, (x, y) => p.path([[x - 24, y], [x - 12, y - 14], [x, y], [x + 12, y - 14], [x + 24, y]], 7, "navy"), (x, y) => p.disc("turmeric", x, y, 18)];
    for (let r = 0; r < 4; r++) for (let x = 30, k = r; x < W - 20; x += 66, k++) signs[k % 5](x, 66 + r * 92);
  },
  beach(p, W, H) { sheet(p, W, H, DUSK); p.disc("cream", W * 0.75, 90, 42); cloud(p, W * 0.3, 110, 1); p.rect("#1f5f8a", -10, H * 0.46, W + 20, H); p.each(9, (_i, a, b) => { const y = H * 0.5 + b * 50; p.path([[a * W, y], [a * W + 44, y]], 5, "white"); }); p.hills("cream", H * 0.7, 18, 120, W, H); p.poly("white", [[W * 0.45, H * 0.45], [W * 0.45, H * 0.45 - 90], [W * 0.45 + 56, H * 0.45 - 8]]); },
  curtains(p, W, H) { p.each(Math.ceil(W / 58), (i) => p.rect(i % 2 ? "#c81f16" : "chilli", i * 58, -10, 58, H + 20, 4)); const n = Math.ceil(W / 150) + 1, drape = (g, i, y) => { g.moveTo(i * 150 - 75, y); g.quadraticCurveTo(i * 150, y + 160, i * 150 + 75, y); }; p.each(n, (i) => p.shape("#a51810", (g) => drape(g, i, -10))); p.each(n, (i) => { p.g.beginPath(); drape(p.g, i, -6); p.g.lineWidth = 9; p.g.strokeStyle = css("turmeric"); p.g.stroke(); }); },
  ropes(p, W, H) { for (let y = 0, r = 0; y < H; y += 46, r++) for (let x = r % 2 ? -40 : 0; x < W; x += 80) p.rect("#234e98", x, y, 80, 46, 3); p.each(Math.ceil(W / 90), (i, a) => { const x = i * 94 + 30, y = 120 + a * 130; p.path([[x, -10], [x, y]], 13); p.path([[x, -10], [x, y]], 6, "cream"); p.rect("brown", x - 15, y, 30, 40, 5, 6); }); },
};
export const NAMES = Object.keys(PAINT);

/** A painted wall, w by h metres, facing the front. */
export function backdrop(name, wall, w, h) {
  const c = document.createElement("canvas"), k = 1.6;
  c.width = Math.round(w * 100 * k); c.height = Math.round(h * 100 * k);
  const g = c.getContext("2d");
  g.scale(k, k); g.fillStyle = css(wall); g.fillRect(0, 0, w * 100, h * 100);
  PAINT[name](brush(g), w * 100, h * 100, wall);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, color: 0xe4def0 }));
  m.castShadow = m.receiveShadow = false;
  return m;
}
