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

---

## 2026-10-26 — Restart after a 2-month gap: automate everything, overnight cases, free-tier stack

### No manual verification, anywhere
- **Decision:** Every task's "Done when" is a command that passes or fails. Mechanic questions (OD-1/2/3, model choice, corpus RAG) are settled by `eval-runner` running each variant on paired seeds; Juan picks from the numbers.
- **Why:** The project stalled for two months on tasks (old T6–T11) that required Juan to read code and reason about the mechanic on paper. A gate that depends on a human reading is a gate that never closes.
- **Rejected:** The old G1 "document the code by hand, then decide" sequence; deciding open questions from intuition.

### Cases are generated overnight, with pre-written dialogue
- **Decision:** One nightly pipeline (generate → validate → repair → retry → pre-write dialogue → publish) produces the shared daily case. Every card × suspect × stress-band answer is written in advance; the runtime needs no LLM. A failed night publishes a banked, already-validated case.
- **Why:** Everyone plays the same case, so per-player generation was paying N times for one artefact. Precomputing removes latency, per-player cost, free-tier quota exposure, and the main spoiler-leak path — and lets the validator check the exact lines a player reads. Contradictions become properties of the case data instead of something detected live in free text, which the code never actually did.
- **Rejected:** Live per-game generation on `/new-game` (the current code); live LLM interrogation answers. Free-typing was already excluded, so live answers bought little.

### Cases become structured facts; the validator becomes a solver
- **Decision:** A case is data — suspects' claims (who / where / when / with whom), clues that support or refute claims — with the LLM writing prose only on top. Uniqueness ("exactly one provable killer, ≥2 routes") is proven by enumeration over the player-visible view.
- **Why:** Pattern-matching contradictions in prose cannot prove uniqueness; enumeration can. The same facts feed the validator and the playtest agents, so they measure the same game.
- **Rejected:** Keeping free-text cases validated by heuristic check groups.

### Session target widened to 10–20 minutes
- **Decision:** Target session is 10–20 min (was ~8–10), measured as smart-agent questions-to-solve × ~40 s.
- **Why:** Juan's stated product intent. The question budget (OD-2) is now tuned to hit the window from playtest data rather than fixed up front.
- **Rejected:** Holding the 8–10 min target from 2026-06-12.

### Free-tier LLM stack, one client with fallback
- **Decision:** One OpenAI-compatible client. Heavy tier: NVIDIA Nemotron 3 Ultra via OpenRouter `:free`, NVIDIA build.nvidia.com as fallback. Light tier: Groq `gpt-oss-120b`/`20b`. Random and exploit playtesters use no LLM at all. Optional one-time $10 OpenRouter top-up raises free-model limits from 50 to 1,000 requests/day. Final model choice is decided by T12 data.
- **Why:** Budget is near zero. Groq decommissioned `llama-3.3-70b-versatile` on 2026-08-16, so the current code is broken regardless. All three providers speak the OpenAI API, so `langchain-groq` is unnecessary.
- **Rejected:** Azure Foundry trial (account creation failed); paid Claude/OpenAI API for batch work (cost); staying on Groq alone (200K tokens/day cap is what wiped out the June run).

### Supabase as the backend data layer
- **Decision:** Supabase (Postgres, auth, storage) holds daily cases, results and streaks; server-only case fields protected by RLS / a server function.
- **Why:** In-memory sessions die on restart and cannot hold a shared daily case, streaks, or a leaderboard. Juan has already created the account and connected GitHub.
- **Rejected:** In-memory sessions; a self-hosted Postgres.

### Removed the room-search, per-game document RAG, and MCP code
- **Decision:** Deleted `/search-room`, `rag/pipeline.py` (5 generated documents per game), `mcp_server/`, the stale PRD, and both landing pages. Everything survives on branch `wip/phase-3.5-snapshot` (942d4ee).
- **Why:** The 2026-06-12 scope cut made them dormant; `pipeline.py` still fired an extra Groq call on every new game against a free quota. A snapshot branch makes deletion free to reverse, so "banked dormant code" in `main` was pure cost.
- **Rejected:** Keeping them dormant in `main`; archiving the PRD under `docs/archive/` (old T2 plan).

### Scaffolding v2
- **Decision:** Builder agents on Sonnet (`backend-builder`, `frontend-builder`), adversarial `code-reviewer` on Opus, `eval-runner` on Sonnet. Eight curated skills from alirezarezvani/claude-skills, impeccable for UI quality, graphify (local AST graph) for token savings.
- **Why:** Route cheap models to volume work and the strong model to judgement. Each installed skill adds its description to every session, so a curated eight beats the 398-skill pack. Graphify's AST graph is free to rebuild and cut the indexed surface to 561 nodes.
- **Rejected:** repowise (never installed; graphify replaces it); installing whole plugin bundles; the six generic workflow skills from 2026-08.

### Frontend direction
- **Decision:** React + TypeScript + Tailwind v4 + Motion, Capacitor for iOS/Android, Rive for suspect portraits that change state with stress. Apple-level finish enforced by impeccable + `apple-hig-expert`.
- **Why:** One codebase for three targets (the June decision), and the suspects reacting to pressure is the signature interaction worth investing in.
- **Rejected:** Expo / React Native (native feel, weaker web parity).

### KPIs / data produced this session
- None yet — the first numbers come from T9. Measured facts only: unit tests 15/15 pass; ruff 33 findings on first-party code (was 52 before deletions); code graph 561 nodes / 719 edges.
- OpenRouter key verified on a paid tier (1,000 free-model req/day); Nemotron 3 Ultra test call cost $0 and used 114 reasoning tokens for a 3-word reply.

### The game needs a verb, risk, and visible payoff (added later the same session)
- **Decision:** Treat the June loop as too passive. Adopt "three verbs, infinite juice": the player only ever does Ask, Object, Accuse; everything else is feedback. Tier 1 candidates to test first are Objection!, The Board (timeline × floor plan), Tells, The Squeeze (pressure → lawyer up), Breakthrough streaks, Reconstruction finale, and Par + share grid. Tier 2 (Face-off, mutators, Dawn clock, Ghost race, Sunday hard case) follows. The catalogue is in `docs/MECHANICS.md` and is tracked as OD-5 / T22.
- **Why:** Juan's read was that the game "seems kinda boring", and he wants it to feel as intense as a shooter while staying intuitive. The intensity comes from feedback (instant response, escalating tension, a hit when right, a cost when wrong), not from more controls. Capping the verbs at three is what keeps it intuitive. Every candidate must be pre-writable, validator-safe, and must *widen* the smart-vs-random gap, so fun can't come at the cost of fairness.
- **Rejected:** Bluff card for V1 (doubles dialogue generation; revisit after T12 cost data); adding a fourth verb for any single mechanic; tells that can convict on their own.

---

## 2026-11-09 — OpenRouter-only client, Greyhallow prototype playtest, setting kits

### OpenRouter is the only LLM provider
- **Decision:** `backend/llm/client.py` (and its byte-identical sandbox copy `phase_3_5_test/llm_client.py`) talks only to OpenRouter, heavy and light tier `nvidia/nemotron-3-ultra-550b-a55b:free`. Groq and Hugging Face references were removed.
- **Why:** Juan's call: "from now on we will only be using that key". With one key and one provider, the fallback chain was code paths that could never run in practice and were never tested for real. The OpenRouter key is the one verified at 1,000 free requests/day.
- **Rejected:** The planned OpenRouter → NVIDIA build → Groq fallback chain (T2 plan); Hugging Face inference.

### Accept ~119 s case generation
- **Decision:** Keep Nemotron 3 Ultra for generation despite a measured ~119 s per case.
- **Why:** Cases are generated overnight (2026-10-26 decision), so latency never reaches a player. Juan: "time for case generation is completely fine". The real follow-up is timeouts (T24), not the model.
- **Rejected:** Switching to a faster, smaller model for generation speed.

### Prototype scoring counts mistakes, not questions
- **Decision:** In the Greyhallow prototype, questions are free. Score = 1000 − 200 per strike − 300 if accused without breaking the killer − 100 per wrong reconstruction step.
- **Why:** A per-question cost rewarded lucky early guesses over deduction. Penalising only wrong confronts and wrong reconstruction means the score measures reasoning. This is a prototype stance for T22, not a settlement of OD-2.
- **Rejected:** A question-budget / per-question score in the prototype.

### Confront is one move: statement + the exhibit that disproves it
- **Decision:** The player confronts by picking one statement and one exhibit. Clashes between two suspects' stories are detected and flagged automatically.
- **Why:** Juan's playtest: "objection logic is way too hard". Free pairing of any two items made the player find the clash and resolve it in one blind step. Splitting it lets the game show the clash and the player supply the proof, which is where the deduction is.
- **Rejected:** Free two-item "Objection!" pairing (any statement × statement or exhibit).

### Composure replaces the stress meter
- **Decision:** The prototype drops the pressure/stress meter and shows composure cracks only from proven lies.
- **Why:** The stress deltas (killer +15, innocent +5) leaked the killer to anyone watching the meter, which is an exploit route the validator can't see.
- **Rejected:** The asymmetric stress meter from the June mechanic.

### Per-case variety from setting kits; the LLM never draws
- **Decision:** Each case combines a setting kit (building, 6 rooms with icons, weather, palette, death floor, sealed-scene animation) with object and portrait-part libraries. Nemotron fills a storyboard JSON with kit IDs plus text, and unknown IDs are rejected (T25). Cinematics are CSS/SVG in the page.
- **Why:** Kits keep every case validator-checkable and on-brand at $0, while still letting each day look different. Video tools render clips, not interactive play, and are heavy on phones.
- **Rejected:** Remotion or HyperFrames video inside gameplay (HyperFrames remains a candidate for daily social trailers); LLM- or image-model-generated art per case.

### KPIs / data produced this session
- Gates: `ruff check .` clean; `pytest -m "not integration"` 50/50 pass.
- Nemotron 3 Ultra case generation: ~119 s for one case (one run, not a p95).
- Qualitative playtest of Greyhallow v3.1 by Juan ("prety good"). Problems found: confronting one suspect three times reveals the killer; lie counts and rules weren't explained; reconstruction time and place were obvious from the scene; weapon choices included unmentioned items; not cinematic enough. Feeds T23.

## 2026-11-18 — Daily format v1, after the Halcyon Relay playtest

### Fixed daily format: 4 suspects, 4 rooms, 1 lie each, 6 exhibits
- **Decision:** Every case has 4 suspects, 4 rooms (a 2×2 map), 3 cards per suspect, exactly 1 lie per suspect ("Everyone lies once"), 6 exhibits, 3 reconstruction questions and 3 strikes. Full spec: `docs/proposals/daily_format_v1.md`.
- **Why:** Juan's Halcyon playtest raised four problems. There were too many locations (7 rooms left an empty box in the grid), too many moving parts to remember, an intro too long to compete with Wordle and Murdle, and suspect art that didn't render. Equal single lies keep crack counts useless as a tell and make the rule one sentence long.
- **Rejected:** 2 lies per suspect (Halcyon), which meant 8 lies and 9 exhibits, too much to track. 6–7 rooms.
- **Note:** This is a prototype format chosen by Juan. OD-1/2/3/5 stay open until T10 and T22 data confirm it.

### No clock times: one moment plus one trace
- **Decision:** No case uses clock times. Each case hangs on a single moment ("when the lights went out"), and the third fact is a visible trace on the killer ("the mark"). The reconstruction is Where, With what and The mark, then Who.
- **Why:** Juan: remembering a timeline "might be boring" and "gets confusing for people". A trace is visual, a single fact, and provable by an exhibit.
- **Rejected:** The Halcyon timeline (21:05–21:58 log stamps), access/keycards (too much like a logic grid), and motive (hard to make unambiguous).

### Intro = 5 HyperFrames-rendered MP4 screens with live text and a Next button
- **Decision:** The 5 intro screens become short rendered clips (3–5 s, settling on a still frame), with the words as live HTML overlaid and a normal Next button. A spike renders one screen first. **Partly supersedes** the 2026-11-09 kits entry that rejected HyperFrames: it is still not used during play, only in the intro.
- **Why:** Juan asked why we can't use HyperFrames as part of the toolkit, finding the hand-coded SVG art and animation not good enough. Live text keeps the words sharp, accessible and identical to the data the checker validates.
- **Rejected:** Words baked into the video. Using HyperFrames during gameplay. Committing all 5 clips before the spike measures quality, file size and whether rendering is free.

### Deciding facts must come from exhibits, never confessions
- **Decision:** The case checker gains rules saying every deciding fact traces to an exhibit, the innocents' proofs alone must not name the killer, and every rule references a real statement, exhibit and `needs`.
- **Why:** The T23 adversarial review found that Halcyon's checks passed but a sharp player could still argue Dex was the killer. The D-7 → Nadia link rested only on Dex's own confession.
- **Rejected:** Treating every proven entry as hard truth (the old checker's model).

### KPIs / data produced this session
- `check_case.mjs`: 10/10 checks pass on Halcyon. 3/3 deliberately broken cases fail the right checks.
- Overlap audit (8 viewports × 14 scenes): 25 problem scenes found and cut to 0 real overlaps after the fixes.
- Browser runs of Halcyon v2–v4 reached "Case solved" with 0 console errors.
- The T23 code-review verdict was FIX FIRST: 1 blocker (B1, a non-unique killer in the story), 5 major and 8 minor findings.
- T27 spike, the HyperFrames title shot:
  - HyperFrames 0.9.67 rendered locally and free, with no account and no cloud.
  - `check` passed with 0 errors.
  - The clip is 4.0 s, 1080×1080, 30 fps, H.264 and **395 KB**. The render took **28.2 s** (setup 9.6 s plus capture 17.3 s), about 87 s wall-clock including npx startup.
  - In the artifact the clip was ready in 38 ms, played and settled on its last frame, with live HTML text over it. Next works. 0 console errors. Spike page: https://claude.ai/artifact/642SNSucTz42WuFVbWVLrM
  - Finding: HyperFrames solves motion and rendering, not art. The clip still uses hand-coded SVG shapes, so better images need an image model (T28).
- Toolkit research, written to `docs/research/toolkit_2026-11.md` (Sonnet agent, web sources; unverified licences are tagged):
  - TTS: Kokoro-82M.
  - Evals: promptfoo, where the deterministic validator is ground truth and a judge may only add rejections.
  - Uniqueness: CPMpy over CP-SAT.
  - Structured output: Instructor.
  - Images: FLUX.2 klein 4B.
  - Biggest risk: OpenRouter free-tier request limits for generation plus judging.

## 2026-11-19 — Architecture v2

### LangGraph orchestrates the nightly generation pipeline
- **Decision:** The overnight pipeline (plan → generate → validate → repair → judge → bot panel → media → publish) is a LangGraph graph. The repair loop is a conditional edge. Spec: `docs/proposals/architecture_v2.md`.
- **Why:** Juan chose to keep LangGraph for generation. It gives the retry and repair loop explicit, inspectable structure.
- **Rejected:** Plain Python functions with no framework (Claude's recommendation, on the grounds that the job is linear).

### Confront and accuse are checked on the server
- **Decision:** Confront and accuse run as Supabase edge functions against the server-only half of the case. The client never receives the rule table, the proof text or the killer.
- **Why:** With client-side rules, Halcyon's `lent` proof would name the killer to anyone reading the page source.
- **Rejected:** Shipping RULES/PROVEN to the client.

## 2026-12-26 — The 3D cartoon game and the locked case format

### The case format is locked
- **Decision:** 4 suspects, 3 rooms, the same 3 questions for everyone (where were you / what was between you and the victim / what did you see or hear), 8 exhibits (4 lie-breakers, 3 possible weapons, the body), 3 final answers (weapon, killer, what they were hiding). At most 15 minutes for a careful first-time player. The numbers live in `web/toon/src/catalog.js`.
- **Why:** Juan's playtest: exhibits had no clear job, only one weapon was ever plausible, the questions kept changing, and lies were accidents. A toolkit needs fixed numbers.
- **Rejected:** The earlier 4 rooms / 6 exhibits shape: too much to walk, and too few exhibits for three believable weapons.

### Everybody has a motive, and every lie hides it
- **Decision:** The victim knew a secret about each suspect, and each lie deliberately protects one. The killer is the only person with no alibi who could also reach the weapon. Motive explains the lies and never proves guilt.
- **Why:** Juan wants Murder on the Orient Express, not coincidences. Keeping motive out of the proof answers the November objection that motive is hard to make unambiguous.
- **Rejected:** Leaving motive out (the November decision, now superseded): it made lies feel random.

### One summary for every broken lie
- **Decision:** Any broken lie shows the same lines beside the suspect: Said (crossed out if they lied about where), Really (Alibi or No alibi) and Hiding. The board opens with a floor plan whose faces move to match.
- **Why:** Lies about a feeling or a sighting have no new location, so the summary always answers where they really were and what they were hiding.
- **Rejected:** A different note for each kind of lie: more to learn, and harder to compare suspects.

### Look, voices and toolkit
- **Decision:** Steady ink outlines and solid two-tone colour, with comic dots only in the sky. Voices are Qwen3-TTS (Apache-2.0) run on this PC, still to be judged by Juan. A case is one JSON file, places are recipes of parts, and the opening film is generated from the case.
- **Why:** One file per day is something an LLM can write and a checker can gate, at no running cost.
- **Rejected:** Redrawn wobbling outlines (seen as flicker), Kokoro voices (flat), Unity (fixes none of the reported problems).

## 2026-12-27 — The nightly case factory

### Code plans the crime, the model only writes the words
- **Decision:** `casegen/plan.py` decides who, where, when, which lies and what proves them. The model fills in a form of short blanks, each with its own rule, and only faulty blanks go back to it.
- **Why:** On 2026-12-26 free models wrote whole cases that passed the checker, and all five that were read had holes. A model that never decides a fact cannot get one wrong; what is left to catch is a sentence that says too much or too little.
- **Rejected:** Letting the model invent the plot and repairing it against the checker (the holes were in things nobody declared). LangGraph, chosen on 2026-11-19: the job turned out to be a straight line with one retry loop.

### Who writes, who judges, who builds
- **Decision:** Intellect 4 writes, with Particle 1 as backup. Particle 1 and Nemotron 3.5 Super VL judge. Nemotron and Particle fill in new worlds. All are OpenRouter `:free` models. The writer never judges its own work.
- **Why:** Measured on 30 planted holes, this pair missed the fewest while seldom objecting to good cases. Intellect 4 as a judge blocked 7 of 9 good cases.
- **Rejected:** Nemotron 3 Ultra (offline throughout testing). Paid models (not needed). One judge alone (each missed something the other caught).

### Judges point, code decides
- **Decision:** A judge reads each line against the one fact it must carry and may only name a line and a reason. One objection from either judge sends that line back for rewriting; a case still objected to after the allowed rounds is dropped.
- **Why:** A yes/no verdict on a whole story was not something we could measure or repair. A named line can be rewritten alone.
- **Rejected:** Scoring a case out of ten. Needing both judges to agree (misses more holes).

### Worlds are forms filled from drawn parts
- **Decision:** A world is a small file choosing colours, walls, furniture, outfits, victims and one sealed exit from a fixed list. Characters, movement and gestures are ready-made and shared by every world. Every new world is photographed and looked at once.
- **Why:** Free models can choose well from a list but cannot draw. 30 of 30 worlds passed the form's rules, yet several still had wrong scenery that only showed in the photographs.
- **Rejected:** Having the model write 3D code or animation (tried on 2026-12-26). Making a new world every night with nobody looking at it.

### The middle question is "when did you last speak to the victim, and how was it?"
- **Decision:** It replaces "what was between you and the victim". A suspect may claim a friendly early chat, and the victim's own dated note breaks it.
- **Why:** Juan pointed out that the old question gave nothing evidence could contradict: everybody has a motive, so any "we got on fine" was obviously a lie. A time can be checked.
- **Rejected:** Dropping to two questions (less to do, and one lie fewer to break).

### Answers live on the server, not in the page
- **Decision:** Publishing splits each case. The page gets the open half; one small Cloudflare Pages function holds the killer, the weapon and what breaks each lie, and answers one guess at a time. Secret recordings get unguessable names. A calendar fixes which case belongs to which day.
- **Why:** It meets the launch spoiler rule at no cost, with no database.
- **Rejected:** Supabase edge functions, for now (nothing needs a database until there are accounts).

### KPIs / data produced this session (all measured, up to 05:35 on 2026-12-27)
- Judges, first run on held-out wordings (30 planted holes): the pair caught 29 of 30 and wrongly blocked 2 of 9 good cases. The missed one is also stopped by code.
- Judges, second run, after one judging instruction and a few case lines were corrected using the first run: 30 of 30 caught, 2 of 19 readings of good cases wrongly blocked. Not independent of the first run. The same author wrote both the holes and the judges.
- Nightly run: 13 cases tried, 13 stocked, 12 different places, $0. 8 were right first time; judges sent 6 back. 3 were first stopped by faults in the game or the robot, since fixed, and passed on replay.
- One of those 13 passed every gate and still had a hole, found by reading: a man shown playing the guitar that only two other people could reach. It is now a rule. So the gates are not yet proof of a sound case.
- Worlds: 30 of 30 passed, 28 first time. 40 in total.
- Game bugs the robot found: a walk that never ended when somebody stood in the way, an arrow that flickered at the screen edge, and taps on the top rim of any button being lost.
- No real person has timed a case, and nothing has been tested on a real phone.

### Final numbers and one correction (07:35 on 2026-12-27)
- Nightly run in total: 20 tried, 18 stocked, 2 lost to busy free models, none rejected for good. 13 right first time, 8 sent back by a judge, 16 different places, $0.
- 3 of those 18 passed every gate and still needed a line mended by hand after reading: the guitar above, and two titles or taglines saying "dawn" for an evening murder. Odd fixed wording in the toolkit's own text (a guitar in a drawer, a deaf person chatting) was also corrected in several cases. Each is now a rule or a changed text.
- Stock: 30 cases with the two hand-written ones, 16 of them voiced, each of the 16 played through by the robot at phone and desktop size.
- Correction: Particle 1 as backup writer means it can be used by changing one line. The runner does not switch by itself, and Particle would then need replacing as a judge.

## 2026-12-27 (later) — Six ways to solve a case, and stories that belong to their place

### The answer is reached six different ways, and the night job rotates them
- **Decision:** `patterns.py` holds six ways to solve a case: two lists, a false alibi vouched for, a moved body, a wrong time, a stain, and a code name. The player is never told which one tonight is. The planner picks whichever the stock has least of, never one used in the last three nights.
- **Why:** In all 28 toolkit cases the killer was the one named on the real weapon who would not say where they were. That shortcut worked every time, so players would have learnt it within days.
- **Rejected:** Changing only who lies about what (that is what the three old "patterns" did). A menu telling players the pattern (it gives the method away).

### Motives, weapons and names come from the place
- **Decision:** Each world supplies fitting weapons, a reason each innocent weapon is innocent, names and jobs. Motives come from a list of wrongs worth killing for, matched to the world. No real friends' names; the detective stays Monty Tamarind.
- **Why:** Juan found the toolkit's cases made up and clunky beside the hand-written ones, and he was right about the motives.
- **Rejected:** Free random picking (things that do not belong together). Letting the model invent the motive (it chose petty ones).

### Three more readers: a story editor, an AI player and the shortcut test
- **Decision:** The editor rejects weak motives, clumsy lines and sameness. An AI player solves cases from only what a player sees. `shortcuts.js` tries lazy tricks on every batch, and the batch fails if one keeps working. A control has the AI player guess from the suspects' words alone.
- **Why:** The fairness rules prove a solution exists. They say nothing about whether it can be found, or found without playing.
- **Rejected:** Giving the AI player the answer format as its control (it proved nothing about the writing).

### What a suspect is hiding is proved by the victim's own records
- **Decision:** The paper beside a camera, a recording or a time stamp is an old label or note in the victim's writing, never something seen or mumbled tonight. When a rule changes, `retouch.py` rewrites only the lines it affects and the judges read the whole case again.
- **Why:** Reading six cases found cameras "seeing" crimes that were years old. Both judges and the editor had let it through.
- **Rejected:** Asking the judges to spot it (the instruction itself was wrong). Throwing the finished cases away.

### Rooms, faces and movement are drawn by rule
- **Decision:** Furniture is placed by its measured size and left out if it does not fit. Every world has its own sky and wall colours, each character four faces, and the opening shows suspects doing one of 13 real actions, which the writer must name.
- **Why:** Juan saw overlapping boxes, one blue sunburst everywhere, clothes cutting into bodies, and suspects standing still while the narrator said they were busy.
- **Rejected:** Checking pictures by eye (an overlap test covers every world and is proved by planted overlaps).

### No microservices
- **Decision:** A static site, one small function for answers, Supabase only for sign-in and streaks, and one nightly job.
- **Why:** One developer and one page. Separate services solve the problems of many teams.
- **Rejected:** Microservices; a server that is always on.

### A busy model costs time, never work; and a voice must sound like its owner
- **Decision:** The night job resumes a case whose words already pass the rules, up to four goes ten minutes apart. The voice recorder measures pitch and tries up to six times until a line matches its character.
- **Why:** Free models refused work often enough on 2026-12-27 that finished drafts were being thrown away. One character sounded like two people across the older cases, which only measuring showed.
- **Rejected:** A second free writer (Flint wrote nothing in ten minutes; GLM 5.3 was busy; Nemotron 3 Ultra is still offline). Paying for a writer.

### KPIs (measured on 2026-12-27, up to 17:30)
- Plans: 600 of 600 fair, estimated 14 to 15 minutes each. No real person has timed one.
- Written by the free model and through every written check: 12 cases in 12 places, all six patterns, $0. 11 also voiced and played through by the robot at phone and desktop size without a fault.
- Read by hand: 3 of the 12 needed lines mended by hand (a time of day, a contradiction a judge found, two pieces of grammar, a stray comma, an unclear alibi). The first six also had proofs of the wrong kind, now changed at the source. Five of the last six needed nothing. Reading is still needed.
- AI player, from only what a player sees: 68 of 68 lies matched to their evidence; killer and weapon right in 15 of 15 answers (2 more lost to a busy model). From the suspects' words alone it named the killer in 4 of 16, which is chance. Eleven finished cases and four early drafts.
- Lazy tricks on the 11 cases: the best is right 54% of the time. The old trick was right every time on the old cases, and is now right 38% of the time.
- Judges, corrected during the day: 28 of 29 planted holes caught, 1 of 6 sound readings wrongly blocked. They also found one real contradiction in a case counted as clean. The same author wrote the holes and the judges, and the last two corrections were made after this measurement.
- Rooms: 600 sets in 40 worlds with no overlapping furniture; 60 of 60 sets with planted overlaps were caught.

### Lines are drawn where two objects meet
- **Decision:** Every object has a number. The scene is drawn a second time with the numbers as colours, and the page is inked wherever two numbers meet. Shading is two flat tones, people no longer cast shadows on themselves, and both sides of every surface are drawn.
- **Why:** Juan still saw flicker and objects that were not solid. The old line was a swollen copy behind each shape, so it vanished wherever things touched, and it hid shapes that were really open: Monty's hat had no top.
- **Rejected:** Adjusting the swollen copy (the gaps come from the method). Outlines from a depth picture alone (they come and go with distance).

### Flicker is measured, not looked for
- **Decision:** `flicker.py` steps the real game frame by frame. Slowed to a thirtieth, no pixel may leave its colour and come straight back; with time stopped, the next frame must be the same picture. The limit is 100 pixels in a million.
- **Why:** Shadows were redrawn every second frame on the belief that nobody could see it. On the carnival case on desktop the old drawing scored 2081 while walking and 4593 while talking; the new one scores 52 at worst.
- **Rejected:** The first version of the test, which counted a thin line passing by as a flicker; and the second, which only ever looked at even frames and so passed a planted bug.

### No line is mended by hand
- **Decision:** A fourth reader, the proofreader, looks for what a person had been mending: a title that points at a suspect, one minute described two ways, the same story told twice, and odd words. The writer mends what any reader finds; a case still faulty after three repairs is thrown away.
- **Why:** Those faults passed every check because no reader had been asked about them. The lines once mended by hand are now its exam, kept out of the public repo because they hold answers.
- **Rejected:** Asking one judge for everything (long lists of duties made them object to sound lines). DeepEval and LiteLLM for now: DeepEval would put the same questions to the same models, and our client already waits and retries when a model is busy.

### The app opens on today's crime scene, and nobody signs in to play
- **Decision:** Three tabs (Today, Cases, You) around the game, on the same page. Play is one tap. Sign-in is offered only after a case is solved, as a way to keep the streak. Monty is in the app as pictures taken from the game's own model.
- **Why:** Each step before the first case loses players, and a streak is worth saving only once there is one.
- **Rejected:** A login page first. A separate marketing page. A React app: the game has no build step, and this needs none.

### Score, rank and streak
- **Decision:** 1000 points, less 75 for a lost candle and 10 for each full minute past ten, never under 300. Points add up to ranks, Nosy Neighbour to Better Than Monty. Monty covers one missed day a week. A friend is dared with a link that carries the case and the score, and no name. "Better than X%" shows only after ten other people have played.
- **Why:** A dare gives a friend a reason to open the link, and one covered day keeps a long streak from ending over one busy evening.
- **Rejected:** A public leaderboard (the browser reports its own time, so it can be cheated). Coins, lives and a shop.

### Supabase for accounts and counts, Cloudflare for the site
- **Decision:** Supabase holds sign-in, solved cases and anonymous funnel counts in Postgres. Cloudflare serves the game and the small function that holds the answers. The game works when Supabase is down.
- **Why:** Free at this size, and nothing to run.
- **Rejected:** Microservices (one person, one small app). Firebase (the funnel is a question for SQL).

## 2026-12-28

### Live at whodunit-daily.pages.dev with the 14 machine-made cases only
- **Decision:** The site runs on Cloudflare Pages as `whodunit-daily`, starting 28 December with 14 cases. Silent Night and Fog Warning are left out. The Google button asks Supabase whether Google is on, and shows itself when it is.
- **Why:** Those two cases have their answers in the public repo. A flag in the code would need a new upload each time the Supabase setting changed.
- **Rejected:** The name `whodunit` (somebody else has that address). Waiting for Google sign-in before going live (nobody needs an account to play).

### The app is seen by torchlight
- **Decision:** An unsolved case is a dark picture with one beam that follows the finger or mouse; solving it turns the lights on. Yellow is the only accent and always means light. The pages take their colour from the night sky of the day's case. One title, one line and one Play button on Today; iPhone-style floating tabs and sheets.
- **Why:** Juan found the first version dated. The torch says "detective" without badges or decoration, and the look changes daily by itself. The torch was the builder's choice; Juan asked for clean, minimal, thematic and iOS-like.
- **Rejected:** The speech balloon, rubber stamps, postmarks and bubble lettering of the first version (they made the app look busy). A fixed brand colour for every page.

### Fair is not enough: a case must also be followable
- **Decision:** After Juan's first full play (22 minutes, ended in a guess) the tide case was reworked as the pattern for the rest. The board asks when the victim really died and then shows that minute. The wound is shown beside the three weapons. Clues show people by one thing they always wear, or an initial, not by name. Secrets are one plain sentence. Suspects differ in outline, coat and hat. `playersCanFollow` in `fair.js` enforces this for cases of format 5; the other 13 stay on format 4 until Juan has replayed this one.
- **Why:** The old case passed every check, yet the board marked the killer "Proven" at the false time, she told a second lie nobody could count, and the weapon lay beside an innocent.
- **Rejected:** Changing all 14 at once (the fix is untested on a person). Setting the real time automatically when the ticket is found (working it out was the part Juan enjoyed).

## 2026-12-30

### Words may only describe what is drawn
- **Decision:** Every detail a clue mentions (a hat, a web, marmalade on a handkerchief) must be declared in the case as `drawn`, and `test/drawn.py` compares the picture with and without it. A detail that changes too little of the picture fails. The narrator's introductions are now put together by code from what each suspect wears and does.
- **Why:** A young player looked for a hat and for marmalade that the text promised and the game never drew. The test then found six more hidden details, such as a red smear on a red guitar.
- **Rejected:** An AI that looks at screenshots (slower, sometimes busy, and it guesses; comparing pixels does not). Letting the writer describe objects freely.

### Telegram-style lines go back to the writer
- **Decision:** Where, last, secret and proof lines must be whole sentences: a third of the words must be small ones (the, a, my, was), as in the hand-made cases. Three free models may write, in order; a busy one rests for 15 minutes.
- **Why:** With the first writer busy, the backup wrote "11:02. Entry Hall. Stood eating bread." and every other check passed it.
- **Rejected:** Waiting for the first writer only (it was busy for hours). A fifth AI reader for style (counting words is free and always the same).

### The night's work runs on Juan's PC, and GitHub watches the site
- **Decision:** `casegen.tonight` keeps 21 days of cases in hand and stops before the site is touched if any step fails. A daily GitHub job checks the live site from outside and fails when a case cannot be played, an answer leaks, or under 7 days are left.
- **Why:** The voices need a graphics card, which free GitHub machines do not have. Three weeks in hand means a night with the PC off costs nothing.
- **Rejected:** The whole pipeline on GitHub (no voices, and the repo is public, so its logs could show answers). A paid voice service or cloud graphics card (no new money).

### One reader must give a verdict on every line
- **Decision:** A separate check (`casegen/grammar.py`) makes a free model say "ok" or what is wrong for each line, and an answer that skips lines is refused. The secret may be 17 words and the note 14, up from 13 and 11.
- **Why:** Seven rewritten cases passed every check, yet held lines like "hiding the slack net took his life". The limits were so tight that the writer dropped words, and the proofreader was never shown the notes. The new check found all 8 lines marked beforehand in the four cases it had read when this was written.
- **Rejected:** Adding "bad grammar" to the proofreader's list of faults (asked to look for faults it reports one or two; asked about each line it has to look at all of them). Mending the lines by hand.

## 2026-12-31

### Variety is a choice, not another check
- **Decision:** `casegen/variety.py` plans 40 crimes for each night and writes the one that shares least with the last ten cases. Three new ways to be caught inventing a sound and four new ways to prove the last talk were added, all with objects the game already draws.
- **Why:** Checks can only say no, so more of them push the factory towards the one case that always passes. Planning is free. Over 60 planned nights, likeness fell from 0.36 to 0.30 on average and from 0.47 to 0.36 on the worst night (measured with 24 crimes to choose from).
- **Rejected:** A rule that throws out a case too like the last (it wastes a night of writing). Looser fairness checks (the holes come back).

### A clock in a clue ticks, it does not strike
- **Decision:** The invented sound is a clock ticking, and the note on the clock says it has stopped.
- **Why:** The murder is never on the hour, so "it struck the hour" was false before anybody found the clock.
- **Rejected:** Moving the murder to the hour (it would be the same time every day).

### A late quibble about wording cannot sink a case
- **Decision:** At the last reading, "obscure" and "out of place" are let go if the readers have already passed that exact line and never called it that before (`casegen/taste.py`). Holes, contradictions, spoilers and bad grammar always count. When two readers object to one line, the serious objection is the one kept.
- **Why:** Free models are not the same twice. The radio case was thrown away at its fourth reading over three words the readers had passed three times. Under this rule it passed on its next try.
- **Rejected:** More rounds of repair (each round finds a new quibble). Dropping "obscure" altogether (Juan could not follow the tide case because of such words).

### The secret and the note must tell the same crime
- **Decision:** The proofreader also compares each person's secret with the note about it: same victim, same deed.
- **Why:** Ice station had a stoker in one and a mechanic in the other, and theatre a call boy and an usher. On 13 files the check flagged both, a third real one (harbour), and nothing in the other ten.
- **Rejected:** Matching words in code (a shorter telling is not a mistake).

### Each release has its own folder of code
- **Decision:** `casegen/release.py` puts the game's code in `v/<stamp>/`, and a page whose version is gone reloads itself once. The night asks the live site which cases are online, and gives an update two minutes to spread before the robot plays it.
- **Why:** Fifteen seconds after an update the robot got old and new files mixed, and the game did not start. A player with the page open could have had the same. A failed upload also used to leave a case marked as sent.
- **Rejected:** Longer browser caching (old files for longer). Asking players to refresh.

### Every AI reader has a backup, and GLM moves from writing to judging
- **Decision:** `casegen/readers.py` lists who reads a case, best first: Particle 1 with Flint 1.1 behind it, and Nemotron 3.5 Super VL with GLM 5.3 behind it. The two judges never share a model. GLM 5.3 is no longer a backup writer, so no model reads its own work.
- **Why:** During this night Nemotron 3.5 Super VL began answering "not found", and with no second judge no case could pass. On the 30 planted holes Particle caught 29 and blocked none of 12 good readings. GLM caught 7 of the 7 it could read before it was busy, Flint 5 of 6.
- **Rejected:** Going on with one judge (each misses something). Nemotron Lightning, Nemotron Nano Omni and Gemma 4 31B (mostly empty or busy answers; Lightning also missed 2 of 6). Paid models (no new money).

### A stubborn line changes hands; the crime is not thrown away
- **Decision:** A line the first writer gets wrong twice goes to the second writer. When four lines or fewer are left, they get four more goes. A secret the readers call too hard may change its word in capitals, together with the note and the admission built on it. Code turns a semicolon into a full stop. The judge now asks for "something ordinary" in the alibi activity, as the writer is told. A model that spends its whole answer thinking is asked once more.
- **Why:** In the first real unattended night none of the 7 finished tries was accepted. Six were dropped in the writing with one to four small slips left ("must contain last", a semicolon). The seventh met two rules nobody could satisfy: a sentence had to keep the word the judge objected to, and the writer and the judge were told different things about the same line.
- **Rejected:** Loosening the wording rules (they are there because a player could not follow clipped lines). Mending the lines by hand. Simply trying more cases a night (each one takes 5 to 70 minutes and would meet the same dead ends).
- **Correction to the entry above:** GLM 5.3 has by now caught 14 of the 14 planted holes it could read. It has not yet been measured on clean cases.

### Weak lines found by reading become rules, tried on old cases first
- **Decision:** Code now sends back an alibi that does not say which room, a line padded with filler words, three or more secrets that share a word, an opening that names the murder room, and a secret or note that needs a joining word. Lines the narrator speaks get every check. Each new rule is run over the older cases before it is kept.
- **Why:** The third unattended run (31 December) was the first to work: it wrote two cases, voiced them, put them online and played the live site. Both passed every check, yet reading them showed all of these faults. On the older cases the new rules flagged real faults in market, radio and mine, and a false alarm on "-ing" endings that was then allowed. The AI, not a person, rewrote the lines.
- **Rejected:** Judging variety with a pass mark (it would push every case towards the same shape; variety is steered when the crime is chosen). Asking the AI judges to catch these (they had passed them). Holding both cases back (they play on 11 and 12 January, so there was time to mend them).
