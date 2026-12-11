create table if not exists public.party_room_songs (
 id uuid primary key default gen_random_uuid(),
 room_id uuid not null references public.party_rooms(id) on delete cascade,
 requested_by uuid not null references auth.users(id) on delete cascade,
 requester_name text not null default 'Singer' check (char_length(requester_name) between 1 and 80),
 title text not null check (char_length(title) between 1 and 120),
 audio_path text,
 audio_mime text,
 duration_seconds integer check (duration_seconds is null or duration_seconds between 1 and 900),
 status text not null default 'queued' check (status in ('queued','playing','completed','removed')),
 created_at timestamptz not null default now()
);
create index if not exists party_room_songs_room_queue_idx
 on public.party_room_songs(room_id, created_at)
 where status in ('queued','playing');
alter table public.party_room_songs enable row level security;
grant select, insert, update, delete on public.party_room_songs to authenticated;
drop policy if exists "party members read song queue" on public.party_room_songs;
create policy "party members read song queue"
on public.party_room_songs for select to authenticated
using (exists (
 select 1 from public.party_room_members m
 where m.room_id=party_room_songs.room_id and m.user_id=(select auth.uid())
));
drop policy if exists "party members request songs" on public.party_room_songs;
create policy "party members request songs"
on public.party_room_songs for insert to authenticated
with check (
 requested_by=(select auth.uid())
 and exists (select 1 from public.party_room_members m
   where m.room_id=party_room_songs.room_id and m.user_id=(select auth.uid()))
);
drop policy if exists "requester or host updates songs" on public.party_room_songs;
create policy "requester or host updates songs"
on public.party_room_songs for update to authenticated
using (
 requested_by=(select auth.uid()) or exists (
  select 1 from public.party_rooms r where r.id=party_room_songs.room_id and r.host_id=(select auth.uid())
 )
)
with check (
 requested_by=(select auth.uid()) or exists (
  select 1 from public.party_rooms r where r.id=party_room_songs.room_id and r.host_id=(select auth.uid())
 )
);
drop policy if exists "requester or host removes songs" on public.party_room_songs;
create policy "requester or host removes songs"
on public.party_room_songs for delete to authenticated
using (
 requested_by=(select auth.uid()) or exists (
  select 1 from public.party_rooms r where r.id=party_room_songs.room_id and r.host_id=(select auth.uid())
 )
);
do $$ begin
 alter publication supabase_realtime add table public.party_room_songs;
exception when duplicate_object then null;
end $$;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('party-songs','party-songs',false,20971520,
 array['audio/mpeg','audio/mp4','audio/aac','audio/ogg','audio/wav','audio/x-wav','audio/webm'])
on conflict (id) do update set public=false,file_size_limit=20971520,
 allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists "party members upload room songs" on storage.objects;
create policy "party members upload room songs" on storage.objects
for insert to authenticated with check (
 bucket_id='party-songs'
 and exists (
  select 1 from public.party_room_members m
  where m.room_id::text=(storage.foldername(name))[1]
   and m.user_id=(select auth.uid())
 )
);
drop policy if exists "party members read room songs" on storage.objects;
create policy "party members read room songs" on storage.objects
for select to authenticated using (
 bucket_id='party-songs'
 and exists (
  select 1 from public.party_room_members m
  where m.room_id::text=(storage.foldername(name))[1]
   and m.user_id=(select auth.uid())
 )
);
drop policy if exists "party members delete own room songs" on storage.objects;
create policy "party members delete own room songs" on storage.objects
for delete to authenticated using (
 bucket_id='party-songs'
 and owner_id=(select auth.uid())::text
);
