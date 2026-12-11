create table if not exists public.party_room_messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.party_rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null default 'Singer' check (char_length(author_name) <= 80),
  body text not null check (char_length(body) between 1 and 240),
  created_at timestamptz not null default now()
);
create index if not exists party_room_messages_room_created_idx
  on public.party_room_messages(room_id, created_at desc);
alter table public.party_room_messages enable row level security;
grant select, insert on public.party_room_messages to authenticated;
drop policy if exists "room members read party messages" on public.party_room_messages;
create policy "room members read party messages"
on public.party_room_messages for select to authenticated
using (
  exists (
    select 1 from public.party_room_members m
    where m.room_id = party_room_messages.room_id
      and m.user_id = (select auth.uid())
  )
);
drop policy if exists "room members send party messages" on public.party_room_messages;
create policy "room members send party messages"
on public.party_room_messages for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.party_room_members m
    where m.room_id = party_room_messages.room_id
      and m.user_id = (select auth.uid())
  )
);
do $$
begin
  alter publication supabase_realtime add table public.party_room_messages;
exception when duplicate_object then
  null;
end $$;
