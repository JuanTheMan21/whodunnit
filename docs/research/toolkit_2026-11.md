# WHODUNIT toolkit research, 2026-11-18

Method: web search only (secondary sources mostly). Anything not confirmed on an official repo or
model card is tagged **UNVERIFIED**. Licenses below must be re-checked against the repo's LICENSE
file before any shipping decision. Format context: `docs/proposals/daily_format_v1.md` (4 suspects,
nightly generation, ~$0 budget, OpenRouter free tier only).

## Recommended stack

| Area | Pick | License | Cost | Why |
|---|---|---|---|---|
| TTS (suspects + narrator) | **Kokoro-82M**, pre-rendered nightly in GitHub Actions on CPU; kokoro-js as optional in-browser fallback | Apache 2.0 (weights + kokoro-js) | $0 | Only option that is Apache, small (82M), CPU-fast, and has enough preset voices for 4 suspects + narrator. Weak on emotion control, so lean on text and pacing. Chatterbox (MIT) is the upgrade if emotion matters and a GPU is available. |
| TTS runner-up | Chatterbox (MIT) or Qwen3-TTS (Apache 2.0, text-described voices) | MIT / Apache 2.0 | $0, needs GPU | Spike only; GH Actions has no free GPU. |
| Eval harness | **promptfoo** for the nightly gate (YAML, `llm-rubric`, OpenRouter provider) plus our deterministic validator as ground truth | MIT (UNVERIFIED, check repo) | $0 | Runs in CI, OpenRouter native, rubric + assert mix. |
| Eval alt | Inspect AI | MIT | $0 | Python-native if we outgrow YAML; heavier. |
| Observability | Langfuse cloud free tier (optional) | MIT core (UNVERIFIED) | $0 tier | Only if we want traces of nightly runs. Not needed for v1. |
| Guardrails | **Own deterministic spoiler/leak check** (string + id match against server-only fields) + one cheap LLM safety pass; skip heavy frameworks | n/a | $0 | Spoiler leaks are exact-match problems. Llama Guard / ShieldGemma are gated, restrictive licenses. |
| Uniqueness proof | **OR-Tools CP-SAT, via CPMpy** (`solveAll`) | Apache 2.0 (CP-SAT, UNVERIFIED for CPMpy) | $0 | Mature, Python, enumerates solutions; fits the "exactly one killer" check. Z3 is the fallback for logic-heavy rules. |
| Structured output | **Instructor** (Pydantic validation + retry) over OpenRouter; PydanticAI only if we add agents | MIT (UNVERIFIED) | $0 | We already use Pydantic `Case`. Outlines needs logit access, so it does not fit a hosted API. |
| Portraits / rooms | **FLUX.2 klein 4B** (Apache 2.0) or FLUX.1 schnell (Apache 2.0, UNVERIFIED this session), run locally/offline once per art set | Apache 2.0 | $0 (own GPU) | Only clearly commercial-safe FLUX tier. 9B and dev are non-commercial. |
| Character consistency | Fixed prompt template + LoRA trained on a house style (spike); IP-Adapter/PuLID licenses UNVERIFIED | varies | $0 | Do not generate portraits nightly; generate a reusable pool and reuse. |
| Background removal | BiRefNet (license UNVERIFIED, believed MIT) or `rembg`; **avoid RMBG-2.0** | CC BY-NC 4.0 for RMBG-2.0 | $0 | RMBG-2.0 is non-commercial. |
| Music / SFX | Pre-made CC0 / licensed library for v1; Stable Audio Open as spike | Stability Community License (<$1M revenue) | $0 | MusicGen weights are CC-BY-NC, so no. |
| Intro video | HyperFrames (already chosen) | UNVERIFIED | $0 | Matches the 5-clip intro; render in CI. |
| Analytics / flags | PostHog Cloud free (1M events, 1M flag requests / mo) | MIT core (UNVERIFIED) | $0 | Feature flags allow testing OD-1..OD-5 formats on real players. |
| Errors | Sentry Developer plan (about 5K errors / mo, 1 user) | FSL/BSL-style (UNVERIFIED) | $0 | Fine for a prototype. |
| Mobile | Capacitor + official Haptics plugin; native audio plugin only if web audio is flaky on iOS | MIT (UNVERIFIED) | $0 | Cheap polish. |

Free-tier hazard that cuts across everything: OpenRouter `:free` models are reported at 20 requests per
minute and about 50 per day (about 1,000 per day after buying >= $10 of credits), and free models rotate
out without notice. Nightly generation plus a judge pass plus retries can exceed 50/day. Budget the call
count first (see Risks).

---

## 1. TTS for suspect voices

Requirement: 4 clearly distinct suspect voices plus a narrator per case, pre-rendered overnight
(lines are known text, so streaming latency does not matter) and ideally playable offline in the browser.

| Option | License | Quality / voices | CPU / browser | Size | Verdict |
|---|---|---|---|---|---|
| **Kokoro-82M** | Apache 2.0 (sources agree; check model card). Training-data terms: UNVERIFIED | Clean, natural narration; source counts disagree (28-54 voices across 8-9 languages), so count them from the model card. Little emotion control | CPU yes; `kokoro-js` runs via Transformers.js with WebGPU and WASM fallback | 82M params (ONNX quantised variants smaller) | **Default pick.** One aggregator flags that browser ports' phonemizer derives from espeak-ng (GPL-3.0). UNVERIFIED whether kokoro-js ships that. Spike this before bundling in the client. |
| **Chatterbox** (Resemble AI) | MIT | Strong zero-shot cloning from ~10 s of reference audio; has an emotion exaggeration control (UNVERIFIED in detail); newer multilingual variant | Wants a GPU for reasonable speed; CPU slow (UNVERIFIED) | ~0.5B (UNVERIFIED) | Best quality/emotion/licence combo if we can render on a GPU box. Cloned voices need reference clips we own. |
| **Qwen3-TTS** (Alibaba, Jan 2026) | Apache 2.0 | "Voice design" from a text description (good for "gruff dockworker"); 0.6B and 1.7B | Mainly CUDA per sources; CPU UNVERIFIED | 0.6B / 1.7B | 2026 newcomer worth a spike for per-suspect voice design. |
| **Kitten TTS v0.8** | Apache 2.0 for repo and v0.8 ONNX weights. A later "KittenTTS 2" ships under a Stellon Labs Community License, not open source, so pin v0.8 | 8 preset voices (4M/4F); lower fidelity than Kokoro | CPU only, ONNX | 14-15M params; 25 MB (int8) to 80 MB | Good tiny in-browser fallback; fewer voices than Kokoro. |
| **Piper** | Original rhasspy/piper is MIT but archived Oct 2025. Active `OHF-Voice/piper1-gpl` is **GPL-3.0** (embeds eSpeak NG). Voice packs have individual licenses | Robotic next to Kokoro, many languages | Very fast on CPU, Raspberry Pi class | Small | Skip: GPL plus voice-pack licensing risk, worse quality. |
| **Dia 1.6B** (Nari) | Apache 2.0 | Multi-speaker dialogue with non-verbal tags (laughs, coughs) | GPU preferred (UNVERIFIED) | 1.6B | Interesting for interrogation scenes; spike only. |
| **Sesame CSM-1B** | Apache 2.0 per one blog (UNVERIFIED, check repo) | Conversational prosody | GPU | 1B | Skip for v1. |
| **Orpheus** | Licence not confirmed (**UNVERIFIED**) | Emotive tags | GPU | ~750M | Skip until licence confirmed. |
| **F5-TTS** | Code permissive; weights reported CC-BY-NC 4.0 (UNVERIFIED) | Good cloning | GPU | ~0.3B | Skip: non-commercial. |
| **XTTS v2 (Coqui)** | CPML, non-commercial; company defunct | Good | GPU/CPU slow | ~1.8B | Skip. |
| Kyutai Pocket TTS | UNVERIFIED | English, 100M, CPU/mobile | CPU | 100M | Worth a look as a Kokoro alternative. |
| VibeVoice (Microsoft) | A ranking flagged "MIT (withdrawn)" | Long-form multi-speaker | GPU | n/a | Skip until status clarified. |

**Is Kokoro the best for us?** For a $0, CPU-only nightly job with a clean licence, yes. It loses to Chatterbox
and Qwen3-TTS on emotional range and voice design, but both want a GPU we do not have in free GitHub Actions.

Practical recipe: pick 4 distinct Kokoro voices (mix gender and accent, e.g. US and UK) and a fixed narrator
voice; assign them deterministically from a hash of `case_id` so a case always sounds the same; vary speed
slightly per suspect; pre-render to Opus/MP3 at generation time and store in Supabase storage so clients
download audio instead of running a model. Keep kokoro-js as an offline fallback only if the audio payload
(12 statements x 4 suspects, ~50 clips) proves too heavy.

Sources: [Kokoro / kokoro-js on npm](https://npmjs.com/package/kokoro-js), [kokoro-js README](https://app.unpkg.com/kokoro-js@1.2.1/files/README.md),
[Kitten TTS repo](https://github.com/KittenML/KittenTTS), [Piper license change (piper1-gpl release)](https://newreleases.io/project/github/OHF-Voice/piper1-gpl/release/v1.3.0),
[Piper vs Kokoro](https://www.promptquorum.com/power-local-llm/piper-vs-kokoro-tts), [Qwen3-TTS release](https://comfyui-wiki.com/en/news/2026-01-22-alibaba-qwen3-tts-release),
[Dia 1.6B card](https://huggingface.co/nari-labs/Dia-1.6B/blob/refs%2Fpr%2F46/README.md), [Dia vs Sesame](https://codersera.com/blog/nari-dia-1-6b-vs-sesame-csm-1b-which-is-the-best-tts),
[TTS comparison, March 2026](https://codesota.com/guides/tts-models), [open-source TTS 2026 overview](https://findskill.ai/blog/best-open-source-tts-2026/),
[on-device TTS survey](https://getstream.io/blog/best-on-device-tts-models/).

---

## 2. Evals and guardrails

Needs: a nightly gate that rejects cases that are unfair, unsafe, or leak the solution, using free OpenRouter
judges. Core principle: **the deterministic validator is the arbiter of fairness; LLM judges only cover what
code cannot (tone, plausibility, prose quality, soft spoilers).**

### Eval frameworks

| Tool | License | Fit | Notes |
|---|---|---|---|
| **promptfoo** | MIT (UNVERIFIED, check repo) | Best CI fit: YAML tests, `llm-rubric`, `--grader` override, native `openrouter:<model>` provider | Node CLI; can be called from Python via subprocess. Default grader is a paid OpenAI model, so override it. Docs: [llm-rubric](https://www.promptfoo.dev/docs/configuration/expected-outputs/model-graded/llm-rubric/), [OpenRouter provider](https://www.promptfoo.dev/docs/providers/openrouter/) |
| **Inspect AI** | MIT | Python-native tasks, scorers, model-graded scoring; good for agentic playtests | More ceremony than promptfoo. [Overview](https://interoperable-europe.ec.europa.eu/collection/open-source-observatory-osor/news/inspect-uk-government-backed-open-source-ai-testing-platform) |
| DeepEval | Apache 2.0 (UNVERIFIED) | pytest-style metrics, G-Eval | Nothing searched this session; metrics default to OpenAI-style judges. UNVERIFIED fit |
| Ragas | Apache 2.0 (UNVERIFIED) | RAG-specific metrics | Poor fit: our RAG is only flavour, never player-facing |
| OpenAI Evals | MIT (UNVERIFIED) | Legacy | Skip |
| Langfuse / Phoenix | MIT core / Elastic-style (UNVERIFIED) | Tracing and dataset UI | Optional observability, not a gate |
| OpenRouter's own tutorial | n/a | [LLM-as-judge](https://openrouter.ai/blog/tutorials/llm-as-a-judge-evaluate-ai-agents/), [gate PRs on evals in CI](https://openrouter.ai/blog/tutorials/how-to-gate-pull-requests-on-llm-evals-in-ci/) | Useful reference pattern |

Pick: **promptfoo** for the nightly gate and for prompt-regression tests, with our `agent-regression-evals`
project skill covering pass@k / pass^k statistics. Inspect AI as the escape hatch.

### Guardrail libraries

| Tool | License | Use for us |
|---|---|---|
| Llama Guard 4 12B | Llama 4 Community License (gated) | Content-safety classifier; heavy, gated, licence adds terms. Optional |
| ShieldGemma | Gemma terms (gated) | Same; optional |
| LLM Guard | MIT (UNVERIFIED) | Input/output scanners; aimed at chatbots, overkill |
| NeMo Guardrails | Apache 2.0 (UNVERIFIED) | Dialogue rails; overkill for a batch pipeline |
| Guardrails AI | Apache 2.0 (UNVERIFIED) | Validators on structured output; overlaps Instructor + Pydantic |

Recommendation: do **not** adopt a guardrail framework for v1. The CLAUDE.md hard rules (server-only fields
never in a payload) are enforceable with a deterministic test: serialise every player-facing payload and assert
no `killer_id`, `true_timeline`, `alibi*`, or `cover_story_hole` value (or distinctive substring of it) appears.
Add one cheap safety/tone judge call per case (violence level, slurs, real people) via a free model. Revisit
Llama Guard only if user-submitted text ever enters the game.

### Keeping LLM judges honest

1. **Calibrate against ground truth.** Build a golden set: cases the validator proved fair plus hand-broken variants
   (leaked killer, missing exhibit, non-unique solution). Report judge precision/recall against the validator,
   and fail the pipeline if judge-vs-validator agreement drops.
2. **Rubric, not vibes.** Binary or 1-4 scores per criterion, with the criterion text and a worked example.
3. **Pairwise for taste.** For "which of two intros reads better" use pairwise with order swapped; discard
   inconsistent verdicts.
4. **Different model family from the generator** (do not let Nemotron grade Nemotron where avoidable), and
   repeat each judgement 3x, taking the majority.
5. **Report API failures separately from judgement failures** (repo hard rule). 429s are not rejections.
6. **Never let a judge override a validator fail.** Judges can add rejections, not remove them.

---

## 3. Case-generation correctness

### Solvers for the uniqueness proof

| Tool | License | Fit | Notes |
|---|---|---|---|
| **OR-Tools CP-SAT** | Apache 2.0 (UNVERIFIED this session) | Finite-domain models: suspect x room x weapon x mark assignments; `enumerate_all_solutions` | Enumeration cost grows with solutions, but our domains are tiny (4 suspects, 4 rooms, 3 choices). [CP-SAT docs](https://developers.google.com/optimization/cp/cp_solver), [enumeration discussion](https://github.com/google/or-tools/discussions/4223) |
| **CPMpy** | Apache 2.0 (UNVERIFIED) | Pythonic modelling on top of CP-SAT or Z3; `solveAll()` returns a count, so "count == 1" is the uniqueness check | [Docs](https://cpmpy.readthedocs.io/), [multiple solutions](https://cpmpy.readthedocs.io/en/latest/multiple_solutions.html) |
| Z3 | MIT (UNVERIFIED) | Good for richer logic (statements as implications); uniqueness via blocking clause | Slower for enumeration |
| clingo / ASP | MIT (UNVERIFIED) | Elegant for "stable model count == 1" rules; extra language to learn | No search results on this; UNVERIFIED |

Important: the format's five fairness rules (face-value-only has no unique match; innocents' proofs alone do
not single out the killer; every wrong choice appears in the intro) are *counting* checks over a very small
space. Brute force in plain Python over 4x4x3x3 combinations is probably enough and has no dependency. Use
CPMpy/CP-SAT only if the model grows (e.g. 12 statements with truth assignments, "exactly one lie per suspect"
encoded as constraints, enumerated over 2^12 truth patterns). **Spike: write rule 2 and rule 3 both ways and diff.**

### Structured output

| Tool | License | Fit |
|---|---|---|
| **Instructor** | MIT (UNVERIFIED) | Wraps any OpenAI-compatible client (OpenRouter works), validates with Pydantic, retries with the error message. Fits our existing models |
| PydanticAI | MIT (UNVERIFIED) | Agent framework with typed outputs; use if we add tool-calling agents |
| Outlines | Apache 2.0 (UNVERIFIED) | Token-level constrained decoding needs logit access, so it is for self-hosted models, not OpenRouter |
| BAML | Apache 2.0 (UNVERIFIED) | Own DSL, tolerant parser that repairs malformed output without retrying; strong for weak models, extra tooling |

Sources: [Instructor vs Outlines vs BAML vs Pydantic AI (2026)](https://andrew.ooo/answers/instructor-vs-outlines-vs-baml-vs-pydantic-ai-structured-output-2026/),
[top 5 structured output libraries 2026](https://dev.to/thedailyagent/top-5-structured-output-libraries-for-llms-in-2026-48g0),
[codecut comparison](https://codecut.ai/structured-llm-outputs-tools-comparison/).
Pick Instructor first. Whether OpenRouter free variants support JSON-schema `response_format` is **UNVERIFIED**,
and matters: if not, Instructor's retry-on-validation-error mode (or BAML's tolerant parser) is the fallback.

Generation pattern that complements the solver: generate the **logic skeleton** (who, where, what, mark, lies,
exhibits) first as strict JSON, solve and validate it, and only then ask the LLM for prose. This keeps prose
failures from invalidating solved logic.

---

## 4. Art and media

Constraint: licences must allow a commercial store release; budget $0.

### Image models

| Option | License | Notes |
|---|---|---|
| **FLUX.2 klein 4B** | Apache 2.0 (BFL model card) | Sub-second class generation per BFL; the only FLUX.2 tier with an Apache licence. [Card](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B) |
| FLUX.2 klein 9B / FLUX dev | FLUX Non-Commercial; commercial needs BFL licence or API | [BFL help](https://help.bfl.ai/articles/7108141705-can-i-run-or-fine-tune-flux-2-klein-locally). Third-party blogs claim outputs are commercial; trust BFL |
| FLUX.1 schnell | Apache 2.0 (widely reported; not confirmed this session, **UNVERIFIED**) | Older, well supported, hosted free endpoints exist |
| SDXL / Illustrious | Model-specific (CreativeML OpenRAIL++ for SDXL; Illustrious variants differ), **UNVERIFIED** | Large LoRA ecosystem; check each checkpoint |
| Hosted free options | n/a | Together lists a free FLUX.1 schnell endpoint, other vendors offer capped credits; terms unstable, treat as one-off. [Roundup](https://toolfreebie.com/?p=333), [Together](https://together.ai/models/flux-1-schnell) |

Consistency methods: IP-Adapter, PuLID and LoRA training all exist; licences for PuLID-FLUX and IP-Adapter are
**UNVERIFIED** (InsightFace-derived components in face methods often carry non-commercial terms). Safest path:
a style LoRA trained on our own outputs plus a rigid prompt template ("same art style, portrait, 3/4 view,
flat background"), generating a **reusable pool** of ~40-60 portraits tagged by role/age/vibe, not new art nightly.
Cases then pick from the pool, which also makes the intro render deterministic. Rooms the same way: a pool of
room archetypes, 4 drawn per case.

Background removal: RMBG-2.0 is **CC BY-NC 4.0** (commercial needs a BRIA agreement), so avoid.
BiRefNet (the base architecture) is believed MIT, **UNVERIFIED**; `rembg` also an option, licence UNVERIFIED.
[RMBG-2.0 card](https://huggingface.co/briaai/rmbg-2.0).

### Music and SFX

| Option | License | Verdict |
|---|---|---|
| MusicGen (Meta) | Code MIT, **weights CC-BY-NC 4.0** | No for commercial |
| Stable Audio Open 1.0 | Stability AI Community License: free commercial under $1M revenue, enterprise licence above | Possible. Check attribution/terms. [Card](https://huggingface.co/stabilityai/stable-audio-open-1.0) |
| Stable Audio 3.0 (May 2026) | Reported enterprise licence above $1M ARR; open-weights terms UNVERIFIED | [Report](https://www.digitalmusicnews.com/2026/05/21/stability-ai-3-0-release/) |
| CC0 libraries (freesound CC0, Kenney, OpenGameArt CC0) | CC0 | **Pick for v1**; zero legal risk |

Loop of 2-3 ambient tracks and ~10 UI/stinger SFX is enough; generate once, not nightly.

---

## 5. Other leverage

| Area | Pick | Notes |
|---|---|---|
| Animation (UI) | Motion (framer-motion successor) / GSAP for UI; Rive for interactive stamp / strike effects | GSAP is free for standard use after Webflow's acquisition (UNVERIFIED current terms). Rive runtime is MIT (UNVERIFIED); editor free tier UNVERIFIED. Lottie is fine for one-off icons |
| Intro video | HyperFrames, rendered in CI, text left live in HTML | Already decided |
| Analytics + flags | PostHog Cloud free: 1M events and 1M flag requests per month; dropped silently over quota. [Pricing](https://posthog.com/pricing) | Use flags to A/B the OD format variants |
| Errors | Sentry Developer: 1 user, ~5K errors/mo, 14-day retention (some sources conflict on numbers). [Pricing](https://sentry.io/pricing/?utm_category=ai) | Fine for launch; Capacitor SDK exists (UNVERIFIED) |
| Mobile | `@capacitor/haptics` for strike/confirm feedback; `@capacitor/share` for the spoiler-free grid | Official plugins; versions UNVERIFIED |
| Share card | Emoji grid text first; OG image later via Satori | Cheap, matches Wordle pattern |
| Backend free tiers | Supabase free (planned): store case JSON + audio + images; Cron by GitHub Actions | Free project pauses after inactivity (UNVERIFIED), so the nightly job doubles as keep-alive |
| Case archive / determinism | Seed everything from the date; commit each night's case JSON to a data branch | Debuggable, replayable |
| Accessibility | Transcripts of all TTS lines are already the on-screen text; add reduced-motion paths | Needed for store review as well |

---

## Risks and unknowns to spike

Ordered by how badly they hurt the nightly pipeline.

1. **OpenRouter free-tier budget.** Reported 20 RPM and about 50 requests/day (about 1,000 with $10 credit); free models rotate out.
   Count calls per night: generate (+retries) + judge (3x) + safety. Spike: instrument one night, then decide on
   the $10 top-up (cheap insurance, but it breaks "$0"; flag to Juan). Sources: [OpenRouter free LLM APIs](https://openrouter.ai/blog/tutorials/free-llm-apis-compared/),
   [TrueFoundry on limits](https://www.truefoundry.com/es/blog/openrouter-rate-limits-your-free-tier-depends-on-what-youve-already-paid).
2. **JSON-schema support on the free Nemotron variant** (UNVERIFIED). Decides Instructor mode and retry cost.
3. **Judge reliability.** Run the golden-set calibration (section 2) before trusting any judge-based rejection.
4. **Solver vs brute force.** Prove rules 2-4 both ways; keep whichever is smaller. Probably brute force.
5. **Kokoro voice distinctness.** Render 4 voices x same sentence; check with a blind listening test or speaker-embedding
   distance. Also read the Kokoro model card for training-data and voice-pack terms, and check whether
   kokoro-js bundles an espeak-ng-derived GPL phonemizer (client distribution implication).
6. **TTS GPU gap.** If Kokoro's flat emotion hurts the interrogations, evaluate Chatterbox / Qwen3-TTS on a one-off
   GPU (local or free Colab/Kaggle, ToS UNVERIFIED) and cache; GitHub-hosted runners have no free GPU.
7. **Audio payload size** (about 50 clips per case) vs client download budget on mobile; test Opus at low bitrate.
8. **Image licences.** Confirm FLUX.1 schnell Apache 2.0 on the repo, and the licences of any face-consistency
   method before building a pipeline on it.
9. **Licence audit.** Every row marked UNVERIFIED (promptfoo, Instructor, CPMpy, PostHog, Sentry, Rive, GSAP,
   BiRefNet, HyperFrames) needs a LICENSE read before a store release.
10. **Sources are mostly third-party blogs** and aggregators. They disagree on voice counts, file sizes and
    quota numbers; treat numbers as ballpark.
