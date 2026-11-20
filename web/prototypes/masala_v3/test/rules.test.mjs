/* node masala_v2/test/rules.test.mjs : drives kit/rules.js (pure logic) with the real case. */
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";
import assert from "node:assert/strict";
import { loadCase } from "../../halcyon_v1/check_case.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const Rules = createRequire(import.meta.url)("../kit/rules.js");
const CASE = loadCase(path.join(here, "../case/case.js"));
import vm from "node:vm";
const stageOf = (txt) => vm.runInNewContext("var window = {}; " + txt + "; window.STAGE");
const tests = [];
const test = (n, f) => tests.push([n, f]);

const allStatements = Object.keys(CASE.ANS).flatMap((w) => Object.keys(CASE.ANS[w]).map((c) => `${w}.${c}`));
const allEx = Object.keys(CASE.EV);
const fresh = () => { const g = Rules.create(CASE); allStatements.forEach((s) => g.hear(s)); allEx.forEach((e) => g.find(e)); return g; };
const pairs = new Set(CASE.RULES.map((r) => r.s + "|" + r.e));

test("the four correct pairs prove their lies", () => {
  assert.equal(CASE.RULES.length, 4);
  const g = fresh();
  for (const r of CASE.RULES) {
    const out = g.confront(r.s, r.e);
    assert.equal(out.kind, "proven", r.s);
    assert.equal(out.voice, "proof." + r.proof);
    assert.equal(out.head, CASE.PROVEN[r.proof].head);
    for (const k of CASE.PROVEN[r.proof].lies) assert.equal(g.view().broken[k], r.proof);
  }
  const v = g.view();
  assert.equal(v.strikes, 0);
  assert.equal(v.proofs.length, 4);
  assert.equal(v.facts.length, 5); /* saffron proves two facts */
});

test("every wrong pair costs exactly one strike", () => {
  let n = 0;
  for (const s of allStatements) for (const e of allEx) {
    if (pairs.has(s + "|" + e)) continue;
    const g = fresh(), out = g.confront(s, e);
    assert.equal(out.kind, "miss", `${s} x ${e}`);
    assert.equal(g.view().strikes, 1);
    n++;
  }
  assert.equal(n, allStatements.length * allEx.length - 4);
});

test("3 misses lose the case, and nothing works after", () => {
  const g = fresh();
  assert.equal(g.confront("feba.with", "SHEET").left, 2);
  assert.equal(g.confront("feba.with", "SINK").left, 1);
  const last = g.confront("feba.with", "LAPTOP");
  assert.equal(last.kind, "miss"); assert.equal(last.lost, true);
  const v = g.view();
  assert.equal(v.over, true); assert.equal(v.lost, true); assert.equal(v.result.solved, false);
  assert.equal(g.confront("feba.where", "SAFFRON").kind, "invalid");
  assert.equal(g.view().strikes, 3);
});

test('"again" costs no strike and changes nothing', () => {
  const g = fresh();
  assert.equal(g.confront("feba.where", "SAFFRON").kind, "proven");
  assert.equal(g.confront("feba.where", "SAFFRON").kind, "again");
  assert.equal(g.view().strikes, 0);
  assert.equal(g.view().proofs.length, 1);
});

test('"early": a matching rule whose needs are unmet is a hint, no strike', () => {
  const C = JSON.parse(JSON.stringify(CASE));
  C.RULES[0].needs = ["saffron"]; C.RULES[0].early = "Not yet.";
  const g = Rules.create(C);
  allStatements.forEach((s) => g.hear(s)); allEx.forEach((e) => g.find(e));
  const out = g.confront(C.RULES[0].s, C.RULES[0].e);
  assert.equal(out.kind, "early"); assert.equal(out.hint, "Not yet.");
  assert.equal(g.view().strikes, 0); assert.deepEqual(g.view().broken, {});
  g.confront("feba.where", "SAFFRON");
  assert.equal(g.confront(C.RULES[0].s, C.RULES[0].e).kind, "proven");
});

test("confronting something not heard or not found is invalid, not a strike", () => {
  const g = Rules.create(CASE);
  assert.equal(g.confront("feba.where", "SAFFRON").kind, "invalid");
  g.hear("feba.where");
  assert.equal(g.confront("feba.where", "SAFFRON").kind, "invalid");
  assert.equal(g.view().strikes, 0);
});

const RIGHT = [1, 1, 0, "emran"];
const accuseWith = (slots) => { const g = fresh(); slots.forEach((v, i) => g.setSlot(i, v)); return g; };

test("accuse needs all 4 slots; the solved case is Spice Pantry, rolling pin, turmeric, emran", () => {
  assert.equal(CASE.RECON[0].opts[1], "Spice Pantry");
  assert.equal(CASE.RECON[1].opts[1], "A rolling pin");
  assert.equal(CASE.RECON[2].opts[0], "Turmeric");
  const g = fresh();
  assert.equal(g.accuse(), null);
  [0, 1, 2].forEach((i) => g.setSlot(i, RIGHT[i]));
  assert.equal(g.filled(), false); assert.equal(g.accuse(), null); assert.equal(g.view().over, false);
  g.setSlot(3, "emran");
  const r = g.accuse();
  assert.equal(r.solved, true); assert.deepEqual(r.marks, [true, true, true, true]);
  assert.equal(r.killer, "emran"); assert.equal(r.confession, CASE.BREAK);
});

test("any single wrong slot fails", () => {
  const wrongs = [[0, 0], [0, 2], [1, 0], [1, 2], [2, 1], [2, 2], [3, "feba"], [3, "juan"], [3, "bob"]];
  for (const [i, v] of wrongs) {
    const s = RIGHT.slice(); s[i] = v;
    const r = accuseWith(s).accuse();
    assert.equal(r.solved, false, `slot ${i} = ${v}`);
    assert.equal(r.marks.filter((m) => !m).length, 1);
    assert.equal(r.marks[i], false);
  }
});

const FORBIDDEN = ["lie", "real", "face", "role", "killer", "a", "values", "CRIME", "RULES", "needs", "proof", "mark"];
const keysOf = (o, out = new Set()) => { if (o && typeof o === "object") for (const k of Object.keys(o)) { out.add(k); keysOf(o[k], out); } return out; };

test("the state the UI reads has no answer fields before accuse", () => {
  const g = fresh();
  g.confront("feba.where", "SAFFRON"); g.confront("feba.with", "SINK");
  g.setSlot(0, 1); g.setSlot(1, 1);
  const bundle = { view: g.view(), recon: g.recon(), statements: allStatements.map(g.statement), exhibits: allEx.map(g.exhibit) };
  const keys = keysOf(bundle), bad = FORBIDDEN.filter((k) => keys.has(k));
  assert.deepEqual(bad, [], "answer fields leaked: " + bad);
  const s = JSON.stringify(bundle);
  assert.ok(!s.includes(CASE.BREAK), "confession text leaked");
  assert.ok(!s.includes(CASE.RECON[0].why), "reconstruction reasoning leaked");
  assert.equal(g.view().result, null);
  assert.deepEqual(g.view().slots, [1, 1, null, null]);
  /* the slot snapshot holds the player's own picks only: wrong and right picks look identical */
  const a = Rules.create(CASE), b = Rules.create(CASE);
  a.setSlot(0, 1); b.setSlot(0, 0);
  assert.deepEqual(Object.keys(a.view()), Object.keys(b.view()));
});

/* Source scan: the UI code must never read an answer field. Only rules.js may touch the truth; verdict.js may read the killer and
   the confession (it runs after the game is over). This is what keeps every lie looking like every truth. */
import { readdirSync, readFileSync, statSync } from "node:fs";
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(path.join(d, f)).isDirectory() ? walk(path.join(d, f)) : [path.join(d, f)]));
const kit = walk(path.join(here, "../kit")).filter((f) => f.endsWith(".js") && !f.endsWith("rules.js"));
const BAN = [[/\.lie\b|\.real\b|\.face\b|\bCRIME\b|EV\[[^\]]*\]\.role\b|\.values\b/, null], [/CASE\.(ANS|RECON|RULES)\b/, null], [/CASE\.killer\b|CASE\.BREAK\b/, "verdict.js"]];
test("kit UI code never reads an answer field (only rules.js does)", () => {
  const hits = [];
  for (const f of kit) { const src = readFileSync(f, "utf8"); for (const [re, ok] of BAN) if (re.test(src) && !(ok && f.endsWith(ok))) hits.push(path.basename(f) + " " + re); }
  assert.deepEqual(hits, []);
});
test("the guided first move is not a statement of the killer, and uses a real lie pair", () => {
  const STAGE = stageOf(readFileSync(path.join(here, "../case/stage.js"), "utf8"));
  assert.notEqual(STAGE.guide.s.split(".")[0], CASE.killer);
  assert.ok(pairs.has(STAGE.guide.s + "|" + STAGE.guide.e), "guide must be a real proof pair");
  assert.equal(STAGE.reach.key, "weapon");
  assert.ok(CASE.RECON.some((r) => r.key === STAGE.reach.key));
  assert.ok(Object.keys(CASE.ANS.juan).includes("where") && !CASE.ANS.juan.where.face, "juan.where is face-less and the game copes");
  assert.ok(CASE.CARDS.some((c) => c.id === "hands" && c.icon === "hand"));
});
test("stage.js is declarative data: no functions", () => {
  const src = readFileSync(path.join(here, "../case/stage.js"), "utf8");
  assert.ok(!/=>|function\s*\(/.test(src), "stage.js contains a function");
});
test("kit/ has no case names or strings", () => {
  const names = [...Object.keys(CASE.SUS), ...CASE.rooms, ...Object.keys(CASE.EV), "Masala", "Rocky", "Kochi", "turmeric", "saffron"];
  const hits = [];
  for (const f of kit) { const src = readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, ""); for (const n of names) if (new RegExp("\b" + n + "\b", "i").test(src)) hits.push(path.basename(f) + ":" + n); }
  assert.deepEqual(hits, []);
});

/* No expression tell: every suspect's answers use the same expressions, so the rig params may differ between suspects only in
   appearance (ids, colours) and in the idle "calm" persona, and in no parameter may the killer be the single most extreme one. */
const baseCalm = (() => { const m = readFileSync(path.join(here, "../kit/rig.js"), "utf8").match(/calm:\s*(\{[^}]*\})/); return vm.runInNewContext("(" + m[1] + ")"); })();
export const expressionTells = (STAGE) => {
  const bad = [], tw = Object.fromEntries(Object.entries(STAGE.rigs).map(([k, r]) => [k, r.tweak || {}]));
  for (const [who, t] of Object.entries(tw)) for (const e of Object.keys(t)) if (e !== "calm") bad.push(`${who} tweaks "${e}", which every answer uses`);
  const params = new Set(Object.values(tw).flatMap((t) => Object.keys(t.calm || {})));
  for (const p of params) {
    const d = Object.entries(tw).map(([who, t]) => [who, Math.abs(((t.calm || {})[p] ?? baseCalm[p]) - baseCalm[p])]).sort((a, b) => b[1] - a[1]);
    if (d[0][0] === CASE.killer && d[0][1] > d[1][1]) bad.push(`the killer is the most extreme in "${p}"`);
  }
  return bad;
};
test("no expression tell: rig expressions do not single out the killer", () => {
  assert.deepEqual(expressionTells(stageOf(readFileSync(path.join(here, "../case/stage.js"), "utf8"))), []);
  const planted = stageOf(readFileSync(path.join(here, "../case/stage.js"), "utf8"));
  planted.rigs.emran.tweak.guarded = { brow: 0.36 };
  assert.ok(expressionTells(planted).length > 0, "a guarded tweak on the killer must be caught");
  const extreme = stageOf(readFileSync(path.join(here, "../case/stage.js"), "utf8"));
  extreme.rigs.emran.tweak.calm.brow = 0.6;
  assert.ok(expressionTells(extreme).length > 0, "an extreme calm brow on the killer must be caught");
});

let fail = 0;
for (const [n, f] of tests) { try { f(); console.log("PASS  " + n); } catch (e) { fail++; console.log("FAIL  " + n + "\n      " + e.message); } }
console.log(fail ? `\n${fail} test(s) failed` : `\nAll ${tests.length} rules tests passed`);
process.exit(fail ? 1 : 0);
