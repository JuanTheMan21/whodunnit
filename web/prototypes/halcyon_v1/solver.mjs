// Solver model shared by the checks. attrs(found) starts from each suspect's mark, merges every stated
// `face`, then applies the `facts` of found proofs (only facts sourced to a real exhibit).
export function makeSolver(C) {
  const order = C.ORDER ?? [];
  const stmts = Object.entries(C.ANS ?? {}).flatMap(([who, cards]) =>
    Object.entries(cards).map(([card, a]) => ({ key: `${who}.${card}`, who, card, ...a })));
  const ALL = new Set(Object.keys(C.PROVEN ?? {}));
  const proofOf = (key) => Object.entries(C.PROVEN ?? {}).filter(([, p]) => (p.lies ?? []).includes(key)).map(([id]) => id);

  function attrs(found) {
    const out = Object.fromEntries(order.map((w) => [w, { mark: C.SUS?.[w]?.mark }]));
    for (const s of stmts) if (s.face && out[s.who]) Object.assign(out[s.who], s.face);
    for (const id of found) {
      for (const f of C.PROVEN?.[id]?.facts ?? []) {
        if (f.src in (C.EV ?? {}) && out[f.who]) out[f.who][f.key] = f.value;
      }
    }
    return out;
  }
  /* Suspects whose attrs equal CRIME for every key (optionally ignoring `skip`). */
  const fits = (found, skip) => {
    const a = attrs(found);
    return order.filter((w) => Object.entries(C.CRIME ?? {}).every(([k, v]) => k === skip || a[w][k] === v.value));
  };
  const isKiller = (f) => f.length === 1 && f[0] === C.killer;
  const proofsOfRules = (pred) => new Set((C.RULES ?? []).filter(pred).map((r) => r.proof));
  const killerOnly = proofsOfRules((r) => r.s.startsWith(`${C.killer}.`));
  const innocentsOnly = proofsOfRules((r) => !r.s.startsWith(`${C.killer}.`));
  return { stmts, ALL, proofOf, attrs, fits, isKiller, killerOnly, innocentsOnly };
}
