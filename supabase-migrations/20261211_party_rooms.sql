create table if not exists public.party_rooms (
 id uuid primary key default gen_random_uuid(),
 room_code text not null unique default upper(substr(encode(gen_random_bytes(4),'hex'),1,6)),
 host_id uuid not null references auth.users(id) on delete cascade,
 room_name text not null default 'Sargam Party',
 status text not null default 'open' check(status in ('open','closed')),
 max_members integer not null default 8 check(max_members between 2 and 20),
 created_at timestamptz not null default now()
);
create table if not exists public.party_room_members (
 room_id uuid not null references public.party_rooms(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 member_role text not null default 'singer' check(member_role in ('host','singer')),
 joined_at timestamptz not null default now(),
 primary key(room_id,user_id)
);
alter table public.party_rooms enable row level security;
alter table public.party_room_members enable row level security;
grant select,insert,update on public.party_rooms to authenticated;
grant select,insert,delete on public.party_room_members to authenticated;
create policy "party rooms visible to signed-in users" on public.party_rooms for select to authenticated using(status='open' or host_id=(select auth.uid()) or exists(select 1 from public.party_room_members m where m.room_id=party_rooms.id and m.user_id=(select auth.uid())));
create policy "users create own party rooms" on public.party_rooms for insert to authenticated with check(host_id=(select auth.uid()));
create policy "hosts update own party rooms" on public.party_rooms for update to authenticated using(host_id=(select auth.uid())) with check(host_id=(select auth.uid()));
create policy "members visible to room participants" on public.party_room_members for select to authenticated using(exists(select 1 from public.party_rooms r where r.id=party_room_members.room_id and (r.status='open' or r.host_id=(select auth.uid()))));
create policy "users join open party rooms" on public.party_room_members for insert to authenticated with check(user_id=(select auth.uid()) and exists(select 1 from public.party_rooms r where r.id=party_room_members.room_id and r.status='open' and (select count(*) from public.party_room_members m where m.room_id=r.id)<r.max_members));
create policy "users leave own party rooms" on public.party_room_members for delete to authenticated using(user_id=(select auth.uid()));