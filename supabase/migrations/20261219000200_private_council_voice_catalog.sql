-- Server-only catalog for prompt-generated AURA council voices.
create schema if not exists private;

create table if not exists private.council_voice_catalog (
  advisor_id text primary key check (advisor_id in ('ava','nika','raha','mana','yalda')),
  voice_id text not null unique,
  voice_name text not null,
  voice_prompt text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table private.council_voice_catalog enable row level security;
revoke all on schema private from public, anon, authenticated;
revoke all on table private.council_voice_catalog from public, anon, authenticated;
grant usage on schema private to service_role;
grant select, insert, update, delete on table private.council_voice_catalog to service_role;
