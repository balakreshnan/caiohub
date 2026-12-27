-- Run once in the Supabase SQL editor. No direct access from the browser.
begin;
create table public.caio_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  kind text not null,
  status text not null default 'pending' check (status in ('pending','approved','declined')),
  name text not null,
  email text not null,
  company text not null,
  role text not null,
  circle text not null,
  zone text not null,
  note text not null,
  unique (kind, email)
);
alter table public.caio_requests enable row level security;
revoke all on public.caio_requests from public, anon, authenticated, service_role;
grant select, insert, update (status) on public.caio_requests to service_role;
commit;
