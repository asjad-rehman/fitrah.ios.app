# Supabase Migrations (P1 Preparation)

Prepared PostgreSQL schema, non-recursive RLS policies, and idempotent guest-sync upsert RPC per `docs/ARCHITECTURE.md` and `docs/API.md`.

## Files

- `0001_initial_schema.sql`: Defines `stages`, `sources`, `lessons`, `exercises`, `lesson_sources`, `exercise_sources`, `guides`, `guide_sources`, `profiles`, and `user_progress` with relational integrity and publication-gate check constraints.
- `0002_rls_and_progress_upsert.sql`: Enables RLS across all 10 tables, uses non-recursive `SECURITY DEFINER` boolean predicates (`is_published_lesson`, `is_published_guide`, `is_published_verified_source` with locked `search_path = public, pg_temp`) to gate public `SELECT` exclusively to human-approved `published` content and verified linked sources, denies `anon` and restricts `profiles` and `user_progress` to `auth.uid() = user_id`, and adds the `SECURITY INVOKER` `upsert_user_progress` RPC.

## Reversibility

Before any production data exists, rolling back `0002` and `0001` drops `public.upsert_user_progress`, predicate functions, policies, and tables cleanly in reverse order (`user_progress`, `profiles`, `guide_sources`, `guides`, `exercise_sources`, `lesson_sources`, `exercises`, `lessons`, `sources`, `stages`).

## Verification status

- Verified directly against a real ephemeral PostgreSQL 16 instance (`initdb` + `pg_ctl` + `psql`) in `tests/backend/migrations.test.ts` testing `anon` and `authenticated` roles, non-recursive publication gating, `anon` denial on personal tables, cross-user `SELECT`/`INSERT`/`UPDATE`/`DELETE` isolation, and idempotent `upsert_user_progress`.
- No live hosted Supabase project is connected or provisioned (founder P1 gate).
