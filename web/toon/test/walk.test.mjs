import assert from "node:assert/strict";
import test from "node:test";
import { readdirSync, readFileSync } from "node:fs";
import { BOUNDS, PLAN, slotsFor, solidsFor, STANDS } from "../src/layout.js";
import { Ground, Walker } from "../src/walk.js";

const DIR = new URL("../case/", import.meta.url);
const CASES = readdirSync(DIR).filter((f) => f.endsWith(".json") && !f.endsWith(".film.json")).map((f) => JSON.parse(readFileSync(new URL(f, DIR), "utf8")));
const bounds = BOUNDS, ground = new Ground(solidsFor(CASES.find((C) => C.id === "silent-night")), BOUNDS);
const spot = (rnd) => [bounds.left + rnd() * (bounds.right - bounds.left), bounds.back + rnd() * (bounds.front - bounds.back)];
let s = 1;
const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;

test("a tap anywhere always arrives, on time, and never walks through furniture", () => {
  for (let k = 0; k < 300; k++) {
    const from = spot(rnd), to = spot(rnd), start = ground.push({ x: from[0], y: from[1] }), w = new Walker(ground, start.x, start.y);
    w.go(to);
    const long = w.left(), end = w.route.at(-1) ?? [start.x, start.y];
    let t = 0;
    for (; w.route.length && t < 20; t += 1 / 60) { w.move(1 / 60); assert.ok(ground.clear(w.pos.x, w.pos.y, -0.04), `inside furniture at ${w.pos.x}, ${w.pos.y}`); }
    assert.ok(Math.hypot(w.pos.x - end[0], w.pos.y - end[1]) < 0.12, `trip ${k} stopped short`);
    assert.ok(t < 0.9 + long / 2.6, `trip ${k}: ${long.toFixed(1)} m took ${t.toFixed(1)} s`);
    if (ground.clear(...to)) assert.ok(Math.hypot(end[0] - to[0], end[1] - to[1]) < 0.01);
  }
});

test("holding a direction into a wall slides along it instead of sticking", () => {
  const w = new Walker(ground, 6.55, 1.2);
  for (let i = 0; i < 90; i++) w.move(1 / 60, { x: 0.6, y: -0.8 });
  assert.ok(w.pos.x > 7.4 && w.pos.y < 0, `stuck at ${w.pos.x}, ${w.pos.y}`);
});

test("quick to start, quick to stop, same on slow and fast phones", () => {
  const run = (fps) => { const w = new Walker(ground, -3, 0.3); for (let i = 0; i < fps; i++) w.move(1 / fps, { x: 1, y: 0 }); return w; };
  assert.ok(Math.abs(run(30).pos.x - run(120).pos.x) < 0.12);
  const w = new Walker(ground, -3, 0.3);
  for (let i = 0; i < 9; i++) w.move(1 / 60, { x: 1, y: 0 });
  assert.ok(w.speed > 3.5, "over 80% speed within 0.15 s");
  for (let i = 0; i < 9; i++) w.move(1 / 60);
  assert.ok(w.speed < 0.3, "standing still 0.15 s after letting go");
});

test("in every case, every room, prop and suspect can be walked to", () => {
  for (const C of CASES) {
    const g = new Ground(solidsFor(C), BOUNDS), goals = [...PLAN.map((p) => [p.centre, 1.2]), ...Object.values(slotsFor(C)).map((s) => s.stand), ...STANDS.flat()];
    for (const to of goals) {
      const near = g.push({ x: to[0], y: to[1] });
      assert.ok(Math.hypot(near.x - to[0], near.y - to[1]) < 0.35, `${C.id}: ${to} is blocked`);
      const end = g.path([2.7, 0.8], [near.x, near.y]).at(-1);
      assert.ok(Math.hypot(end[0] - near.x, end[1] - near.y) < 0.25, `${C.id}: no way to ${to}`);
    }
  }
});

test("walking to where somebody stands ends beside them, not never", () => {
  const w = new Walker(ground, -3, 0.9);
  w.go([0, 0.9]);
  let t = 0;
  for (; t < 8 && w.route.length; t += 1 / 60) {
    w.move(1 / 60);
    const m = Math.hypot(w.pos.x, w.pos.y - 0.9); // a person at the goal who is never walked through
    if (m < 0.55) { w.pos.x += (w.pos.x / m) * (0.55 - m) * 0.35; w.pos.y += ((w.pos.y - 0.9) / m) * (0.55 - m) * 0.35; }
    w.settle(1 / 60);
  }
  assert.ok(t < 4, `took ${t}`);
});
