-- Sargam Studio wallet and coin ledger.
create table if not exists public.wallets (
 user_id uuid primary key references auth.users(id) on delete cascade,
 coin_balance bigint not null default 0 check (coin_balance >= 0),
 updated_at timestamptz not null default now()
);
create table if not exists public.coin_transactions (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 amount_paise bigint not null check (amount_paise > 0),
 coins bigint not null check (coins > 0),
 status text not null default 'pending' check (status in ('pending','successful','failed','refunded')),
 payment_provider text,
 provider_payment_id text unique,
 created_at timestamptz not null default now()
);
alter table public.wallets enable row level security;
alter table public.coin_transactions enable row level security;
drop policy if exists "Users read own wallet" on public.wallets;
drop policy if exists "Users read own coin transactions" on public.coin_transactions;
create policy "Users read own wallet" on public.wallets for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users read own coin transactions" on public.coin_transactions for select to authenticated using ((select auth.uid()) = user_id);
grant select on public.wallets, public.coin_transactions to authenticated;
revoke insert, update, delete on public.wallets, public.coin_transactions from anon, authenticated;
insert into public.wallets(user_id) select id from auth.users on conflict (user_id) do nothing;
create or replace function public.handle_new_user_wallet()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
 insert into public.wallets(user_id) values(new.id) on conflict(user_id) do nothing;
 return new;
end; $$;
drop trigger if exists on_auth_user_wallet_created on auth.users;
create trigger on_auth_user_wallet_created after insert on auth.users for each row execute procedure public.handle_new_user_wallet();
