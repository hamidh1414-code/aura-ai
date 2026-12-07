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
