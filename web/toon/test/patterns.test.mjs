// The six ways to solve a case, on six cases written with filler words (made by backend/casegen, no real story in them).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { problems, solve } from "../src/fair.js";
import { whereabouts } from "../src/file.js";
import { answer, nudge, split } from "../src/seal.js";
import { reply } from "../src/server.js";

const load = () => JSON.parse(readFileSync(new URL("patterns.json", import.meta.url), "utf8"));
const lie = (C, how) => Object.entries(C.exhibits).find(([, x]) => x.how === how);
const body = (C) => Object.values(C.exhibits).find((x) => x.kind === "body");
const innocent = (C) => Object.keys(C.suspects).find((id) => id !== C.killer);

for (const [way, C] of Object.entries(load())) {
  test(`${way}: fair, and only the killer fits`, () => {
    assert.deepEqual(problems(C), []);
    assert.deepEqual(solve(C).both, [C.killer]);
  });
  test(`${way}: the settling clue really settles it`, () => {
    const key = { vouched: lie(C, "stamp")?.[0], early: "BODY" }[way] ?? C.weapon;
    assert.ok(solve(C, Object.keys(C.exhibits).filter((e) => e !== key)).both.length > 1 || way === "early" || way === "moved", way);
    assert.notDeepEqual(solve(C, Object.keys(C.exhibits).filter((e) => e !== key)).both, [C.killer]);
  });
}

/* Break the one fact each new pattern rests on. The checker must notice. */
const PLANTS = {
  moved: [(C) => { C.exhibits[C.weapon].text = "A thing."; }, (C) => { body(C).text = body(C).text.replace("missing", "fine"); }, (C) => { delete lie(C, "stamp")[1].twin; }],
  early: [(C) => { body(C).text = body(C).text.replace("20 MINUTES FAST", "JUST RIGHT"); }, (C) => { lie(C, "camera")[1].earlier[C.killer] = lie(C, "camera")[1].room; }],
  stain: [(C) => { C.exhibits[C.weapon].stain = "gravy"; }, (C) => { for (const x of Object.values(C.exhibits)) if (x.stained) x.stained = { [innocent(C)]: C.exhibits[C.weapon].stain }; }],
  code: [(C) => { C.exhibits[C.weapon].lentTo = "SPARROW"; }, (C) => { body(C).text += ` ${C.suspects[C.killer].name}.`; }],
  vouched: [(C) => { C.film.inside = "Five people are here."; }, (C) => { C.exhibits[lie(C, "stamp")[0]].places = {}; }],
  two_lists: [(C) => { C.exhibits[C.weapon].reach = [innocent(C)]; }],
};
for (const [way, plants] of Object.entries(PLANTS)) test(`${way}: a broken clue is caught`, () => {
  plants.forEach((plant, i) => { const C = load()[way]; plant(C); assert.ok(problems(C).length, `plant ${i} went unnoticed`); });
});

test("in the moved case the killer has a proven alibi, for the room it happened in", () => {
  const C = load().moved, all = { heard: Object.keys(C.suspects).map((id) => `${id}.where`), found: Object.keys(C.exhibits), broken: Object.fromEntries(Object.entries(C.suspects).map(([id, s]) => [`${id}.${s.lie}`, "x"])) };
  assert.equal(whereabouts(C, all, C.killer).status, "proven");
  assert.notEqual(C.suspects[C.killer].truth.at, C.scene);
});

test("a second exhibit that also disproves a lie counts, and gives its own reason", () => {
  let seen = 0;
  for (const C of Object.values(load())) for (const [e, x] of Object.entries(C.exhibits)) for (const [key, why] of Object.entries(x.also ?? {})) {
    const got = answer(split(C).sealed, key, e);
    assert.equal(got.verdict, "breaks"); assert.equal(got.so, why); seen++;
  }
  assert.ok(seen > 0);
});

test("the nudge names nobody, and stays sealed until asked for", () => {
  for (const C of Object.values(load())) {
    const { open, sealed } = split(C);
    assert.ok(!JSON.stringify(open).includes(C.nudge));
    assert.deepEqual(reply({ a: sealed }, { case: "a", nudge: true }), { status: 200, body: nudge(sealed) });
    assert.ok(Object.values(C.suspects).every((s) => !C.nudge.includes(s.name)));
  }
});
