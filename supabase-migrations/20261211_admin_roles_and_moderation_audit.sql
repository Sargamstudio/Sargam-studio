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
