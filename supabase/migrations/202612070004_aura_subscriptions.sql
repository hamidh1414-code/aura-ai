-- AURA AI subscription entitlement foundation.
-- This stores verified billing state only; never let browser clients grant themselves a paid plan.
-- A trusted payment webhook / server process must write rows with the service role.

create table if not exists public.aura_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_code text not null check (plan_code in ('free', 'plus', 'pro')),
  status text not null check (status in ('pending', 'active', 'past_due', 'canceled', 'expired')),
  billing_provider text,
  provider_customer_id text,
  provider_subscription_id text unique,
  current_period_start timestamptz,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists aura_subscriptions_user_status_idx
  on public.aura_subscriptions (user_id, status, current_period_end desc);

alter table public.aura_subscriptions enable row level security;

drop policy if exists "Users can read their own AURA subscription" on public.aura_subscriptions;
create policy "Users can read their own AURA subscription"
  on public.aura_subscriptions
  for select to authenticated
  using (auth.uid() = user_id);

revoke all on public.aura_subscriptions from anon, authenticated;
grant select on public.aura_subscriptions to authenticated;
grant all on public.aura_subscriptions to service_role;
