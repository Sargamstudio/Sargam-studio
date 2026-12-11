create table if not exists public.singer_profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default 'Singer' check (char_length(display_name) between 1 and 60),
 username text unique,
 created_at timestamptz not null default now()
);
create table if not exists public.singer_follows (
 follower_id uuid not null references auth.users(id) on delete cascade,
 following_id uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key (follower_id,following_id),
 constraint singer_follow_not_self check (follower_id <> following_id)
);
create index if not exists singer_follows_following_idx on public.singer_follows(following_id);
alter table public.singer_profiles enable row level security;
alter table public.singer_follows enable row level security;
grant select, insert, update, delete on public.singer_profiles to authenticated;
grant select, insert, delete on public.singer_follows to authenticated;
drop policy if exists "Signed in users can view singer profiles" on public.singer_profiles;
create policy "Signed in users can view singer profiles" on public.singer_profiles for select to authenticated using (true);
drop policy if exists "Users update own singer profile" on public.singer_profiles;
create policy "Users update own singer profile" on public.singer_profiles for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
drop policy if exists "Users insert own singer profile" on public.singer_profiles;
create policy "Users insert own singer profile" on public.singer_profiles for insert to authenticated with check ((select auth.uid())=user_id);
drop policy if exists "Signed in users read follows" on public.singer_follows;
create policy "Signed in users read follows" on public.singer_follows for select to authenticated using (true);
drop policy if exists "Users follow as themselves" on public.singer_follows;
create policy "Users follow as themselves" on public.singer_follows for insert to authenticated with check ((select auth.uid())=follower_id and follower_id<>following_id);
drop policy if exists "Users unfollow themselves" on public.singer_follows;
create policy "Users unfollow themselves" on public.singer_follows for delete to authenticated using ((select auth.uid())=follower_id);
create or replace function public.sync_singer_profile()
returns trigger language plpgsql security definer set search_path=public
as $$
begin
 insert into public.singer_profiles(user_id,display_name,username)
 values(new.id,coalesce(nullif(new.raw_user_meta_data->>'display_name',''),split_part(coalesce(new.email,new.phone,'singer'),'@',1),'Singer'),nullif(lower(regexp_replace(coalesce(new.raw_user_meta_data->>'username',''), '[^a-zA-Z0-9_]', '', 'g')),''))
 on conflict(user_id) do update set display_name=excluded.display_name;
 return new;
end; $$;
drop trigger if exists on_auth_user_singer_profile on auth.users;
create trigger on_auth_user_singer_profile after insert or update of raw_user_meta_data on auth.users for each row execute function public.sync_singer_profile();
insert into public.singer_profiles(user_id,display_name)
select id,coalesce(nullif(raw_user_meta_data->>'display_name',''),split_part(coalesce(email,phone,'Singer'),'@',1),'Singer') from auth.users
on conflict(user_id) do nothing;
