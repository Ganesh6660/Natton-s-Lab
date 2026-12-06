-- Natton's Lab database. Paste this whole file into Supabase → SQL Editor → Run.
-- Safe to run again: it only creates what is missing.
--
-- Only the game's server (Vercel, with the service key) can read or write these tables.
-- Row level security is on with no policies, so the public "anon" key can do nothing.

-- One row per round. The server keeps the whole round here (the deck, the clock, the points),
-- so the browser can't change it.
create table if not exists public.rounds (
  id         uuid primary key,
  mode       text not null check (mode in ('junior', 'pro')),
  status     text not null default 'playing' check (status in ('playing', 'over')),
  seq        integer not null default 0,          -- goes up on every write; stops two writes overwriting each other
  state      jsonb not null,
  points     integer not null default 0,
  molecules  integer not null default 0,
  ip_hash    text not null,                       -- one-way hash of the network address, for rate limits only
  created_at timestamptz not null default now(),
  ended_at   timestamptz
);
create index if not exists rounds_ip_created_idx on public.rounds (ip_hash, created_at);
create index if not exists rounds_created_idx on public.rounds (created_at);

-- The leaderboards (Junior and Pro). One row per saved round.
create table if not exists public.scores (
  id          bigint generated always as identity primary key,
  round_id    uuid not null unique references public.rounds (id) on delete cascade,
  mode        text not null check (mode in ('junior', 'pro')),
  name        text not null check (char_length(name) between 1 and 12),
  name_key    text not null,
  points      integer not null check (points > 0),
  molecules   integer not null check (molecules >= 0),
  best_streak integer not null default 0,
  misses      integer not null default 0,
  hints       integer not null default 0,
  created_at  timestamptz not null default now()
);
create index if not exists scores_rank_idx on public.scores (mode, points desc, molecules desc, misses asc, created_at asc);

-- Names the admin has blocked. name_key is the name in lower case without spaces, dots,
-- dashes or apostrophes, so "L.u c-ky" matches "lucky".
create table if not exists public.blocked_names (
  name_key   text primary key,
  name       text not null,
  created_at timestamptz not null default now()
);

alter table public.rounds enable row level security;
alter table public.scores enable row level security;
alter table public.blocked_names enable row level security;
revoke all on public.rounds, public.scores, public.blocked_names from anon, authenticated;

-- The game's server uses the service_role key. Newer Supabase projects don't give it access
-- to tables made here automatically, so grant it (and only it) what the game needs.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.rounds, public.scores, public.blocked_names to service_role;
grant usage, select on all sequences in schema public to service_role;

-- ---------- admin page (phase 3) ----------

-- Admin sign-in attempts, to slow down password guessing (10 wrong tries per 15 minutes per network).
create table if not exists public.admin_logins (
  id         bigint generated always as identity primary key,
  ip_hash    text not null,
  ok         boolean not null,
  created_at timestamptz not null default now()
);
create index if not exists admin_logins_ip_created_idx on public.admin_logins (ip_hash, created_at);
alter table public.admin_logins enable row level security;
revoke all on public.admin_logins from anon, authenticated;
grant select, insert, delete on public.admin_logins to service_role;
grant usage, select on all sequences in schema public to service_role;

-- Dashboard numbers: games today / this week / all time (days in India time), per mode,
-- average and best points, scores saved, and games per day for the last 14 days.
create or replace function public.admin_stats()
returns json
language sql
stable
set search_path = public
as $$
  with t as (select (now() at time zone 'Asia/Kolkata')::date as d),
  r as (
    select mode, points, (created_at at time zone 'Asia/Kolkata')::date as day
    from public.rounds where status = 'over'
  )
  select json_build_object(
    'gamesToday', count(r.day) filter (where r.day = t.d),
    'gamesWeek',  count(r.day) filter (where r.day > t.d - 7),
    'gamesAll',   count(r.day),
    'junior',     count(r.day) filter (where r.mode = 'junior'),
    'pro',        count(r.day) filter (where r.mode = 'pro'),
    'avgPoints',  coalesce(round(avg(r.points)), 0),
    'bestJunior', coalesce(max(r.points) filter (where r.mode = 'junior'), 0),
    'bestPro',    coalesce(max(r.points) filter (where r.mode = 'pro'), 0),
    'saved',      (select count(*) from public.scores),
    'perDay', (
      select json_agg(json_build_object('day', g.day, 'games', (select count(*) from r r2 where r2.day = g.day)) order by g.day)
      from (select (t.d - k) as day from generate_series(0, 13) k) g
    )
  )
  from t left join r on true
  group by t.d;
$$;

-- Per molecule and mode: how often it came up, was built, skipped or left unfinished,
-- the average build time, wrong mixes and hints. Read from each finished round's log.
create or replace function public.molecule_stats()
returns table (mode text, id text, shown bigint, built bigint, skipped bigint, unfinished bigint, avg_ms integer, wrong bigint, hinted bigint)
language sql
stable
set search_path = public
as $$
  select r.mode, e->>'id',
         count(*),
         count(*) filter (where e->>'r' = 'b'),
         count(*) filter (where e->>'r' = 's'),
         count(*) filter (where e->>'r' = 'u'),
         round(avg((e->>'ms')::int) filter (where e->>'r' = 'b'))::int,
         coalesce(sum((e->>'w')::int), 0),
         count(*) filter (where (e->>'h')::int > 0)
  from public.rounds r
  cross join lateral jsonb_array_elements(r.state->'log') e
  where r.status = 'over'
  group by r.mode, e->>'id';
$$;

revoke all on function public.admin_stats(), public.molecule_stats() from public, anon, authenticated;
grant execute on function public.admin_stats(), public.molecule_stats() to service_role;
