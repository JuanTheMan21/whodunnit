// The parts a case may ask for must all exist, and mean what they say. Plain data only: no 3D.
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { test } from "node:test";
import { ACTS, actIn } from "../src/acts.js";
import { lineUp } from "../src/layout.js";
import { FACES, PEOPLE } from "../src/people.js";
import { hasSky, skyFor } from "../src/skies.js";
import { WORLDS } from "../src/worlds.js";

const made = readdirSync(new URL("../../../backend/casegen/worlds/", import.meta.url)).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5));
const worlds = [...Object.keys(WORLDS), ...made];

test("every world has a sky of its own", () => {
  assert.ok(worlds.length >= 38);
  for (const w of worlds) assert.ok(hasSky(w), `${w} has no sky`);
  const seen = worlds.map((w) => JSON.stringify(skyFor({ world: w })));
  assert.equal(new Set(seen).size, seen.length);
});

test("the word the writer must use starts the motion it names", () => {
  for (const name of Object.keys(ACTS)) assert.equal(actIn(`Gus is ${name} something by the stove.`), name);
  assert.equal(actIn("Gus sits by the door."), "fidgeting");
  assert.equal(actIn("Gus is sweeping, and watching the door."), "sweeping");
});

test("hands are always numbers, at any moment", () => {
  for (const [n, a] of Object.entries(ACTS)) for (let t = 0; t < 12; t += 0.37) {
    const all = [...a.hands(t).flat(), ...a.head(t)];
    assert.equal(all.length, 8, n);
    assert.ok(all.every(Number.isFinite), n);
  }
});

test("everybody has four different faces", () => {
  assert.deepEqual(Object.keys(FACES), Object.keys(PEOPLE));
  for (const [id, f] of Object.entries(FACES)) assert.equal(new Set(f.map((x) => JSON.stringify(x))).size, 4, id);
});

test("furniture never overlaps, evidence is never the piece left out", () => {
  const pieces = [["stove", 0.9], ["sink", 0.8], ["fridge", 0.7], ["piano", 1.4]].map(([name, r]) => ({ name, left: r, right: r }));
  const out = lineUp(pieces, -4.3, 4.3, [0.75], new Set(["piano"]));
  assert.ok(out.some((p) => p.name === "piano"));
  const by = [...out].sort((a, b) => a.x - b.x);
  by.forEach((p, i) => { if (i) assert.ok(p.x - p.left > by[i - 1].x + by[i - 1].right, p.name); assert.ok(p.x + p.right < 0.75 || p.x - p.left > 0.75, p.name); });
});
