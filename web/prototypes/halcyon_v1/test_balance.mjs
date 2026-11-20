// Mutation tests for checks_balance.mjs, on the masala_v3 daily-v1.1 case: the good case passes all checks, each mutation
// makes its target balance rule fail and no other balance rule, and the CLI exits 1 on it.
import { spawnSync } from "node:child_process";
import { writeFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadCase, runChecks } from "./check_case.mjs";
import { balanceChecks } from "./checks_balance.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const casePath = path.join(here, "../masala_v3/case/case.js");
const script = path.join(here, "check_case.mjs");
const good = loadCase(casePath);
const BALANCE = Object.keys(balanceChecks);
let failures = 0;
const assert = (ok, msg) => { if (!ok) { failures++; console.log(`  ASSERT FAILED: ${msg}`); } };
const cli = (file) => spawnSync(process.execPath, [script, file], { encoding: "utf8" }).status;

const mutations = [
  { name: "a third lie lands on hands", target: "cards-balanced", mutate: (C) => { C.ANS.juan.hands.lie = true; } },
  { name: "the with lie is face-less", target: "cards-matter", mutate: (C) => { delete C.ANS.juan.with.face; delete C.ANS.juan.with.real; } },
  { name: "hands ask names a rolling pin", target: "no-leak", mutate: (C) => { C.CARDS.find((c) => c.id === "hands").ask = "Did you have a rolling pin?"; } },
  { name: "every weapon face says pin", target: "answer-not-unanimous", mutate: (C) => { C.ANS.emran.hands.face.weapon = "pin"; } },
  { name: "other format: same case, not daily-v1.1, ignores balance", target: null, mutate: (C) => { C.format = "daily-v1"; C.ANS.juan.with.lie = false; C.ANS.juan.hands.lie = true; C.ANS.emran.hands.lie = true; C.ANS.bob.hands.lie = true; } },
];

console.log("Good case (masala_v3):");
const goodRes = runChecks(good);
assert(goodRes.length === 23, `expected 23 checks, got ${goodRes.length}`);
assert(goodRes.every((c) => c.ok), `good case fails: ${goodRes.filter((c) => !c.ok).map((c) => c.id)}`);
assert(cli(casePath) === 0, "good case CLI exit is not 0");
console.log(`  ${goodRes.length} checks, ${goodRes.filter((c) => c.ok).length} pass\n`);

const rows = [];
for (const m of mutations) {
  const C = structuredClone(good);
  m.mutate(C);
  const res = runChecks(C), failed = res.filter((c) => !c.ok).map((c) => c.id), bal = failed.filter((id) => BALANCE.includes(id));
  const tmp = path.join(tmpdir(), `whodunit_bal_${process.pid}_${rows.length}.js`);
  writeFileSync(tmp, `/*CASE-BEGIN*/const CASE = ${JSON.stringify(C)};/*CASE-END*/`);
  let code; try { code = cli(tmp); } finally { unlinkSync(tmp); }
  if (m.target) {
    assert(bal.length === 1 && bal[0] === m.target, `${m.name}: balance rules failing = [${bal}], wanted exactly [${m.target}]`);
    assert(code === 1, `${m.name}: CLI exit ${code}, wanted 1`);
  } else {
    assert(bal.length === 0, `${m.name}: balance rules must be n/a, got [${bal}]`);
    assert(res.filter((c) => BALANCE.includes(c.id)).every((c) => /n\/a/.test(c.detail)), `${m.name}: balance rules not n/a`);
  }
  rows.push({ mutation: m.name, target: m.target ?? "(none: n/a)", "balance rules red": bal.join(",") || "-", "other checks red": failed.filter((id) => !BALANCE.includes(id)).join(",") || "-", exit: code });
}
console.table(rows);
console.log(failures ? `\n${failures} assertion(s) failed` : "\nAll assertions passed");
process.exit(failures ? 1 : 0);
