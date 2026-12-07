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
