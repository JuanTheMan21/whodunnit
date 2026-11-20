// Fairness self-check for a prototype case. Usage: node check_case.mjs <halcyon.html | case.js>
// Reads the block between /*CASE-BEGIN*/ and /*CASE-END*/, so the same check runs on the shipped artifact.
// Known blind spots (T23 review): checker v2 in T26 must model the trace, exhibit-grade facts,
// innocents-only proofs and rule integrity.
import { readFileSync } from "node:fs";

const path = process.argv[2] ?? "halcyon.html";
const src = readFileSync(path, "utf8");
const m = src.match(/\/\*CASE-BEGIN\*\/([\s\S]*?)\/\*CASE-END\*\//);
if (!m) { console.error(`FAIL no CASE block in ${path}`); process.exit(2); }
const C = new Function(`${m[1]}; return CASE;`)();

let failed = 0;
const check = (name, ok, detail) => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  — ${detail}` : ""}`); if (!ok) failed++; };
const stmts = Object.entries(C.ANS).flatMap(([who, cards]) => Object.entries(cards).map(([card, a]) => ({ key: `${who}.${card}`, who, ...a })));
const proofOf = (key) => Object.entries(C.PROVEN).filter(([, p]) => p.lies.includes(key)).map(([id]) => id);

/* Attributes each suspect has, given which proofs the player has found. */
function attrs(found) {
  const out = Object.fromEntries(C.ORDER.map((w) => [w, {}]));
  for (const s of stmts) {
    if (!s.face) continue;
    const exposed = s.lie && proofOf(s.key).some((p) => found.has(p));
    Object.assign(out[s.who], exposed ? s.real : s.face);
  }
  return out;
}
const fits = (found) => { const a = attrs(found); return C.ORDER.filter((w) => Object.entries(C.CRIME).every(([k, v]) => a[w][k] === v)); };
const ALL = new Set(Object.keys(C.PROVEN));

// (a) all truths known → exactly one suspect, and it's the killer
const full = fits(ALL);
check("(a) unique killer with every lie broken", full.length === 1 && full[0] === C.killer, `fits=[${full}]`);

// (b) face value → no giveaway
const face = fits(new Set());
check("(b) public stories alone don't name the killer", face.length !== 1, `fits=[${face}]`);

// (c) equal lies, so crack count can't single anyone out
const lies = Object.fromEntries(C.ORDER.map((w) => [w, stmts.filter((s) => s.who === w && s.lie).length]));
const counts = new Set(Object.values(lies));
check("(c) every suspect tells the same number of lies", counts.size === 1, JSON.stringify(lies));
const n = [...counts][0];
const words = { 1: "one", 2: "two", 3: "three" };
check("(c') rules card states that number", C.rules.lines.join(" ").includes(`exactly ${words[n]} lie`), `n=${n}`);

// (d) every reconstruction option was introduced earlier
const corpus = [...Object.values(C.scenes).flat(), ...Object.values(C.EV).map((e) => `${e.title} ${e.t} ${e.short}`), ...C.modules].join(" ").toLowerCase();
const missing = [];
for (const r of C.RECON) for (const o of r.opts) {
  const tokens = o.match(/\d\d:\d\d/g) ?? [o.replace(/^the /i, "").toLowerCase()];
  for (const t of tokens) if (!corpus.includes(t.toLowerCase())) missing.push(`${r.q} → ${o} (${t})`);
}
check("(d) every reconstruction option appears in the intro or an exhibit", missing.length === 0, missing.join("; ") || `${C.RECON.reduce((k, r) => k + r.opts.length, 0)} options`);
check("(d') reconstruction answer for place matches the crime", C.RECON[0].opts[C.RECON[0].a] === C.CRIME.at);

// (e) every lie can actually be proven by play (rules reachable, respecting `needs`)
const reach = new Set();
for (let grew = true; grew;) { grew = false; for (const r of C.RULES) if (!reach.has(r.proof) && (r.needs ?? []).every((x) => reach.has(x))) { reach.add(r.proof); grew = true; } }
const unprovable = stmts.filter((s) => s.lie && !proofOf(s.key).some((p) => reach.has(p))).map((s) => s.key);
check("(e) every lie is provable in play", unprovable.length === 0, unprovable.join(", ") || `${reach.size} proofs reachable`);
const bogus = Object.values(C.PROVEN).flatMap((p) => p.lies).filter((k) => !stmts.find((s) => s.key === k)?.lie);
check("(e') proofs only expose statements marked as lies", bogus.length === 0, bogus.join(", "));

// (f) the killer is found by combining facts: some needed proof comes from another suspect's statement
const needed = [...ALL].filter((p) => { const s = new Set(ALL); s.delete(p); const f = fits(s); return !(f.length === 1 && f[0] === C.killer); });
const crossWho = needed.flatMap((p) => C.RULES.filter((r) => r.proof === p).map((r) => r.s.split(".")[0])).filter((w) => w !== C.killer);
check("(f) solving needs a proof from an innocent's lie", crossWho.length > 0, `needed=[${needed}] via [${[...new Set(crossWho)]}]`);
const killerOnly = new Set(C.RULES.filter((r) => r.s.startsWith(`${C.killer}.`)).map((r) => r.proof));
const ko = fits(killerOnly);
check("(f') breaking only the killer's own lies isn't enough", !(ko.length === 1 && ko[0] === C.killer), `fits=[${ko}]`);

console.log(failed ? `\n${failed} check(s) failed` : "\nAll checks passed");
process.exit(failed ? 1 : 0);
