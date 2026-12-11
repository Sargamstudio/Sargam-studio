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

-- Private one-to-one messages. Only the sender and recipient can read a message.
create table if not exists public.direct_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  read_at timestamptz,
  created_at timestamptz not null default now(),
  constraint direct_messages_no_self_message check (sender_id <> recipient_id)
);
create index if not exists direct_messages_sender_created_idx on public.direct_messages(sender_id, created_at desc);
create index if not exists direct_messages_recipient_created_idx on public.direct_messages(recipient_id, created_at desc);
alter table public.direct_messages enable row level security;
grant select, insert on public.direct_messages to authenticated;
revoke update on public.direct_messages from authenticated;
grant update (read_at) on public.direct_messages to authenticated;
drop policy if exists "Users read their direct messages" on public.direct_messages;
create policy "Users read their direct messages" on public.direct_messages
for select to authenticated
using ((select auth.uid()) = sender_id or (select auth.uid()) = recipient_id);
drop policy if exists "Users send direct messages as themselves" on public.direct_messages;
create policy "Users send direct messages as themselves" on public.direct_messages
for insert to authenticated
with check ((select auth.uid()) = sender_id and (select auth.uid()) <> recipient_id);
drop policy if exists "Recipients mark messages read" on public.direct_messages;
create policy "Recipients mark messages read" on public.direct_messages
for update to authenticated
using ((select auth.uid()) = recipient_id)
with check ((select auth.uid()) = recipient_id);

-- Enable live message notifications. Ignore the duplicate-table error on re-run.
do $$
begin
  alter publication supabase_realtime add table public.direct_messages;
exception when duplicate_object then
  null;
end $$;


-- User safety: private reports and per-user blocking.
create table if not exists public.user_blocks (
  blocker_id uuid not null references auth.users(id) on delete cascade,
  blocked_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint user_blocks_no_self_block check (blocker_id <> blocked_id)
);
create index if not exists user_blocks_blocked_idx on public.user_blocks(blocked_id);
create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reported_user_id uuid not null references auth.users(id) on delete cascade,
  moment_post_id uuid references public.moment_posts(id) on delete set null,
  reason text not null check (reason in ('spam','harassment','hate','impersonation','copyright','other')),
  details text check (details is null or char_length(details) <= 500),
  status text not null default 'pending' check (status in ('pending','reviewed','actioned','dismissed')),
  created_at timestamptz not null default now(),
  constraint content_reports_no_self_report check (reporter_id <> reported_user_id)
);
create index if not exists content_reports_created_idx on public.content_reports(created_at desc);
alter table public.user_blocks enable row level security;
alter table public.content_reports enable row level security;
revoke all on public.user_blocks, public.content_reports from anon, authenticated;
grant select, insert, delete on public.user_blocks to authenticated;
grant select, insert on public.content_reports to authenticated;
drop policy if exists "Users read own blocks" on public.user_blocks;
drop policy if exists "Users block others as themselves" on public.user_blocks;
drop policy if exists "Users unblock others" on public.user_blocks;
drop policy if exists "Users submit reports as themselves" on public.content_reports;
drop policy if exists "Users read own reports" on public.content_reports;
create policy "Users read own blocks" on public.user_blocks for select to authenticated using ((select auth.uid()) = blocker_id);
create policy "Users block others as themselves" on public.user_blocks for insert to authenticated with check ((select auth.uid()) = blocker_id and blocker_id <> blocked_id);
create policy "Users unblock others" on public.user_blocks for delete to authenticated using ((select auth.uid()) = blocker_id);
create policy "Users submit reports as themselves" on public.content_reports for insert to authenticated with check ((select auth.uid()) = reporter_id and reporter_id <> reported_user_id);
create policy "Users read own reports" on public.content_reports for select to authenticated using ((select auth.uid()) = reporter_id);


-- Secure moderator roles and audit trail. Assign the first admin from the Supabase SQL Editor.
create table if not exists public.user_roles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 role text not null check (role in ('admin','moderator')),
 created_at timestamptz not null default now()
);
create table if not exists public.moderation_actions (
 id uuid primary key default gen_random_uuid(),
 actor_id uuid references auth.users(id) on delete set null,
 report_id uuid references public.content_reports(id) on delete set null,
 action text not null check (action in ('reviewed','dismissed','actioned','moment_deleted')),
 target_user_id uuid,
 details jsonb not null default '{}'::jsonb,
 created_at timestamptz not null default now()
);
alter table public.user_roles enable row level security;
alter table public.moderation_actions enable row level security;
revoke all on public.user_roles, public.moderation_actions from anon, authenticated;
grant all on public.user_roles, public.moderation_actions to service_role;
create index if not exists moderation_actions_created_idx on public.moderation_actions(created_at desc);
