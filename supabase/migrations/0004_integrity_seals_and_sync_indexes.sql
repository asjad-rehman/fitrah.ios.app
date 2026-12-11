-- Sabilo P1 integrity seals, query covering indexes, commutative tie-breaking,
-- and atomic batch progress sync RPC.

-- 1. Optional lowercase SHA-256 integrity seal column on lessons and guides (upgrade-safe).
alter table public.lessons
  add column if not exists approved_content_hash text check (
    approved_content_hash is null or approved_content_hash ~ '^[a-f0-9]{64}$'
  );

alter table public.guides
  add column if not exists approved_content_hash text check (
    approved_content_hash is null or approved_content_hash ~ '^[a-f0-9]{64}$'
  );

-- 2. Covering indexes for SECURITY DEFINER publication predicates, catalog lookups, and sync reads.
create index if not exists exercises_lesson_id_idx
  on public.exercises (lesson_id);

create index if not exists lesson_sources_source_id_idx
  on public.lesson_sources (source_id, lesson_id);

create index if not exists exercise_sources_source_id_idx
  on public.exercise_sources (source_id, exercise_id);

create index if not exists guide_sources_source_id_idx
  on public.guide_sources (source_id, guide_id);

create index if not exists lessons_published_stage_idx
  on public.lessons (stage_id, id)
  where (status = 'published');

create index if not exists guides_published_category_idx
  on public.guides (category, id)
  where (status = 'published');

create index if not exists lessons_withdrawal_notices_idx
  on public.lessons (slug, version)
  where (status in ('withdrawn', 'superseded'));

create index if not exists guides_withdrawal_notices_idx
  on public.guides (slug, version)
  where (status in ('withdrawn', 'superseded'));

create index if not exists user_progress_user_updated_idx
  on public.user_progress (user_id, updated_at desc);

-- 3. Align upsert_user_progress equal-timestamp tie-breaking deterministically with TypeScript contracts.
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
set search_path = public, pg_temp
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
      when excluded.updated_at > public.user_progress.updated_at then excluded.current_step_index
      when excluded.updated_at = public.user_progress.updated_at
        and excluded.current_step_index > public.user_progress.current_step_index
        then excluded.current_step_index
      else public.user_progress.current_step_index
    end,
    selected_option_id = coalesce(
      case
        when excluded.updated_at > public.user_progress.updated_at then excluded.selected_option_id
        when excluded.updated_at = public.user_progress.updated_at
          and coalesce(excluded.selected_option_id, '') > coalesce(public.user_progress.selected_option_id, '')
          then excluded.selected_option_id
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
        when excluded.updated_at > public.user_progress.updated_at then excluded.review_due_at
        when excluded.updated_at = public.user_progress.updated_at
          and coalesce(excluded.review_due_at, '1970-01-01T00:00:00Z'::timestamptz)
            >= coalesce(public.user_progress.review_due_at, '1970-01-01T00:00:00Z'::timestamptz)
          then excluded.review_due_at
        else public.user_progress.review_due_at
      end,
      public.user_progress.review_due_at,
      excluded.review_due_at
    )
  returning * into v_row;

  return v_row;
end;
$$;

-- 4. Atomic batch progress sync RPC (SECURITY INVOKER, authenticated-only).
-- Runs all upserts in a single transaction statement; any error rolls back the entire batch.
create or replace function public.sync_user_progress_batch(p_records jsonb)
returns setof public.user_progress
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_item jsonb;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if p_records is null or jsonb_typeof(p_records) <> 'array' then
    raise exception 'p_records must be a JSON array';
  end if;

  if jsonb_array_length(p_records) > 100 then
    raise exception 'Batch exceeds maximum of 100 progress records';
  end if;

  for v_item in select value from jsonb_array_elements(p_records)
  loop
    if jsonb_typeof(v_item) <> 'object' then
      raise exception 'Each progress entry must be a JSON object';
    end if;

    if (v_item ? 'user_id') or (v_item ? 'userId') then
      raise exception 'Client-supplied user identity is forbidden in progress sync records';
    end if;

    perform public.upsert_user_progress(
      v_item->>'lessonId',
      (v_item->>'lessonVersion')::integer,
      v_item->>'status',
      (v_item->>'currentStepIndex')::integer,
      nullif(v_item->>'selectedOptionId', ''),
      (v_item->>'updatedAt')::timestamptz,
      nullif(v_item->>'completedAt', '')::timestamptz,
      nullif(v_item->>'reviewDueAt', '')::timestamptz
    );
  end loop;

  return query
    select up.*
    from public.user_progress up
    where up.user_id = v_user_id
    order by up.lesson_id asc, up.lesson_version asc;
end;
$$;

revoke all on function public.sync_user_progress_batch(jsonb) from public;
grant execute on function public.sync_user_progress_batch(jsonb) to authenticated;
