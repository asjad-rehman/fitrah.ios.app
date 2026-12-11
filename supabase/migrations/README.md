# Supabase Migrations (P1 Preparation)

Prepared PostgreSQL schema, owner-only RLS policies, and idempotent guest-sync upsert RPC per `docs/ARCHITECTURE.md` and `docs/API.md`.

## Files

- `0001_initial_schema.sql`: Defines `stages`, `sources`, `lessons`, `exercises`, `lesson_sources`, `exercise_sources`, `guides`, `guide_sources`, `profiles`, and `user_progress` with relational integrity and publication-gate check constraints.
- `0002_rls_and_progress_upsert.sql`: Enables RLS across all tables, restricts public `SELECT` exclusively to human-approved `published` content and verified linked sources, restricts `profiles` and `user_progress` to `auth.uid() = user_id` (`anon` denied), and adds the `SECURITY INVOKER` `upsert_user_progress` RPC.

## Reversibility

Before any production data exists, rolling back `0002` and `0001` drops `public.upsert_user_progress`, policies, and tables cleanly in reverse order (`user_progress`, `profiles`, `guide_sources`, `guides`, `exercise_sources`, `lesson_sources`, `exercises`, `lessons`, `sources`, `stages`).

## Verification status

- Structural SQL assertions and relational SQLite parity tests (`tests/backend/migrations.test.ts`) run locally without credentials.
- Live PostgreSQL/Supabase RLS execution (`psql` / Docker local Supabase stack) has **not** run in this session because Docker/PostgreSQL is not installed locally and no live Supabase project is provisioned (founder P1 gate).
