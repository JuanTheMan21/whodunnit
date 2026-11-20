# T23 review findings on Halcyon v4, and how v1 disposes of them

These were re-derived on 2026-11-19 by `code-reviewer` from `web/prototypes/halcyon/halcyon.html` and
`check_case.mjs`. The disposition column says where each finding is fixed in `halcyon_v1/`.

| ID | Sev | Category | Defect (v4) | Disposition in v1 |
|---|---|---|---|---|
| B1 | BLOCKER | case-logic | The D-7 → Nadia link rests on Dex's confession, so the killer is not unique. | **Case + checker.** Every proof carries `facts` sourced to an exhibit, and the solver uses only those (check `exhibit-grade`). `say` carries none. |
| M1 | MAJOR | case-logic | The `lent` proof, reached through an innocent, names the killer on its own. | **Checker** `innocents-only`: proofs from innocents' lies alone leave 0 fits. In the case, no innocent's proof mentions Nadia. |
| M2 | MAJOR | case-logic | Nadia's and June's whereabouts come from confessions, and the door log feeds no rule. | **Case.** Each deciding fact has its own exhibit (DOCK, LOCKER, DESK, METER, SCAN, COLLAR). **Checker** `exhibit-grade` and `every-exhibit-used`. |
| M3 | MAJOR | checker | Rule integrity is not checked (`s`/`e`/`needs` exist, `s` ∈ `lies`, no cycles). | **Checker** `integrity`. |
| M4 | MAJOR | checker | `when`/`how` are not modelled, and only RECON[0] is checked. | **Format** drops time. **Checker:** every RECON axis's answer equals its CRIME value, each axis is *necessary* to the unique fit, and the rules card names the axes. |
| M5 | MAJOR | engine | No `inert`/focus trap, and no early returns, so play continues past 3 strikes and the result can be destroyed. | **Engine:** `#app.inert` while a modal is open, guards on `S.modal`/`S.phase`, and `confront()` refuses at max strikes. |
| m1 | MINOR | checker | Options are matched by substring. | **Checker** `intro-coverage` uses word-boundary regex. |
| m2 | MINOR | case-logic | Proofs are inferences, not impossibilities. | **Case.** Each lie-breaker exhibit directly contradicts its statement (palm lock, sealed locker, login + thumb, clipped meter). Authoring standard; not machine-checkable. |
| m3 | MINOR | engine | The "Not yet" modal is a free oracle. | **Case** uses no `needs`, so it can't arise. The **engine** still treats a premature correct pairing as no strike, per the format doc. |
| m4 | MINOR | engine | Win = Who only, and reconstruction is ungated. | **Engine:** solved = all three reconstruction answers right **and** Who right. The share grid shows each. |
| m5 | MINOR | case-logic | Tells only on the killer and Rafe. | **Case** has no tells. **Checker** `tells-even`: either all suspects have a tell or none do. |
| m6 | MINOR | engine | The dialog has no `aria-labelledby`/`describedby`, and focus isn't restored. | **Engine:** labelled dialog, and focus returns to the opener. |
| m7 | MINOR | checker | Corpus built from raw data incl. EV, and the case runs via `new Function`. | **Checker:** the corpus is `scenes` + `rooms` (what the intro renders) only, and the block is evaluated in `node:vm` with an empty context and a timeout. |
| m8 | MINOR | engine | Spoilers ship to the client. | **Accepted for the prototype only** (HANDOFF). Architecture v2 moves confront and accuse to edge functions. |
