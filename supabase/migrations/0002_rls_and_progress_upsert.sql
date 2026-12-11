-- Sabilo RLS policies and idempotent guest-sync progress upsert.
-- Enforces:
-- 1. Non-recursive publication-gate predicates (SECURITY DEFINER boolean checks) so
--    lessons/guides/sources/exercises/join tables never trigger RLS policy recursion.
-- 2. Public reads strictly return human-approved published content and verified linked sources.
-- 3. Personal progress & profile rows are strictly owner-only (auth.uid() = user_id).
-- 4. Anonymous rows are denied on personal tables.

alter table public.stages enable row level security;
alter table public.sources enable row level security;
alter table public.lessons enable row level security;
alter table public.exercises enable row level security;
alter table public.lesson_sources enable row level security;
alter table public.exercise_sources enable row level security;
alter table public.guides enable row level security;
alter table public.guide_sources enable row level security;
alter table public.profiles enable row level security;
alter table public.user_progress enable row level security;

-- Non-recursive read-only publication-gate predicates.
-- Using narrow SECURITY DEFINER boolean checks with locked search_path breaks the
-- lessons <-> lesson_sources <-> sources RLS evaluation cycle safely.
create or replace function public.is_published_lesson(p_lesson_id text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.lessons l
    where l.id = p_lesson_id
      and l.status = 'published'
      and l.review_decision = 'approved'
      and l.approved_version = l.version
      and l.reviewer_name is not null
      and length(trim(l.reviewer_name)) > 0
      and l.reviewer_role is not null
      and length(trim(l.reviewer_role)) > 0
      and l.reviewed_at is not null
      and exists (
        select 1
        from public.lesson_sources ls
        join public.sources s on s.id = ls.source_id
        where ls.lesson_id = l.id
          and s.verification_status = 'verified'
          and s.source_type <> 'editorial_placeholder'
          and s.verified_by is not null
          and s.verified_at is not null
      )
      and not exists (
        select 1
        from public.lesson_sources ls
        join public.sources s on s.id = ls.source_id
        where ls.lesson_id = l.id
          and (
            s.verification_status <> 'verified'
            or s.source_type = 'editorial_placeholder'
            or s.verified_by is null
            or s.verified_at is null
          )
      )
      and not exists (
        select 1
        from public.exercises e
        join public.exercise_sources es on es.exercise_id = e.id
        join public.sources s on s.id = es.source_id
        where e.lesson_id = l.id
          and (
            s.verification_status <> 'verified'
            or s.source_type = 'editorial_placeholder'
            or s.verified_by is null
            or s.verified_at is null
          )
      )
  );
$$;

create or replace function public.is_published_guide(p_guide_id text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.guides g
    where g.id = p_guide_id
      and g.status = 'published'
      and g.review_decision = 'approved'
      and g.approved_version = g.version
      and g.reviewer_name is not null
      and length(trim(g.reviewer_name)) > 0
      and g.reviewer_role is not null
      and length(trim(g.reviewer_role)) > 0
      and g.reviewed_at is not null
      and exists (
        select 1
        from public.guide_sources gs
        join public.sources s on s.id = gs.source_id
        where gs.guide_id = g.id
          and s.verification_status = 'verified'
          and s.source_type <> 'editorial_placeholder'
          and s.verified_by is not null
          and s.verified_at is not null
      )
      and not exists (
        select 1
        from public.guide_sources gs
        join public.sources s on s.id = gs.source_id
        where gs.guide_id = g.id
          and (
            s.verification_status <> 'verified'
            or s.source_type = 'editorial_placeholder'
            or s.verified_by is null
            or s.verified_at is null
          )
      )
  );
$$;

create or replace function public.is_published_verified_source(p_source_id text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.sources s
    where s.id = p_source_id
      and s.verification_status = 'verified'
      and s.source_type <> 'editorial_placeholder'
      and s.verified_by is not null
      and s.verified_at is not null
      and (
        exists (
          select 1
          from public.lesson_sources ls
          where ls.source_id = s.id
            and public.is_published_lesson(ls.lesson_id)
        )
        or exists (
          select 1
          from public.exercise_sources es
          join public.exercises e on e.id = es.exercise_id
          where es.source_id = s.id
            and public.is_published_lesson(e.lesson_id)
        )
        or exists (
          select 1
          from public.guide_sources gs
          where gs.source_id = s.id
            and public.is_published_guide(gs.guide_id)
        )
      )
  );
$$;

revoke all on function public.is_published_lesson(text) from public;
grant execute on function public.is_published_lesson(text) to anon, authenticated;

revoke all on function public.is_published_guide(text) from public;
grant execute on function public.is_published_guide(text) to anon, authenticated;

revoke all on function public.is_published_verified_source(text) from public;
grant execute on function public.is_published_verified_source(text) to anon, authenticated;

-- Public read policies (published, human-approved content only; zero policy cycles)
create policy stages_public_read
  on public.stages
  for select
  to anon, authenticated
  using (true);

create policy lessons_public_read_published_only
  on public.lessons
  for select
  to anon, authenticated
  using (public.is_published_lesson(id));

create policy guides_public_read_published_only
  on public.guides
  for select
  to anon, authenticated
  using (public.is_published_guide(id));

create policy exercises_public_read_published_only
  on public.exercises
  for select
  to anon, authenticated
  using (public.is_published_lesson(lesson_id));

create policy lesson_sources_public_read_published_only
  on public.lesson_sources
  for select
  to anon, authenticated
  using (public.is_published_lesson(lesson_id));

create policy exercise_sources_public_read_published_only
  on public.exercise_sources
  for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.exercises e
      where e.id = exercise_sources.exercise_id
        and public.is_published_lesson(e.lesson_id)
    )
  );

create policy guide_sources_public_read_published_only
  on public.guide_sources
  for select
  to anon, authenticated
  using (public.is_published_guide(guide_id));

create policy sources_public_read_verified_published_only
  on public.sources
  for select
  to anon, authenticated
  using (public.is_published_verified_source(id));

-- Personal tables: deny anon explicitly and restrict authenticated users to their own rows
revoke all on public.profiles from anon;
revoke all on public.user_progress from anon;

create policy profiles_owner_select
  on public.profiles
  for select
  to authenticated
  using (auth.uid() is not null and auth.uid() = user_id);

create policy profiles_owner_insert
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() is not null and auth.uid() = user_id);

create policy profiles_owner_update
  on public.profiles
  for update
  to authenticated
  using (auth.uid() is not null and auth.uid() = user_id)
  with check (auth.uid() is not null and auth.uid() = user_id);

create policy profiles_owner_delete
  on public.profiles
  for delete
  to authenticated
  using (auth.uid() is not null and auth.uid() = user_id);

create policy user_progress_owner_select
  on public.user_progress
  for select
  to authenticated
  using (auth.uid() is not null and auth.uid() = user_id);

create policy user_progress_owner_insert
  on public.user_progress
  for insert
  to authenticated
  with check (auth.uid() is not null and auth.uid() = user_id);

create policy user_progress_owner_update
  on public.user_progress
  for update
  to authenticated
  using (auth.uid() is not null and auth.uid() = user_id)
  with check (auth.uid() is not null and auth.uid() = user_id);

create policy user_progress_owner_delete
  on public.user_progress
  for delete
  to authenticated
  using (auth.uid() is not null and auth.uid() = user_id);

-- Idempotent progress upsert preserving completed status and latest completion timestamp.
-- Runs as SECURITY INVOKER so owner-only RLS policies always apply.
create or replace function public.upsert_user_progress(
  p_lesson_id text,
  p_lesson_version integer,
  p_status text,
  p_current_step_index integer,
  p_selected_option_id text default null,
  p_updated_at timestamptz default now(),
  p_completed_at timestamptz default null,
  p_review_due_at timestamptz default null
)
returns public.user_progress
language plpgsql
security invoker
as $$
declare
  v_user_id uuid := auth.uid();
  v_row public.user_progress;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  insert into public.user_progress (
    user_id,
    lesson_id,
    lesson_version,
    status,
    current_step_index,
    selected_option_id,
    updated_at,
    completed_at,
    review_due_at
  )
  values (
    v_user_id,
    p_lesson_id,
    p_lesson_version,
    p_status,
    p_current_step_index,
    p_selected_option_id,
    p_updated_at,
    p_completed_at,
    p_review_due_at
  )
  on conflict (user_id, lesson_id, lesson_version)
  do update set
    status = case
      when public.user_progress.status = 'completed' or excluded.status = 'completed' then 'completed'
      else 'in_progress'
    end,
    current_step_index = case
      when excluded.updated_at >= public.user_progress.updated_at then excluded.current_step_index
      else public.user_progress.current_step_index
    end,
    selected_option_id = coalesce(
      case
        when excluded.updated_at >= public.user_progress.updated_at then excluded.selected_option_id
        else public.user_progress.selected_option_id
      end,
      public.user_progress.selected_option_id,
      excluded.selected_option_id
    ),
    updated_at = greatest(public.user_progress.updated_at, excluded.updated_at),
    completed_at = case
      when public.user_progress.completed_at is null then excluded.completed_at
      when excluded.completed_at is null then public.user_progress.completed_at
      else greatest(public.user_progress.completed_at, excluded.completed_at)
    end,
    review_due_at = coalesce(
      case
        when excluded.updated_at >= public.user_progress.updated_at then excluded.review_due_at
        else public.user_progress.review_due_at
      end,
      public.user_progress.review_due_at,
      excluded.review_due_at
    )
  returning * into v_row;

  return v_row;
end;
$$;
