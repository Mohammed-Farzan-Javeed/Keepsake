-- Keepsake waitlist and suggestion-box schema
-- Run this in Supabase Dashboard > SQL Editor.

create extension if not exists pgcrypto;

create table if not exists public.interest_signups (
  id uuid primary key default gen_random_uuid(),
  email text not null check (length(email) <= 254),
  created_at timestamptz not null default now()
);

create unique index if not exists interest_signups_email_unique_idx
  on public.interest_signups (lower(email));

create index if not exists interest_signups_created_at_idx
  on public.interest_signups (created_at desc);

create table if not exists public.suggestions (
  id uuid primary key default gen_random_uuid(),
  email text not null check (length(email) <= 254),
  message text not null check (length(message) between 1 and 4000),
  created_at timestamptz not null default now()
);

create index if not exists suggestions_created_at_idx
  on public.suggestions (created_at desc);

-- Only the server's service-role API may read/write these tables.
-- Never put the service-role key in browser code.
alter table public.interest_signups enable row level security;
alter table public.suggestions enable row level security;
revoke all on public.interest_signups from anon, authenticated;
revoke all on public.suggestions from anon, authenticated;
grant all on public.interest_signups to service_role;
grant all on public.suggestions to service_role;
