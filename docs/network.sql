-- Run this file by itself in Supabase SQL Editor. Success returns no rows.
-- Use a separate query for network-check.sql. Safe to rerun on the review schema.
do $caio_setup$
begin
  create table if not exists public.caio_requests (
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
  alter table public.caio_requests
    add column if not exists verified_at timestamptz,
    add column if not exists welcome_sent_at timestamptz,
    add column if not exists alert_sent_at timestamptz,
    add column if not exists approval_sent_at timestamptz,
    add column if not exists revision integer not null default 0;

  alter table public.caio_requests enable row level security;
  revoke all on public.caio_requests from public, anon, authenticated, service_role;
  grant select, insert, update (status, revision, welcome_sent_at, alert_sent_at, approval_sent_at)
    on public.caio_requests to service_role;

  -- Aggregate across the whole network, including requests outside the current page.
  create or replace function public.caio_dashboard()
  returns jsonb language sql stable security invoker set search_path = '' as $$
    select jsonb_build_object(
      'total', count(*),
      'pending', count(*) filter (where status = 'pending'),
      'members', count(*) filter (where kind = 'membership' and status = 'approved'),
      'registrations', count(*) filter (where kind <> 'membership'),
      'recent', count(*) filter (where created_at >= now() - interval '30 days'),
      'approved', count(*) filter (where status = 'approved'),
      'declined', count(*) filter (where status = 'declined'),
      'unsent', count(*) filter (where verified_at is not null and
         (welcome_sent_at is null or alert_sent_at is null or
          (status = 'approved' and approval_sent_at is null)))
    ) from public.caio_requests;
  $$;
  revoke execute on function public.caio_dashboard() from public, anon, authenticated;
  grant execute on function public.caio_dashboard() to service_role;
  notify pgrst, 'reload schema';
end;
$caio_setup$;
