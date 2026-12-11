create table if not exists public.moment_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null default 'Singer' check (char_length(author_name) between 1 and 60),
  caption text not null check (char_length(caption) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists moment_posts_created_at_idx on public.moment_posts(created_at desc);
create table if not exists public.moment_post_likes (
  post_id uuid not null references public.moment_posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id,user_id)
);
create table if not exists public.moment_post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.moment_posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  author_name text not null default 'Singer' check (char_length(author_name) between 1 and 60),
  body text not null check (char_length(body) between 1 and 300),
  created_at timestamptz not null default now()
);
create index if not exists moment_post_comments_post_created_idx on public.moment_post_comments(post_id,created_at);
alter table public.moment_posts enable row level security;
alter table public.moment_post_likes enable row level security;
alter table public.moment_post_comments enable row level security;
grant select, insert, update, delete on public.moment_posts to authenticated;
grant select, insert, delete on public.moment_post_likes to authenticated;
grant select, insert, delete on public.moment_post_comments to authenticated;
drop policy if exists "Signed-in users can read moment posts" on public.moment_posts;
create policy "Signed-in users can read moment posts" on public.moment_posts for select to authenticated using (true);
drop policy if exists "Users create own moment posts" on public.moment_posts;
create policy "Users create own moment posts" on public.moment_posts for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users update own moment posts" on public.moment_posts;
create policy "Users update own moment posts" on public.moment_posts for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Users delete own moment posts" on public.moment_posts;
create policy "Users delete own moment posts" on public.moment_posts for delete to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Signed-in users read moment likes" on public.moment_post_likes;
create policy "Signed-in users read moment likes" on public.moment_post_likes for select to authenticated using (true);
drop policy if exists "Users add own moment likes" on public.moment_post_likes;
create policy "Users add own moment likes" on public.moment_post_likes for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users remove own moment likes" on public.moment_post_likes;
create policy "Users remove own moment likes" on public.moment_post_likes for delete to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Signed-in users read moment comments" on public.moment_post_comments;
create policy "Signed-in users read moment comments" on public.moment_post_comments for select to authenticated using (true);
drop policy if exists "Users add own moment comments" on public.moment_post_comments;
create policy "Users add own moment comments" on public.moment_post_comments for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users remove own moment comments" on public.moment_post_comments;
create policy "Users remove own moment comments" on public.moment_post_comments for delete to authenticated using ((select auth.uid()) = user_id);
