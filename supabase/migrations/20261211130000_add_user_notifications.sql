-- Sargam Studio activity notifications: messages, follows, Moment likes and comments.
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references auth.users(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  actor_name text not null default 'Singer',
  notification_type text not null check (notification_type in ('message','follow','moment_like','moment_comment')),
  message text not null check (char_length(message) between 1 and 240),
  entity_id uuid,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists notifications_recipient_created_idx on public.notifications (recipient_id, created_at desc);
create index if not exists notifications_unread_idx on public.notifications (recipient_id, created_at desc) where read_at is null;
alter table public.notifications enable row level security;
drop policy if exists "users read their own notifications" on public.notifications;
create policy "users read their own notifications" on public.notifications for select to authenticated using ((select auth.uid()) = recipient_id);
drop policy if exists "users mark their own notifications read" on public.notifications;
create policy "users mark their own notifications read" on public.notifications for update to authenticated using ((select auth.uid()) = recipient_id) with check ((select auth.uid()) = recipient_id);
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.notify_direct_message()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare actor_label text;
begin
  if new.sender_id is distinct from auth.uid() or new.sender_id = new.recipient_id then return new; end if;
  select coalesce(display_name, 'Singer') into actor_label from public.singer_profiles where user_id = new.sender_id;
  insert into public.notifications(recipient_id, actor_id, actor_name, notification_type, message, entity_id)
  values(new.recipient_id, new.sender_id, coalesce(actor_label,'Singer'), 'message', 'sent you a message', new.id);
  return new;
end $$;
create or replace function private.notify_new_follow()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare actor_label text;
begin
  if new.follower_id is distinct from auth.uid() or new.follower_id = new.following_id then return new; end if;
  select coalesce(display_name, 'Singer') into actor_label from public.singer_profiles where user_id = new.follower_id;
  insert into public.notifications(recipient_id, actor_id, actor_name, notification_type, message, entity_id)
  values(new.following_id, new.follower_id, coalesce(actor_label,'Singer'), 'follow', 'started following you', new.following_id);
  return new;
end $$;
create or replace function private.notify_moment_like()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare owner_id uuid; actor_label text;
begin
  if new.user_id is distinct from auth.uid() then return new; end if;
  select user_id into owner_id from public.moment_posts where id = new.post_id;
  if owner_id is null or owner_id = new.user_id then return new; end if;
  select coalesce(display_name, 'Singer') into actor_label from public.singer_profiles where user_id = new.user_id;
  insert into public.notifications(recipient_id, actor_id, actor_name, notification_type, message, entity_id)
  values(owner_id, new.user_id, coalesce(actor_label,'Singer'), 'moment_like', 'liked your Moment', new.post_id);
  return new;
end $$;
create or replace function private.notify_moment_comment()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare owner_id uuid; actor_label text;
begin
  if new.user_id is distinct from auth.uid() then return new; end if;
  select user_id into owner_id from public.moment_posts where id = new.post_id;
  if owner_id is null or owner_id = new.user_id then return new; end if;
  select coalesce(display_name, 'Singer') into actor_label from public.singer_profiles where user_id = new.user_id;
  insert into public.notifications(recipient_id, actor_id, actor_name, notification_type, message, entity_id)
  values(owner_id, new.user_id, coalesce(actor_label,'Singer'), 'moment_comment', 'commented on your Moment', new.post_id);
  return new;
end $$;
revoke all on function private.notify_direct_message() from public, anon, authenticated;
revoke all on function private.notify_new_follow() from public, anon, authenticated;
revoke all on function private.notify_moment_like() from public, anon, authenticated;
revoke all on function private.notify_moment_comment() from public, anon, authenticated;
drop trigger if exists notify_direct_message_insert on public.direct_messages;
create trigger notify_direct_message_insert after insert on public.direct_messages for each row execute function private.notify_direct_message();
drop trigger if exists notify_new_follow_insert on public.singer_follows;
create trigger notify_new_follow_insert after insert on public.singer_follows for each row execute function private.notify_new_follow();
drop trigger if exists notify_moment_like_insert on public.moment_post_likes;
create trigger notify_moment_like_insert after insert on public.moment_post_likes for each row execute function private.notify_moment_like();
drop trigger if exists notify_moment_comment_insert on public.moment_post_comments;
create trigger notify_moment_comment_insert after insert on public.moment_post_comments for each row execute function private.notify_moment_comment();
do $$
begin
 if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='notifications') then
  alter publication supabase_realtime add table public.notifications;
 end if;
end $$;
