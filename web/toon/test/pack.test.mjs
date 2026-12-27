// Each rule of the world-pack checker must catch its own planted mistake.
import assert from "node:assert/strict";
import { test } from "node:test";
import { findProblems } from "../src/pack.js";

const block = (kind, color = "teal") => ({ kind, parts: [{ shape: "box", size: [0.5, 0.5, 0.5], at: [0, 0.25, 0], color }, { shape: "ball", size: [0.3, 0.3, 0.3], at: [0, 0.6, 0], color: "ink" }] });
const person = (coat) => ({ name: "A", job: "b", tall: 1, head: [0.34, 0.34, 0.34], skin: "skinA", body: [[0.4, 0], [0.4, 0.3], [0.18, 0.7]], coat, legs: "ink", shoes: "ink", extras: ["glasses"], gestures: [0, 1, 2].map(() => ({ left: [0.5, 0, 0.3], right: [0.5, 0, 0.3] })) });
const ids = ["a", "b", "c", "d", "e", "f", "g", "h"];
const good = () => ({
  name: "Test", sky: "navy", things: Object.fromEntries(ids.map((id, i) => [id, block(i < 3 ? "prop" : "furniture")])),
  rooms: [["a", "b", "c"], ["d", "e", "f"], ["g", "h", "a"]].map((r, i) => ({ name: `Room ${i}`, wall: "teal", floor: ["brown", "cream"], items: r.map((thing, k) => ({ thing, x: k * 1.2 - 1.2, z: -1 })) })),
  suspects: { p: person("teal"), q: person("pink"), r: person("navy"), s: person("leaf") },
});
test("a good pack passes", () => assert.deepEqual(findProblems(good()), []));
for (const [name, plant, words] of [
  ["a floating part", (P) => { P.things.a.parts[1].at[1] = 1.5; }, /floats/],
  ["a part under the floor", (P) => { P.things.a.parts[0].at[1] = 0; }, /sinks/],
  ["a made-up shape", (P) => { P.things.a.parts[0].shape = "prism"; }, /shape "prism"/],
  ["a made-up colour", (P) => { P.suspects.p.legs = "gold"; }, /colour "gold"/],
  ["two things in one place", (P) => { P.rooms[0].items[1].x = -1.2; }, /overlap/],
  ["a thing through the wall", (P) => { P.rooms[0].items[0].x = -2.4; }, /pokes out/],
  ["furniture in the way", (P) => { P.rooms[1].items[0].z = 0.6; }, /blocks the way/],
  ["a thing nobody placed", (P) => { P.things.z = block("prop"); }, /never placed/],
  ["two people in one colour", (P) => { P.suspects.q.coat = "teal"; }, /same colour/],
  ["two hats", (P) => { P.suspects.p.extras = ["cap", "bun"]; }, /two hats/],
  ["a hand through the body", (P) => { P.suspects.p.gestures[0].left = [0.05, 0, 0.05]; }, /inside the body/],
  ["a body that folds back", (P) => { P.suspects.p.body[1][1] = 0.9; }, /climb/],
]) test(`catches ${name}`, () => { const P = good(); plant(P); assert.match(findProblems(P).join("\n"), words); });
