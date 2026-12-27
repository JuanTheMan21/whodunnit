-- What the app remembers. Three small tables, none of which a browser can read freely:
--   results  a signed-in player's solved cases. Each player can only ever see and add their own.
--   plays    one line per device per case, with no name, so a player can be told how they compare.
--   steps    how far each device got each day, to see where people give up. Only the owner reads it.
-- Browsers reach plays and steps through the functions at the bottom, never directly.

-- Kept the same as score() in web/toon/app/progress.js, and tested against it.
create function public.score(secs int, lost int) returns int
language sql immutable parallel safe set search_path = ''
as $$ select greatest(300, 1000 - 75 * lost - 10 * greatest(0, secs / 60 - 10)) $$;

create table public.results (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  case_id text not null check (case_id ~ '^[a-z0-9-]{3,40}$'),
  day int check (day between 1 and 100000), -- set only when it was solved on its own day, so it counts for the streak
  secs int not null check (secs between 1 and 86400),
  lost int not null check (lost between 0 and 500),
  score int generated always as (public.score(secs, lost)) stored,
  solved_at timestamptz not null default now(),
  primary key (user_id, case_id)
);
alter table public.results enable row level security;
revoke all on public.results from anon, authenticated;
grant select on public.results to authenticated;
grant insert (case_id, day, secs, lost, solved_at) on public.results to authenticated;
create policy "see your own" on public.results for select to authenticated using ((select auth.uid()) = user_id);
create policy "add your own" on public.results for insert to authenticated with check ((select auth.uid()) = user_id);

create table public.plays (
  device uuid not null,
  case_id text not null check (case_id ~ '^[a-z0-9-]{3,40}$'),
  secs int not null check (secs between 1 and 86400),
  lost int not null check (lost between 0 and 500),
  score int generated always as (public.score(secs, lost)) stored,
  solved_at timestamptz not null default now(),
  primary key (device, case_id)
);
create index plays_by_case on public.plays (case_id, score);
alter table public.plays enable row level security;
revoke all on public.plays from anon, authenticated;

create table public.steps (
  device uuid not null,
  day date not null default current_date,
  step text not null check (step in ('visit', 'play', 'solve', 'share', 'ask_signin', 'signin')),
  primary key (day, device, step)
);
alter table public.steps enable row level security;
revoke all on public.steps from anon, authenticated;

-- A device finished a case. Its first result stands. Returns how many others played, and how many it beat.
create function public.finish(device uuid, case_id text, secs int, lost int) returns json
language plpgsql security definer set search_path = ''
as $$
declare mine int;
begin
  insert into public.plays (device, case_id, secs, lost) values (finish.device, finish.case_id, finish.secs, finish.lost)
  on conflict do nothing;
  select p.score into mine from public.plays p where p.device = finish.device and p.case_id = finish.case_id;
  return (select json_build_object('others', count(*), 'beaten', count(*) filter (where p.score < mine))
          from public.plays p where p.case_id = finish.case_id and p.device <> finish.device);
end $$;

create function public.note(device uuid, step text) returns void
language sql security definer set search_path = ''
as $$ insert into public.steps (device, step) values (note.device, note.step) on conflict do nothing $$;

-- A signed-in player removes their account; their results go with it.
create function public.forget_me() returns void
language sql security definer set search_path = ''
as $$ delete from auth.users where id = (select auth.uid()) $$;

revoke execute on function public.finish, public.note, public.forget_me from public, anon, authenticated;
grant execute on function public.finish, public.note to anon, authenticated;
grant execute on function public.forget_me to authenticated;

-- For the owner, in the Supabase SQL editor: select * from desk.funnel;
create schema desk;
revoke all on schema desk from public, anon, authenticated;
create view desk.funnel as
select day,
  count(*) filter (where step = 'visit') as visited,
  count(*) filter (where step = 'play') as started,
  count(*) filter (where step = 'solve') as solved,
  count(*) filter (where step = 'share') as shared,
  count(*) filter (where step = 'signin') as signed_in,
  count(*) filter (where step = 'visit' and exists (
    select 1 from public.steps y where y.device = s.device and y.day < s.day)) as came_back
from public.steps s group by day order by day desc;
