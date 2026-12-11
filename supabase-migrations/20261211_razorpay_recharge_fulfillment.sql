-- Razorpay order references and idempotent coin fulfillment.
alter table public.coin_transactions add column if not exists provider_order_id text;
create unique index if not exists coin_transactions_provider_order_id_uidx
  on public.coin_transactions(provider_order_id) where provider_order_id is not null;

create or replace function public.fulfill_coin_recharge(
  p_transaction_id uuid,
  p_user_id uuid,
  p_provider_order_id text,
  p_provider_payment_id text
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  txn public.coin_transactions%rowtype;
begin
  select * into txn
  from public.coin_transactions
  where id = p_transaction_id and user_id = p_user_id
  for update;

  if not found then return false; end if;
  if txn.status = 'successful' then
    return txn.provider_payment_id = p_provider_payment_id;
  end if;
  if txn.status <> 'pending' or txn.provider_order_id is distinct from p_provider_order_id then
    return false;
  end if;

  update public.coin_transactions
  set status = 'successful', provider_payment_id = p_provider_payment_id
  where id = p_transaction_id and user_id = p_user_id;

  insert into public.wallets(user_id, coin_balance, updated_at)
  values (p_user_id, txn.coins, now())
  on conflict (user_id) do update
    set coin_balance = public.wallets.coin_balance + excluded.coin_balance,
        updated_at = now();

  return true;
exception when unique_violation then
  return false;
end;
$$;

revoke all on function public.fulfill_coin_recharge(uuid,uuid,text,text) from public, anon, authenticated;
grant execute on function public.fulfill_coin_recharge(uuid,uuid,text,text) to service_role;
