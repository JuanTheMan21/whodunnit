# The cartoon toolkit

A daily murder mystery built from one JSON file per case. No build step: characters, places and
props are drawn by code. `index.html` opens the app; `index.html?case=NAME` plays `case/NAME.json` alone.

## The locked format

| Part | Number | Rule |
|---|---|---|
| Suspects | 4 | each has a real motive, and tells one deliberate lie to hide it |
| Rooms | 3 | left, middle, right; the murder is in one of them |
| Questions | 3 | where were you / when did you last speak to the victim, and how was it / what did you see or hear. Each holds at least one lie |
| Lie-breakers | 4 | one per lie; for innocents it also shows the secret |
| Possible weapons | 3 | all look guilty; two are ruled out by their own text |
| The body | 1 | the time, a clue to the weapon, and the victim's list of secrets |
| No alibi | 2 | nothing clears them at the exact minute |
| Could reach the weapon | 2 | the killer is the only one on both lists |
| Time | 15 min | estimated by the checker for a careful first-time player |

After any lie breaks, the same three lines appear for that suspect: **Said**, **Really**
(alibi or no alibi) and **Hiding**. `src/file.js` decides them, whatever the lie was about.

## Files

| File | What it holds |
|---|---|
| `src/catalog.js` | the locked numbers, and every prop, colour and piece of furniture a case may use |
| `src/fair.js` | the fairness gate: `problems(case)` must be empty |
| `src/stage.js` | builds the place: a hand-made set (`"church"`) or a recipe of parts |
| `src/props.js`, `src/set.js`, `src/pieces.js`, `src/scenery.js` | the props, the furniture and the painted backdrops |
| `src/worlds.js` | ten worlds: rooms, furniture, outfits, victims and the sealed door of each |
| `src/people.js` | the eight suspects and the forty outfits they can wear |
| `src/details.js` | everything a clue may say is ON an object (a hat, a smear, a web, a note, a marked handkerchief), drawn |
| `src/shapes.js` | the wound and the part of each weapon that could make it, side by side on the board |
| `src/seal.js`, `src/server.js`, `src/ask.js` | splits a case into an open and a sealed half, and answers the player's guesses |
| `src/today.js`, `days.json` | which case is today's |
| `app/` | the app around the game: today, the stamp album, score, streak, sharing, sign-in (`supabase/README.md`) |
| `build/pictures.py` | Monty's poses and each case's poster, photographed from the game's own models |
| `src/layout.js` | the one floor plan every place shares |
| `src/opening.js` | makes the opening film from the case; `src/film.js` shoots it |
| `src/board.js`, `src/file.js` | case board, floor plan, suspect summaries, accusation |
| `src/cast.js`, `src/talk.js` | the characters, and how they move when they speak |
| `src/style.js` | colours, two-tone shading, and the ink: every object has a number, and a line is drawn wherever two numbers meet |
| `src/noel.js` | the game: cards, camera, saving. `chase.js` and `marks.js` hold those parts |

`flour.html` is the older style test on the same kit.

## Who does what

| Step | Done by | Why |
|---|---|---|
| The crime: who, where, when, every alibi, lie, clue and weapon | code, `casegen/plan.py` | logic is never left to a model |
| How it is solved | code, `casegen/patterns.py` | six different ways, never announced; the night job picks the one the stock has least of |
| The words | a model, `casegen/fill.py` | it fills about 50 blanks, each with its own word limit and banned words |
| The case file | code, `casegen/build.py` | the model never sees or writes JSON structure or code |
| Rules | code, `src/fair.js` | who can be proved where, one killer, fair clues, reading time |
| Meaning | two model judges, `casegen/judge.py` | each checks every line against the one fact it must carry; code decides what blocks |
| Backups | `casegen/readers.py` | each reader has a second model for when the first is offline. The two judges never share a model, and no reader is a writer |
| Reading | a proofreader, `casegen/proof.py` | compares lines with each other: a title that points at somebody, one minute described two ways, the same story told twice, odd words. The writer mends what any reader finds |
| Grammar | the ear, `casegen/grammar.py` | gives a verdict on every single line: missing small words, sentences that run together, who did what to whom. Bad lines go back to the writer |
| Variety | code, `casegen/variety.py` | plans 40 crimes a night (free) and writes the one least like the last ten. A choice, not a gate: it never rejects a case |
| Taste | code, `casegen/taste.py` | at the last reading, a new quibble about the wording of a line already passed is let go. Real faults never are |
| Words match pictures | code, `src/fair.js` then `test/drawn.py` | a clue may only mention a detail the case declares, and a declared detail must change the picture enough to be seen |
| Playing it | a robot, `test/noel.py` | film to arrest, phone and desktop, no errors, nothing off screen |
| A new world | a model, `casegen/world_form.py` | it picks rooms, colours, backdrops, furniture and clothes from menus. Every piece is already drawn, so a world is a new mix, never a new risk |
| People, furniture, animation | ready-made parts | the planner picks and mixes them: eight voices with four faces each, 42 costumes, and the actions in `src/acts.js`, which the writer must name in words |
| The room | code, `src/layout.js` and `src/stage.js` | furniture is stood up by its measured size; what does not fit is left out, and evidence always fits |
| The sky | `src/skies.js` | one per world, always night |
| The answers | the server, `src/seal.js` | `publish.py` splits each case in two; the page only gets the half with no answers in it |

**New world:** add a line to `THEMES` in `casegen/places.py`, run `python -m casegen.world_form NAME --model MODEL:free`, and
look at it with `test/world_shots.py`. The planner uses every world in `casegen/worlds/` and `src/worlds.js`. **New person:** a line and four faces in `src/people.js`, a look in `src/cast.js`, a voice in `build/voice.py`.
**New prop:** draw it in `src/props.js`, list its name in `catalog.js`, look at it on `props.html`; if it can kill, add it to
`casegen/weapons.py` with the worlds it belongs to. **New sky:** a line in `src/skies.js` (a test fails if a world has none).

## Every night, and every day

`python -m casegen.tonight` keeps 21 days of cases in hand: write, judge, play, photograph, record, build, put online, then play
today's case on the live site. A step that fails stops the night before the site is touched. It runs on the PC with the graphics
card, because the voices need one. `.github/workflows/watch.yml` looks at the live site from outside once a day, and fails (GitHub
sends an email) when today's case cannot be played, when the page holds an answer, or when under 7 days are left.

## When somebody finds a hole

1. **Is it wrong in one case, or could the factory do it again?** Nearly always the second. Mend the factory, never the case.
2. **Plant it.** Put the hole into a good case as a test (`test/fair.test.mjs` for logic, `backend/tests/` for words and plans,
   `test/drawn.py` for pictures) and see that today's checks miss it.
3. **Pick the lightest mend.** First a new choice or a better template, so the hole cannot be made. Then a check in code. A new
   question to an AI reader comes last: it is slow, and it can be wrong.
4. **Look at what it costs.** `python -m casegen.variety` must not go up, and a check that turns down more than about one good case
   in ten is too strict.
5. `python -m casegen.retouch` brings the finished cases up to the new rule.

## Commands

```bash
npx http-server web/toon -p 8091                      # play
node web/toon/src/fair.js web/toon/case/*.json        # are the cases fair, and how long do they take?
node --test web/toon/test/*.test.mjs                  # fairness, movement, flour days
python web/toon/test/noel.py SHOTS_DIR [desktop phone landscape] [case=fog-warning]
python web/toon/test/app.py SHOTS_DIR [phone short small] # every page of the app, into the game and back
python web/toon/test/noel_edges.py                    # film, stray taps, candles, replays, resuming
python web/toon/test/noel_chase.py                    # nobody may ever be stuck in the chase
python web/toon/test/play.py SHOTS_DIR                # the flour game
C:/Users/juant/Tools/qwen_tts/venv/Scripts/python web/toon/build/voice.py web/toon/case/NAME.json   # --recheck: redo lines in the wrong voice
python web/toon/test/world_shots.py OUT CASE.json          # photograph every room and suspect
python web/toon/test/overlap.py CASES.json                 # measure every object in every set: nothing may touch
python web/toon/test/overlap.py CASES.json --planted       # the same with a bug put in: it must fail
python web/toon/test/flicker.py SHOTS CASE.json phone       # step the game frame by frame: nothing may blink (--planted: must fail)
cd backend && python -m casegen.player CASE.json --model MODEL:free   # can a model solve it from the screen text alone?
cd backend && python -m casegen.nightly --until 30 --tries 12         # the night's work; needs the server above
cd backend && python -m casegen.retouch CASES.words --stock STOCK      # a rule changed: rewrite only the lines it affects
cd backend && python -m casegen.publish --first 2026-12-28 --voice    # record what is missing, build dist/
node web/toon/build/serve_dist.mjs 8092                # the finished site, served as the real host will
python web/toon/test/noel.py SHOTS_DIR phone port=8092        # play that one; fails if the page holds the answers
python web/toon/test/drawn.py [CASES.json]                  # can every detail be seen? (--blind: must report them all)
node web/toon/test/live.mjs                                 # is the real site well today?
cd backend && python -m casegen.tonight --look              # days in hand; without --look it does the night's work
cd backend && python -m casegen.measure OUT.jsonl --report            # how good the judges are
cd backend && python -m casegen.proof --exam CASE.words --model MODEL:free   # does the proofreader find planted mistakes?
cd backend && python -m casegen.report                                # how many cases passed, and why the rest failed
```

Limits: `fair.js` checks what the case declares. It cannot tell that a sentence implies something
nobody declared; that is what the judges are for, and `measure.py` says how often they miss. Sounds are CC0 (VCSL).
