-- Run this once in your Supabase Dashboard -> SQL Editor
-- Enables open-collaboration live sync + anti-abuse guards for Roti War Map & Roster Sheet

create table if not exists public.war_boards (
  room_id text primary key,
  state jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by text
);

-- Strict room_id format check (lowercase alphanumeric, hyphen, underscore; 1..48 chars)
do $$
begin
  alter table public.war_boards
    add constraint war_boards_room_id_format
    check (room_id ~ '^[a-z0-9][a-z0-9_-]{0,47}$');
exception
  when duplicate_object then null;
end $$;

-- 1 MB max JSON payload per room (prevents storage / egress abuse)
do $$
begin
  alter table public.war_boards
    add constraint war_boards_state_size_cap
    check (octet_length(state::text) <= 1048576);
exception
  when duplicate_object then null;
end $$;

-- Guard trigger: cap total rooms at 50 (anti room-flood DoS), verify json object, stamp updated_at server-side
create or replace function public.enforce_war_board_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if jsonb_typeof(new.state) <> 'object' then
    raise exception 'state must be a JSON object';
  end if;

  if tg_op = 'INSERT' then
    if (select count(*) from public.war_boards) >= 50 then
      raise exception 'maximum room limit (50) reached';
    end if;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_enforce_war_board_guard on public.war_boards;
create trigger trg_enforce_war_board_guard
  before insert or update on public.war_boards
  for each row execute function public.enforce_war_board_guard();

-- Minimal privileges: never grant delete or truncate to anonymous clients
revoke all on table public.war_boards from anon, authenticated;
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
