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
