// Builds the place a case happens in. C.set is either the name of a hand-built place ("church") or a recipe:
//   { "kitchen": { "wall": "teal", "trim": "turmeric", "floor": "cream", "furniture": ["stove", "sink", "door"] }, ... }
// Either way it returns the same thing: the world, and for every exhibit where to stand and what to look at.
import * as THREE from "three";
import { buildChurch, group, shell } from "./church.js";
import { BACK, FRONT, lineUp, PLAN, slotsFor, VICTIMS } from "./layout.js";
import { adorn } from "./details.js";
import { MORE } from "./pieces.js";
import { place } from "./props.js";
import { backdrop } from "./scenery.js";
import { box, PIECES, seedSet } from "./set.js";
import { INK } from "./style.js";

const dimmed = (name) => new THREE.Color(INK[name]).multiplyScalar(0.86).getHex();
const css = (name, dim = 1) => `#${new THREE.Color(INK[name]).multiplyScalar(dim).getHexString()}`;

function buildFromParts(C) {
  seedSet([...C.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 99991, 7));
  const world = new THREE.Group(), fixed = {}, pieces = [], slots = Object.values(slotsFor(C));
  Object.values(C.set).forEach((r, i) => {
    const p = PLAN[i], w = p.to - p.from, cx = (p.from + p.to) / 2;
    shell(world, cx, w, p.tall, r.wall, r.trim, [css(r.floor), css(r.floor, 0.72), i % 2 ? 0 : 1]);
    if (r.back) { const b = backdrop(r.back, r.wall, w, p.tall); b.position.set(cx, p.tall / 2, BACK + 0.01); world.add(b); }
    const wanted = new Set(Object.values(C.exhibits).filter((x) => x.room === Object.keys(C.rooms)[i]).map((x) => x.prop));
    const wall = r.furniture.map((name) => { const g = new THREE.Group(); (MORE[name] ?? PIECES[name])(g); const b = new THREE.Box3().setFromObject(g); return { name, g, left: -b.min.x, right: b.max.x }; });
    const kept = lineUp(wall, p.from + 0.22, p.to - 0.22, slots.filter((s) => s.z < -2 && s.x > p.from && s.x < p.to).map((s) => s.x), wanted);
    fixed[i] = {};
    for (const { name, g, x } of kept) {
      g.position.set(x, 0, BACK + 0.5); world.add(g); pieces.push({ name, group: g });
      fixed[i][name] ??= { at: [x, -1.35], look: [x, 1.0, BACK + 0.6], size: 2.1, mark: [x, 1.95, -2.1], group: g };
    }
  });
  box(world, 20.2, 0.5, 0.24, "ink", -0.5, -0.52, FRONT + 0.05, 0); // a hair below the floor: level with it, the two flicker
  const R = Object.values(C.set), end = FRONT - BACK;
  for (const [x, i] of [[-10.6, 0], [9.6, 2]]) { box(world, 0.2, PLAN[i].tall, end, dimmed(R[i].wall), x, 0, (FRONT + BACK) / 2, 0).castShadow = false; box(world, 0.28, 0.8, end + 0.03, R[i].trim, x, 0, (FRONT + BACK) / 2, 0).castShadow = false; }
  // each side of a dividing wall belongs to the room it faces, and the post at its end is the taller room's trim
  for (const [x, i] of [[-4.5, 0], [4.5, 1]]) {
    const h = PLAN[i + (PLAN[i + 1].tall > PLAN[i].tall ? 1 : 0)].tall;
    for (const [k, r] of [[-1, R[i]], [1, R[i + 1]]]) { box(world, 0.1, h, 1.75, dimmed(r.wall), x + k * 0.05, 0, BACK + 0.87, 0); box(world, 0.05, 0.8, 1.78, r.trim, x + k * 0.12, 0, BACK + 0.87, 0); }
    box(world, 0.34, h, 0.18, R[i + 1].trim === R[i + 1].wall ? "ink" : R[i + 1].trim, x, 0, BACK + 1.8, 0);
  }
  return { world, fixed, pieces, flames: [], smoke: [] };
}

export function buildPlace(C) {
  const rooms = Object.keys(C.rooms), slots = slotsFor(C);
  let made;
  if (C.set === "church") { const { world, spots } = buildChurch(); made = { world, fixed: { 0: spots.fixed, 1: spots.fixed, 2: spots.fixed }, flames: spots.flames, smoke: spots.smoke }; }
  else made = buildFromParts(C);
  const [vx, vz] = VICTIMS[rooms.indexOf(C.scene)], props = {};
  for (const [e, x] of Object.entries(C.exhibits)) {
    if (x.prop === "victim") props[e] = { at: [vx - 0.1, vz + 0.85], look: [vx, 0.3, vz], size: 2.3, mark: [vx - 0.05, 1.0, vz] };
    else if (slots[e]) props[e] = place(made.world, x.prop, slots[e], x.drawn);
    else { props[e] = made.fixed[rooms.indexOf(x.room)][x.prop]; adorn(props[e].group, x.drawn, 1); }
  }
  return { world: made.world, props, pieces: made.pieces ?? [], flames: made.flames, smoke: made.smoke };
}
