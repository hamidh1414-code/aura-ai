-- AURA AI database activation bundle
-- Run this entire file ONCE in Supabase Dashboard > SQL Editor > New query.
-- Safe to re-run: tables/indexes use IF NOT EXISTS and policies/functions are replaced.
-- Includes usage metering, daily quota, cloud chat history, and subscription records.
-- Does NOT configure payment processing or activate paid subscriptions.
-- The transaction makes the bundle all-or-nothing: any SQL error rolls back every change.

begin;

-- ============================================================
-- supabase/migrations/202612070001_aura_usage_events.sql
-- ============================================================

-- AURA AI usage metering (apply once in Supabase SQL Editor).
-- Records per-account request size and response size without storing chat text.
create table if not exists public.aura_usage_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  request_chars integer not null default 0 check (request_chars between 0 and 12000),
  response_chars integer not null default 0 check (response_chars between 0 and 20000),
  created_at timestamptz not null default now()
);

-- Keep the request-size constraint aligned with the backend's 12,000-character input cap.
alter table public.aura_usage_events
  drop constraint if exists aura_usage_events_request_chars_check;
alter table public.aura_usage_events
  add constraint aura_usage_events_request_chars_check
  check (request_chars between 0 and 12000);

create index if not exists aura_usage_events_user_created_idx
  on public.aura_usage_events (user_id, created_at desc);

alter table public.aura_usage_events enable row level security;

drop policy if exists "Users can read their own AURA usage" on public.aura_usage_events;
create policy "Users can read their own AURA usage"
  on public.aura_usage_events
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own AURA usage" on public.aura_usage_events;
revoke insert on public.aura_usage_events from anon, authenticated;
grant select on public.aura_usage_events to authenticated;
-- The Edge Function uses the service role for private metering and admin reports.
grant all privileges on public.aura_usage_events to service_role;
grant usage, select on sequence public.aura_usage_events_id_seq to service_role;


-- ============================================================
-- supabase/migrations/202612070002_aura_daily_quota.sql
-- ============================================================

-- AURA AI atomic daily request quota.
-- The Edge Function calls this RPC before sending a request to the model.
create table if not exists public.aura_daily_quota (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null default (now() at time zone 'utc')::date,
  request_count integer not null default 0 check (request_count >= 0),
  primary key (user_id, usage_date)
);

alter table public.aura_daily_quota enable row level security;
revoke all on public.aura_daily_quota from anon, authenticated;
grant all on public.aura_daily_quota to service_role;

create or replace function public.consume_aura_daily_quota(
  p_user_id uuid,
  p_daily_limit integer default 50
)
returns table (
  allowed boolean,
  used integer,
  daily_limit integer,
  resets_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_limit integer := greatest(1, least(coalesce(p_daily_limit, 50), 500));
  v_used integer;
  v_today date := (now() at time zone 'utc')::date;
begin
  insert into public.aura_daily_quota (user_id, usage_date, request_count)
  values (p_user_id, v_today, 1)
  on conflict (user_id, usage_date)
  do update set request_count = public.aura_daily_quota.request_count + 1
    where public.aura_daily_quota.request_count < v_limit
  returning request_count into v_used;

  if v_used is not null then
    return query select true, v_used, v_limit,
      ((v_today + 1)::timestamp at time zone 'utc');
  else
    select q.request_count into v_used
    from public.aura_daily_quota q
    where q.user_id = p_user_id and q.usage_date = v_today;

    return query select false, coalesce(v_used, v_limit), v_limit,
      ((v_today + 1)::timestamp at time zone 'utc');
  end if;
end;
$$;

revoke all on function public.consume_aura_daily_quota(uuid, integer) from public, anon, authenticated;
grant execute on function public.consume_aura_daily_quota(uuid, integer) to service_role;


-- ============================================================
-- supabase/migrations/202612070003_aura_chat_history.sql
-- ============================================================

-- AURA AI cloud conversation history.
-- Apply once in Supabase SQL Editor. Each account can access only its own row.

create table if not exists public.aura_chat_history (
  user_id uuid primary key references auth.users(id) on delete cascade,
  messages jsonb not null default '[]'::jsonb
    check (jsonb_typeof(messages) = 'array'),
  updated_at timestamptz not null default now()
);

alter table public.aura_chat_history enable row level security;

drop policy if exists "Users can read their own AURA chat history" on public.aura_chat_history;
create policy "Users can read their own AURA chat history"
  on public.aura_chat_history for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own AURA chat history" on public.aura_chat_history;
create policy "Users can insert their own AURA chat history"
  on public.aura_chat_history for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own AURA chat history" on public.aura_chat_history;
create policy "Users can update their own AURA chat history"
  on public.aura_chat_history for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own AURA chat history" on public.aura_chat_history;
create policy "Users can delete their own AURA chat history"
  on public.aura_chat_history for delete to authenticated
  using (auth.uid() = user_id);

grant select, insert, update, delete on public.aura_chat_history to authenticated;
-- Allow the service role to inspect readiness and perform trusted maintenance.
grant all privileges on public.aura_chat_history to service_role;
revoke all on public.aura_chat_history from anon;


-- ============================================================
-- supabase/migrations/202612070004_aura_subscriptions.sql
-- ============================================================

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


commit;
