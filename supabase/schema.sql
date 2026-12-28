-- Run this once in your Supabase Dashboard -> SQL Editor
-- Enables open-collaboration live sync for WWMOPS War Map & Roster Sheet

create table if not exists public.war_boards (
  room_id text primary key,
  state jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by text
);

grant usage on schema public to anon, authenticated;
grant select, insert, update on table public.war_boards to anon, authenticated;

alter table public.war_boards enable row level security;

drop policy if exists "Open read" on public.war_boards;
create policy "Open read"
  on public.war_boards for select
  to anon, authenticated
  using (true);

drop policy if exists "Open insert" on public.war_boards;
create policy "Open insert"
  on public.war_boards for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Open update" on public.war_boards;
create policy "Open update"
  on public.war_boards for update
  to anon, authenticated
  using (true)
  with check (true);

do $$
begin
  alter publication supabase_realtime add table public.war_boards;
exception
  when duplicate_object then null;
end $$;
