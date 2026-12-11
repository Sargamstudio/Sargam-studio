-- User safety: block lists and private content reports.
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
create policy "Users read own blocks" on public.user_blocks for select to authenticated using ((select auth.uid()) = blocker_id);
drop policy if exists "Users block others as themselves" on public.user_blocks;
create policy "Users block others as themselves" on public.user_blocks for insert to authenticated with check ((select auth.uid()) = blocker_id and blocker_id <> blocked_id);
drop policy if exists "Users unblock others" on public.user_blocks;
create policy "Users unblock others" on public.user_blocks for delete to authenticated using ((select auth.uid()) = blocker_id);
drop policy if exists "Users submit reports as themselves" on public.content_reports;
create policy "Users submit reports as themselves" on public.content_reports for insert to authenticated with check ((select auth.uid()) = reporter_id and reporter_id <> reported_user_id);
drop policy if exists "Users read own reports" on public.content_reports;
create policy "Users read own reports" on public.content_reports for select to authenticated using ((select auth.uid()) = reporter_id);
