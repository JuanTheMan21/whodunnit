// St Agnes on Christmas Eve: three rooms in a row, cut open at the front, plus the snowy outside for the film.
// Returns the scenery, what is solid, and a named spot for everything the case can ask for.
import * as THREE from "three";
import { add, box, floorTexture, seedSet, spin, PIECES } from "./set.js";
import { BACK, FRONT } from "./layout.js";
import { starShape } from "./props.js";
import { ink } from "./style.js";

export const both = (color, key) => ink(color, { key, side: THREE.DoubleSide });
export const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1 });
export const group = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
export const lit = (mesh) => { mesh.layers.set(1); mesh.castShadow = false; return mesh; };

export function glass(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = Math.round((256 * h) / w);
  draw(c.getContext("2d"), c.width, c.height);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true }));
}
const PANES = ["#f6a61a", "#d9301f", "#74bfc4", "#f28a8c", "#6f9a35", "#fbe6b8", "#2f6fb0"];
function rose(g, w) {
  const c = w / 2;
  for (const [r0, r1, n, off] of [[82, 124, 16, 0], [38, 80, 8, 3], [0, 36, 1, 5]]) for (let i = 0; i < n; i++) {
    g.beginPath(); g.arc(c, c, r1, (i / n) * 6.283, ((i + 1) / n) * 6.283); g.arc(c, c, r0, ((i + 1) / n) * 6.283, (i / n) * 6.283, true); g.closePath();
    g.fillStyle = PANES[(i * 3 + off) % 7]; g.fill(); g.lineWidth = 6; g.strokeStyle = "#24122b"; g.stroke();
  }
}
export function lancet(g, w, h) {
  g.beginPath(); g.moveTo(8, h - 6); g.lineTo(8, w * 0.7); g.quadraticCurveTo(14, 30, w / 2, 8); g.quadraticCurveTo(w - 14, 30, w - 8, w * 0.7); g.lineTo(w - 8, h - 6); g.closePath(); g.save(); g.clip();
  for (let y = 0, k = 0; y < h; y += 74, k++) for (let x = 0; x < 3; x++) { g.fillStyle = PANES[(k * 2 + x * 3) % 7]; g.beginPath(); g.moveTo((x * w) / 3, y); g.lineTo(((x + 1) * w) / 3, y); g.lineTo(((x + 1) * w) / 3, y + 74); g.lineTo((x * w) / 3, y + 74); g.fill(); g.lineWidth = 7; g.strokeStyle = "#24122b"; g.stroke(); }
  g.restore(); g.lineWidth = 12; g.stroke();
}

function candle(g, x, y, z, h = 0.3) {
  add(g, new THREE.CylinderGeometry(0.045, 0.05, h, 12), "cream", x, y + h / 2, z);
  const f = group(g, x, y + h + 0.09, z);
  lit(add(f, new THREE.SphereGeometry(0.05, 10, 8).scale(0.8, 1.7, 0.8), glow(0xffd45c), 0, 0, 0));
  for (let i = 0; i < 8; i++) lit(add(f, new THREE.PlaneGeometry(0.016, 0.07).translate(0, 0.17, 0), glow(0xffcf4a), 0, 0, 0)).rotation.z = (i * Math.PI) / 4 + 0.39;
  return f;
}
function present(g, x, z, s, a, b, y = 0) { const p = group(g, x, y, z); p.rotation.y = x * 3; box(p, s, s * 0.8, s, a, 0, 0, 0, 0.4); box(p, s * 1.04, s * 0.82, s * 0.2, b, 0, 0, 0, 0.2); for (const k of [-1, 1]) add(p, new THREE.SphereGeometry(s * 0.17, 10, 8).scale(1.3, 0.8, 0.7), b, k * s * 0.17, s * 0.88, 0).rotation.z = k * 0.5; return p; }
function sheep(g, x, z, s, yaw) { const p = group(g, x, 0, z); p.scale.setScalar(s); p.rotation.y = yaw; add(p, new THREE.IcosahedronGeometry(0.24, 2).scale(1.25, 1, 1), "white", 0, 0.36, 0); add(p, new THREE.SphereGeometry(0.12, 14, 10).scale(1, 1.2, 0.9), "ink", 0.31, 0.44, 0); for (const i of [-1, 1]) for (const k of [-1, 1]) add(p, new THREE.CylinderGeometry(0.03, 0.03, 0.2, 8), "ink", i * 0.15, 0.1, k * 0.1); }
function swag(g, x0, x1, y, z) {
  const m = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x0, y, z), new THREE.Vector3((x0 + x1) / 2, y - 0.62, z), new THREE.Vector3(x1, y, z));
  add(g, new THREE.TubeGeometry(m, 18, 0.075, 7), "leaf", 0, 0, 0);
  for (let i = 1; i < 6; i++) { const p = m.getPoint(i / 6); add(g, new THREE.SphereGeometry(0.075, 12, 8), i % 2 ? "chilli" : "turmeric", p.x, p.y - 0.06, p.z + 0.06); }
}

export function shell(world, cx, w, h, wall, trim, floor) {
  const f = add(world, new THREE.PlaneGeometry(w, FRONT - BACK).rotateX(-Math.PI / 2), ink(0xffffff, { key: `floor${cx}`, map: floorTexture(...floor, [w / 1.6, 3.4]) }), cx, 0, (FRONT + BACK) / 2);
  f.castShadow = false;
  box(world, w, h, 0.2, wall, cx, 0, BACK - 0.1, 0);
  box(world, w, 0.8, 0.08, trim, cx, 0, BACK + 0.02, 0);
  box(world, w, 0.08, 0.14, "ink", cx, 0.8, BACK + 0.04, 0);
}

function nave(world, spots) {
  shell(world, 0, 9, 4.2, "navy", 0x8a3f1d, ["#e0944a", "#c67638", 0]);
  const r = rose; const big = glass(2, 2, r);
  big.position.set(-0.75, 3.05, BACK + 0.04); world.add(big);
  for (const x of [-4.02, 1.05, 3.95]) { const l = glass(0.62, 1.5, lancet); l.position.set(x, 2.65, BACK + 0.04); world.add(l); }
  for (const [a, b] of [[-3.65, -1.9], [0.5, 2.6], [2.6, 4.3]]) swag(world, a, b, 3.75, BACK + 0.12);
  const rug = box(world, 1.5, 0.02, 5.2, "chilli", 0.35, 0, -0.25, 0); rug.castShadow = false;

  // the pump organ, its bench and the empty stool
  const o = group(world, -3.1, 0, BACK + 0.55);
  box(o, 1.7, 1.15, 0.7, "brown", 0, 0, 0, 0.3); box(o, 1.8, 0.09, 0.95, 0x6d3418, 0, 1.12, 0.05, 0); box(o, 1.4, 0.07, 0.3, "white", 0, 0.8, 0.45, 0);
  for (let i = 0; i < 9; i++) box(o, 0.05, 0.05, 0.17, "ink", -0.6 + i * 0.15, 0.86, 0.4, 0);
  for (let i = 0; i < 9; i++) { const h = 1.0 + 0.62 * Math.abs(Math.sin(i * 0.42 + 0.35)); add(o, new THREE.CylinderGeometry(0.085, 0.085, h, 14), "turmeric", -0.72 + i * 0.18, 1.2 + h / 2, -0.12); box(o, 0.09, 0.05, 0.05, "ink", -0.72 + i * 0.18, 1.42, -0.02, 0); }
  spin(world, [[0, 0.44], [0.2, 0.44], [0.21, 0.5], [0, 0.52]], "chilli", -1.95, 0, -1.72); for (const k of [-0.12, 0.12]) box(world, 0.05, 0.45, 0.05, "ink", -1.95 + k, 0, -1.72, 0);

  // the crib
  const c = group(world, -0.55, 0, BACK + 0.62);
  for (const x of [-0.8, 0.8]) box(c, 0.13, 1.25, 0.13, "brown", x, 0, 0.25); box(c, 1.7, 1.15, 0.08, 0x6d3418, 0, 0, -0.25, 0);
  for (const k of [-1, 1]) { const t = box(c, 1.15, 0.13, 0.95, "turmeric", k * 0.48, 1.32, 0.05, 0.4); t.rotation.z = -k * 0.42; }
  box(c, 0.6, 0.24, 0.32, "brown", 0, 0.16, 0.12); add(c, new THREE.SphereGeometry(0.24, 14, 8).scale(1.15, 0.45, 0.6), "turmeric", 0, 0.42, 0.12); add(c, new THREE.SphereGeometry(0.09, 12, 10), "skinC", -0.12, 0.54, 0.14); add(c, new THREE.CapsuleGeometry(0.07, 0.16, 4, 10).rotateZ(1.57), "white", 0.07, 0.52, 0.14);
  sheep(world, -1.25, -1.72, 0.85, -0.6);

  // the tree and its star
  const t = group(world, 2.05, 0, BACK + 1.0);
  spin(t, [[0, 0], [0.26, 0], [0.34, 0.36], [0, 0.36]], "chilli", 0, 0, 0); add(t, new THREE.CylinderGeometry(0.1, 0.12, 0.4, 10), "brown", 0, 0.5, 0);
  [[0.95, 0.95, 0.98], [0.78, 0.9, 1.52], [0.58, 0.82, 2.02], [0.38, 0.7, 2.48]].forEach(([rad, h, y], i) => { add(t, new THREE.ConeGeometry(rad, h, 26), "leaf", 0, y, 0); for (let k = 0; k < 8 - i; k++) { const a = k * (6.283 / (8 - i)) + i; add(t, new THREE.SphereGeometry(0.075, 12, 10), ["chilli", "turmeric", "sky", "pink"][(k + i) % 4], Math.sin(a) * rad * 0.94, y - h / 2 + 0.03, Math.cos(a) * rad * 0.94); } });
  const star = group(t, 0, 3.06, 0.02);
  const sm = add(star, new THREE.ExtrudeGeometry(starShape(0.31), { depth: 0.08, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 }), "turmeric", 0, 0, -0.04); sm.rotation.z = 0.12;
  for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 + 0.314, s = new THREE.Shape(), l = i % 2 ? 0.72 : 0.62; s.moveTo(-0.022, 0.44); s.lineTo(0.022, 0.44); s.lineTo(0, l); lit(add(star, new THREE.ShapeGeometry(s), glow(0xffcf4a), 0, 0, 0.05)).rotation.z = a; }
  present(world, 1.25, -1.72, 0.4, "chilli", "cream"); present(world, 2.75, -1.6, 0.34, "teal", "turmeric"); present(world, 1.62, -1.5, 0.27, "pink", "white");

  // the way out, and the battery camera
  const d = group(world, 3.6, 0, BACK + 0.08);
  box(d, 1.35, 2.1, 0.12, "ink", 0, 0, 0, 0); box(d, 1.14, 1.98, 0.14, "chilli", 0, 0, 0.03, 0); for (const y of [0.4, 1.5]) box(d, 1.0, 0.09, 0.06, "ink", 0, y, 0.12, 0); add(d, new THREE.SphereGeometry(0.06, 10, 8), "turmeric", 0.4, 0.95, 0.16);
  const wreath = add(d, new THREE.TorusGeometry(0.25, 0.085, 10, 24), "leaf", 0, 1.32, 0.17); wreath.rotation.z = 0.3; for (let i = 0; i < 5; i++) add(d, new THREE.SphereGeometry(0.045, 8, 8), "chilli", Math.sin(i * 1.257) * 0.25, 1.32 + Math.cos(i * 1.257) * 0.25, 0.26);
  add(world, new THREE.CylinderGeometry(0.62, 0.62, 0.03, 30).scale(1, 1, 0.45), "white", 3.6, 0.01, -2.15);
  for (const [x, z] of [[-1.62, -1.35], [2.95, -1.75]]) { spin(world, [[0, 0], [0.13, 0], [0.12, 0.04], [0.03, 0.07], [0.03, 0.75], [0.1, 0.8], [0, 0.8]], "turmeric", x, 0, z - 0.42, 16); spots.flames.push(candle(world, x, 0.8, z - 0.42, 0.24)); }
  Object.assign(spots.fixed, {
    organ: { at: [-2.1, -1.25], look: [-3.1, 1.0, -2.3], size: 2.1, mark: [-2.95, 1.75, -1.75] }, door: { at: [3.6, -1.4], look: [3.6, 1.1, -2.9], size: 2.5 },
    tree: { at: [2.05, -1.35], look: [2.05, 1.6, -2.0], size: 2.6 }, crib: { at: [-0.55, -1.4], look: [-0.55, 0.7, -2.4], size: 1.9 },
  });
}

function vestry(world, spots) {
  shell(world, -7.5, 6, 3.3, "turmeric", "teal", ["#2f9474", "#237d60", 1]);
  swag(world, -10.2, -8.4, 3.0, BACK + 0.12); swag(world, -6.6, -4.8, 3.0, BACK + 0.12);
  const s = group(world, -9.4, 0, BACK + 0.55); PIECES.stove(s);
  for (let i = 0; i < 3; i++) { const p = lit(add(s, new THREE.SphereGeometry(0.07 + i * 0.025, 12, 10), glow(0xfff6e0, 0.75), 0.15 + i * 0.08, 0.95 + i * 0.26, 0.45)); spots.smoke.push(p); }
  const d = group(world, -7.7, 0, BACK + 0.5);
  box(d, 1.35, 0.72, 0.66, "brown", 0, 0, 0, 0.5); box(d, 1.45, 0.08, 0.76, 0x6d3418, 0, 0.72, 0, 0); box(d, 0.5, 0.17, 0.3, "ink", -0.2, 0.8, 0.08, 0.3); for (const k of [-0.33, -0.07]) add(d, new THREE.CylinderGeometry(0.08, 0.08, 0.05, 18).rotateX(1.57), "cream", k, 0.89, 0.24); add(d, new THREE.SphereGeometry(0.035, 8, 8), "chilli", 0.0, 1.0, 0.1);
  box(d, 0.3, 0.06, 0.24, "chilli", 0.42, 0.8, 0.05); spots.flames.push(candle(d, 0.42, 0.86, 0.05, 0.2));
  const l = glass(0.62, 1.4, lancet); l.position.set(-7.5, 2.1, BACK + 0.04); world.add(l);
  const a = group(world, -5.95, 0, BACK + 0.75); a.rotation.y = -0.28;
  box(a, 1.05, 0.4, 0.8, "chilli", 0, 0.1, 0, 0.3); box(a, 1.05, 1.1, 0.28, "chilli", 0, 0.25, -0.3, 0.9); for (const x of [-0.52, 0.52]) box(a, 0.24, 0.62, 0.82, "chilli", x, 0.1, 0.02, 0.5); box(a, 0.74, 0.15, 0.6, "pink", 0, 0.48, 0.08, 0.3);
  const t = group(world, -8.75, 0, 0.45);
  spin(t, [[0, 0], [0.24, 0], [0.05, 0.06], [0.05, 0.6], [0.44, 0.64], [0.44, 0.7], [0, 0.7]], "teal", 0, 0, 0, 30); spin(t, [[0, 0], [0.13, 0], [0.27, 0.22], [0.24, 0.22], [0.1, 0.05]], both("sky", "bowl"), -0.05, 0.7, 0); add(t, new THREE.CylinderGeometry(0.23, 0.23, 0.02, 24), 0x8c1c2b, -0.05, 0.89, 0); spin(t, [[0, 0], [0.07, 0], [0.07, 0.24], [0.03, 0.32], [0.03, 0.42], [0, 0.42]], 0x2c5a35, 0.27, 0.7, 0.06, 14);
  Object.assign(spots.fixed, { armchair: { at: [-5.2, -1.3], look: [-5.95, 0.7, -2.2], size: 1.9 }, punch: { at: [-8.2, 0.9], look: [-8.75, 0.95, 0.45], size: 1.4 }, stove: { at: [-9.4, -1.4], look: [-9.4, 0.8, -2.4], size: 2.0 }, desk: { at: [-7.7, -1.4], look: [-7.85, 1.0, -2.45], size: 1.2 } });
}

function tower(world, spots) {
  shell(world, 7, 5, 5.2, 0x7f9fd0, 0x56699e, ["#6676a6", "#556392", 1]);
  for (let i = 0; i < 13; i++) box(world, 0.62, 0.26, 0.05, i % 2 ? 0x93b1de : 0x6f8cc0, 4.95 + ((i * 1.7) % 4.4), 1.1 + ((i * 0.73) % 3.1), BACK + 0.01, 0.6).castShadow = false;
  const slit = add(world, new THREE.PlaneGeometry(0.34, 1.0), new THREE.MeshBasicMaterial({ color: 0x16244d }), 5.5, 2.5, BACK + 0.05); slit.castShadow = false; lit(add(world, new THREE.CircleGeometry(0.12, 18), glow(0xfff2c4), 5.52, 2.72, BACK + 0.07));
  // the bell, bandaged in felt, and its striped rope
  const b = group(world, 7.05, 3.35, -1.55);
  spin(b, [[0.52, 0], [0.47, 0.06], [0.33, 0.3], [0.29, 0.6], [0.16, 0.74], [0, 0.76]], both("turmeric", "bell"), 0, 0, 0, 30); for (const [r, y] of [[0.46, 0.13], [0.38, 0.27], [0.325, 0.44]]) add(b, new THREE.TorusGeometry(r, 0.085, 8, 26).rotateX(1.57 + y * 0.12), "cream", 0, y, 0); box(b, 2.4, 0.2, 0.22, "brown", 0, 0.78, 0, 0.3);
  add(world, new THREE.CylinderGeometry(0.035, 0.035, 2.9, 8), "cream", 7.05, 2.1, -1.55); for (let i = 0; i < 5; i++) add(world, new THREE.CylinderGeometry(0.075, 0.075, 0.13, 10), i % 2 ? "white" : "chilli", 7.05, 1.0 + i * 0.13, -1.55);
  const tag = box(world, 0.22, 0.3, 0.02, "cream", 7.24, 1.62, -1.5, 0.3); tag.rotation.z = -0.2;
  const l = group(world, 8.75, 0, BACK + 0.5); l.rotation.x = -0.13; for (const x of [-0.26, 0.26]) box(l, 0.09, 3.4, 0.09, "brown", x, 0, 0, 0); for (let i = 0; i < 8; i++) box(l, 0.55, 0.07, 0.07, "turmeric", 0, 0.3 + i * 0.4, 0.02, 0);
  // his sack
  const s = group(world, 5.35, 0, -1.6); spin(s, [[0, 0], [0.36, 0.02], [0.47, 0.22], [0.4, 0.6], [0.2, 0.86], [0.27, 1.0]], both("brown", "santasack"), 0, 0, 0); present(world, 5.85, -1.15, 0.3, "teal", "chilli"); present(world, 5.3, -0.95, 0.24, "turmeric", "chilli");
  Object.assign(spots.fixed, { bell: { at: [7.05, -1.3], look: [7.1, 2.7, -1.55], size: 3.1, mark: [7.05, 2.55, -1.3] }, sack: { at: [5.0, -0.8], look: [5.4, 0.6, -1.5], size: 1.8 }, ladder: { at: [8.7, -1.3], look: [8.75, 1.4, -2.4], size: 2.6 } });
}

export function buildChurch() {
  seedSet(24);
  const world = new THREE.Group(), spots = { fixed: {}, flames: [], smoke: [] };
  nave(world, spots); vestry(world, spots); tower(world, spots);
  box(world, 20.2, 0.5, 0.24, "ink", -0.5, -0.52, FRONT + 0.05, 0);
  for (const [x, h] of [[-10.6, 3.3], [9.6, 5.2]]) box(world, 0.2, h, FRONT - BACK, "cream", x, 0, (FRONT + BACK) / 2, 0).castShadow = false;
  for (const [x, h] of [[-4.5, 4.2], [4.5, 5.2]]) { box(world, 0.2, h, 1.75, "cream", x, 0, BACK + 0.87, 0); box(world, 0.32, h, 0.18, "chilli", x, 0, BACK + 1.8, 0); }
  for (const [x, z, h] of [[-10.6, -2.1, 3.3], [9.6, -2.1, 5.2]]) add(world, new THREE.SphereGeometry(0.16, 14, 10), "white", x, h + 0.05, z);
  world.traverse((o) => { if (o.isMesh && !(o.material.isMeshBasicMaterial)) o.receiveShadow = true; });
  return { world, spots };
}

/** The opening shot: a paper-model church on a snowy hill. */
export function buildOutside() {
  seedSet(5);
  const g = new THREE.Group();
  const hill = add(g, new THREE.SphereGeometry(14, 60, 30), "white", 0, -13.7, 0); hill.castShadow = false;
  for (const [x, z, r] of [[-15, -14, 11], [14, -16, 12], [2, -24, 16]]) add(g, new THREE.SphereGeometry(r, 40, 20), 0xb9d3e6, x, -r * 0.82, z);
  const c = group(g, 0, 0.1, 0);
  box(c, 3.4, 1.7, 1.9, "cream", 0, 0, 0, 0); const roof = add(c, new THREE.CylinderGeometry(1.32, 1.32, 3.7, 3).rotateZ(Math.PI / 2).rotateX(Math.PI / 2 * 0), "white", 0, 2.02, 0); roof.rotation.x = -Math.PI / 2; roof.scale.set(1, 1, 0.8);
  box(c, 1.25, 3.4, 1.25, 0x9fb0c6, 2.1, 0, 0.1, 0); add(c, new THREE.ConeGeometry(1.08, 1.8, 4).rotateY(Math.PI / 4), "white", 2.1, 4.25, 0.1); add(c, new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), "ink", 2.1, 5.3, 0.1); box(c, 0.3, 0.05, 0.05, "ink", 2.1, 5.35, 0.1, 0);
  const arch = (x, y, z, w, h) => { const s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(-w, h * 0.6); s.quadraticCurveTo(-w, h, 0, h * 1.15); s.quadraticCurveTo(w, h, w, h * 0.6); s.lineTo(w, 0); add(c, new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: 0xffc64a }), x, y, z).castShadow = false; };
  for (const x of [-1.2, -0.5, 0.95]) arch(x, 0.55, 0.96, 0.17, 0.75); arch(2.1, 2.3, 0.74, 0.18, 0.6);
  box(c, 0.62, 0.95, 0.1, "chilli", 0.22, 0, 0.95, 0);
  for (const [x, z, s] of [[-3.6, 0.9, 1], [-4.6, -0.9, 1.4], [4.6, -0.8, 1.25], [3.9, 1.7, 0.8], [-2.7, 2.6, 0.7]]) { const t = group(g, x, -(x * x + z * z) / 28 + 0.1, z); t.scale.setScalar(s); for (const [r, y] of [[0.62, 0.7], [0.48, 1.2], [0.32, 1.65]]) { add(t, new THREE.ConeGeometry(r, 0.8, 18), "leaf", 0, y, 0); add(t, new THREE.ConeGeometry(r * 0.62, 0.42, 18), "white", 0, y + 0.2, 0); } }
  for (const [x, z] of [[-1.6, 2.2], [-0.8, 2.9], [1.6, 2.4], [2.5, 2.9]]) { const s = box(g, 0.32, 0.42, 0.1, 0x8294ab, x, -(x * x + z * z) / 28 + 0.05, z); s.rotation.z = x * 0.05; }
  const moon = add(g, new THREE.CircleGeometry(1.5, 48), new THREE.MeshBasicMaterial({ color: 0xfff2c4 }), -5.2, 6.6, -11); moon.castShadow = false;
  return g;
}

/** Falling snow that never gets an ink line. Wraps inside a box around the origin. */
export function createSnow(n, size, area) {
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(size, 6, 5), glow(0xffffff), n), o = new THREE.Object3D();
  const at = Array.from({ length: n }, () => [Math.random(), Math.random(), Math.random(), 0.5 + Math.random()]);
  m.layers.set(1); m.frustumCulled = false;
  m.userData.tick = (t) => { at.forEach(([x, y, z, s], i) => { o.position.set((x - 0.5) * area[0] + Math.sin(t * s + i) * 0.25, area[1] * (1 - ((y + t * 0.05 * s) % 1)), (z - 0.5) * area[2]); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; };
  return m;
}
