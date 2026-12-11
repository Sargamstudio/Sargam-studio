-- Sargam Studio starter schema. Run in Supabase SQL Editor.
-- This keeps auth credentials in Supabase Auth; never create a password column.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (char_length(username) between 3 and 32),
  display_name text check (char_length(display_name) <= 60),
  avatar_path text,
  bio text check (char_length(bio) <= 240),
  created_at timestamptz not null default now()
);

create table if not exists public.recordings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  audio_path text not null,
  visibility text not null default 'private' check (visibility in ('private','public','unlisted')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.recordings enable row level security;

-- Re-runnable policy setup.
drop policy if exists "Public profiles are viewable" on public.profiles;
drop policy if exists "Users create own profile" on public.profiles;
drop policy if exists "Users update own profile" on public.profiles;
drop policy if exists "Users delete own profile" on public.profiles;
drop policy if exists "Public or own recordings are viewable" on public.recordings;
drop policy if exists "Users create own recordings" on public.recordings;
drop policy if exists "Users update own recordings" on public.recordings;
drop policy if exists "Users delete own recordings" on public.recordings;

-- Profile table contains public-facing fields only; never put email/phone here.
create policy "Public profiles are viewable" on public.profiles
for select using (true);
create policy "Users create own profile" on public.profiles
for insert to authenticated with check (auth.uid() = id);
create policy "Users update own profile" on public.profiles
for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create policy "Users delete own profile" on public.profiles
for delete to authenticated using (auth.uid() = id);

create policy "Public or own recordings are viewable" on public.recordings
for select using (visibility = 'public' or auth.uid() = user_id);
create policy "Users create own recordings" on public.recordings
for insert to authenticated with check (auth.uid() = user_id);
create policy "Users update own recordings" on public.recordings
for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users delete own recordings" on public.recordings
for delete to authenticated using (auth.uid() = user_id);

-- Automatically create a public profile on signup. Username gets a random suffix to avoid collisions.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  base_name text;
begin
  base_name := lower(regexp_replace(coalesce(new.raw_user_meta_data ->> 'display_name', split_part(coalesce(new.email, 'singer'), '@', 1), 'singer'), '[^a-zA-Z0-9_]', '', 'g'));
  if char_length(base_name) < 3 then base_name := 'singer'; end if;
  insert into public.profiles (id, username, display_name)
  values (new.id, left(base_name, 20) || '_' || substr(replace(new.id::text, '-', ''), 1, 8), left(coalesce(new.raw_user_meta_data ->> 'display_name', base_name), 60));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Storage setup: create a PRIVATE bucket named `recordings` in Dashboard > Storage.
-- Then apply these policies. Each user's files must be under a first-level folder equal to auth.uid().
drop policy if exists "Users upload own audio" on storage.objects;
drop policy if exists "Users read own audio" on storage.objects;
drop policy if exists "Users update own audio" on storage.objects;
drop policy if exists "Users delete own audio" on storage.objects;
create policy "Users upload own audio" on storage.objects
for insert to authenticated with check (bucket_id = 'recordings' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users read own audio" on storage.objects
for select to authenticated using (bucket_id = 'recordings' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users update own audio" on storage.objects
for update to authenticated using (bucket_id = 'recordings' and (storage.foldername(name))[1] = auth.uid()::text) with check (bucket_id = 'recordings' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "Users delete own audio" on storage.objects
for delete to authenticated using (bucket_id = 'recordings' and (storage.foldername(name))[1] = auth.uid()::text);

-- Never put a Supabase service_role/secret key in browser code or a public repository.
