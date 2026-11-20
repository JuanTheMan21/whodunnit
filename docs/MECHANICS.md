# WHODUNIT — Mechanics idea bank

> **Status: candidates, not spec.** Nothing here is decided. `docs/SPEC.md` OD-5
> tracks which ideas get tested. T22 decides from playtest data. An idea graduates
> into the spec only through a `DECISION_LOG.md` entry.

## The design rule: three verbs, infinite juice

The player only ever does **three things: Ask, Object, Accuse.** Everything else
is feedback and presentation. That is how the game stays intuitive while being
intense. Every mechanic below is either one of those verbs or the "juice" on top
of one. If an idea needs a fourth verb, it has to replace one.

The feel we want is a shooter's feedback loop, not its violence: instant
response, escalating tension, a satisfying hit when you're right, and real
cost when you're wrong. Every correct deduction should land like a headshot:
screen punch, haptic thud, sound sting, and the meter visibly dropping.

**Hard constraints on every idea:**
1. It can be **pre-written overnight** (§9). No live LLM at play time.
2. It can be **checked by the validator**. It must never create a second
   solution or let a non-deduction path convict.
3. It can be **measured by the playtest panel**: it should widen the gap between
   the smart player and the random player, not narrow it.

---

## Tier 1 — the core loop (test first)

### 1. Objection! — the core verb
Drag one statement onto another statement, or onto a clue, to call a lie.
- **Right:** a slam animation, a screen punch, a haptic thud, the suspect's
  portrait cracks, and the `4→3→2→1` meter drops.
- **Wrong:** the statement bounces off, a dull thud plays, and it costs a question.

This turns reading into action. Under case-as-facts (T5), an objection is just
"do these two claims conflict?", which is exact and fair.

### 2. The Board — timeline × floor plan
The main deduction screen: a floor plan of the house plus a 9pm–midnight time
scrubber. Every claim a suspect makes **pins them to a room at a time**. Impossible
things glow red on their own: two places at once, or no route to the crime room in
time. It's a visual logic puzzle, Sudoku-grade brain-wrecking, and the player
*sees* the lie before they can say it. It falls straight out of the where/when
claims in the facts schema.

### 3. Tells — read the face
Rive portraits show micro-reactions when a suspect lies: an eye dart, a jaw
clench, a bead of sweat. But **innocents have secrets too** (an affair, a debt),
so a tell means "lying about *something*", never "is the killer". You have to
work out *which* lie the sweat is about. The validator guarantees tells alone
can never convict, so they're a lead, not an answer.

### 4. The Squeeze — pressure with a cost
PRESSURE drives a visible lie-detector needle on the portrait. Push into the
red to crack someone and they spill more. Push too far and they **lawyer up**:
they refuse questions for 2 turns, and the portrait goes cold and grey. It's
risk management, and it kills the "hammer one suspect" exploit.

### 5. Breakthrough streaks — deduction killstreaks
Consecutive correct objections build a streak (×2, ×3), and streaks unlock tools:
- **2: Forensics.** Reveal one hidden detail on a clue.
- **3: Wiretap.** Hear one private exchange between two suspects.
- **4: Polygraph.** One guaranteed-true yes/no answer.

Skill pays out mid-game, not just at the end. Every tool is pre-written, and the
validator checks the case is solvable *without* them.

### 6. Reconstruction — the finale
Accusing means naming the killer and then snapping three beats into place:
**where → when → how**. Get them right and a cinematic replay of the murder plays
out on The Board. That's the payoff moment, the clip people share. A partial
reconstruction means partial credit.

### 7. Par, score, share grid
Each case is "solved in 9 questions, par 12". The result is a Wordle-style emoji
grid: ❓❓💥❓💥🔥⚖️. Spoiler-free and built for the daily habit.

## Tier 2 — depth and variety (after Tier 1 is measured)

### 8. Face-off
Put two suspects in a room together and they argue. The "Caught" tier becomes a
live scene, and the clash happens on screen.

### 9. Daily mutators
One twist per day: *Lights out* (no tells), *Everyone has a secret*, *The witness
is lying*, *One suspect won't talk*. This beats day-four sameness without new
mechanics.

### 10. The Dawn clock
The question budget is framed as the hours before the killer catches the dawn
train. With 3 questions left, the music tightens, the UI shifts red, and the clock
ticks louder. A tension curve every session.

### 11. Ghost race
Async rivalry: "Juan cracked it in 9. You're at 7 with two objections left."
Race friends' solve paths and tops of the daily leaderboard (Supabase).

### 12. Sunday hard case
5 suspects, a bigger budget, a two-layer lie. It fills the 20-minute end of the
session window once a week.

## Tier 3 — parked

- **Bluff card:** claim evidence you don't have; guilty and innocent react
  differently. Fun, but it doubles dialogue generation. Revisit after T12 cost data.
- **Red-string board:** connect evidence with string. It may fold into The Board instead.

---

## How each idea gets tested (T22)

| Idea | Playtest metric that must improve |
|---|---|
| Objection! | Skill gap widens: wrong objections drag random solves down, smart stays high |
| The Board | Smart questions-to-solve drops, or the solve rate rises at equal budget |
| Tells | Random + tells-only player stays ≤ random + 5 pts (tells never convict alone) |
| The Squeeze | Exploit player (hammer one suspect) falls to ≈ random |
| Streaks | Smart player's streak count correlates with solve speed; case solvable with no tools |
| Reconstruction | Partial-credit spread separates smart from random |
| All Tier 1 | Session length stays inside 10–20 min |
