import assert from "node:assert/strict";
import test from "node:test";
import { createDay, FLOORS, problems } from "../src/day.js";

test("ten years of days are all fair", () => {
  for (let seed = 1; seed <= 3650; seed++) assert.deepEqual(problems(createDay(seed)), [], `day ${seed}`);
});

test("everyone gets the same day from the same number", () => {
  assert.deepEqual(createDay(42), createDay(42));
});

test("days differ: every culprit and every room turns up", () => {
  const days = Array.from({ length: 200 }, (_, i) => createDay(i + 1));
  assert.equal(new Set(days.map((d) => d.culprit)).size, 4);
  assert.equal(new Set(days.flatMap((d) => d.rooms.map((r) => r.kind))).size, 4);
  for (const id of ["emran", "feba", "juan", "bob"]) {
    const share = days.filter((d) => d.culprit === id).length / days.length;
    assert.ok(share > 0.15 && share < 0.35, `${id} is guilty ${share} of the time`);
  }
});

test("white flour shows up on every floor", () => {
  for (const [room, tiles] of Object.entries(FLOORS)) for (const hex of tiles) {
    const [r, g, b] = [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
    const contrast = 1.0 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
    assert.ok(contrast > 1.9, `${room} ${hex}: ${contrast.toFixed(2)}`);
  }
});

test("the fairness check notices planted faults", () => {
  const twoSoles = createDay(7);
  twoSoles.suspects.forEach((s) => { s.sole = twoSoles.print; });
  assert.ok(problems(twoSoles).length >= 2);
  const blocked = createDay(7);
  blocked.suspects[0].at = blocked.trail[1];
  assert.ok(problems(blocked).includes("the trail runs under a suspect"));
});
