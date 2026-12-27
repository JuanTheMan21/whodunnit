import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { judge } from "../src/fair.js";
import { brokenCount, secret, whereabouts } from "../src/file.js";
import { accuse, answer, askerFor, learn, split } from "../src/seal.js";
import { reply } from "../src/server.js";

const dir = new URL("../case/", import.meta.url);
const cases = readdirSync(dir).map((f) => JSON.parse(readFileSync(new URL(f, dir), "utf8")));

for (const C of cases) {
  test(`${C.title}: the open half gives nothing away`, () => {
    const { open } = split(C), text = JSON.stringify(open);
    for (const s of Object.values(C.suspects)) for (const hidden of [s.caught, s.after]) assert.ok(!text.includes(hidden));
    for (const x of Object.values(C.exhibits)) if (x.so) assert.ok(!text.includes(x.so));
    for (const word of ["killer", "breaks", "places", "truth", "near", "ending", "reach", "confession", "clear", "proof"]) assert.ok(!text.includes(`"${word}":`), word);
    assert.ok(!Object.values(open).includes(C.killer));
  });
  test(`${C.title}: the server agrees with the rules on every pairing`, () => {
    const { sealed } = split(C);
    for (const [id, s] of Object.entries(C.suspects)) for (const t of Object.keys(s.says)) for (const e of Object.keys(C.exhibits)) assert.equal(answer(sealed, `${id}.${t}`, e).verdict, judge(C, `${id}.${t}`, e));
  });
  test(`${C.title}: the board says the same once everything is earned`, async () => {
    const { C: mine, test: ask, accuse: name } = askerFor(C);
    const state = { heard: [], found: Object.keys(C.exhibits), broken: {} };
    for (const [e, x] of Object.entries(C.exhibits)) if (x.breaks) { learn(mine, e, await ask(x.breaks, e)); state.broken[x.breaks] = e; }
    assert.equal(brokenCount(mine, state), 4);
    for (const id of Object.keys(C.suspects)) { assert.deepEqual(whereabouts(mine, state, id), whereabouts(C, state, id)); assert.deepEqual(secret(mine, state, id), secret(C, state, id)); }
    assert.equal(mine.killer, undefined);
    learn(mine, null, await name({ who: C.killer, how: C.weapon, why: C.killer }));
    assert.equal(mine.killer, C.killer); assert.deepEqual(mine.ending, C.ending);
  });
}
test("a near miss never says which part was right", () => {
  const { sealed } = split(cases[0]), other = Object.keys(cases[0].suspects).find((i) => i !== cases[0].killer);
  assert.deepEqual(accuse(sealed, { who: other, how: cases[0].weapon, why: cases[0].killer }), { right: 2 });
});
test("the server survives nonsense", () => {
  const CASES = { a: split(cases[0]).sealed };
  for (const b of [null, 7, {}, { case: "b" }, { case: "__proto__" }, { case: "constructor" }]) assert.equal(reply(CASES, b).status, 404);
  assert.equal(reply(CASES, { case: "a" }).status, 400);
  assert.equal(reply(CASES, { case: "a", key: "x.y", exhibit: "constructor" }).body.verdict, "wrong");
  assert.equal(reply(CASES, { case: "a", key: "constructor.where", exhibit: "BODY" }).body.verdict, "wrong");
  assert.deepEqual(reply(CASES, { case: "a", accuse: {} }).body, { right: 0 });
});
