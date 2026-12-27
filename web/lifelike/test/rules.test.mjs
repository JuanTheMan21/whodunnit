import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createGame } from "../src/rules.js";

const slice = JSON.parse(readFileSync(new URL("../case/slice.json", import.meta.url), "utf8"));
const ready = () => {
  const g = createGame(slice);
  Object.keys(slice.statements).forEach(g.ask);
  Object.keys(slice.exhibits).forEach(g.find);
  return g;
};

test("exactly one of the nine pairs breaks a lie", () => {
  const wins = [];
  for (const s of Object.keys(slice.statements)) for (const e of Object.keys(slice.exhibits)) if (ready().confront(s, e) === "break") wins.push(`${s}|${e}`);
  assert.deepEqual(wins, ["hands|COOKER"]);
});

test("exactly one statement is a lie, and it is the one that can be broken", () => {
  const lies = Object.keys(slice.statements).filter((k) => slice.statements[k].lie);
  assert.deepEqual(lies, [slice.break.statement]);
});

test("nothing can be confronted before it is heard and found", () => {
  const g = createGame(slice);
  assert.equal(g.confront("hands", "COOKER"), "invalid");
  g.ask("hands");
  assert.equal(g.confront("hands", "COOKER"), "invalid");
  assert.equal(g.strikes, 0);
  g.find("COOKER");
  assert.equal(g.confront("hands", "COOKER"), "break");
});

test("repeating a failed pair costs nothing, three different misses close the case", () => {
  const g = ready();
  assert.equal(g.confront("where", "PIN"), "miss");
  assert.equal(g.confront("where", "PIN"), "repeat");
  assert.equal(g.strikes, 1);
  assert.equal(g.confront("hands", "PIN"), "miss");
  assert.equal(g.confront("with", "SHEET"), "closed");
  assert.equal(g.confront("hands", "COOKER"), "invalid");
});
