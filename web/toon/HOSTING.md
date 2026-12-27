# Putting the game online

The finished site is the `dist/` folder: static files in `dist/site`, plus one small function in `dist/functions`
that holds the answers and checks the player's guesses. Cloudflare Pages runs both.

## Once

1. Make a free Cloudflare account at https://dash.cloudflare.com/sign-up.
2. Sign this PC in. A browser window opens for you to approve it:

```powershell
npx wrangler login
```

Accounts and scores have their own setup: see `supabase/README.md`.

## Every time there are new cases

1. Take each new case's pictures (with `npx http-server web/toon -p 8091` running):

```powershell
python web/toon/build/pictures.py cases casegen_out/drafts
```

2. Build the site. `--first` is the launch day; after the first build it is remembered and cannot move:

```powershell
cd backend; python -m casegen.publish --first 2026-12-28 --voice --stock ../casegen_out/drafts
```

3. Upload it. Run this from the `dist` folder, because that is where Cloudflare looks for `functions`:

```powershell
cd dist; npx wrangler pages deploy site --project-name whodunit-daily --branch main
```

The game has been live at https://whodunit-daily.pages.dev since 28 December 2026. To have the robot play the real one:

```powershell
python web/toon/test/noel.py casegen_out/live phone case=beach-4000 port=https://whodunit-daily.pages.dev/
```

## What is and is not protected

- The page never holds the killer, the weapon, which exhibit breaks which lie, the confessions, or their recordings.
- The rest of every case in the calendar can be downloaded early by somebody who goes looking for it.
- A determined person could still script every possible guess against the function. Nothing stops that today.

## Try it on this PC first

```powershell
node web/toon/build/serve_dist.mjs 8092
```
