-- Tunistream Supabase Schema
-- Run this in the Supabase SQL Editor after connecting Supabase via Vercel Storage.

-- 1. Per-user preferences (theme, language, future subtitle settings)
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  theme text not null default 'dark',
  language text not null default 'en',
  updated_at timestamptz not null default now()
);

-- 2. Bookmarks (replaces localStorage 'bookmarks')
create table if not exists public.bookmarks (
  user_id uuid not null references auth.users(id) on delete cascade,
  media_key text not null, -- e.g. 'm550' or 's1396'
  media_type text not null check (media_type in ('movie', 'series')),
  tmdb_id integer not null,
  created_at timestamptz not null default now(),
  primary key (user_id, media_key)
);

create index if not exists idx_bookmarks_user_created
  on public.bookmarks (user_id, created_at desc);

-- 3. Watch progress (replaces localStorage 'mediaData')
create table if not exists public.watch_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  media_key text not null, -- e.g. 'm550' or 's1396'
  media_type text not null check (media_type in ('movie', 'series')),
  tmdb_id integer not null,
  season_index integer not null default 0,  -- 0 for movies
  episode_index integer not null default 0, -- 0 for movies
  time_seconds integer not null default 0,
  progress_pct smallint not null default 0 check (progress_pct between 0 and 100),
  updated_at timestamptz not null default now(),
  primary key (user_id, media_key, season_index, episode_index)
);

create index if not exists idx_watch_progress_user_updated
  on public.watch_progress (user_id, updated_at desc);

-- Row Level Security (RLS)
alter table public.user_settings enable row level security;
alter table public.bookmarks enable row level security;
alter table public.watch_progress enable row level security;

drop policy if exists "Users manage own settings" on public.user_settings;
create policy "Users manage own settings" on public.user_settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own bookmarks" on public.bookmarks;
create policy "Users manage own bookmarks" on public.bookmarks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own watch progress" on public.watch_progress;
create policy "Users manage own watch progress" on public.watch_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
