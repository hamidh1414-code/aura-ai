-- AURA AI five-advisor council session storage.
-- Apply with: supabase db push
create table if not exists public.council_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'جلسه شورای AURA' check (char_length(title) <= 180),
  language text not null default 'fa' check (language in ('fa','en')),
  status text not null default 'completed' check (status in ('active','completed','cancelled')),
  created_at timestamptz not null default now(),
  ended_at timestamptz
);


alter table public.council_sessions
  add constraint council_sessions_id_user_unique unique (id, user_id);
create table if not exists public.council_turns (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.council_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  turn_index integer not null check (turn_index >= 0),
  speaker_id text not null check (speaker_id in ('user','ava','nika','raha','mana','yalda','moderator')),
  content text not null check (char_length(content) <= 6000),
  created_at timestamptz not null default now(),
  unique (session_id, turn_index),
  constraint council_turn_owner_fk foreign key (session_id, user_id)
    references public.council_sessions(id, user_id) on delete cascade
);


create table if not exists public.council_summaries (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null unique references public.council_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  decision_json jsonb not null,
  created_at timestamptz not null default now(),
  constraint council_summary_owner_fk foreign key (session_id, user_id)
    references public.council_sessions(id, user_id) on delete cascade
);

create index if not exists council_sessions_user_created_idx
  on public.council_sessions(user_id, created_at desc);
create index if not exists council_turns_session_idx
  on public.council_turns(session_id, turn_index);

alter table public.council_sessions enable row level security;
alter table public.council_turns enable row level security;
alter table public.council_summaries enable row level security;

drop policy if exists "Users manage their council sessions" on public.council_sessions;
create policy "Users manage their council sessions"
  on public.council_sessions for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage their own council turns" on public.council_turns;
create policy "Users manage their own council turns"
  on public.council_turns for all to authenticated
  using (auth.uid() = user_id and exists (
    select 1 from public.council_sessions s
    where s.id = session_id and s.user_id = auth.uid()
  ))
  with check (auth.uid() = user_id and exists (
    select 1 from public.council_sessions s
    where s.id = session_id and s.user_id = auth.uid()
  ));

drop policy if exists "Users manage their council summaries" on public.council_summaries;
create policy "Users manage their council summaries"
  on public.council_summaries for all to authenticated
  using (auth.uid() = user_id and exists (
    select 1 from public.council_sessions s
    where s.id = session_id and s.user_id = auth.uid()
  ))
  with check (auth.uid() = user_id and exists (
    select 1 from public.council_sessions s
    where s.id = session_id and s.user_id = auth.uid()
  ));

grant select, insert, update, delete on public.council_sessions to authenticated;
grant select, insert, update, delete on public.council_turns to authenticated;
grant select, insert, update, delete on public.council_summaries to authenticated;
