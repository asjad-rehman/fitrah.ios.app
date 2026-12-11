-- Explicit rollback script for Sabilo P1 schema migrations (0003 -> 0002 -> 0001).
-- Tested against local PostgreSQL 16 in tests/backend/migrations.test.ts.
-- WARNING: Destructive in populated environments; back up personal rows before running.

drop function if exists public.get_content_withdrawal_notices();
drop function if exists public.upsert_user_progress(
  text,
  integer,
  text,
  integer,
  text,
  timestamptz,
  timestamptz,
  timestamptz
);

-- Drop tables (and their RLS policies) before dropping the predicate functions they depend on.
drop table if exists public.user_progress;
drop table if exists public.profiles;
drop table if exists public.guide_sources;
drop table if exists public.guides;
drop table if exists public.exercise_sources;
drop table if exists public.lesson_sources;
drop table if exists public.exercises;
drop table if exists public.lessons;
drop table if exists public.sources;
drop table if exists public.stages;

drop function if exists public.is_published_verified_source(text);
drop function if exists public.is_published_guide(text);
drop function if exists public.is_published_lesson(text);
