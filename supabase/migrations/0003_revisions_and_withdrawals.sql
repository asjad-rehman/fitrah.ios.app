-- Sabilo content revision & withdrawal safety, claim-free withdrawal notices,
-- and strict function execution permissions.

alter table public.lessons
  add column if not exists superseded_by_version integer check (
    superseded_by_version is null or superseded_by_version > version
  ),
  add column if not exists withdrawn_at timestamptz,
  add column if not exists withdrawal_reason text,
  add column if not exists correction_note text;

alter table public.guides
  add column if not exists superseded_by_version integer check (
    superseded_by_version is null or superseded_by_version > version
  ),
  add column if not exists withdrawn_at timestamptz,
  add column if not exists withdrawal_reason text,
  add column if not exists correction_note text;

alter table public.lessons
  add constraint lessons_withdrawn_requires_metadata check (
    status <> 'withdrawn' or (review_decision = 'withdrawn' and withdrawn_at is not null)
  ),
  add constraint lessons_superseded_requires_target check (
    status <> 'superseded' or superseded_by_version is not null
  );

alter table public.guides
  add constraint guides_withdrawn_requires_metadata check (
    status <> 'withdrawn' or (review_decision = 'withdrawn' and withdrawn_at is not null)
  ),
  add constraint guides_superseded_requires_target check (
    status <> 'superseded' or superseded_by_version is not null
  );

-- Enforce at most one active published version per slug at the database layer.
create unique index if not exists lessons_one_published_per_slug
  on public.lessons (slug)
  where (status = 'published');

create unique index if not exists guides_one_published_per_slug
  on public.guides (slug)
  where (status = 'published');

-- Tighten function execution permissions: revoke default PUBLIC execute on personal upsert RPC.
revoke all on function public.upsert_user_progress(
  text,
  integer,
  text,
  integer,
  text,
  timestamptz,
  timestamptz,
  timestamptz
) from public;
grant execute on function public.upsert_user_progress(
  text,
  integer,
  text,
  integer,
  text,
  timestamptz,
  timestamptz,
  timestamptz
) to authenticated;

-- Claim-free public withdrawal/supersession notice feed (exposes zero religious steps/body).
create or replace function public.get_content_withdrawal_notices()
returns table (
  content_type text,
  id text,
  slug text,
  version integer,
  status text,
  superseded_by_version integer,
  withdrawn_at timestamptz,
  reason text,
  correction_note text
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    'lesson'::text as content_type,
    l.id,
    l.slug,
    l.version,
    l.status,
    l.superseded_by_version,
    l.withdrawn_at,
    null::text as reason,
    null::text as correction_note
  from public.lessons l
  where l.status in ('withdrawn', 'superseded')
  union all
  select
    'guide'::text as content_type,
    g.id,
    g.slug,
    g.version,
    g.status,
    g.superseded_by_version,
    g.withdrawn_at,
    null::text as reason,
    null::text as correction_note
  from public.guides g
  where g.status in ('withdrawn', 'superseded')
  order by content_type, slug, version;
$$;

revoke all on function public.get_content_withdrawal_notices() from public;
grant execute on function public.get_content_withdrawal_notices() to anon, authenticated;
