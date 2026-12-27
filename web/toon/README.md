# The cartoon toolkit

A daily murder mystery built from one JSON file per case. No build step: characters, places and
props are drawn by code. `index.html?case=NAME` plays `case/NAME.json`.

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
| `src/seal.js`, `src/server.js`, `src/ask.js` | splits a case into an open and a sealed half, and answers the player's guesses |
| `src/today.js`, `days.json` | which case is today's, streaks, and the text a player shares |
| `src/layout.js` | the one floor plan every place shares |
| `src/opening.js` | makes the opening film from the case; `src/film.js` shoots it |
| `src/board.js`, `src/file.js` | case board, floor plan, suspect summaries, accusation |
| `src/cast.js`, `src/talk.js` | the characters, and how they move when they speak |
| `src/style.js` | colours, two-step shading, ink outlines |
| `src/noel.js` | the game: cards, camera, saving. `chase.js` and `marks.js` hold those parts |

`flour.html` is the older style test on the same kit.

## Who does what

| Step | Done by | Why |
|---|---|---|
| The crime: who, where, when, every alibi, lie, clue and weapon | code, `casegen/plan.py` | logic is never left to a model |
| The words | a model, `casegen/fill.py` | it fills about 50 blanks, each with its own word limit and banned words |
| The case file | code, `casegen/build.py` | the model never sees or writes JSON structure or code |
| Rules | code, `src/fair.js` | who can be proved where, one killer, fair clues, reading time |
| Meaning | two model judges, `casegen/judge.py` | each checks every line against the one fact it must carry; code decides what blocks |
| Playing it | a robot, `test/noel.py` | film to arrest, phone and desktop, no errors, nothing off screen |
| A new world | a model, `casegen/world_form.py` | it picks rooms, colours, backdrops, furniture and clothes from menus. Every piece is already drawn, so a world is a new mix, never a new risk |
| People, furniture, animation | ready-made parts | the planner picks and mixes them, so every one has been looked at once and works for good |
| The answers | the server, `src/seal.js` | `publish.py` splits each case in two; the page only gets the half with no answers in it |

**New world:** add a line to `THEMES` in `casegen/places.py`, run `python -m casegen.world_form NAME --model MODEL:free`, and
look at it with `test/world_shots.py`. The planner uses every world in `casegen/worlds/` and `src/worlds.js`. **New person:** a line in `src/people.js`, a look in `src/cast.js`, a voice in `build/voice.py`.
**New prop:** draw it in `src/props.js`, list its name in `catalog.js`, and say what mark it leaves in
`casegen/gadgets.py`.

## Commands

```bash
npx http-server web/toon -p 8091                      # play
node web/toon/src/fair.js web/toon/case/*.json        # are the cases fair, and how long do they take?
node --test web/toon/test/*.test.mjs                  # fairness, movement, flour days
python web/toon/test/noel.py SHOTS_DIR [desktop phone landscape] [case=fog-warning]
python web/toon/test/noel_edges.py                    # film, stray taps, candles, replays, resuming
python web/toon/test/noel_chase.py                    # nobody may ever be stuck in the chase
python web/toon/test/play.py SHOTS_DIR                # the flour game
C:/Users/juant/Tools/qwen_tts/venv/Scripts/python web/toon/build/voice.py web/toon/case/NAME.json
python web/toon/test/world_shots.py OUT CASE.json          # photograph every room and suspect
cd backend && python -m casegen.nightly --until 30 --tries 12         # the night's work; needs the server above
cd backend && python -m casegen.publish --first 2026-12-28 --voice    # record what is missing, build dist/
node web/toon/build/serve_dist.mjs 8092                # the finished site, served as the real host will
python web/toon/test/noel.py SHOTS_DIR phone port=8092        # play that one; fails if the page holds the answers
cd backend && python -m casegen.measure OUT.jsonl --report            # how good the judges are
cd backend && python -m casegen.report                                # how many cases passed, and why the rest failed
```

Limits: `fair.js` checks what the case declares. It cannot tell that a sentence implies something
nobody declared; that is what the judges are for, and `measure.py` says how often they miss. Sounds are CC0 (VCSL).
