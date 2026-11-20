# T11 formula proposals (from the Halcyon Relay prototype)

**Status: PROPOSALS ONLY.** Nothing here settles OD-4. Juan approves or rejects each one in T11,
and anything approved goes into `docs/SPEC.md` through the normal route.

Source: T23 (2026-11-09). These came from Juan's playtest of Greyhallow v3.1. Confronting one
person three times gave the killer away, the clock handed over the time, and the body was found
where the murder happened. The Halcyon Relay case (prototype 2) was built to these shapes, and
`check_case.mjs` in that session's scratchpad checks them.

Every shape below is written to be checkable by a machine against a case-as-facts schema (T5).
Each statement carries a `face` value (what was said) and a `real` value (the truth), plus a
`lie` flag. The crime is a profile of attribute values, for example `{at: "Hydroponics", canCycle: true}`.

## P1 · `EQUAL_LIES` (candidate definition for F4 `QUIET_CULPRIT`)
The killer can't be found by counting cracks.
- **Check:** every suspect has the same number of `lie: true` statements, and every lie can be
  proven in play.
- **Check:** the rules card states that number ("each of them tells exactly N lies").
- Why it fits the name: the culprit is no louder than anyone else. Innocents lie to hide
  non-murder secrets, and breaking one of their lies still yields a true fact.

## P2 · `CLUE_LOCK` (candidate definition for F3)
A proof can only be made after another proof is found.
- **Shape:** a rule `{statement, exhibit, needs: [proof_id]}`. Confronting early costs no strike
  and shows guidance, for example "prove where he was first".
- **Check:** the proof graph has no cycles, every proof can be reached from the empty set, and at
  least one proof has a non-empty `needs`.

## P3 · `SHARED_ACCESS` (combine facts)
The killer sits at the intersection of crime attributes. Each attribute is shared with at least
one other suspect.
- **Check (unique):** with every proof found, exactly one suspect matches the crime profile, and
  that suspect is the killer.
- **Check (no giveaway):** with no proofs found, face values only, the number of matches is not 1.
- **Check (cross-suspect):** removing some necessary proof that comes from an *innocent's*
  statement breaks uniqueness.
- **Check (not self-contained):** proving only the killer's own lies does not identify them.

## P4 · `MOVED_BODY` (place has to be deduced)
The crime location differs from where the body was found.
- **Check:** `crime.at != body_found_at`, and at least one exhibit links the body to `crime.at`
  (trace evidence) and at least one shows the death came before the move.
- The reconstruction's place options must include both locations.

## P5 · `INFERRED_TIME` (time has to be deduced)
No single exhibit states the time of death. It is bounded by two logged events, the last sign of
life and the earliest sign of death.
- **Check:** the correct time option is a range whose two endpoints are both timestamps that appear
  in different exhibits, and no exhibit contains the phrase "time of death" or an equivalent.

## Cross-cutting rule · `INTRODUCED_ONLY`
Every reconstruction choice (place, time, weapon, code) must appear in the intro scenes or the
exhibit text before the reconstruction asks for it. This applies to the wrong choices too.
- **Check:** each option is matched against the introduced corpus. A time range checks each of its
  HH:MM endpoints.

## Not proposed
F1 `TWO_SUSPECT_CLASH` and F2 `SELF_CONTRADICTION` stay as defined. Halcyon Relay doesn't need a
testimony clash, because P2 and P3 carry the deduction. A case of each shape is needed before the
T8 panel can compare them.
