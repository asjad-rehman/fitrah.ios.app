-- DESTRUCTIVE RESET SCRIPT for Sabilo P1 local/disposable PostgreSQL verification (0004 -> 0003 -> 0002 -> 0001).
-- WARNING — DESTRUCTIVE IN POPULATED ENVIRONMENTS:
--   Drops public.profiles and public.user_progress along with all personal learner progress.
--   NEVER execute this script against a live production database.
--   For future production recovery, prefer forward non-destructive corrective migrations + point-in-time snapshots.

drop function if exists public.sync_user_progress_batch(jsonb);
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

-- Drop tables (and their indexes/RLS policies) before dropping predicate functions they depend on.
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
