# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

(One web app, also shipped to iOS and Android as a Capacitor wrapper: TASKS.md T20. The design language is web, mobile-first.)

## Users
Daily puzzle players, the Wordle and Murdle crowd, playing on a phone for 10–20 minutes a day.
They want a fair case they can actually solve, and the satisfaction of proving it.
The portfolio audience (hiring managers and PMs) is secondary: they see the game secondhand
through the landing page and case study.

## Product Purpose
WHODUNIT is a daily murder mystery. Every player gets the same case each day. You question
suspects with question cards, catch a lie by objecting to two things that can't both be true,
and accuse. Success means the player solves it by deduction, never by luck, and wants to come
back tomorrow.

## Positioning
Every case is AI-generated overnight and then machine-checked by a validator: exactly one
provable killer, every lie catchable, solvable without luck. Murdle hands you a grid you fill
in. WHODUNIT fills the board from testimony and evidence, and your job is to spot the lie.
The suspects talk.

## Operating Context
- The play loop has three verbs: **Ask, Object, Accuse**.
- A case opens with a linear, cinematic introduction: the house, the victim, how and where it
  happened, each suspect, and the evidence. Only then does play begin. Everything it shows stays
  available in a Case File for the rest of the game.
- The deduction board is a grid. Rows are suspects. Columns are the case's 3–4 key questions,
  which differ by case: sometimes a time, sometimes a physical trait, sometimes access or a motive.
  A killer-profile row derived from the evidence heads the grid. Testimony and evidence fill the
  cells automatically; the player never fills cells by hand.
- An objection pairs two board entries that can't both be true. Testimony against evidence proves
  who is lying. Testimony against testimony only shows that someone is lying.
- **Prototype rules, not yet frozen:** three questions per suspect, a budget equal to the total
  (so luck is never involved), par scoring, and three strikes for wrong objections.
- **Composure:** each suspect carries the same number of marks. Only a proven objection cracks one,
  and at the last crack they tell the truth about the night. There is no stress meter you can farm.
- The result is shared as a spoiler-free emoji grid.

## Capabilities and Constraints
- Cases are pre-generated, with no live LLM at play time (docs/SPEC.md §9).
- Server-only facts (killer, true timeline, alibis) never reach the client before a successful accusation.
- Every person named in testimony must be on the case's cast list.
- Undecided, and settled only from playtest data: suspect count (OD-1), question budget (OD-2),
  card types (OD-3), the F3/F4 formulas (OD-4), and which interaction mechanics ship (OD-5).
- LLM provider: OpenRouter only.

## Brand Commitments
- Name: WHODUNIT.
- **Each case's look comes from its own setting.** A snowbound country house, a riverboat and a
  jazz club should each feel like their place. A stable game frame (board, cards, notebook)
  carries the per-case world.
- The point is to stand apart from Murdle's cartoon puzzle-book look: cinematic, suspenseful,
  premium.
- The user rejected the first prototype's Bodoni display face and its bottle-green/brass palette.

## Evidence on Hand
- docs/SPEC.md (DRAFT), docs/MECHANICS.md (the mechanics idea bank), DECISION_LOG.md.
- A hand-written sample case ("The death of Edmund Vane", Greyhallow House), used only for prototypes.
- No real playtest numbers, players, testimonials or art assets exist yet. Don't fabricate them.

## Product Principles
1. **Deduction, never luck.** Every case is solvable with the information the player can always reach.
2. **Easy to track.** The board holds the state, so the player never has to remember it.
3. **Earned feedback.** Reactions (cracks, the meter) come from correct deductions, never from pressing harder.
4. **Suspense first, then clarity.** The intro builds dread, and the Case File keeps every fact one tap away.
