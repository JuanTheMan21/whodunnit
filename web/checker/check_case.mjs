// Fairness checker v2 for a prototype case. Usage: node check_case.mjs [case.js]  (default: web/game/case/case.js)
// Exit 0 = all pass, 1 = a check failed, 2 = load error. Importing this module has no side effects.
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { makeSolver } from "./solver.mjs";
import { formatChecks } from "./checks_format.mjs";
import { balanceChecks } from "./checks_balance.mjs";

const r = (ok, detail = "") => ({ ok, detail });

/* Evaluates only the CASE block, in an empty vm context with a timeout (no new Function). */
export function loadCase(file) {
  const m = readFileSync(file, "utf8").match(/\/\*CASE-BEGIN\*\/([\s\S]*?)\/\*CASE-END\*\//);
  if (!m) throw new Error(`no CASE block in ${file}`);
  const out = runInNewContext(`${m[1]}\n;CASE;`, {}, { timeout: 1000 });
  return JSON.parse(JSON.stringify(out)); // plain same-realm data, so deep-equal behaves
}

const hasCycle = (C) => {
  const needs = {};
  for (const x of C.RULES) needs[x.proof] = [...(needs[x.proof] ?? []), ...(x.needs ?? [])];
  const state = {};
  const dfs = (n) => {
    if (state[n] === 1) return true;
    if (state[n] === 2) return false;
    state[n] = 1;
    for (const m of needs[n] ?? []) if (dfs(m)) return true;
    state[n] = 2;
    return false;
  };
  return Object.keys(needs).some(dfs);
};

const coreChecks = {
  "unique-killer"(C, S) {
    const f = S.fits(S.ALL);
    return r(S.isKiller(f), `fits=[${f}]`);
  },
  "face-no-giveaway"(C, S) {
    const f = S.fits(new Set());
    return r(f.length !== 1, `fits=[${f}]`);
  },
  "killer-only-insufficient"(C, S) {
    const f = S.fits(S.killerOnly);
    return r(!S.isKiller(f), `fits=[${f}]`);
  },
  "innocents-only"(C, S) {
    const f = S.fits(S.innocentsOnly);
    return r(!S.isKiller(f), `fits=[${f}]`);
  },
  "needs-innocent-proof"(C, S) {
    const needed = [...S.ALL].filter((p) => { const s = new Set(S.ALL); s.delete(p); return !S.isKiller(S.fits(s)); });
    const viaInnocent = needed.filter((p) => C.RULES.some((x) => x.proof === p && !x.s.startsWith(`${C.killer}.`)));
    return r(viaInnocent.length > 0, `needed=[${needed}] via innocents=[${viaInnocent}]`);
  },
  "lies-provable"(C, S) {
    const reach = new Set();
    for (let grew = true; grew;) {
      grew = false;
      for (const x of C.RULES) if (!reach.has(x.proof) && (x.needs ?? []).every((n) => reach.has(n))) { reach.add(x.proof); grew = true; }
    }
    const un = S.stmts.filter((s) => s.lie && !S.proofOf(s.key).some((p) => reach.has(p))).map((s) => s.key);
    return r(un.length === 0, un.join(", ") || `${reach.size} proofs reachable`);
  },
  "proofs-expose-lies-only"(C, S) {
    const bad = Object.values(C.PROVEN).flatMap((p) => p.lies ?? []).filter((k) => !S.stmts.find((s) => s.key === k)?.lie);
    return r(bad.length === 0, bad.join(", "));
  },
  integrity(C, S) {
    const bad = [];
    for (const x of C.RULES) {
      const st = S.stmts.find((s) => s.key === x.s);
      if (!st) bad.push(`rule ${x.s}: no such statement`); else if (!st.lie) bad.push(`rule ${x.s}: not a lie`);
      if (C.EV[x.e]?.role !== "lie") bad.push(`rule ${x.s}: e=${x.e} not a lie exhibit`);
      if (!(x.proof in C.PROVEN)) bad.push(`rule ${x.s}: proof ${x.proof} missing`);
      else if (!(C.PROVEN[x.proof].lies ?? []).includes(x.s)) bad.push(`rule ${x.s}: not in PROVEN.${x.proof}.lies`);
      for (const n of x.needs ?? []) if (!(n in C.PROVEN)) bad.push(`rule ${x.s}: needs ${n} missing`);
    }
    if (hasCycle(C)) bad.push("needs cycle");
    for (const p of Object.keys(C.PROVEN)) if (!C.RULES.some((x) => x.proof === p)) bad.push(`proof ${p} unused`);
    for (const [k, e] of Object.entries(C.EV)) if (e.role === "lie" && !C.RULES.some((x) => x.e === k)) bad.push(`exhibit ${k} unused by rules`);
    return r(bad.length === 0, bad.join("; ") || `${C.RULES.length} rules consistent, no cycles`);
  }
};

const ALL_CHECKS = { ...coreChecks, ...formatChecks, ...balanceChecks };

/* Returns [{ id, ok, detail }]. A check that throws on a malformed case fails rather than crashing. */
export function runChecks(C) {
  let S;
  try { S = makeSolver(C); } catch (e) { return [{ id: "solver", ok: false, detail: String(e) }]; }
  return Object.entries(ALL_CHECKS).map(([id, fn]) => {
    try { return { id, ...fn(C, S) }; } catch (e) { return { id, ok: false, detail: `threw: ${e.message}` }; }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = process.argv[2] ?? path.join(path.dirname(fileURLToPath(import.meta.url)), "../game/case/case.js");
  let C;
  try { C = loadCase(file); } catch (e) { console.error(`LOAD ERROR  ${e.message}`); process.exit(2); }
  const res = runChecks(C);
  for (const c of res) console.log(`${c.ok ? "PASS" : "FAIL"}  ${c.id}${c.detail ? `  - ${c.detail}` : ""}`);
  const failed = res.filter((c) => !c.ok).length;
  console.log(failed ? `\n${failed} check(s) failed` : "\nAll checks passed");
  process.exit(failed ? 1 : 0);
}
