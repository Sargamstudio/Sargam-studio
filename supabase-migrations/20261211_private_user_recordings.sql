-- Sargam Studio: private cloud recordings
-- Applied to project grimmzdwfozmqnnehzqt on 2026-12-11.
create table if not exists public.recordings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  audio_path text not null unique,
  mime_type text not null default 'audio/webm',
  duration_seconds integer,
  visibility text not null default 'private' check (visibility in ('private','public','unlisted')),
  created_at timestamptz not null default now()
);
alter table public.recordings enable row level security;
drop policy if exists "Users read own recordings" on public.recordings;
drop policy if exists "Users create own recordings" on public.recordings;
drop policy if exists "Users update own recordings" on public.recordings;
drop policy if exists "Users delete own recordings" on public.recordings;
create policy "Users read own recordings" on public.recordings for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users create own recordings" on public.recordings for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users update own recordings" on public.recordings for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users delete own recordings" on public.recordings for delete to authenticated using ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.recordings to authenticated;
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('recordings','recordings',false,52428800,array['audio/webm','audio/ogg','audio/mp4','audio/mpeg','audio/wav'])
on conflict (id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists "Sargam users upload own recordings" on storage.objects;
drop policy if exists "Sargam users read own recordings" on storage.objects;
drop policy if exists "Sargam users update own recordings" on storage.objects;
drop policy if exists "Sargam users delete own recordings" on storage.objects;
create policy "Sargam users upload own recordings" on storage.objects for insert to authenticated with check (bucket_id='recordings' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "Sargam users read own recordings" on storage.objects for select to authenticated using (bucket_id='recordings' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "Sargam users update own recordings" on storage.objects for update to authenticated using (bucket_id='recordings' and (storage.foldername(name))[1]=(select auth.uid())::text) with check (bucket_id='recordings' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "Sargam users delete own recordings" on storage.objects for delete to authenticated using (bucket_id='recordings' and (storage.foldername(name))[1]=(select auth.uid())::text);
