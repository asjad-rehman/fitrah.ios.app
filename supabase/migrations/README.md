# Supabase Migrations (P1 Preparation)

Prepared PostgreSQL schema, non-recursive RLS policies, revision/withdrawal safety, idempotent guest-sync upsert RPC, and tested rollback script per `docs/ARCHITECTURE.md` and `docs/API.md`.

## Files

- `0001_initial_schema.sql`: Defines `stages`, `sources`, `lessons`, `exercises`, `lesson_sources`, `exercise_sources`, `guides`, `guide_sources`, `profiles`, and `user_progress` with relational integrity and publication-gate check constraints.
- `0002_rls_and_progress_upsert.sql`: Enables RLS across all 10 tables, uses non-recursive `SECURITY DEFINER` boolean predicates (`is_published_lesson`, `is_published_guide`, `is_published_verified_source` with locked `search_path = public, pg_temp`) to gate public `SELECT` exclusively to human-approved `published` content and verified linked sources, denies `anon` and restricts `profiles` and `user_progress` to `auth.uid() = user_id`, and adds the `SECURITY INVOKER` `upsert_user_progress` RPC.
- `0003_revisions_and_withdrawals.sql`: Adds `superseded_by_version`, `withdrawn_at`, `withdrawal_reason`, and `correction_note` columns/constraints; enforces at most one `published` version per slug via partial unique indexes; revokes `PUBLIC` execute on `upsert_user_progress` (restricting execution strictly to `authenticated`); and adds claim-free `get_content_withdrawal_notices()` RPC.
- `rollback_all.sql`: Explicit reverse-order teardown of all Sabilo RPCs, predicates, and tables (`0003 -> 0002 -> 0001`).

## Verification status

- Verified directly against a real ephemeral PostgreSQL 16 instance (`initdb` + `pg_ctl` + `psql`) in `tests/backend/migrations.test.ts` testing `anon` and `authenticated` roles, non-recursive publication gating, one-published-per-slug uniqueness, withdrawal/supersession transitions, `anon` denial on personal tables and `upsert_user_progress`, cross-user isolation, idempotent upsert, and full rollback + clean re-apply.
- No live hosted Supabase project is connected or provisioned (founder P1 gate).
