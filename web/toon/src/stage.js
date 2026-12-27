// Builds the place a case happens in. C.set is either the name of a hand-built place ("church") or a recipe:
//   { "kitchen": { "wall": "teal", "trim": "turmeric", "floor": "cream", "furniture": ["stove", "sink", "door"] }, ... }
// Either way it returns the same thing: the world, and for every exhibit where to stand and what to look at.
import * as THREE from "three";
import { buildChurch, group, shell } from "./church.js";
import { BACK, FRONT, PLAN, slotsFor, VICTIMS } from "./layout.js";
import { MORE } from "./pieces.js";
import { place } from "./props.js";
import { backdrop } from "./scenery.js";
import { box, PIECES, seedSet } from "./set.js";
import { INK } from "./style.js";

const css = (name, dim = 1) => `#${new THREE.Color(INK[name]).multiplyScalar(dim).getHexString()}`;

function buildFromParts(C) {
  seedSet([...C.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 99991, 7));
  const world = new THREE.Group(), fixed = {}, slots = Object.values(slotsFor(C));
  Object.values(C.set).forEach((r, i) => {
    const p = PLAN[i], w = p.to - p.from, cx = (p.from + p.to) / 2;
    shell(world, cx, w, p.tall, r.wall, r.trim, [css(r.floor), css(r.floor, 0.72), i % 2 ? 0 : 1]);
    if (r.back) { const b = backdrop(r.back, r.wall, w, p.tall); b.position.set(cx, p.tall / 2, BACK + 0.01); world.add(b); }
    // furniture stands along the back wall, and makes room for any prop that needs a back slot
    const taken = slots.filter((s) => s.z < -2 && s.x > p.from && s.x < p.to).map((s) => s.x);
    const n = r.furniture.length, gap = (w - 1.4) / Math.max(n, 1);
    fixed[i] = {};
    r.furniture.forEach((name, k) => {
      let x = p.from + 0.7 + gap * (k + 0.5);
      for (const t of taken) if (Math.abs(x - t) < 1.15) x = t + (x < t ? -1.25 : 1.25);
      const g = group(world, x, 0, BACK + 0.5);
      (MORE[name] ?? PIECES[name])(g);
      fixed[i][name] ??= { at: [x, -1.35], look: [x, 1.0, BACK + 0.6], size: 2.1, mark: [x, 1.95, -2.1] };
    });
  });
  box(world, 20.2, 0.5, 0.24, "ink", -0.5, -0.5, FRONT + 0.05, 0);
  for (const [x, h] of [[-10.6, PLAN[0].tall], [9.6, PLAN[2].tall]]) box(world, 0.2, h, FRONT - BACK, "cream", x, 0, (FRONT + BACK) / 2, 0).castShadow = false;
  for (const [x, h] of [[-4.5, PLAN[1].tall], [4.5, PLAN[2].tall]]) { box(world, 0.2, h, 1.75, "cream", x, 0, BACK + 0.87, 0); box(world, 0.32, h, 0.18, "chilli", x, 0, BACK + 1.8, 0); }
  return { world, fixed, flames: [], smoke: [] };
}

export function buildPlace(C) {
  const rooms = Object.keys(C.rooms), slots = slotsFor(C);
  let made;
  if (C.set === "church") { const { world, spots } = buildChurch(); made = { world, fixed: { 0: spots.fixed, 1: spots.fixed, 2: spots.fixed }, flames: spots.flames, smoke: spots.smoke }; }
  else made = buildFromParts(C);
  const [vx, vz] = VICTIMS[rooms.indexOf(C.scene)], props = {};
  for (const [e, x] of Object.entries(C.exhibits)) {
    if (x.prop === "victim") props[e] = { at: [vx - 0.1, vz + 0.85], look: [vx, 0.3, vz], size: 2.3, mark: [vx - 0.05, 1.0, vz] };
    else if (slots[e]) props[e] = place(made.world, x.prop, slots[e]);
    else props[e] = made.fixed[rooms.indexOf(x.room)][x.prop];
  }
  return { world: made.world, props, flames: made.flames, smoke: made.smoke };
}
