# Daily format v1 (prototype format, decided by Juan 2026-11-18)

**Status: prototype format.** Juan chose this format after playtesting Halcyon Relay. The
prototypes build to it. OD-1, OD-2, OD-3 and OD-5 are still open in `docs/SPEC.md` until T10 and
T22 data confirm or change them. This file is the hypothesis those tasks measure.

## Why
Playtests of Greyhallow and Halcyon turned up four problems:
- The intro runs too long next to Wordle and Murdle.
- There are too many locations: 7 rooms in an 8-slot grid left one box empty.
- There are too many exhibits: 9.
- There's too much to remember, and the clock-time timeline felt like homework.

The T23 adversarial review also found that a confession, not an exhibit, carried the deciding
fact. A sharp player could therefore make a case against an innocent.

## Fixed counts: every case, every day
| Element | Count | Rule |
|---|---|---|
| Suspects | 4 | All four fit on one phone screen. |
| Rooms | 4 | Drawn as a 2×2 map. The body is found in one of them. The crime room may differ (the body was moved). |
| Question cards | 3 per suspect | *Where were you at the moment?*, *Who were you with?*, and one case card. 12 statements in all. |
| Lies | 1 per suspect | The rule is "Everyone lies once". Breaking any lie gives a true fact. |
| Exhibits | 6 | 4 break the lies. 2 settle the reconstruction (the weapon and the mark). |
| The moment | 1 | The case hangs on one event, such as "when the lights went out". There are **no clock times** anywhere. |
| Reconstruction | 3 questions, 3 choices each | **Where** (rooms), **With what** (objects shown in the intro), **The mark** (traces shown in the intro). Then **Who**. |
| Strikes | 3 | A wrong confrontation is a strike. A confrontation that is right but premature is not. |

## Fairness rules (the checker enforces these)
1. Every deciding fact comes from an **exhibit**. Confessions add colour but never carry a fact
   the solution needs. This is the fix for the T23 review's B1.
2. With every lie broken, exactly one suspect matches where, with what and the mark.
3. With face values only, no unique match exists.
4. The innocents' proofs alone do not single out the killer (T23 review, M1).
5. Every reconstruction choice, including the wrong ones, appears in the intro.
6. Every lie can be proven in play, and every rule names a real statement, a real exhibit and real
   `needs` (T23 review, M3).

## Screen by screen
**Intro.** 5 screens. Each is a 3–5 s rendered MP4 that settles on its last frame. The words are live
HTML text over the video. Next is a normal button. Skip is always available.
1. **Title shot:** the setting, the case name and the moment.
2. **The victim:** who, and how it looked. A body marker drops onto the 2×2 map.
3. **The crew:** all 4 suspects on one screen, each with portrait, role and motive.
4. **The evidence:** the 6 exhibits laid out, one line each.
5. **Your job:** "Everyone lies once. Find where, with what, the mark, and who."

**First play only:** a 3-step guided move on the real board. Ask a card, tap the exhibit that
contradicts it, then Confront. It points at an easy innocent lie and is never shown again. A "?"
button replays it.

**The board (one screen):**
- The top bar holds the strikes, "?" and Accuse.
- The case sheet strip has slots for Where, With what, The mark and Who. The player fills it as
  they go, so they never have to remember anything.
- The 4×3 crew grid.
- The shelf of 6 exhibits.
- "What we know", the list of proven facts.

**Accuse:** confirm the case sheet, then name the killer.

**Result:** the verdict, the confession, the reason for each answer, a spoiler-free share grid and a
countdown to tomorrow's case.

## Targets
Intro under 40 s. Play 6–10 min. The checker enforces every count in the table above.
