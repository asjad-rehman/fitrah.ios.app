# Supabase Migrations (P1 Preparation)

Prepared PostgreSQL schema, non-recursive RLS policies, revision/withdrawal safety, integrity-seal storage, query covering indexes, idempotent atomic batch sync RPC, and disposable-DB rollback script per `docs/ARCHITECTURE.md` and `docs/API.md`.

## Migration Policy

- **Forward-once numbered migrations (`0001` -> `0002` -> `0003` -> `0004`):** Each migration is designed to be applied sequentially once per database environment (`alter ... add column if not exists` / `create index if not exists` guard additive DDL; constraint additions assume sequential migration tracking). Do not re-run historical migrations out of order.
- **Destructive teardown (`rollback_all.sql`):** Explicitly marked **DESTRUCTIVE** because it drops `public.profiles` and `public.user_progress`. Use only against disposable local PostgreSQL instances in automated tests.
- **Production forward-recovery path:** In any future populated environment, take a database snapshot before applying migrations and fix issues via a new additive forward migration rather than running `rollback_all.sql`.

## Files

- `0001_initial_schema.sql`: Defines `stages`, `sources`, `lessons`, `exercises`, `lesson_sources`, `exercise_sources`, `guides`, `guide_sources`, `profiles`, and `user_progress` with relational integrity and publication-gate check constraints.
- `0002_rls_and_progress_upsert.sql`: Enables RLS across all 10 tables, uses non-recursive `SECURITY DEFINER` boolean predicates (`is_published_lesson`, `is_published_guide`, `is_published_verified_source` with locked `search_path = public, pg_temp`) to gate public `SELECT` exclusively to human-approved `published` content and verified linked sources, denies `anon` and restricts `profiles` and `user_progress` to `auth.uid() = user_id`, and adds the `SECURITY INVOKER` `upsert_user_progress` RPC.
- `0003_revisions_and_withdrawals.sql`: Adds `superseded_by_version`, `withdrawn_at`, `withdrawal_reason`, and `correction_note` columns/constraints; enforces at most one `published` version per slug via partial unique indexes; revokes `PUBLIC` execute on `upsert_user_progress` (restricting execution strictly to `authenticated`); and adds claim-free `get_content_withdrawal_notices()` RPC.
- `0004_integrity_seals_and_sync_indexes.sql`: Adds SHA-256 format check constraints for `approved_content_hash` on `lessons`/`guides`, covering indexes for join predicates and notice queries, deterministic equal-timestamp tie-breaking in `upsert_user_progress`, and the atomic authenticated-only `sync_user_progress_batch(jsonb)` RPC.
- `rollback_all.sql`: Disposable-environment destructive reverse teardown of all Sabilo RPCs, predicates, and tables (`0004 -> 0003 -> 0002 -> 0001`).

## Verification status

- Verified directly against a real ephemeral PostgreSQL 16 instance (`initdb` + `pg_ctl` + `psql`) in `tests/backend/migrations.test.ts`:
  - Clean `0001 -> 0002 -> 0003 -> 0004` install and seeded `0001+0002 -> 0003 -> 0004` upgrade path.
  - `anon` and `authenticated` role isolation, cross-user table/RPC rejection, and `sync_user_progress_batch` atomic rollback on partial batch failure.
  - `pg_proc` / grant audit of `SECURITY DEFINER` locked `search_path` and `PUBLIC`/`anon` denial.
  - Query index presence and index-backed plan checks alongside `rollback_all.sql` teardown + clean reinstall.
- No live hosted Supabase project is connected or provisioned (founder P1 gate). Required future credentials/approval: Supabase project URL, anon key, JWT JWKS/issuer config, and founder approval to enable user accounts.
