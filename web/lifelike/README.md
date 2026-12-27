# Station Two: the 3D test piece

One room, one suspect, one lie. It exists to answer one question: do players prefer this to the 2D game?

```bash
npx http-server web/lifelike -p 8090                      # play at http://localhost:8090
node --test web/lifelike/test/rules.test.mjs              # game rules
node web/checker/check_world.mjs web/lifelike/case/slice.json   # does the story hold together?
python web/lifelike/test/play.py SHOTS_DIR                # plays it in Chrome on 3 screen sizes (server must be running)
```

`case/slice.json` holds every word and the answer. `src/` is the page (Three.js). `build/` makes the assets.

## Rebuilding the assets

Needs Blender 5.3 with the MPFB extension, ffmpeg, Python with numpy and Pillow, and the downloaded sources below.
`CACHE`, `MPFB`, `VCSL` and `WORK` are folders outside the repo.

| Step | Command |
|---|---|
| Sheet texture | `python build/sheet.py WORK` |
| Kitchen | `blender -b -P build/kitchen.py -- CACHE WORK` |
| Baked light | `blender -b WORK/kitchen.blend -P build/bake.py -- BAKE [GROUP ...]`, then `blender -b -P build/pack.py -- light BAKE` |
| Emran | `blender -b -P build/emran.py -- MPFB CACHE WORK`, then `blender -b WORK/emran.blend -P build/export_emran.py -- EMRAN` |
| Pack for the web | `python build/pack.py web BAKE EMRAN assets` |
| Voices | `web/voices/.venv_cb/Scripts/python build/voice.py`, then `python build/lipsync.py case/slice.json assets/voice` |
| Sound | `python build/sound.py VCSL assets/sound` |

## Where things came from

| What | Source | Licence |
|---|---|---|
| Kitchen props, tiles, cloth | [Poly Haven](https://polyhaven.com) | CC0 |
| Emran's body, face shapes, clothes | [MPFB / MakeHuman](https://static.makehumancommunity.org) asset packs | CC0 |
| Music, room tone, effects | [VCSL](https://github.com/sgossner/VCSL) recordings of real instruments, mixed by `build/sound.py` | CC0 |
| Cooker, rolling pin, sheet, set, bandana, apron | modelled in `build/` | ours |
| Voices | generated locally with Chatterbox | see `web/voices` |
