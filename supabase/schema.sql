-- Run this once in your Supabase Dashboard -> SQL Editor
-- Enables open-collaboration live sync for WWMOPS War Map & Roster Sheet

create table if not exists public.war_boards (
  room_id text primary key,
  state jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by text
);

alter table public.war_boards enable row level security;

drop policy if exists "Open read" on public.war_boards;
create policy "Open read"
  on public.war_boards for select
  using (true);

drop policy if exists "Open insert" on public.war_boards;
create policy "Open insert"
  on public.war_boards for insert
  with check (true);

drop policy if exists "Open update" on public.war_boards;
create policy "Open update"
  on public.war_boards for update
  using (true);

alter publication supabase_realtime add table public.war_boards;
