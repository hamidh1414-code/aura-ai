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
