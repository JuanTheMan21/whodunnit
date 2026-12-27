import assert from "node:assert/strict";
import { test } from "node:test";
import { brag, streak, today } from "../src/today.js";

const days = { first: "2026-12-28", order: ["a", "b", "c"] };
const on = (y, m, d, h = 12) => today(days, new Date(y, m - 1, d, h));

test("one case a day, changing at the player's own midnight", () => {
  assert.deepEqual(on(2026, 12, 28, 0), { number: 1, id: "a", before: null });
  assert.equal(on(2026, 12, 28, 23).id, "a");
  assert.deepEqual(on(2026, 12, 29, 0), { number: 2, id: "b", before: "a" });
});
test("before the first day and after the last there is still a case", () => {
  assert.equal(on(2026, 12, 1).id, "a");
  assert.equal(on(2026, 12, 31).id, "a");
  assert.equal(on(2027, 7, 1).number, 186); // across the clocks changing
});
test("a stock of one never offers the same case as yesterday's", () => {
  assert.equal(today({ first: "2026-12-28", order: ["a"] }, new Date(2027, 0, 5)).before, null);
});
test("a streak survives until a whole day is missed", () => {
  assert.equal(streak([1, 2, 3], 3), 3);
  assert.equal(streak([1, 2, 3], 4), 3);
  assert.equal(streak([1, 2, 3], 5), 0);
  assert.equal(streak([1, 3], 3), 1);
  assert.equal(streak([], 1), 0);
});
test("the shared text gives nothing away", () => {
  const said = brag({ number: 4, title: "Silent Night", secs: 605, lost: 0, run: 2, link: "https://x" });
  assert.equal(said, "Whodunit #4: Silent Night\nCaught the killer in 10 min 5 s, no candles lost\n2 days in a row\nhttps://x");
});
