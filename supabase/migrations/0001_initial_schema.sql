-- Sabilo P1 database foundation: curriculum content, human review gates,
-- verified sources, and personal guest-sync tables.
-- Note: Do not store religious identity or chat transcripts by default.

create table if not exists public.stages (
  id text primary key,
  slug text not null unique,
  sort_order integer not null unique check (sort_order > 0),
  title text not null,
  summary text not null,
  module_titles jsonb not null default '[]'::jsonb
);

create table if not exists public.sources (
  id text primary key,
  source_type text not null check (
    source_type in ('quran', 'hadith', 'scholarly', 'editorial_placeholder')
  ),
  work text not null,
  locator text not null,
  translation_attribution text,
  license text not null,
  url text,
  verification_status text not null check (
    verification_status in ('verified', 'pending_verification')
  ),
  verified_by text,
  verified_at timestamptz,
  constraint sources_verified_requires_metadata check (
    verification_status <> 'verified'
    or (
      source_type <> 'editorial_placeholder'
      and verified_by is not null
      and length(trim(verified_by)) > 0
      and verified_at is not null
    )
  )
);

create table if not exists public.lessons (
  id text primary key,
  stage_id text not null references public.stages(id) on delete restrict,
  slug text not null,
  version integer not null check (version > 0),
  status text not null check (
    status in (
      'draft',
      'source_checked',
      'scholarly_review',
      'approved',
      'published',
      'withdrawn',
      'superseded'
    )
  ),
  title text not null,
  objective text not null,
  audience jsonb not null,
  locale text not null,
  author text not null,
  duration_minutes integer not null check (duration_minutes > 0 and duration_minutes <= 15),
  school_scope text not null,
  body_json jsonb not null,
  review_decision text not null check (
    review_decision in ('pending', 'approved', 'changes_requested', 'withdrawn')
  ),
  reviewer_name text,
  reviewer_role text,
  reviewed_at timestamptz,
  approved_version integer check (approved_version is null or approved_version > 0),
  review_notes text,
  unique (slug, version),
  constraint lessons_published_requires_human_approval check (
    status <> 'published'
    or (
      review_decision = 'approved'
      and reviewer_name is not null
      and length(trim(reviewer_name)) > 0
      and reviewer_role is not null
      and length(trim(reviewer_role)) > 0
      and reviewed_at is not null
      and approved_version = version
    )
  )
);

create table if not exists public.exercises (
  id text primary key,
  lesson_id text not null references public.lessons(id) on delete cascade,
  exercise_type text not null check (exercise_type in ('single_choice')),
  payload_json jsonb not null
);

create table if not exists public.lesson_sources (
  lesson_id text not null references public.lessons(id) on delete cascade,
  source_id text not null references public.sources(id) on delete restrict,
  primary key (lesson_id, source_id)
);

create table if not exists public.exercise_sources (
  exercise_id text not null references public.exercises(id) on delete cascade,
  source_id text not null references public.sources(id) on delete restrict,
  primary key (exercise_id, source_id)
);

create table if not exists public.guides (
  id text primary key,
  slug text not null,
  category text not null check (category in ('wudu', 'salah', 'ramadan')),
  version integer not null check (version > 0),
  status text not null check (
    status in (
      'draft',
      'source_checked',
      'scholarly_review',
      'approved',
      'published',
      'withdrawn',
      'superseded'
    )
  ),
  title text not null,
  objective text not null,
  direct_access boolean not null default true check (direct_access = true),
  school_scope text not null,
  steps_json jsonb not null,
  review_decision text not null check (
    review_decision in ('pending', 'approved', 'changes_requested', 'withdrawn')
  ),
  reviewer_name text,
  reviewer_role text,
  reviewed_at timestamptz,
  approved_version integer check (approved_version is null or approved_version > 0),
  review_notes text,
  unique (slug, version),
  constraint guides_published_requires_human_approval check (
    status <> 'published'
    or (
      review_decision = 'approved'
      and reviewer_name is not null
      and length(trim(reviewer_name)) > 0
      and reviewer_role is not null
      and length(trim(reviewer_role)) > 0
      and reviewed_at is not null
      and approved_version = version
    )
  )
);

create table if not exists public.guide_sources (
  guide_id text not null references public.guides(id) on delete cascade,
  source_id text not null references public.sources(id) on delete restrict,
  primary key (guide_id, source_id)
);

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  starting_point text check (
    starting_point is null
    or starting_point in ('exploring', 'new_muslim', 'returning', 'ramadan', 'direct_practice')
  ),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id text not null,
  lesson_version integer not null check (lesson_version > 0),
  status text not null check (status in ('in_progress', 'completed')),
  current_step_index integer not null default 0 check (current_step_index >= 0),
  selected_option_id text,
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  review_due_at timestamptz,
  unique (user_id, lesson_id, lesson_version)
);
