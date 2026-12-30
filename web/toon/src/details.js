// Small things that evidence can say about an object, each of them really drawn on it: a smear, a cobweb, a paper hat.
// The words that need each one are DETAILS in catalog.js, and fair.js refuses a case that says one without drawing it.
// Every detail finds its own place by feeling for the surface, so all of them work on every prop and on every door.
import * as THREE from "three";
import { ink } from "./style.js";

const both = (color, key) => ink(color, { key, side: THREE.DoubleSide });
const cyl = (r0, r1, h, n = 16) => new THREE.CylinderGeometry(r0, r1, h, n);
const ball = (r, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 16, 12).scale(sx, sy, sz);
const put = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat?.isMaterial ? mat : ink(mat)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
const slab = (g, w, h, d, mat, x, y, z) => put(g, new THREE.BoxGeometry(w, h, d), mat, x, y, z);

/** Colours a mess can be. The planner uses these names. */
export const MESS = { red: 0xd4261a, orange: 0xff8a1f, yellow: 0xffd23f, green: 0x3f9b2f, blue: 0x2b5fb8, purple: 0x7d3f9e, silver: 0xd7dfe6 };

function feel(g) {
  g.updateWorldMatrix(true, true);
  const solid = [], back = g.matrixWorld.clone().invert(), turn = new THREE.Matrix3().setFromMatrix4(back), ray = new THREE.Raycaster();
  g.traverse((o) => { if (o.isMesh && o.layers.mask === 1 && !o.material.transparent) solid.push(o); });
  const cast = (from, dir, among = solid) => {
    ray.set(new THREE.Vector3(...from).applyMatrix4(g.matrixWorld), new THREE.Vector3(...dir).transformDirection(g.matrixWorld));
    const hit = ray.intersectObjects(among, false)[0];
    return hit && { color: hit.object.material.color, at: hit.point.clone().applyMatrix4(back), out: hit.face.normal.clone().transformDirection(hit.object.matrixWorld).applyMatrix3(turn).normalize() };
  };
  const bounds = new THREE.Box3(), one = new THREE.Box3();
  for (const o of solid) { o.geometry.computeBoundingBox(); bounds.union(one.copy(o.geometry.boundingBox).applyMatrix4(new THREE.Matrix4().multiplyMatrices(back, o.matrixWorld))); }
  return {
    bounds,
    /** The surface seen from the front, as near as can be to this height, and not where a mess of that colour would be lost. */
    front(y, wide = 0.3, mess = null) {
      let best = null; const thing = solid.filter((o) => !o.userData.stand); // never on the stand it is shown on
      for (let dy = -0.3; dy <= 0.31; dy += 0.05) for (let x = -wide; x <= wide + 0.01; x += 0.05) {
        const h = cast([x, y + dy, 4], [0, 0, -1], thing);
        if (!h || h.at.z < bounds.min.z + 0.02) continue;
        // enough of it there for something to stick to, and facing whoever looks
        const wideEnough = [-0.05, 0.05].filter((d) => { const n = cast([x + d, y + dy, 4], [0, 0, -1], thing); return n && Math.abs(n.at.z - h.at.z) < 0.07; }).length;
        const cost = Math.abs(dy) + Math.abs(x) * 0.7 + (2 - wideEnough) * 0.5 + (1 - Math.abs(h.out.z)) * 0.3 + (mess && lost(h.color, mess) ? 2 : 0);
        if (!best || cost < best.cost) best = { ...h, cost };
      }
      return best;
    },
    /** The highest point near the middle. */
    top() { let best = null; for (let x = -0.2; x <= 0.21; x += 0.05) for (let z = -0.15; z <= 0.16; z += 0.05) { const h = cast([x, 9, z], [0, -1, 0]); if (h && (!best || h.at.y > best.at.y + 0.004)) best = h; } return best; },
    /** Whatever something laid down here would rest on: the stand, or the floor. */
    rest(x, z) { return cast([x, 9, z], [0, -1, 0])?.at.y ?? 0; },
  };
}

/** Whether a mess of this colour could not be seen on that one. */
const lost = (a, b) => { const c = new THREE.Color(b); return !!a?.isColor && Math.hypot(a.r - c.r, a.g - c.g, a.b - c.b) < 0.45; };
/** Paper and cloth lie beside a thing. If there is only the floor, far below, they are pinned to its front instead. */
function pinned(g, f, look, x, z) {
  if (look - f.rest(x, z) < 0.6) return null;
  const s = f.front(look - 0.3); if (!s) return null;
  const h = new THREE.Group(); h.position.set(s.at.x, s.at.y, s.at.z + 0.03); g.add(h); return h;
}
function stuck(g, spot) { // a holder that lies flat on the surface at a spot, its z pointing out of it
  const h = new THREE.Group(); h.position.copy(spot.at).addScaledVector(spot.out, 0.006);
  h.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), spot.out); g.add(h); return h;
}
function sheet(g, w, h, x, y, z, turn = 0, mat = "white", lines = 3) {
  const p = new THREE.Group(); p.position.set(x, y + 0.02, z); p.rotation.set(-1.2, 0, turn); g.add(p);
  slab(p, w, h, 0.018, mat); for (let i = 0; i < lines; i++) slab(p, w * 0.66, 0.016, 0.01, "ink", 0, h * 0.25 - i * h * 0.22, 0.013);
}
/** One big letter, sewn on. */
function letter(g, text, size) {
  const c = document.createElement("canvas"); c.width = c.height = 64; const q = c.getContext("2d"); q.fillStyle = "#1d1030"; q.font = "900 60px Georgia, serif"; q.textAlign = "center"; q.textBaseline = "middle"; q.fillText(text, 32, 35);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false })); m.layers.set(1); g.add(m); return m;
}
/** One flat blob with a wobbly edge, so it gets one clean outline. */
const splat = (h, r, mat) => { const s = new THREE.Shape(), n = 14; const at = (i) => { const a = (i / n) * Math.PI * 2, q = r * (1.05 + 0.2 * Math.sin(i * 1.9) + 0.1 * Math.cos(i * 3.3)); return new THREE.Vector2(Math.cos(a) * q, Math.sin(a) * q); }; s.moveTo(at(0).x, at(0).y); s.splineThru(Array.from({ length: n }, (_, i) => at((i + 1) % n))); put(h, new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: false }), mat); };

const DRAW = {
  smear(g, f, look, colour = "red") { const s = f.front(look, 0.3, MESS[colour]); if (s) splat(stuck(g, s), 0.105, ink(MESS[colour])); },
  /* wet all over where you would hold it, with drips below */
  wet(g, f, look, colour = "orange") {
    const m = ink(MESS[colour]);
    for (const [dy, r] of [[0.1, 0.085], [-0.12, 0.07]]) { const s = f.front(look + dy, 0.3, MESS[colour]); if (s) splat(stuck(g, s), r, m); }
    const y = f.rest(0.24, 0.22); put(g, ball(0.09, 1.3, 0.16, 0.9), m, 0.24, y + 0.008, 0.22); put(g, ball(0.045, 1, 0.3, 1), m, 0.1, f.rest(0.1, 0.25) + 0.008, 0.25);
  },
  web(g, f, look) {
    const b = f.bounds, wide = Math.min(0.62, (b.max.x - b.min.x) * 0.5 + 0.1), z = Math.min(b.max.z, (f.front(look)?.at.z ?? 0) + 0.12) + 0.05, w = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0xffffff });
    w.position.set(0, look, z); g.add(w);
    const n = 9, R = (i) => wide * (0.92 + 0.12 * Math.sin(i * 2.3)), line = (p, q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); put(w, new THREE.BoxGeometry(d, 0.015, 0.006), m, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0).rotation.z = Math.atan2(q[1] - p[1], q[0] - p[0]); w.children.at(-1).layers.set(1); }; // no ink line: far away it would swallow the thread
    const at = (i, k) => { const a = (i / n) * Math.PI * 2 + 0.2; return [Math.cos(a) * R(i % n) * k, Math.sin(a) * R(i % n) * k * 0.85]; };
    for (let i = 0; i < n; i++) { line([0, 0], at(i, 1)); for (const k of [0.3, 0.55, 0.82]) line(at(i, k), at(i + 1, k)); }
    const s = put(w, ball(0.045), "ink", ...at(1, 0.55), 0.03); put(s, ball(0.028), "ink", 0, 0.055, 0);
  },
  hat(g, f) { const t = f.top(); if (!t) return; const h = new THREE.Group(); h.position.copy(t.at); g.add(h); put(h, new THREE.ConeGeometry(0.15, 0.32, 20), "sky", 0, 0.13, 0); for (const [x, y] of [[0.04, 0.05], [-0.05, 0.12], [0.02, 0.2]]) put(h, ball(0.024), "chilli", x, y, 0.13 - y * 0.42); put(h, ball(0.05), "turmeric", 0, 0.3, 0); },
  nest(g, f) { const t = f.top(); if (!t) return; const h = new THREE.Group(); h.position.copy(t.at); h.position.y -= 0.03; g.add(h); for (const [r, y] of [[0.14, 0.02], [0.17, 0.06], [0.18, 0.1]]) put(h, new THREE.TorusGeometry(r, 0.04, 8, 14).rotateX(1.571), "brown", 0, y, 0); put(h, cyl(0.15, 0.1, 0.05), "brown", 0, 0.03, 0); for (const [x, z] of [[-0.06, 0], [0.06, 0.03], [0, -0.06]]) put(h, ball(0.055, 1, 1.3, 1), "sky", x, 0.12, z); },
  milk(g, f) { const t = f.top(); if (!t) return; const h = new THREE.Group(); h.position.copy(t.at); g.add(h); put(h, cyl(0.075, 0.06, 0.2), "white", 0, 0.1, 0); put(h, new THREE.TorusGeometry(0.075, 0.012, 6, 18).rotateX(1.571), "steel", 0, 0.2, 0); },
  cat(g, f) {
    const t = f.top(); if (!t) return; const h = new THREE.Group(), m = ink(0x8b8fa3); h.position.copy(t.at); h.position.y -= 0.015; g.add(h);
    put(h, ball(0.2, 1.25, 0.68, 0.85), m, 0, 0.12, 0); const head = put(h, ball(0.12, 1.1, 0.95, 0.95), m, 0.19, 0.13, 0.11);
    for (const k of [-1, 1]) { put(head, new THREE.ConeGeometry(0.042, 0.09, 8), m, k * 0.065, 0.12, 0); slab(head, 0.05, 0.012, 0.012, "ink", k * 0.05, 0.02, 0.112); }
    put(head, ball(0.02), "pink", 0, -0.02, 0.118); put(h, new THREE.TorusGeometry(0.17, 0.038, 8, 16, 2.6).rotateX(1.571), m, -0.06, 0.06, 0.1);
  },
  chain(g, f, look) {
    const b = f.bounds, s = f.front(look), z = (s?.at.z ?? 0.1) + 0.05, wide = Math.min(0.34, (b.max.x - b.min.x) / 2);
    for (const k of [-1, 1]) for (let i = 0; i < 8; i++) { const q = i / 7, l = put(g, new THREE.TorusGeometry(0.042, 0.014, 6, 12), "ink", k * wide * (1 - q * 0.95) * 1.02, look + 0.2 - q * 0.26, z - (1 - q) * 0.12); l.rotation.set(0, i % 2 ? 1.2 : 0.2, 0); }
    slab(g, 0.14, 0.12, 0.05, "turmeric", 0, look - 0.12, z + 0.02); put(g, new THREE.TorusGeometry(0.045, 0.014, 6, 12), "steel", 0, look - 0.05, z + 0.02); put(g, ball(0.018), "ink", 0, look - 0.12, z + 0.05);
  },
  seal(g, f, look) { const s = f.front(look); if (!s) return; const h = stuck(g, s); slab(h, 0.34, 0.09, 0.014, "white", 0, 0, 0.012).rotation.z = 0.14; put(h, cyl(0.055, 0.055, 0.022).rotateX(1.571), "chilli", 0, 0, 0.026); },
  ice(g, f) { const b = f.bounds, y = f.rest(0.27, 0.2), w = Math.min(0.62, Math.max(0.42, (b.max.x - b.min.x) * 0.8)), h = Math.min(0.42, (b.max.y - y) * 0.62), m = ink(0x9fe3f7); slab(g, w, h, 0.46, m, 0, y + h / 2, 0.02); slab(g, w * 0.16, h * 0.6, 0.01, "white", -w * 0.28, y + h * 0.52, 0.255).rotation.z = -0.3; slab(g, w * 0.07, h * 0.4, 0.01, "white", -w * 0.1, y + h * 0.5, 0.255).rotation.z = -0.3; },
  glass(g, f) { // on a table it lies in front; on the floor it lies beside, or the picture would cut it off
    const low = f.rest(-0.26, 0.22) < 0.12, [x, z, r] = low ? [-0.46, 0.02, 0.12] : [-0.26, 0.23, 0.09], y = f.rest(x, z);
    put(g, cyl(r, r, 0.016, 24), 0xbfeaf5, x, y + 0.045, z).rotation.x = 0.35;
    put(g, new THREE.TorusGeometry(r, 0.014, 6, 24).rotateX(1.571 + 0.35), "turmeric", x, y + 0.048, z);
  },
  note(g, f, look) { const h = pinned(g, f, look, 0.24, 0.23); if (h) { h.rotation.z = -0.12; slab(h, 0.22, 0.19, 0.018, "white"); for (let i = 0; i < 3; i++) slab(h, 0.15, 0.018, 0.01, "ink", 0, 0.05 - i * 0.045, 0.013); return; } sheet(g, 0.2, 0.17, 0.24, f.rest(0.24, 0.23) + 0.02, 0.24, 0.25); },
  /* whose it is stands in the corner: hanky:orange:E */
  hanky(g, f, look, colour = "orange", initial = "") {
    let h = pinned(g, f, look, -0.25, 0.22); if (h) h.rotation.set(1.35, 0, 0.15); else { h = new THREE.Group(); h.position.set(-0.25, f.rest(-0.25, 0.22) + 0.09, 0.26); h.rotation.set(0.6, 0.15, 0); g.add(h); }
    if (initial) { const t = letter(h, initial, 0.12); t.position.set(-0.065, 0.02, 0.045); t.rotation.x = -1.571; }
    slab(h, 0.28, 0.022, 0.23, "white");
    for (const [a, c, r] of [[0.06, -0.02, 0.058], [0.1, 0.06, 0.032], [-0.05, -0.07, 0.03]]) put(h, ball(r, 1.2, 0.25, 1), ink(MESS[colour]), a, 0.014, c);
  },
  /* the ways out of a building */
  frost(g, f, look) { const m = ink(0xe6f8ff), z = (f.front(look, 0.45)?.at.z ?? 0) + 0.02; for (const [x, y, r] of [[0.38, 0.02, 0.2], [0.2, 0.14, 0.13], [0.46, 0.2, 0.12], [0.24, -0.14, 0.12], [0.46, -0.14, 0.1]]) put(g, ball(r, 1, 1, 0.35), m, x, look + y, z); for (let i = 0; i < 4; i++) put(g, new THREE.ConeGeometry(0.035, 0.2 + (i % 2) * 0.1, 8), m, 0.22 + i * 0.09, look - 0.32, z).rotation.z = Math.PI; },
  paint(g, f, look) { const z = (f.front(look, 0.45)?.at.z ?? 0) + 0.02; slab(g, 0.5, 0.26, 0.02, "white", 0, look + 0.22, z + 0.02).rotation.z = 0.05; for (const y of [0.27, 0.18]) slab(g, 0.36, 0.035, 0.012, "ink", 0, look + y, z + 0.035).rotation.z = 0.05; const y0 = f.rest(0.62, 0.35); put(g, cyl(0.11, 0.1, 0.2), "steel", 0.62, y0 + 0.1, 0.35); put(g, cyl(0.1, 0.1, 0.02), "chilli", 0.62, y0 + 0.2, 0.35); slab(g, 0.035, 0.26, 0.03, "brown", 0.68, y0 + 0.3, 0.35).rotation.z = -0.5; },
  wax(g, f, look) { const z = (f.front(look, 0.45)?.at.z ?? 0) + 0.02; slab(g, 1.0, 0.075, 0.02, "cream", 0, look, z); put(g, cyl(0.12, 0.12, 0.05).rotateX(1.571), "chilli", 0, look, z + 0.02); put(g, new THREE.TorusGeometry(0.07, 0.014, 6, 18), "chilli", 0, look, z + 0.05); },
  snow(g) { const m = ink("white"); for (const [x, r, h] of [[-0.55, 0.36, 0.7], [0, 0.46, 0.85], [0.55, 0.38, 0.72]]) put(g, ball(r, 1.2, h, 0.8), m, x, 0.02, 0.02); },
  mud(g) { put(g, cyl(0.85, 0.9, 0.02, 30).scale(1, 1, 0.42), "brown", 0, 0.012, 0.28); for (const [x, z] of [[-0.35, 0.3], [0.3, 0.42]]) put(g, cyl(0.12, 0.12, 0.01).scale(1, 1, 0.5), "sky", x, 0.026, z); },
  sand(g) { put(g, cyl(0.85, 0.95, 0.05, 30).scale(1, 1, 0.42), 0xf3cf85, 0, 0.02, 0.28); for (let i = 0; i < 4; i++) slab(g, 1.1 - i * 0.12, 0.012, 0.014, "brown", 0, 0.048, 0.08 + i * 0.13); },
  varnish(g) { put(g, cyl(0.85, 0.85, 0.014, 30).scale(1, 1, 0.42), 0xe08a1c, 0, 0.012, 0.28); put(g, cyl(0.1, 0.1, 0.2).rotateZ(1.45), "steel", 0.62, 0.11, 0.42); slab(g, 0.4, 0.008, 0.035, "white", -0.3, 0.022, 0.22).rotation.y = 0.2; },
  counter(g, f, look) { const z = (f.front(look + 0.6, 0.2)?.at.z ?? 0) + 0.03; slab(g, 0.42, 0.3, 0.04, "ink", 0, look + 0.62, z); put(g, new THREE.TorusGeometry(0.075, 0.02, 8, 20).scale(0.75, 1, 1), "turmeric", 0, look + 0.62, z + 0.03); },
};
export const DRAWN = Object.keys(DRAW);

/** Put details on a prop or a piece of furniture that is already built. look: the height of its interesting part. */
export function adorn(g, details, look) {
  if (!details?.length) return;
  const f = feel(g);
  for (const d of details) { const [name, colour, initial] = d.split(":"); DRAW[name](g, f, look, colour, initial); }
}
