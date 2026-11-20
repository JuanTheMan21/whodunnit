/* Game rules as pure logic: no Pixi, no DOM, no case names. Ported from the Halcyon v1 prototype engine.
   The UI reads ONLY view(), statement(), exhibit() and recon(). None of them carries an answer field (lie, real, face, role,
   killer, a, values, CRIME): the truth is kept out of every object the UI reads, until accuse() ends the game. (The case itself ships to the client in this prototype, so this is about UI honesty, not secrecy: a server must hold it for real.) */
(function (root) {
  const SLOT_N = 4;

  function create(CASE) {
    const ANS = CASE.ANS, EV = CASE.EV, RULES = CASE.RULES, PROVEN = CASE.PROVEN, RECON = CASE.RECON;
    const st = { strikes: 0, heard: {}, found: [], broken: {}, proofs: [], slots: [null, null, null, null], over: false, result: null };
    const split = (k) => { const [who, card] = String(k).split("."); return { who, card }; };
    const known = (k) => { const s = split(k); return !!(ANS[s.who] && ANS[s.who][s.card]); };

    const statement = (k) => {
      if (!known(k)) return null;
      const s = split(k), a = ANS[s.who][s.card], c = CASE.CARDS.find((x) => x.id === s.card);
      return { key: k, who: s.who, card: s.card, cardName: c.name, ask: c.ask, line: a.line, short: a.short };
    };
    /* role is deliberately dropped: it would tell lie-breakers from reconstruction exhibits */
    const exhibit = (id) => { const e = EV[id]; return e ? { id, no: e.no, name: e.name, title: e.title, short: e.short, t: e.t } : null; };
    const recon = () => RECON.map((r) => ({ key: r.key, q: r.q, opts: r.opts.slice() }));

    const marks = () => { const m = RECON.map((r, i) => st.slots[i] === r.a); m.push(st.slots[3] === CASE.killer); return m; };
    const filled = () => st.slots.every((v) => v !== null);
    const finish = (struck) => {
      const m = marks();
      st.over = true;
      st.result = {
        solved: !struck && m.every(Boolean), struck: !!struck, marks: m, killer: CASE.killer, confession: CASE.BREAK,
        why: RECON.map((r) => ({ q: r.q, answer: r.opts[r.a], why: r.why })), strikes: st.strikes, max: CASE.strikes,
      };
      return st.result;
    };

    const api = {
      statement, exhibit, recon, filled,
      hear(k) { if (st.over || !known(k)) return null; st.heard[k] = true; return statement(k); },
      find(id) { if (st.over || !EV[id] || st.found.includes(id)) return false; st.found.push(id); return true; },
      /* Confront a heard statement with a found exhibit. Wrong inputs return "invalid" and never cost a strike. */
      confront(sKey, eId) {
        if (st.over || !st.heard[sKey] || !st.found.includes(eId)) return { kind: "invalid" };
        const rule = RULES.find((r) => r.s === sKey && r.e === eId), who = split(sKey).who;
        if (rule && !(rule.needs || []).every((n) => st.proofs.includes(n))) return { kind: "early", hint: rule.early || "That fits, but you can't prove it yet. Find something else first." };
        if (rule && st.broken[rule.s]) return { kind: "again" };
        if (rule) {
          const p = PROVEN[rule.proof];
          if (!st.proofs.includes(rule.proof)) st.proofs.push(rule.proof);
          p.lies.forEach((k) => { st.broken[k] = rule.proof; });
          return { kind: "proven", proof: rule.proof, who, statement: sKey, exhibit: eId, head: p.head, sub: p.sub, say: p.say, lies: p.lies.slice(), voice: "proof." + rule.proof };
        }
        st.strikes++;
        const lost = st.strikes >= CASE.strikes;
        if (lost) finish(true);
        return { kind: "miss", left: Math.max(0, CASE.strikes - st.strikes), lost };
      },
      setSlot(i, v) { if (st.over || i < 0 || i >= SLOT_N) return false; st.slots[i] = v === undefined ? null : v; return true; },
      /* All four slots must be filled. Solved only if all four are right. */
      accuse() { if (st.over || !filled()) return null; return finish(false); },
      view() {
        return {
          strikes: st.strikes, max: CASE.strikes, over: st.over, lost: st.over && st.strikes >= CASE.strikes,
          heard: { ...st.heard }, found: st.found.slice(), broken: { ...st.broken }, proofs: st.proofs.slice(),
          facts: st.proofs.flatMap((p) => PROVEN[p].facts.map((f) => ({ ...f }))),
          slots: st.slots.slice(), filled: filled(), result: st.result ? JSON.parse(JSON.stringify(st.result)) : null,
        };
      },
    };
    return api;
  }

  const api = { create, SLOT_N };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Rules = api;
})(typeof window !== "undefined" ? window : this);
