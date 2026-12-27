# Accounts and scores

Supabase holds who is signed in, their solved cases, and anonymous counts. The game works without it.

## Switch it on, once

1. **Tables: done** on 27 December 2026, as `migrations/20261227175023_players.sql`. Later changes go in a new file.
2. **Key: done.** `web/toon/app/config.js` holds the *publishable* key, which is meant to be public. Never put the
   secret key there.
3. **Say where players come back to.** Authentication, URL Configuration: set Site URL to
   `https://whodunit-daily.pages.dev/`, and add the same address to Redirect URLs.
4. **Google.** In Google Cloud make an OAuth client of type "Web application", with
   `https://cymaaxxdsftxtvplbaef.supabase.co/auth/v1/callback` as its redirect address. Paste its ID and secret into
   Supabase under Authentication, Sign In / Providers, Google. The Google button shows itself once it is on.

Email links work without step 4, but Supabase's own mail service only sends a few an hour. It is for testing.

## See the funnel

In the SQL Editor:

```sql
select * from desk.funnel;
```

One row a day: visited, started, solved, shared, signed in, came back.

## What is not protected

The browser reports its own time and wrong guesses, so a determined person could send a false score.
