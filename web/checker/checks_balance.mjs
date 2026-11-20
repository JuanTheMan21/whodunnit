// Balance checks for daily-v1.1 cases (balanced question cards). Applied ONLY when C.format === "daily-v1.1";
// otherwise each returns ok with "n/a (format)", so older-format cases (the halcyon fixture) pass unchanged.
//  cards-balanced        every card id carries 1 or 2 lies
//  cards-matter          every card has a lie whose face names a CRIME key (asking it can matter to the verdict)
//  no-leak               no card's ask text names a RECON option (the question must not hand over an answer)
//  answer-not-unanimous  for each CRIME key, the statements that claim it do not all claim one value
const r = (ok, detail = "") => ({ ok, detail });
const FORMAT = "daily-v1.1";
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const gate = (fn) => (C, S) => (C.format === FORMAT ? fn(C, S) : r(true, "n/a (format)"));
const statements = (C) => Object.entries(C.ANS).flatMap(([who, byCard]) => Object.entries(byCard).map(([card, a]) => ({ who, card, ...a })));
const crimeKeys = (C) => Object.keys(C.CRIME || {});

export const balanceChecks = {
  "cards-balanced": gate((C) => {
    const bad = [];
    for (const c of C.CARDS) {
      const n = statements(C).filter((s) => s.card === c.id && s.lie).length;
      if (n < 1 || n > 2) bad.push(`${c.id} carries ${n} lies`);
    }
    return r(bad.length === 0, bad.join("; ") || `every card carries 1-2 lies (${C.CARDS.map((c) => statements(C).filter((s) => s.card === c.id && s.lie).length).join("/")})`);
  }),

  "cards-matter": gate((C) => {
    const keys = crimeKeys(C), bad = [];
    for (const c of C.CARDS) {
      const ok = statements(C).some((s) => s.card === c.id && s.lie && s.face && keys.some((k) => k in s.face));
      if (!ok) bad.push(`${c.id} has no lie that names a crime key`);
    }
    return r(bad.length === 0, bad.join("; ") || "every card has a lie that names a crime key");
  }),

  "no-leak": gate((C) => {
    const labels = (C.RECON || []).flatMap((q) => q.opts.map((o) => ({ q: q.key, o, core: o.toLowerCase().replace(/^(the|an|a)\s+/, "").trim() }))), bad = [];
    for (const c of C.CARDS) for (const l of labels) if (new RegExp(`\\b${escapeRegex(l.core)}\\b`, "i").test(c.ask)) bad.push(`${c.id} ask names "${l.o}"`);
    return r(bad.length === 0, bad.join("; ") || `${C.CARDS.length} asks name none of ${labels.length} options`);
  }),

  "answer-not-unanimous": gate((C) => {
    const bad = [], notes = [];
    for (const k of crimeKeys(C)) {
      const vals = new Set(statements(C).filter((s) => s.face && k in s.face).map((s) => s.face[k]));
      if (vals.size === 1) bad.push(`every statement that claims ${k} says "${[...vals][0]}"`);
      notes.push(`${k}:${vals.size}`);
    }
    return r(bad.length === 0, bad.join("; ") || `claimed values per crime key ${notes.join(" ")}`);
  }),
};
