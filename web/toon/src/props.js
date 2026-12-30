// The prop kit: things a case can put down in any room. Each builder draws around its own feet at (0, 0, 0) and says
// how high the interesting part is, so the camera, the marker and the picture in the case file come for free.
import * as THREE from "three";
import { adorn } from "./details.js";
import { add, box, spin } from "./set.js";
import { ink } from "./style.js";

const both = (color, key) => ink(color, { key, side: THREE.DoubleSide });
const cyl = (r0, r1, h, n = 18) => new THREE.CylinderGeometry(r0, r1, h, n);
const ball = (r, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 18, 12).scale(sx, sy, sz);
const group = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

export function starShape(r, r2 = r * 0.45) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5, q = i % 2 ? r2 : r; s[i ? "lineTo" : "moveTo"](q * Math.sin(a), q * Math.cos(a)); }
  return s;
}
/** A little stand for small things, so nothing important is ever lost on the floor. */
function stand(g, h = 0.62, top = "chilli") { for (const b of [box(g, 0.62, h, 0.5, "brown", 0, 0, 0, 0.4), box(g, 0.74, 0.07, 0.6, top, 0, h, 0, 0.2)]) b.userData.stand = true; return h + 0.07; }
function paper(g, w, h, x, y, z, turn = 0) { const p = group(g, x, y, z); p.rotation.set(-1.15, 0, turn); box(p, w, h, 0.02, "white", 0, -h / 2, 0, 0); for (let i = 0; i < 4; i++) box(p, w * 0.7, 0.018, 0.01, "ink", 0, h * 0.28 - i * h * 0.17, 0.014, 0); }

/** A tin on its side and everything that was in it, with nobody's footprint in it. */
function spilled(g, color) {
  for (const [x, z, r] of [[0, 0.05, 0.46], [-0.42, 0.12, 0.3], [0.38, -0.05, 0.3], [-0.1, 0.36, 0.24]]) { const p = add(g, cyl(r, r, 0.014, 28).scale(1, 1, 0.62), color, x, 0.012 + r * 0.004, z); p.castShadow = false; }
  const t = group(g, 0.5, 0.17, -0.1); t.rotation.set(0, 0.35, 1.5); add(t, cyl(0.16, 0.16, 0.32, 24), "steel", 0, 0, 0); add(t, cyl(0.163, 0.163, 0.14, 24), "chilli", 0, -0.02, 0); add(t, cyl(0.13, 0.13, 0.012, 24), color, 0, 0.162, 0);
}

/* name: [height to look at, width of the close-up, build] */
const KIT = {
  starcase: [1.12, 1.15, (g) => {
    const y = stand(g, 0.7, "turmeric");
    const s = add(g, new THREE.ExtrudeGeometry(starShape(0.27), { depth: 0.08, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 }), "turmeric", 0, y + 0.36, -0.04); s.rotation.z = 0.14;
    add(g, ball(0.035), "chilli", 0.1, y + 0.6, 0.05);
    for (const x of [-0.31, 0.31]) for (const z of [-0.22, 0.22]) box(g, 0.045, 0.74, 0.045, "ink", x, y, z, 0);
    box(g, 0.7, 0.07, 0.54, "ink", 0, y + 0.74, 0, 0); box(g, 0.14, 0.14, 0.05, "steel", 0, y - 0.02, 0.29, 0);
    const pane = add(g, new THREE.PlaneGeometry(0.58, 0.7), new THREE.MeshBasicMaterial({ color: 0xbfeaf5, transparent: true, opacity: 0.22, depthWrite: false }), 0, y + 0.37, 0.23); pane.castShadow = false; pane.layers.set(1);
  }],
  bottle: [0.2, 0.95, (g) => {
    const pool = add(g, cyl(0.46, 0.46, 0.012, 28), 0x9c1430, 0, 0.012, 0); pool.scale.z = 0.62; pool.castShadow = false;
    const b = group(g, -0.1, 0.12, 0.02); b.rotation.set(0.25, 0.5, 1.45);
    spin(b, [[0.12, 0.05], [0.12, 0.3], [0.05, 0.42], [0.05, 0.58], [0, 0.58]], both(0x1f7a3a, "bottle"), 0, -0.2, 0, 16); add(b, cyl(0.123, 0.123, 0.14, 16), "cream", 0, 0.03, 0);
    for (const [x, z, a] of [[0.26, 0.08, 0.3], [0.34, -0.1, 1.4], [0.16, 0.2, 2.2], [0.02, -0.2, 0.9], [-0.32, 0.16, 2.8]]) add(g, new THREE.TetrahedronGeometry(0.075), 0x1f7a3a, x, 0.05, z).rotation.set(a, a * 2, 0);
  }],
  candlestick: [1.05, 1.2, (g) => {
    const y = stand(g, 0.5, "navy");
    spin(g, [[0, 0], [0.2, 0], [0.2, 0.05], [0.07, 0.1], [0.05, 0.2], [0.1, 0.27], [0.05, 0.34], [0.05, 0.52], [0.15, 0.58], [0.15, 0.63], [0, 0.63]], "steel", 0, y, 0, 22);
    add(g, cyl(0.05, 0.055, 0.2, 12), "cream", 0, y + 0.72, 0);
  }],
  collection: [1.05, 1.15, (g) => {
    box(g, 0.2, 0.62, 0.2, "ink", 0, 0, 0, 0); box(g, 0.44, 0.07, 0.4, "ink", 0, 0, 0, 0);
    box(g, 0.66, 0.56, 0.46, "chilli", 0, 0.6, 0, 0.4); box(g, 0.74, 0.08, 0.54, "turmeric", 0, 1.16, 0, 0.2); box(g, 0.36, 0.03, 0.08, "ink", 0, 1.235, 0.05, 0);
    add(g, cyl(0.16, 0.16, 0.04, 26).rotateX(1.571), "white", 0, 0.92, 0.245); box(g, 0.02, 0.12, 0.02, "ink", 0, 0.92, 0.27, 0); box(g, 0.02, 0.09, 0.02, "ink", 0.03, 0.9, 0.27, 0).rotation.z = -1.2;
    box(g, 0.3, 0.19, 0.02, "white", 0.03, 1.2, 0.05, 0).rotation.z = 0.15;
  }],
  ledger: [0.85, 1.0, (g) => { const y = stand(g); for (const k of [-1, 1]) { box(g, 0.3, 0.04, 0.38, "white", k * 0.15, y, 0, 0).rotation.z = -k * 0.14; for (let i = 0; i < 4; i++) box(g, 0.2, 0.012, 0.015, "ink", k * 0.15, y + 0.055, -0.12 + i * 0.07, 0); } box(g, 0.64, 0.03, 0.42, "teal", 0, y - 0.01, 0, 0); }],
  letter: [0.9, 0.9, (g) => { const y = stand(g, 0.62, "sky"); paper(g, 0.34, 0.42, -0.08, y + 0.13, 0.04, 0.12); add(g, cyl(0.05, 0.05, 0.03, 16), "chilli", 0.1, y + 0.05, 0.16); }],
  trophy: [1.05, 1.1, (g) => { const y = stand(g, 0.55, "teal"); spin(g, [[0, 0], [0.17, 0], [0.17, 0.08], [0.05, 0.13], [0.05, 0.25], [0.2, 0.36], [0.25, 0.62], [0.21, 0.62], [0.15, 0.4]], both("turmeric", "cup"), 0, y, 0); for (const k of [-1, 1]) add(g, new THREE.TorusGeometry(0.1, 0.025, 8, 18), "turmeric", k * 0.27, y + 0.48, 0); }],
  clock: [1.1, 1.1, (g) => { const y = stand(g, 0.55, "pink"); box(g, 0.5, 0.56, 0.24, "brown", 0, y, 0, 0.3); add(g, cyl(0.2, 0.2, 0.04, 28).rotateX(1.571), "white", 0, y + 0.31, 0.13); box(g, 0.025, 0.15, 0.02, "ink", 0, y + 0.31, 0.16, 0); box(g, 0.025, 0.11, 0.02, "ink", 0.04, y + 0.28, 0.16, 0).rotation.z = -1.2; add(g, ball(0.06), "turmeric", 0, y + 0.61, 0); }],
  radio: [0.98, 1.0, (g) => { const y = stand(g, 0.58, "turmeric"); box(g, 0.6, 0.36, 0.26, "teal", 0, y, 0, 0.4); add(g, cyl(0.11, 0.11, 0.04, 22).rotateX(1.571), "cream", -0.13, y + 0.18, 0.14); for (const x of [0.1, 0.22]) add(g, cyl(0.04, 0.04, 0.05, 14).rotateX(1.571), "chilli", x, y + 0.12, 0.14); box(g, 0.018, 0.42, 0.018, "ink", 0.24, y + 0.34, -0.05, 0).rotation.z = -0.35; }],
  camera: [1.08, 1.1, (g) => { for (let i = 0; i < 3; i++) { const a = i * 2.094; add(g, cyl(0.028, 0.028, 1.0, 8), "ink", Math.sin(a) * 0.15, 0.48, Math.cos(a) * 0.15).rotation.set(-Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3); } const h = group(g, 0, 1.08, 0); h.rotation.y = 0.35; box(h, 0.42, 0.3, 0.26, "teal", 0, -0.14, 0, 0.3); add(h, cyl(0.1, 0.12, 0.14).rotateX(1.571), "ink", 0, 0, 0.19); box(h, 0.16, 0.1, 0.1, "white", 0.1, 0.17, 0, 0); }],
  umbrella: [0.75, 1.3, (g) => { spin(g, [[0, 0], [0.2, 0], [0.24, 0.55], [0.2, 0.55], [0.16, 0.05]], both("navy", "tub"), 0, 0, 0); const u = group(g, 0.02, 0.1, 0); u.rotation.z = -0.16; spin(u, [[0.015, 0], [0.09, 0.5], [0.04, 0.85], [0, 0.86]], "chilli", 0, 0, 0, 10); add(u, cyl(0.022, 0.022, 0.26, 8), "brown", 0, 0.94, 0); add(u, ball(0.125), "turmeric", 0, 1.12, 0); add(u, cyl(0.05, 0.05, 0.05, 12), "ink", 0, 0.99, 0); }],
  wrench: [0.9, 1.0, (g) => { const y = stand(g, 0.6, "leaf"), w = group(g, 0, y + 0.05, 0.02); w.rotation.set(-1.35, 0, 0.9); box(w, 0.09, 0.46, 0.05, "steel", 0, -0.23, 0, 0); add(w, new THREE.TorusGeometry(0.1, 0.04, 8, 18, 4.6), "steel", 0, 0.3, 0.02).rotation.z = 2.4; }],
  vase: [1.0, 1.1, (g) => { const y = stand(g, 0.55, "chilli"); spin(g, [[0, 0], [0.11, 0], [0.2, 0.2], [0.15, 0.4], [0.08, 0.5], [0.12, 0.58], [0.09, 0.58]], both("sky", "vase"), 0, y, 0); for (let i = 0; i < 5; i++) { const a = i * 1.257; add(g, cyl(0.012, 0.012, 0.3, 6), "leaf", Math.cos(a) * 0.05, y + 0.68, Math.sin(a) * 0.05); add(g, ball(0.075), i % 2 ? "pink" : "turmeric", Math.cos(a) * 0.12, y + 0.84 + (i % 2) * 0.07, Math.sin(a) * 0.1); } }],
  cake: [0.9, 1.0, (g) => { const y = stand(g, 0.58, "sky"); spin(g, [[0, 0], [0.29, 0], [0.29, 0.2], [0, 0.2]], "pink", 0, y, 0); spin(g, [[0, 0], [0.18, 0], [0.18, 0.16], [0, 0.16]], "white", 0, y + 0.2, 0); for (let i = 0; i < 8; i++) add(g, ball(0.045), "chilli", Math.cos(i * 0.785) * 0.24, y + 0.23, Math.sin(i * 0.785) * 0.24); box(g, 0.12, 0.17, 0.2, "brown", 0.2, y + 0.02, 0.17, 0); }],
  toolbox: [0.4, 1.0, (g) => { box(g, 0.7, 0.34, 0.36, "chilli", 0, 0, 0, 0.3); box(g, 0.74, 0.06, 0.4, "ink", 0, 0.33, 0, 0); for (const x of [-0.16, 0.16]) box(g, 0.03, 0.15, 0.03, "ink", x, 0.38, 0, 0); box(g, 0.36, 0.04, 0.05, "ink", 0, 0.52, 0, 0); box(g, 0.14, 0.12, 0.03, "turmeric", 0, 0.18, 0.19, 0); }],
  boots: [0.3, 0.9, (g) => { for (const k of [-1, 1]) { const b = group(g, k * 0.16, 0, k * 0.05); b.rotation.y = k * 0.25; spin(b, [[0.1, 0.05], [0.11, 0.42], [0.08, 0.42]], both("leaf", "boot"), 0, 0, -0.05, 16); add(b, ball(0.13, 0.85, 0.7, 1.5), "leaf", 0, 0.09, 0.05); box(b, 0.22, 0.05, 0.42, "ink", 0, 0, 0.03, 0); } const m = add(g, cyl(0.42, 0.42, 0.012, 26), "brown", 0, 0.008, 0.04); m.scale.z = 0.6; m.castShadow = false; }],
  diary: [0.9, 0.95, (g) => { const y = stand(g, 0.62, "pink"); const b = group(g, 0, y, 0.02); b.rotation.y = 0.3; box(b, 0.36, 0.09, 0.44, "chilli", 0, 0, 0, 0); box(b, 0.33, 0.06, 0.45, "white", 0.02, 0.015, 0, 0); box(b, 0.37, 0.02, 0.45, "chilli", 0, 0.085, 0, 0); box(b, 0.1, 0.03, 0.09, "turmeric", 0.15, 0.1, 0, 0); add(g, cyl(0.014, 0.014, 0.34, 8).rotateZ(1.571), "navy", -0.02, y + 0.14, 0.2).rotation.y = 0.5; }],
  pan: [0.98, 1.1, (g) => { const y = stand(g, 0.58, "sky"), p = group(g, -0.08, y + 0.3, 0.04); p.rotation.x = 0.95; spin(p, [[0, 0], [0.24, 0], [0.29, 0.09], [0.26, 0.09], [0.22, 0.03], [0, 0.03]], both("ink", "pan"), 0, 0, 0); add(p, cyl(0.225, 0.225, 0.012), "steel", 0, 0.034, 0); add(p, ball(0.13, 1.15, 0.16, 0.95), "white", -0.03, 0.045, 0.02); add(p, ball(0.055, 1, 0.5, 1), "turmeric", -0.02, 0.07, 0.03); add(p, new THREE.CapsuleGeometry(0.035, 0.38, 6, 10).rotateZ(1.571), "brown", 0.5, 0.06, 0); }],
  oar: [1.05, 1.7, (g) => { box(g, 0.6, 0.2, 0.44, "brown", 0, 0, 0, 0.2).userData.stand = true; const o = group(g, 0, 0.12, 0); o.rotation.z = 0.12; add(o, cyl(0.035, 0.035, 1.5, 10), "brown", 0, 0.75, 0); add(o, ball(1, 0.15, 0.36, 0.035), "leaf", 0, 1.62, 0); box(o, 0.2, 0.05, 0.07, "ink", 0, 0.03, 0, 0); }],
  statue: [1.15, 1.2, (g) => { const y = stand(g, 0.55, "plum"); box(g, 0.3, 0.1, 0.26, "ink", 0, y, 0, 0); for (const k of [-1, 1]) { add(g, ball(0.055, 0.8, 0.6, 1.5), "cream", k * 0.06, y + 0.13, 0.03); add(g, cyl(0.04, 0.05, 0.22, 10), "cream", k * 0.06, y + 0.25, 0); const a = add(g, new THREE.CapsuleGeometry(0.032, 0.2, 6, 10), "cream", k * 0.16, y + 0.62, 0); a.rotation.z = -k * 0.7; } add(g, ball(0.12, 1, 1.4, 0.8), "cream", 0, y + 0.48, 0); add(g, ball(0.1), "cream", 0, y + 0.74, 0); }],
  guitar: [0.85, 1.6, (g) => { box(g, 0.5, 0.16, 0.42, "ink", 0, 0, 0, 0); const u = group(g, 0, 0.18, 0.02); u.rotation.set(-0.16, 0, 0.1); add(u, cyl(0.29, 0.29, 0.13, 28).rotateX(1.571), "turmeric", 0, 0.28, 0); add(u, cyl(0.21, 0.21, 0.13, 28).rotateX(1.571), "turmeric", 0, 0.62, 0); add(u, cyl(0.085, 0.085, 0.02, 20).rotateX(1.571), "ink", 0, 0.5, 0.07); box(u, 0.08, 0.72, 0.05, "brown", 0, 0.72, 0.05, 0); box(u, 0.15, 0.2, 0.05, "ink", 0, 1.42, 0.04, 0); box(u, 0.2, 0.04, 0.03, "ink", 0, 0.22, 0.07, 0); for (let i = 0; i < 4; i++) box(u, 0.008, 1.2, 0.008, "steel", -0.024 + i * 0.016, 0.24, 0.09, 0); }],
  spade: [0.8, 1.5, (g) => { spin(g, [[0, 0], [0.2, 0], [0.26, 0.3], [0.22, 0.3], [0.17, 0.04]], both("turmeric", "bucket"), -0.14, 0, 0); const s = group(g, 0.12, 0.08, 0.02); s.rotation.z = -0.14; box(s, 0.28, 0.36, 0.05, "steel", 0, 0, 0, 0.3); add(s, cyl(0.032, 0.032, 0.8, 10), "brown", 0, 0.75, 0); add(s, new THREE.TorusGeometry(0.08, 0.026, 8, 18), "chilli", 0, 1.22, 0); }],
  teapot: [0.95, 1.1, (g) => { const y = stand(g, 0.58, "leaf"); add(g, ball(0.21, 1.1, 0.9, 1), "pink", 0, y + 0.2, 0); add(g, cyl(0.1, 0.12, 0.04), "chilli", 0, y + 0.39, 0); add(g, ball(0.04), "turmeric", 0, y + 0.44, 0); add(g, new THREE.TorusGeometry(0.11, 0.028, 8, 18), "chilli", 0.25, y + 0.2, 0); const n = add(g, cyl(0.03, 0.055, 0.26, 10), "chilli", -0.28, y + 0.26, 0); n.rotation.z = 0.8; for (let i = 0; i < 5; i++) add(g, ball(0.035, 1, 1, 0.5), "white", Math.cos(i * 1.257) * 0.055, y + 0.2 + Math.sin(i * 1.257) * 0.055, 0.21); add(g, ball(0.028), "turmeric", 0, y + 0.2, 0.22); }],
  lantern: [1.0, 1.1, (g) => { const y = stand(g, 0.55, "navy"); add(g, cyl(0.17, 0.2, 0.08), "ink", 0, y + 0.04, 0); const f = add(g, cyl(0.12, 0.12, 0.3), new THREE.MeshBasicMaterial({ color: 0xffd45c }), 0, y + 0.23, 0); f.castShadow = false; for (let i = 0; i < 6; i++) add(g, cyl(0.016, 0.016, 0.32, 6), "ink", Math.cos(i * 1.047) * 0.16, y + 0.23, Math.sin(i * 1.047) * 0.16); spin(g, [[0.21, 0], [0.12, 0.12], [0, 0.16]], "chilli", 0, y + 0.39, 0); add(g, new THREE.TorusGeometry(0.1, 0.018, 8, 18), "ink", 0, y + 0.62, 0); }],
  extinguisher: [0.62, 1.2, (g) => { add(g, cyl(0.19, 0.19, 0.66, 24), "chilli", 0, 0.36, 0); add(g, ball(0.19, 1, 0.55, 1), "chilli", 0, 0.69, 0); add(g, cyl(0.06, 0.06, 0.12), "ink", 0, 0.84, 0); box(g, 0.26, 0.05, 0.07, "ink", 0.05, 0.9, 0, 0); add(g, new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.05, 0.86, 0), new THREE.Vector3(-0.42, 0.8, 0.05), new THREE.Vector3(-0.27, 0.36, 0.1)), 14, 0.028, 8), "ink", 0, 0, 0); box(g, 0.27, 0.28, 0.05, "white", 0, 0.3, 0.17, 0); const m = add(g, cyl(0.34, 0.34, 0.03, 24), "white", 0.05, 0.015, 0.1); m.scale.z = 0.7; m.castShadow = false; }],
  rollingpin: [0.85, 1.1, (g) => { const y = stand(g, 0.58, "sky"), r = group(g, 0, y + 0.12, 0.04); r.rotation.set(0, 0.35, 0); add(r, cyl(0.1, 0.1, 0.44, 22).rotateZ(1.571), "cream", 0, 0, 0); for (const k of [-1, 1]) { add(r, cyl(0.035, 0.035, 0.14, 12).rotateZ(1.571), "chilli", k * 0.29, 0, 0); add(r, ball(0.05), "chilli", k * 0.37, 0, 0); } add(g, cyl(0.26, 0.26, 0.012, 24), "white", 0, y + 0.008, 0.02); }],
  harpoon: [1.0, 1.7, (g) => { box(g, 0.56, 0.2, 0.42, "navy", 0, 0, 0, 0.2); const h = group(g, 0, 0.16, 0); h.rotation.z = -0.14; add(h, cyl(0.032, 0.032, 1.25, 10), "brown", 0, 0.62, 0); box(h, 0.34, 0.05, 0.05, "steel", 0, 1.22, 0, 0); for (const k of [-1, 0, 1]) { add(h, cyl(0.022, 0.022, 0.26, 8), "steel", k * 0.14, 1.38, 0); add(h, new THREE.ConeGeometry(0.05, 0.13, 10), "steel", k * 0.14, 1.56, 0); } for (let i = 0; i < 4; i++) add(h, new THREE.TorusGeometry(0.05, 0.016, 6, 14).rotateX(1.571), "turmeric", 0, 0.62 + i * 0.045, 0); }],
  telescope: [1.1, 1.4, (g) => { for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; add(g, cyl(0.026, 0.026, 0.95, 8), "brown", Math.sin(a) * 0.17, 0.46, Math.cos(a) * 0.17).rotation.set(-Math.cos(a) * 0.34, 0, Math.sin(a) * 0.34); } const t = group(g, 0, 1.02, 0); t.rotation.set(0, 0.5, 0.42); add(t, cyl(0.12, 0.12, 0.42, 22).rotateZ(1.571), "navy", 0.2, 0, 0); add(t, cyl(0.085, 0.085, 0.36, 22).rotateZ(1.571), "turmeric", -0.18, 0, 0); add(t, cyl(0.14, 0.14, 0.05, 22).rotateZ(1.571), "turmeric", 0.42, 0, 0); add(t, cyl(0.1, 0.1, 0.05, 22).rotateZ(1.571), "ink", -0.37, 0, 0); }],
  microphone: [1.2, 1.2, (g) => { add(g, cyl(0.24, 0.27, 0.07, 26), "ink", 0, 0.035, 0); add(g, cyl(0.026, 0.026, 1.0, 10), "steel", 0, 0.55, 0); const m = group(g, 0, 1.12, 0.03); m.rotation.x = 0.35; add(m, cyl(0.07, 0.05, 0.24, 18), "chilli", 0, 0, 0); add(m, ball(0.13, 1, 1.1, 1), "steel", 0, 0.2, 0); add(m, new THREE.TorusGeometry(0.125, 0.022, 8, 26).rotateX(1.571), "ink", 0, 0.2, 0); }],
  club: [1.05, 1.2, (g) => { const y = stand(g, 0.52, "plum"); for (const [x, z, a, c] of [[-0.12, -0.06, 0.12, "teal"], [0.13, 0.05, -0.16, "turmeric"]]) { const k = group(g, x, y, z); k.rotation.z = a; spin(k, [[0, 0], [0.05, 0], [0.09, 0.12], [0.11, 0.3], [0.07, 0.44], [0.03, 0.54], [0.03, 0.68], [0.05, 0.72], [0, 0.74]], c, 0, 0, 0); add(k, new THREE.TorusGeometry(0.108, 0.018, 8, 22).rotateX(1.571), "white", 0, 0.27, 0); } }],
  iceaxe: [0.95, 1.4, (g) => { box(g, 0.56, 0.2, 0.42, "sky", 0, 0, 0, 0.2); const a = group(g, 0, 0.16, 0); a.rotation.z = 0.2; add(a, cyl(0.035, 0.035, 0.95, 10), "chilli", 0, 0.47, 0); add(a, cyl(0.048, 0.048, 0.2, 12), "ink", 0, 0.24, 0); box(a, 0.12, 0.11, 0.09, "steel", 0, 0.92, 0, 0.1); const pick = add(a, new THREE.ConeGeometry(0.05, 0.36, 10), "steel", 0.23, 0.96, 0); pick.rotation.z = -1.75; box(a, 0.2, 0.05, 0.15, "steel", -0.15, 0.95, 0, 0); }],
  rock: [1.0, 1.05, (g) => { const y = stand(g, 0.58, "plum"); add(g, cyl(0.24, 0.27, 0.05, 26), "turmeric", 0, y + 0.025, 0); add(g, new THREE.DodecahedronGeometry(0.21).scale(1.15, 0.9, 1), 0x4a4358, 0, y + 0.23, 0); for (const [x, h, z, r] of [[-0.1, 0.27, 0.19, 0.045], [0.09, 0.19, 0.2, 0.035], [0.05, 0.34, 0.15, 0.03]]) add(g, ball(r, 1, 1, 0.4), "ink", x, y + h, z); }],
  cylinder: [0.75, 1.4, (g) => { add(g, cyl(0.19, 0.19, 0.85, 24), "teal", 0, 0.44, 0); add(g, ball(0.19, 1, 0.6, 1), "teal", 0, 0.87, 0); add(g, cyl(0.194, 0.194, 0.12, 24), "white", 0, 0.62, 0); add(g, cyl(0.05, 0.06, 0.12, 14), "steel", 0, 1.02, 0); add(g, new THREE.TorusGeometry(0.09, 0.022, 8, 20).rotateX(1.571), "chilli", 0, 1.1, 0); add(g, cyl(0.07, 0.07, 0.04, 18).rotateX(1.571), "white", 0.1, 1.0, 0.06); box(g, 0.05, 0.16, 0.02, "chilli", 0, 0.3, 0.19, 0); box(g, 0.16, 0.05, 0.02, "chilli", 0, 0.355, 0.19, 0); }],
  typewriter: [0.95, 1.05, (g) => { const y = stand(g, 0.6, "leaf"); box(g, 0.54, 0.1, 0.44, "navy", 0, y, 0, 0.2); box(g, 0.5, 0.17, 0.2, "navy", 0, y + 0.09, -0.1, 0.2); add(g, cyl(0.05, 0.05, 0.58, 16).rotateZ(1.571), "ink", 0, y + 0.3, -0.12); for (const k of [-1, 1]) add(g, ball(0.055), "chilli", k * 0.31, y + 0.3, -0.12); box(g, 0.34, 0.27, 0.015, "white", 0, y + 0.31, -0.13, 0); for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) add(g, cyl(0.026, 0.026, 0.035, 10), "cream", (i - 2.5) * 0.072 + r * 0.012, y + 0.125, 0.06 + r * 0.06); }],
  phone: [0.92, 0.95, (g) => {
    const y = stand(g, 0.6, "turmeric"); spin(g, [[0, 0], [0.24, 0], [0.25, 0.06], [0.13, 0.2], [0, 0.2]], "chilli", 0, y, 0, 24); add(g, cyl(0.11, 0.12, 0.03, 24).rotateX(0.95), "white", 0, y + 0.13, 0.15); add(g, cyl(0.04, 0.04, 0.03, 14).rotateX(0.95), "ink", 0, y + 0.145, 0.165);
    for (const k of [-1, 1]) box(g, 0.05, 0.09, 0.06, "chilli", k * 0.09, y + 0.18, 0, 0); // the handset lies beside it, off the hook
    const h = group(g, 0.27, y + 0.05, 0.17); h.rotation.y = 0.5; add(h, cyl(0.032, 0.032, 0.26, 12).rotateZ(1.571), "chilli", 0, 0, 0); for (const k of [-1, 1]) add(h, cyl(0.065, 0.05, 0.08, 16), "ink", k * 0.14, 0, 0);
  }],
  varnish: [0.25, 1.5, (g) => spilled(g, 0xe08a1c)],
  whitepaint: [0.25, 1.5, (g) => spilled(g, "white")],
  glue: [0.25, 1.5, (g) => spilled(g, 0xf0dca0)],
  handbell: [1.0, 1.05, (g) => { const y = stand(g, 0.58, "chilli"); spin(g, [[0.2, 0], [0.215, 0.03], [0.15, 0.12], [0.12, 0.26], [0.05, 0.32], [0, 0.33]], both("turmeric", "bell"), 0, y, 0); add(g, cyl(0.035, 0.03, 0.05, 12), "ink", 0, y + 0.35, 0); spin(g, [[0, 0], [0.035, 0], [0.055, 0.1], [0.04, 0.2], [0, 0.23]], "brown", 0, y + 0.37, 0); }],
};
export const NAMES = Object.keys(KIT);

/** Put a prop into the world at a slot. Returns where to stand, what to look at, and how close. */
export function place(world, name, slot, drawn) {
  let [h, size] = KIT[name]; const build = KIT[name][2], g = group(world, slot.x, 0, slot.z);
  g.rotation.y = slot.yaw ?? 0;
  build(g);
  adorn(g, drawn, h);
  if (drawn?.includes("glass") && h > size * 0.6) { h -= size * 0.12; size *= 1.2; } // it lies on the floor, so the picture has to reach the floor
  return { group: g, front: slot.z > 0, at: slot.stand, look: [slot.x, h, slot.z], size, mark: [slot.x, h + size * 0.5 + 0.12, slot.z] };
}
