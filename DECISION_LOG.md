# WHODUNIT — Decision Log

The running record of *what* was decided, *why*, and *what was rejected* — captured as it happens so the rationale isn't reconstructed from memory later.

**How to use:** at the end of a session, say "log this chat." A new dated section is appended below. Append-only.

---

## 2026-06-12 — Scope cuts, mechanic redesign, validation-first pivot

### Platform & packaging
- **Decision:** Build in React + Vite, wrap with Capacitor to ship an Android APK first, then Play Store with push notifications; iOS and laptop later from the same codebase.
- **Why:** One codebase, no rewrite; a real self-contained APK is what was actually wanted; native push matters for a daily-habit game; for a card/dialogue game a webview is plenty fast.
- **Rejected:** Flutter (new language + paradigm for a 2D dialogue game); React Native/Expo (laptop target awkward, native toolchain overhead); standalone PWA (second-class on Android).

### Character art
- **Decision:** ~20–30 complete pre-generated characters in one consistent flat-cartoon style, assigned per case. Victim is a one-off full-body with a prop.
- **Why:** Complete characters generate cleanly with no artist; ~20–30 means a daily player rarely sees repeats; a defined style reads as intentional.
- **Rejected:** Modular mix-and-match outfits (layer registration breaks generators); live per-game face generation (Pollinations was ugly/inconsistent); photoreal.

### Session length & budgets
- **Decision:** Target ~8–10 min; 4 suspects; ~10–12 question budget; 3 clues; 3 card types (ALIBI / CONFRONT / PRESSURE).
- **Why:** Must be a daily habit measured against Wordle; every variable small enough to hold in the head removes opening-move paralysis; hard question budget creates daily tension.
- **Rejected:** 5 suspects, 5 card types, 25-min sessions, 20 questions.

### Cut search & documents
- **Decision:** No room-hunting — one crime-scene screen with 3 tappable clues that file to the board. No in-world document reading in V1.
- **Why:** Searching is friction between dopamine hits; 5 documents per game is information overload.
- **Rejected:** Multi-room vector search; 5 generated documents per game. Document-RAG/MCP learning is banked; code paths go dormant for V2.

### Contradiction tiers + the tiebreaker (core mechanic)
- **Decision:** Three tiers — self-contradiction = "rattled" (not proof), suspect-vs-clue = "inconsistent", suspect-vs-suspect = "caught"; only cross-source clashes can convict. A clash says *someone* lies; a clue says *which one*.
- **Why:** Stress/contradictions fire for innocents too, so pressuring one suspect manufactures false gotchas and rewards luck. Cross-source clashes can't be faked by tunnelling.
- **Rejected:** Single-source contradictions convicting; any design winnable by hammering one suspect.

### 4→3→2→1 indicator
- **Decision:** Readout of deduction state, not a mechanic. The game announces a clash but does not resolve it or auto-tick the meter — the player interprets and advances the meter by correctly pairing clash + clue.
- **Why:** Auto-eliminating hands the player the deduction. A number that drops because of something clever you did is a reward; a button is a chore.
- **Rejected:** Manual "eliminate suspect" button; auto-narrowing meter.

### One answer, many paths (uniqueness)
- **Decision:** Exactly one convictable suspect per case, reachable by several question orders / clue pairings.
- **Why:** Two provably-guilty suspects = unfair; zero = unsolvable; one rigid winning sequence = formulaic.

### Validation-first — Phase 3.5 before any UI
- **Decision:** Prove the mechanic with data before building UI. Static validator is the gate — uniqueness, solvability, tiebreaker, no second solution, formula conformance, red-herring fairness. Agent panel (dumb / smart / exploit) measures solve-rate spread. Golden rule: agents receive only player-visible info.
- **Why:** Failures are emergent, not paper-detectable. Dumb agent is the control group that makes smart agent's score mean something.
- **Rejected:** Writing a perfect PRD on paper then building; trusting intuition over measurement.

### Case formulas
- **Decision:** Each case is generated toward a named solution shape — F1 TWO_SUSPECT_CLASH, F2 SELF_CONTRADICTION, F3 CLUE_LOCK, F4 QUIET_CULPRIT — with hard constraints and a per-formula validator. Start with F1 + F4.
- **Why:** Generating toward a known answer is constrained and checkable. Multiple formulas prevent sameness.
- **Rejected:** Single case shape; unconstrained generation.

### Terminology correction
- **Decision:** Suspect answers grounded in true_timeline/cover_story = grounded generation, not RAG. Mystery corpus = the actual RAG, used only to flavor generation, never player-facing.
- **Why:** They fail differently and are validated separately.

### Documentation & go-to-market
- **Decision:** Keep this accretive DECISION_LOG.md. Build-in-public stays 1–2 days behind development. Rewrite landing page quietly this week to "AI agents playtest a murder mystery" angle; no subreddit posts until something's playable.
- **Why:** Captured rationale beats reconstructed memory; posting from behind means reporting not hyping; build-in-public audience becomes the beta list.

### KPIs / data produced this session
- None yet — first numbers arrive from Phase 3.5 day-1 experiment (case pass rate + failure-reason tally).

---

## 2026-06-12 — Build-in-public strategy, PM portfolio framing, documentation system

### Build-in-public cadence
- **Decision:** Post every 2–3 days on LinkedIn, every ~2 days on Reddit. Development always 1–2 days ahead of posts. First post fires in ~2 days, about today's mechanic-broken discovery and the validation-with-agents pivot.
- **Why:** Posting from behind = reporting not hyping (anti-cheese). The agent harness story is genuinely novel content; most builders don't validate this way. Visibility is the theft protection, not secrecy.
- **Rejected:** Once-a-week cadence (too slow for this builder's pace); daily posts (forces filler, which is where cheesiness lives); announcing ahead of the build.

### Landing page timing
- **Decision:** Rewrite quietly this week to "AI agents playing thousands of games to tune a daily murder mystery" angle. Keep email capture. No Reddit posts until something's playable.
- **Why:** Current page promises a different game; ten friends-and-family signups means zero reputational cost to changing it. New angle is a stronger hook and more honest.
- **Rejected:** Leaving the mismatched page up; posting to subreddits before a playable exists.

### PM portfolio value of this project
- **Decision:** Treat the eval harness as the senior-PM story in the portfolio, not a detour from it.
- **Why:** Scope-cutting under pressure, killing your own premise for quality, evidence-driven mechanic validation, and understanding user psychology over surface metrics are the real PM skills — none of them need a framework name. "I built an agent harness that proved my mechanic rewarded luck, then redesigned it until the data changed" is a hiring story; "I used JTBD to scope a feature" is not.
- **Rejected:** Measuring PM credibility by framework usage.

### Idea theft concern
- **Decision:** Build in public, keep generation prompts and validator logic private.
- **Why:** Ideas have near-zero value; execution + scar tissue have all of it. The public builder is the obvious originator; a copycat looks like a copycat. Obscurity kills more projects than theft.
- **Rejected:** Hiding the project to protect it (feeds obscurity, the actual risk).

### Documentation system architecture
- **Decision:** One skill (session-capture), two outputs per trigger — an appended DECISION_LOG.md entry and a fresh versioned handoff snapshot. Triggered on demand ("log this chat"), not automatically.
- **Why:** The trigger and source are identical so one skill makes sense; the two outputs serve different jobs (accretive PM record vs. point-in-time resume doc). Append-only log = rationale captured contemporaneously = deck assembles from evidence at launch.
- **Rejected:** Separate skills for log and handoff; automatic end-of-chat firing (not possible — Claude has no write access outside the conversation; user is the persistence layer).

### Persistence mechanism for the decision log
- **Decision:** Claude produces both files as downloadable artifacts each session. User commits DECISION_LOG.md to the repo and re-uploads it to the Claude Project. User keeps the latest handoff for pasting into the next chat.
- **Why:** Claude has no write access to anything outside the conversation. The Project file upload means the log is always in context at the start of the next session without pasting.
- **Rejected:** Expecting Claude to auto-write to the repo or local machine.

### KPIs / data produced this session
- session-capture skill built, validated, and packaged (session-capture.skill).
- DECISION_LOG.md created and populated with all decisions to date.
