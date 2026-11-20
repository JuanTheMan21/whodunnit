// Format and exhibit-grade checks (counts, no-clock, rules card, exhibit-grade, every-exhibit-used,
// recon-answers, intro-coverage, tells-even). Each check returns { ok, detail }.
import { isDeepStrictEqual } from "node:util";

const r = (ok, detail = "") => ({ ok, detail });
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const strings = (v, out = []) => {
  if (typeof v === "string") out.push(v);
  else if (v && typeof v === "object") for (const x of Object.values(v)) strings(x, out);
  return out;
};

const CLOCK = /\b\d{1,2}[:.]\d\d\b|\b\d{1,2}\s?(am|pm)\b|\b\d{1,2}h\d{2}\b|o'clock|\bmidnight\b|\bnoon\b|\b(half|quarter) (past|to)\b/i;

export const formatChecks = {
  counts(C, S) {
    const bad = [];
    const nSus = Object.keys(C.SUS).length;
    if (C.ORDER.length !== 4 || nSus !== 4 || !C.ORDER.every((w) => w in C.SUS)) bad.push(`suspects ORDER=${C.ORDER.length} SUS=${nSus}`);
    if (C.rooms.length !== 4) bad.push(`rooms=${C.rooms.length}`);
    if (C.CARDS.length !== 3) bad.push(`cards=${C.CARDS.length}`);
    for (const w of C.ORDER) {
      for (const c of C.CARDS) if (!C.ANS[w]?.[c.id]) bad.push(`${w}.${c.id} missing`);
      const lies = S.stmts.filter((s) => s.who === w && s.lie).length;
      if (lies !== 1) bad.push(`${w} lies=${lies}`);
    }
    if (S.stmts.length !== 12) bad.push(`statements=${S.stmts.length}`);
    const roles = Object.values(C.EV).map((e) => e.role);
    const n = (x) => roles.filter((y) => y === x).length;
    if (roles.length !== 6 || n("lie") !== 4 || n("weapon") !== 1 || n("mark") !== 1) bad.push(`EV=${roles.length} lie=${n("lie")} weapon=${n("weapon")} mark=${n("mark")}`);
    if (C.RECON.length !== 3 || !C.RECON.every((x) => x.opts.length === 3 && x.values.length === 3)) bad.push("RECON not 3x(3 opts, 3 values)");
    if (C.strikes !== 3) bad.push(`strikes=${C.strikes}`);
    return r(bad.length === 0, bad.join("; ") || "4 suspects, 4 rooms, 3 cards, 12 statements, 4 lies, 6 EV, 3 RECON, 3 strikes");
  },

  "no-clock"(C) {
    const hits = strings(C).filter((s) => CLOCK.test(s));
    return r(hits.length === 0, hits.map((h) => JSON.stringify(h.slice(0, 40))).join("; ") || "no clock times");
  },

  "rules-card-one-lie"(C) {
    const t = C.rules.lines.join(" ").toLowerCase();
    const miss = ["where", "with what", "the mark"].filter((w) => !t.includes(w));
    if (!/\bexactly one lie\b/.test(t)) miss.push("exactly one lie");
    return r(miss.length === 0, miss.length ? `missing: ${miss.join(", ")}` : "states one lie and names all three axes");
  },

  "exhibit-grade"(C, S) {
    const bad = [];
    for (const [id, p] of Object.entries(C.PROVEN)) {
      if (!Array.isArray(p.facts) || p.facts.length < 1) bad.push(`${id}: no facts`);
      const own = C.RULES.filter((x) => x.proof === id).map((x) => x.e);
      for (const f of p.facts ?? []) {
        if (!(f.src in C.EV)) bad.push(`${id}: fact src ${JSON.stringify(f.src)} not an exhibit`);
        else if (!own.includes(f.src)) bad.push(`${id}: fact src ${f.src} is not the exhibit of a rule for this proof`);
      }
      for (const k of ["real", "attrs"]) if (k in p) bad.push(`${id}: stray ${k}`);
      if (typeof p.say !== "string") bad.push(`${id}: say not a string`);
    }
    for (const [k, v] of Object.entries(C.CRIME)) if (!(v.src in C.EV)) bad.push(`CRIME.${k} src not an exhibit`);
    for (const s of S.stmts) {
      if (typeof s.line !== "string") bad.push(`${s.key}: line not a string`);
      if (!s.face) continue;
      if (!s.lie) { if (!isDeepStrictEqual(s.face, s.real)) bad.push(`${s.key}: truthful face != real`); continue; }
      const facts = S.proofOf(s.key).flatMap((p) => C.PROVEN[p].facts ?? []).filter((f) => f.who === s.who);
      for (const k of Object.keys(s.face)) {
        if (!facts.some((f) => f.key === k && isDeepStrictEqual(f.value, s.real?.[k]))) bad.push(`${s.key}: no exhibit fact reproduces real.${k}`);
      }
    }
    if (typeof C.BREAK !== "string") bad.push("BREAK not a string");
    return r(bad.length === 0, bad.join("; ") || "every deciding fact is exhibit-sourced");
  },

  "crime-in-exhibit"(C) {
    const bad = [];
    for (const [k, v] of Object.entries(C.CRIME)) {
      const rec = C.RECON.find((x) => x.key === k);
      const label = rec?.opts[rec.a]?.toLowerCase().replace(/^(the|an|a) /, "");
      const t = C.EV[v.src]?.t ?? "";
      if (!label) bad.push(`${k}: no RECON label`);
      else if (!new RegExp(`\\b${escapeRegex(label)}\\b`, "i").test(t)) bad.push(`${k}: ${v.src}.t lacks "${label}"`);
    }
    return r(bad.length === 0, bad.join("; ") || "every crime value is stated in its exhibit");
  },

  "marks-distinct-source"(C) {
    const rec = C.RECON.find((x) => x.key === "mark");
    const bad = Object.entries(C.SUS).filter(([, s]) => !rec?.values.includes(s.mark)).map(([w, s]) => `${w}=${s.mark}`);
    return r(bad.length === 0, bad.join("; ") || "every mark is a mark-axis value");
  },

  "every-exhibit-used"(C) {
    const used = new Set([...C.RULES.map((x) => x.e), ...Object.values(C.CRIME).map((c) => c.src)]);
    const unused = Object.keys(C.EV).filter((k) => !used.has(k));
    return r(unused.length === 0, unused.join(", ") || `${Object.keys(C.EV).length} exhibits used`);
  },

  "recon-answers"(C) {
    const bad = [];
    for (const [i, x] of C.RECON.entries()) {
      if (!(x.key in C.CRIME)) { bad.push(`RECON[${i}] key ${x.key} not in CRIME`); continue; }
      if (!isDeepStrictEqual(x.values[x.a], C.CRIME[x.key].value)) bad.push(`RECON[${i}] answer ${JSON.stringify(x.values[x.a])} != crime ${JSON.stringify(C.CRIME[x.key].value)}`);
      const seen = new Set();
      for (const v of x.values) {
        if (v === false) continue;
        if (seen.has(v)) bad.push(`RECON[${i}] duplicate value ${JSON.stringify(v)}`);
        seen.add(v);
      }
    }
    return r(bad.length === 0, bad.join("; ") || `${C.RECON.length} axes answer their crime value`);
  },

  "axes-necessary"(C, S) {
    const bad = Object.keys(C.CRIME).filter((k) => S.fits(S.ALL, k).length <= 1);
    return r(bad.length === 0, bad.length ? `redundant axes: ${bad.join(", ")}` : "every axis narrows the field");
  },

  "intro-coverage"(C) {
    const corpus = [...Object.values(C.scenes).flat(), ...C.rooms].join(" ").toLowerCase();
    const labels = [...C.RECON.flatMap((x) => x.opts), ...Object.values(C.SUS).map((s) => s.mark)];
    const miss = labels.filter((l) => !new RegExp(`\\b${escapeRegex(l.toLowerCase())}\\b`).test(corpus));
    return r(miss.length === 0, miss.join("; ") || `${labels.length} labels in the intro`);
  },

  "tells-even"(C, S) {
    const who = new Set(S.stmts.filter((s) => s.tell).map((s) => s.who));
    return r(who.size === 0 || who.size === 4, `${who.size} suspects have tells`);
  }
};
