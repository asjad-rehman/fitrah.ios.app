import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  mergeProgressRecords,
  SAMPLE_DRAFT_CATALOG,
  type LessonProgressRecord,
} from '../../packages/contracts/src';
import { createWorkerApp } from '../../worker/src/app';
import {
  createPostgresProgressSyncRepository,
  type PostgresProgressRow,
  type PostgresSyncExecutor,
} from '../../worker/src/postgresProgressAdapter';
import { createSyntheticPrincipalResolver } from '../../worker/src/progressSync';

const MIGRATIONS_DIR = path.resolve(__dirname, '../../supabase/migrations');

function findPostgresBinDir(): string {
  const candidates = [
    '/opt/homebrew/opt/postgresql@16/bin',
    '/opt/homebrew/opt/postgresql@17/bin',
    '/opt/homebrew/opt/postgresql@15/bin',
    '/usr/lib/postgresql/16/bin',
    '/usr/lib/postgresql/15/bin',
    '/usr/lib/postgresql/17/bin',
    '/usr/local/opt/postgresql@16/bin',
  ];

  for (const dir of candidates) {
    if (
      fs.existsSync(path.join(dir, 'initdb')) &&
      fs.existsSync(path.join(dir, 'pg_ctl')) &&
      fs.existsSync(path.join(dir, 'psql'))
    ) {
      return dir;
    }
  }

  // Fallback to PATH
  try {
    const psqlPath = execFileSync('which', ['psql'], { encoding: 'utf8' }).trim();
    if (psqlPath) {
      const dir = path.dirname(psqlPath);
      if (fs.existsSync(path.join(dir, 'initdb')) && fs.existsSync(path.join(dir, 'pg_ctl'))) {
        return dir;
      }
    }
  } catch {
    // Fall through to error below
  }

  throw new Error(
    'PostgreSQL binaries (initdb, pg_ctl, psql) are required to run actual RLS policy tests.',
  );
}

async function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      srv.close((err) => (err ? reject(err) : resolve(port)));
    });
    srv.on('error', reject);
  });
}

describe('Supabase migration schema & actual PostgreSQL RLS tests', () => {
  const sql0001 = fs.readFileSync(path.join(MIGRATIONS_DIR, '0001_initial_schema.sql'), 'utf8');
  const sql0002 = fs.readFileSync(
    path.join(MIGRATIONS_DIR, '0002_rls_and_progress_upsert.sql'),
    'utf8',
  );

  it('enables RLS on all tables and stores no religious identity or chat transcript columns', () => {
    const tables = [
      'stages',
      'sources',
      'lessons',
      'exercises',
      'lesson_sources',
      'exercise_sources',
      'guides',
      'guide_sources',
      'profiles',
      'user_progress',
    ];
    for (const table of tables) {
      expect(sql0002).toContain(`alter table public.${table} enable row level security;`);
    }

    expect(sql0001.toLowerCase()).not.toContain('religious_identity');
    expect(sql0001.toLowerCase()).not.toContain('chat_log');
    expect(sql0001.toLowerCase()).not.toContain('chat_transcript');
    expect(sql0001).toContain('unique (user_id, lesson_id, lesson_version)');
  });

  it('applies 0001 + 0002 on local PostgreSQL and enforces non-recursive publication gate, anon denial, cross-user isolation, and idempotent upsert', async () => {
    const pgBin = findPostgresBinDir();
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'sabilo-pg-'));
    const dataDir = path.join(tmpRoot, 'data');
    const socketDir = path.join(tmpRoot, 'sock');
    const logFile = path.join(tmpRoot, 'postgres.log');
    fs.mkdirSync(socketDir, { recursive: true });

    const port = await getFreePort();
    const psql = (args: string[], input?: string) =>
      execFileSync(
        path.join(pgBin, 'psql'),
        ['-q', '-h', socketDir, '-p', String(port), '-U', 'postgres', '-d', 'postgres', ...args],
        { input, encoding: 'utf8' },
      );

    execFileSync(
      path.join(pgBin, 'initdb'),
      ['-D', dataDir, '-U', 'postgres', '--auth=trust', '--encoding=UTF8'],
      { stdio: 'pipe' },
    );
    execFileSync(
      path.join(pgBin, 'pg_ctl'),
      [
        '-D',
        dataDir,
        '-l',
        logFile,
        '-o',
        `-k ${socketDir} -p ${port} -c listen_addresses=''`,
        'start',
      ],
      { stdio: 'pipe' },
    );

    try {
      // 1. Create minimal Supabase auth schema, auth.uid(), and anon / authenticated roles
      psql(
        ['-v', 'ON_ERROR_STOP=1'],
        `
        create schema if not exists auth;
        create table if not exists auth.users (
          id uuid primary key
        );
        create or replace function auth.uid()
        returns uuid
        language sql
        stable
        as $$
          select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
        $$;

        do $$
        begin
          if not exists (select 1 from pg_roles where rolname = 'anon') then
            create role anon nologin;
          end if;
          if not exists (select 1 from pg_roles where rolname = 'authenticated') then
            create role authenticated nologin;
          end if;
        end
        $$;

        grant usage on schema auth to anon, authenticated;
        grant execute on function auth.uid() to anon, authenticated;
        grant usage on schema public to anon, authenticated;
        grant select on all tables in schema public to anon, authenticated;
        alter default privileges in schema public grant select on tables to anon, authenticated;
      `,
      );

      // 2. Apply actual migrations cleanly
      psql(['-v', 'ON_ERROR_STOP=1', '-f', path.join(MIGRATIONS_DIR, '0001_initial_schema.sql')]);
      psql([
        '-v',
        'ON_ERROR_STOP=1',
        '-f',
        path.join(MIGRATIONS_DIR, '0002_rls_and_progress_upsert.sql'),
      ]);
      psql([
        '-v',
        'ON_ERROR_STOP=1',
        '-f',
        path.join(MIGRATIONS_DIR, '0003_revisions_and_withdrawals.sql'),
      ]);

      // Grant table DML privileges as Supabase does before RLS evaluation
      psql(
        ['-v', 'ON_ERROR_STOP=1'],
        `
        grant select on public.stages, public.sources, public.lessons, public.exercises,
          public.lesson_sources, public.exercise_sources, public.guides, public.guide_sources
          to anon, authenticated;
        grant select, insert, update, delete on public.profiles, public.user_progress to authenticated;
        grant execute on function public.upsert_user_progress(
          text, integer, text, integer, text, timestamptz, timestamptz, timestamptz
        ) to authenticated;
      `,
      );

      // 3. Seed mixed published, draft, withdrawn, and mixed-source fixtures + 2 users
      psql(
        ['-v', 'ON_ERROR_STOP=1'],
        `
        insert into auth.users (id) values
          ('11111111-1111-1111-1111-111111111111'),
          ('22222222-2222-2222-2222-222222222222');

        insert into public.stages (id, slug, sort_order, title, summary, module_titles)
        values ('stage-believe', 'believe', 1, 'Believe', 'Foundations', '["Intro"]'::jsonb);

        insert into public.sources (
          id, source_type, work, locator, translation_attribution, license, verification_status, verified_by, verified_at
        ) values
          ('src-draft', 'editorial_placeholder', 'Draft Slot', 'Pending', null, 'Draft', 'pending_verification', null, null),
          ('src-verified-pub', 'scholarly', 'Verified Work', 'Sec 1.1', 'Verified Trans', 'CC BY 4.0', 'verified', 'Dr. Reviewer', '2026-12-10T00:00:00Z'),
          ('src-verified-draft-only', 'scholarly', 'Unused Verified Work', 'Sec 9.9', 'Verified Trans', 'CC BY 4.0', 'verified', 'Dr. Reviewer', '2026-12-10T00:00:00Z');

        insert into public.lessons (
          id, stage_id, slug, version, status, title, objective, audience, locale, author, duration_minutes,
          school_scope, body_json, review_decision, reviewer_name, reviewer_role, reviewed_at, approved_version, withdrawn_at
        ) values
          ('lesson-draft', 'stage-believe', 'draft-lesson', 1, 'draft', 'Draft', 'Obj', '["explorer"]'::jsonb, 'en', 'Author', 4,
           'General', '[]'::jsonb, 'pending', null, null, null, null, null),
          ('lesson-withdrawn', 'stage-believe', 'withdrawn-lesson', 1, 'withdrawn', 'Withdrawn', 'Obj', '["explorer"]'::jsonb, 'en', 'Author', 4,
           'General', '[]'::jsonb, 'withdrawn', 'Dr. Reviewer', 'Scholar', '2026-12-10T00:00:00Z', 1, '2026-12-10T00:00:00Z'),
          ('lesson-published', 'stage-believe', 'published-lesson', 1, 'published', 'Published', 'Obj', '["explorer"]'::jsonb, 'en', 'Author', 4,
           'General', '[]'::jsonb, 'approved', 'Dr. Reviewer', 'Scholar', '2026-12-10T00:00:00Z', 1, null),
          ('lesson-mixed-unverified', 'stage-believe', 'mixed-lesson', 1, 'published', 'Mixed', 'Obj', '["explorer"]'::jsonb, 'en', 'Author', 4,
           'General', '[]'::jsonb, 'approved', 'Dr. Reviewer', 'Scholar', '2026-12-10T00:00:00Z', 1, null);

        insert into public.exercises (id, lesson_id, exercise_type, payload_json) values
          ('ex-draft', 'lesson-draft', 'single_choice', '{}'::jsonb),
          ('ex-pub', 'lesson-published', 'single_choice', '{}'::jsonb);

        insert into public.lesson_sources (lesson_id, source_id) values
          ('lesson-draft', 'src-verified-draft-only'),
          ('lesson-published', 'src-verified-pub'),
          ('lesson-mixed-unverified', 'src-verified-pub'),
          ('lesson-mixed-unverified', 'src-draft');

        insert into public.exercise_sources (exercise_id, source_id) values
          ('ex-draft', 'src-draft'),
          ('ex-pub', 'src-verified-pub');

        insert into public.guides (
          id, slug, category, version, status, title, objective, direct_access, school_scope, steps_json,
          review_decision, reviewer_name, reviewer_role, reviewed_at, approved_version
        ) values
          ('guide-draft', 'wudu-draft', 'wudu', 1, 'draft', 'Draft Wudu', 'Obj', true, 'General', '[]'::jsonb,
           'pending', null, null, null, null),
          ('guide-pub', 'wudu-pub', 'wudu', 1, 'published', 'Published Wudu', 'Obj', true, 'General', '[]'::jsonb,
           'approved', 'Dr. Reviewer', 'Scholar', '2026-12-10T00:00:00Z', 1);

        insert into public.guide_sources (guide_id, source_id) values
          ('guide-draft', 'src-draft'),
          ('guide-pub', 'src-verified-pub');
      `,
      );

      // 4. Verify ROLE anon queries (no infinite policy recursion, only published + verified rows visible)
      const anonCatalogOut = psql(
        ['-At', '-v', 'ON_ERROR_STOP=1'],
        `
        begin;
        set local role anon;
        select 'lessons:' || coalesce(string_agg(id, ',' order by id), '') from public.lessons;
        select 'guides:' || coalesce(string_agg(id, ',' order by id), '') from public.guides;
        select 'exercises:' || coalesce(string_agg(id, ',' order by id), '') from public.exercises;
        select 'sources:' || coalesce(string_agg(id, ',' order by id), '') from public.sources;
        select 'lesson_sources:' || coalesce(string_agg(lesson_id, ',' order by lesson_id), '') from public.lesson_sources;
        select 'guide_sources:' || coalesce(string_agg(guide_id, ',' order by guide_id), '') from public.guide_sources;
        select 'exercise_sources:' || coalesce(string_agg(exercise_id, ',' order by exercise_id), '') from public.exercise_sources;
        commit;
      `,
      )
        .trim()
        .split('\n');

      expect(anonCatalogOut).toEqual([
        'lessons:lesson-published',
        'guides:guide-pub',
        'exercises:ex-pub',
        'sources:src-verified-pub',
        'lesson_sources:lesson-published',
        'guide_sources:guide-pub',
        'exercise_sources:ex-pub',
      ]);

      // Verify anon is denied on personal tables
      expect(() =>
        psql(
          ['-At', '-v', 'ON_ERROR_STOP=1'],
          `
          begin;
          set local role anon;
          select * from public.user_progress;
          commit;
        `,
        ),
      ).toThrow(/permission denied/i);

      expect(() =>
        psql(
          ['-At', '-v', 'ON_ERROR_STOP=1'],
          `
          begin;
          set local role anon;
          select * from public.profiles;
          commit;
        `,
        ),
      ).toThrow(/permission denied/i);

      // 5. Verify ROLE authenticated userA: published reads + idempotent upsert + RLS rejects cross-user insert
      const userAOut = psql(
        ['-At', '-v', 'ON_ERROR_STOP=1'],
        `
        begin;
        set local role authenticated;
        select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
        select 'auth_lessons:' || coalesce(string_agg(id, ',' order by id), '') from public.lessons;
        insert into public.profiles (user_id, starting_point)
          values ('11111111-1111-1111-1111-111111111111', 'exploring');
        select 'upsert1:' || status || ':' || current_step_index
          from public.upsert_user_progress(
            'lesson-published', 1, 'completed', 3, 'opt-a',
            '2026-12-10T12:00:00Z'::timestamptz,
            '2026-12-10T12:00:00Z'::timestamptz,
            '2026-12-13T12:00:00Z'::timestamptz
          );
        select 'upsert2:' || status || ':' || current_step_index
          from public.upsert_user_progress(
            'lesson-published', 1, 'in_progress', 1, null,
            '2026-12-10T11:00:00Z'::timestamptz,
            null,
            null
          );
        select 'userA_rows:' || count(*) from public.user_progress;
        commit;
      `,
      )
        .trim()
        .split('\n')
        .filter(
          (line) =>
            !line.startsWith('(') &&
            line.length > 0 &&
            line !== 'SET' &&
            line !== 'BEGIN' &&
            line !== 'COMMIT' &&
            !line.startsWith('INSERT'),
        );

      expect(userAOut).toContain('auth_lessons:lesson-published');
      expect(userAOut).toContain('upsert1:completed:3');
      expect(userAOut).toContain('upsert2:completed:3');
      expect(userAOut).toContain('userA_rows:1');

      // Cross-user INSERT attempt by userA targeting userB must fail RLS
      expect(() =>
        psql(
          ['-At', '-v', 'ON_ERROR_STOP=1'],
          `
          begin;
          set local role authenticated;
          select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
          insert into public.user_progress (user_id, lesson_id, lesson_version, status, current_step_index)
            values ('22222222-2222-2222-2222-222222222222', 'lesson-published', 1, 'in_progress', 0);
          commit;
        `,
        ),
      ).toThrow(/row-level security/i);

      // 6. Verify ROLE authenticated userB cannot SELECT, UPDATE, or DELETE userA's rows
      const userBOut = psql(
        ['-At', '-v', 'ON_ERROR_STOP=1'],
        `
        begin;
        set local role authenticated;
        select set_config('request.jwt.claim.sub', '22222222-2222-2222-2222-222222222222', true);
        select 'userB_progress_count:' || count(*) from public.user_progress;
        select 'userB_profiles_count:' || count(*) from public.profiles;
        with upd as (
          update public.user_progress set status = 'in_progress' returning id
        ) select 'userB_updated:' || count(*) from upd;
        with del as (
          delete from public.user_progress returning id
        ) select 'userB_deleted:' || count(*) from del;
        commit;
      `,
      )
        .trim()
        .split('\n');

      expect(userBOut).toContain('userB_progress_count:0');
      expect(userBOut).toContain('userB_profiles_count:0');
      expect(userBOut).toContain('userB_updated:0');
      expect(userBOut).toContain('userB_deleted:0');

      // 7. Verify anon is denied execute on upsert_user_progress RPC
      expect(() =>
        psql(
          ['-q', '-At', '-v', 'ON_ERROR_STOP=1'],
          `
          begin;
          set local role anon;
          select public.upsert_user_progress('lesson-published', 1, 'in_progress', 0);
          commit;
        `,
        ),
      ).toThrow(/permission denied/i);

      // 8. Verify one-published-per-slug DB uniqueness and safe revision + withdrawal lifecycle
      expect(() =>
        psql(
          ['-v', 'ON_ERROR_STOP=1'],
          `
          insert into public.lessons (
            id, stage_id, slug, version, status, title, objective, audience, locale, author, duration_minutes,
            school_scope, body_json, review_decision, reviewer_name, reviewer_role, reviewed_at, approved_version
          ) values (
            'lesson-published-v2-conflict', 'stage-believe', 'published-lesson', 2, 'published', 'Conflict', 'Obj',
            '["explorer"]'::jsonb, 'en', 'Author', 4, 'General', '[]'::jsonb, 'approved', 'Dr. Reviewer', 'Scholar',
            '2026-12-10T01:00:00Z', 2
          );
        `,
        ),
      ).toThrow(/lessons_one_published_per_slug|duplicate key/i);

      // Supersede v1 and publish v2 -> anon sees only v2 and claim-free notice for v1
      psql(
        ['-v', 'ON_ERROR_STOP=1'],
        `
        update public.lessons
        set status = 'superseded',
            superseded_by_version = 2,
            withdrawn_at = '2026-12-10T01:00:00Z'::timestamptz,
            correction_note = 'Updated to v2'
        where id = 'lesson-published';

        insert into public.lessons (
          id, stage_id, slug, version, status, title, objective, audience, locale, author, duration_minutes,
          school_scope, body_json, review_decision, reviewer_name, reviewer_role, reviewed_at, approved_version
        ) values (
          'lesson-published-v2', 'stage-believe', 'published-lesson', 2, 'published', 'Published v2', 'Obj',
          '["explorer"]'::jsonb, 'en', 'Author', 4, 'General', '[]'::jsonb, 'approved', 'Dr. Reviewer', 'Scholar',
          '2026-12-10T01:00:00Z', 2
        );
        insert into public.lesson_sources (lesson_id, source_id)
        values ('lesson-published-v2', 'src-verified-pub');
      `,
      );

      const afterRevisionAnon = psql(
        ['-q', '-At', '-v', 'ON_ERROR_STOP=1'],
        `
        begin;
        set local role anon;
        select 'lessons:' || coalesce(string_agg(id, ',' order by id), '') from public.lessons;
        select 'notice:' || id || ':' || status || ':' || superseded_by_version
          from public.get_content_withdrawal_notices()
          where id = 'lesson-published';
        select 'editorial_notes:' || count(*) from public.get_content_withdrawal_notices()
          where reason is not null or correction_note is not null;
        commit;
      `,
      )
        .trim()
        .split('\n');
      expect(afterRevisionAnon).toContain('lessons:lesson-published-v2');
      expect(afterRevisionAnon).toContain('notice:lesson-published:superseded:2');
      expect(afterRevisionAnon).toContain('editorial_notes:0');

      // Withdraw v2 -> public access removed while userA progress remains intact
      psql(
        ['-v', 'ON_ERROR_STOP=1'],
        `
        update public.lessons
        set status = 'withdrawn',
            review_decision = 'withdrawn',
            withdrawn_at = '2026-12-10T02:00:00Z'::timestamptz,
            withdrawal_reason = 'Withdrawn for scholarly edit'
        where id = 'lesson-published-v2';
      `,
      );

      const afterWithdrawCheck = psql(
        ['-q', '-At', '-v', 'ON_ERROR_STOP=1'],
        `
        begin;
        set local role anon;
        select 'anon_lessons_count:' || count(*) from public.lessons;
        commit;
        begin;
        set local role authenticated;
        select set_config('request.jwt.claim.sub', '11111111-1111-1111-1111-111111111111', true);
        select 'userA_preserved_rows:' || count(*) from public.user_progress;
        commit;
      `,
      )
        .trim()
        .split('\n');
      expect(afterWithdrawCheck).toContain('anon_lessons_count:0');
      expect(afterWithdrawCheck).toContain('userA_preserved_rows:1');

      // 8b. Apply 0004_integrity_seals_and_sync_indexes.sql (upgrade from 0003 with existing seeded rows)
      psql([
        '-v',
        'ON_ERROR_STOP=1',
        '-f',
        path.join(MIGRATIONS_DIR, '0004_integrity_seals_and_sync_indexes.sql'),
      ]);

      // Verify SECURITY DEFINER search_path lock, covering indexes, and restricted PUBLIC/anon grants
      const auditOut = psql(
        ['-q', '-At', '-v', 'ON_ERROR_STOP=1'],
        `
        select 'secdef_locked:' || count(*)
          from pg_proc p
          join pg_namespace n on n.oid = p.pronamespace
          where n.nspname = 'public'
            and p.proname in (
              'is_published_lesson',
              'is_published_guide',
              'is_published_verified_source',
              'get_content_withdrawal_notices'
            )
            and p.prosecdef = true
            and coalesce(array_to_string(p.proconfig, ','), '') like '%search_path=public, pg_temp%';

        select 'public_exec_personal_rpcs:' || count(*)
          from information_schema.role_routine_grants
          where specific_schema = 'public'
            and routine_name in ('upsert_user_progress', 'sync_user_progress_batch')
            and grantee in ('PUBLIC', 'anon');

        select 'covering_indexes:' || count(*)
          from pg_indexes
          where schemaname = 'public'
            and indexname in (
              'exercises_lesson_id_idx',
              'lesson_sources_source_id_idx',
              'exercise_sources_source_id_idx',
              'guide_sources_source_id_idx',
              'lessons_published_stage_idx',
              'guides_published_category_idx',
              'lessons_withdrawal_notices_idx',
              'guides_withdrawal_notices_idx',
              'user_progress_user_updated_idx'
            );
      `,
      )
        .trim()
        .split('\n');
      expect(auditOut).toContain('secdef_locked:4');
      expect(auditOut).toContain('public_exec_personal_rpcs:0');
      expect(auditOut).toContain('covering_indexes:9');

      // Reject malformed approved_content_hash format and verify anon denial on sync_user_progress_batch
      expect(() =>
        psql(
          ['-v', 'ON_ERROR_STOP=1'],
          `update public.lessons set approved_content_hash = 'NOT-HEX' where id = 'lesson-draft';`,
        ),
      ).toThrow(/check constraint/i);

      expect(() =>
        psql(
          ['-v', 'ON_ERROR_STOP=1'],
          `
          begin;
          set local role anon;
          select * from public.sync_user_progress_batch('[]'::jsonb);
          commit;
        `,
        ),
      ).toThrow(/permission denied/i);

      // Seed auth user with real UUIDv4 BEFORE batch transaction tests so record #1 genuinely inserts
      // and gets rolled back when record #2 fails the status check constraint.
      psql(
        ['-v', 'ON_ERROR_STOP=1'],
        `insert into auth.users (id) values ('22222222-2222-4222-8222-222222222222') on conflict do nothing;`,
      );

      // Verify transaction rollback partway through sync_user_progress_batch leaves ZERO partial rows
      expect(() =>
        psql(
          ['-v', 'ON_ERROR_STOP=1'],
          `
          begin;
          set local role authenticated;
          select set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
          select * from public.sync_user_progress_batch('[
            {
              "lessonId": "lesson-rollback-check-1",
              "lessonVersion": 1,
              "status": "completed",
              "currentStepIndex": 2,
              "updatedAt": "2026-12-10T10:00:00Z",
              "completedAt": "2026-12-10T10:00:00Z"
            },
            {
              "lessonId": "lesson-rollback-check-2",
              "lessonVersion": 1,
              "status": "invalid_status_boom",
              "currentStepIndex": 0,
              "updatedAt": "2026-12-10T10:00:00Z"
            }
          ]'::jsonb);
          commit;
        `,
        ),
      ).toThrow(/check constraint/i);

      const userBCountAfterFailedBatch = psql(
        ['-q', '-At', '-v', 'ON_ERROR_STOP=1'],
        `
        begin;
        set local role authenticated;
        select set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
        select 'count:' || count(*) from public.user_progress;
        commit;
      `,
      )
        .trim()
        .split('\n');
      expect(userBCountAfterFailedBatch).toContain('count:0');

      // Also reject user_id spoof inside JSONB payload of sync_user_progress_batch
      expect(() =>
        psql(
          ['-v', 'ON_ERROR_STOP=1'],
          `
          begin;
          set local role authenticated;
          select set_config('request.jwt.claim.sub', '22222222-2222-4222-8222-222222222222', true);
          select * from public.sync_user_progress_batch('[{
            "user_id": "11111111-1111-1111-1111-111111111111",
            "lessonId": "lesson-spoof",
            "lessonVersion": 1,
            "status": "in_progress",
            "currentStepIndex": 0,
            "updatedAt": "2026-12-10T10:00:00Z"
          }]'::jsonb);
          commit;
        `,
        ),
      ).toThrow(/Client-supplied user identity is forbidden/i);

      // Test createPostgresProgressSyncRepository wired into createWorkerApp against live local PostgreSQL 16
      const escapeSqlLiteral = (value: string) => `'${value.replace(/'/g, "''")}'`;
      const pgExecutor: PostgresSyncExecutor = {
        async syncBatchAsAuthenticated(
          userId: string,
          records: LessonProgressRecord[],
        ): Promise<PostgresProgressRow[]> {
          const payloadJson = JSON.stringify(records);
          const out = psql(
            ['-q', '-At', '-v', 'ON_ERROR_STOP=1'],
            `
            begin;
            set local role authenticated;
            do $$ begin perform set_config('request.jwt.claim.sub', ${escapeSqlLiteral(userId)}, true); end $$;
            select coalesce(json_agg(row_to_json(t)), '[]'::json)::text
            from (
              select lesson_id, lesson_version, status, current_step_index, selected_option_id, updated_at, completed_at, review_due_at
              from public.sync_user_progress_batch(${escapeSqlLiteral(payloadJson)}::jsonb)
            ) t;
            commit;
          `,
          ).trim();
          return JSON.parse(out) as PostgresProgressRow[];
        },
        async fetchProgressAsAuthenticated(userId: string): Promise<PostgresProgressRow[]> {
          const out = psql(
            ['-q', '-At', '-v', 'ON_ERROR_STOP=1'],
            `
            begin;
            set local role authenticated;
            do $$ begin perform set_config('request.jwt.claim.sub', ${escapeSqlLiteral(userId)}, true); end $$;
            select coalesce(json_agg(row_to_json(t)), '[]'::json)::text
            from (
              select lesson_id, lesson_version, status, current_step_index, selected_option_id, updated_at, completed_at, review_due_at
              from public.user_progress
              order by lesson_id asc, lesson_version asc
            ) t;
            commit;
          `,
          ).trim();
          return JSON.parse(out) as PostgresProgressRow[];
        },
      };

      const pgRepository = createPostgresProgressSyncRepository(pgExecutor);
      const userId = '11111111-1111-1111-1111-111111111111';
      const complete = {
        lessonId: 'parity',
        lessonVersion: 1,
        status: 'completed',
        currentStepIndex: 3,
        selectedOptionId: 'z',
        updatedAt: '2026-12-10T10:00:00.000Z',
        completedAt: '2026-12-10T10:00:00.000Z',
      } satisfies LessonProgressRecord;
      const newerPartial = {
        lessonId: 'parity',
        lessonVersion: 1,
        status: 'in_progress',
        currentStepIndex: 1,
        updatedAt: '2026-12-10T11:00:00.000Z',
      } satisfies LessonProgressRecord;
      const tied = { ...complete, currentStepIndex: 4, selectedOptionId: 'a' };
      for (const [index, pair] of [
        [complete, newerPartial],
        [newerPartial, complete],
        [complete, tied],
        [tied, complete],
      ].entries()) {
        const [first, second] = pair.map((record) => ({ ...record, lessonId: 'parity-' + index }));
        await pgRepository.syncProgressBatch(userId, [first!]);
        const expected = mergeProgressRecords([first!], [second!])[0];
        for (let attempt = 0; attempt < 2; attempt += 1) {
          const records = await pgRepository.syncProgressBatch(userId, [second!]);
          expect(records.find((record) => record.lessonId === first!.lessonId)).toEqual(expected);
        }
      }

      // Execute HTTP POST /api/progress/sync -> PostgreSQL against seeded UUIDv4 user
      const pgWorkerApp = createWorkerApp({
        catalog: SAMPLE_DRAFT_CATALOG,
        progressSyncRepository: createPostgresProgressSyncRepository(pgExecutor),
        principalResolver: createSyntheticPrincipalResolver({
          'pg-token-bob': '22222222-2222-4222-8222-222222222222',
        }),
      });

      const syncHttpRes = await pgWorkerApp.fetch(
        new Request('http://127.0.0.1/api/progress/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer pg-token-bob',
          },
          body: JSON.stringify({
            schemaVersion: 1,
            clientSyncId: 'pg-retry-1',
            records: [
              {
                lessonId: 'lesson-believe-who-is-allah',
                lessonVersion: 1,
                status: 'completed',
                currentStepIndex: 2,
                selectedOptionId: 'opt-creator-mercy',
                updatedAt: '2026-12-10T18:10:00Z',
                completedAt: '2026-12-10T18:10:00Z',
              },
            ],
          }),
        }),
      );
      expect(syncHttpRes.status).toBe(200);
      const syncJson = (await syncHttpRes.json()) as {
        acceptedCount: number;
        records: Array<{ lessonId: string; currentStepIndex: number }>;
      };
      expect(syncJson.acceptedCount).toBe(1);
      expect(syncJson.records[0]?.lessonId).toBe('lesson-believe-who-is-allah');

      // Re-sync same lesson at exact same timestamp with smaller stepIndex -> deterministic tie-breaker keeps step 2
      const tieRetryRes = await pgWorkerApp.fetch(
        new Request('http://127.0.0.1/api/progress/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer pg-token-bob',
          },
          body: JSON.stringify({
            schemaVersion: 1,
            clientSyncId: 'pg-retry-2',
            records: [
              {
                lessonId: 'lesson-believe-who-is-allah',
                lessonVersion: 1,
                status: 'completed',
                currentStepIndex: 1,
                updatedAt: '2026-12-10T18:10:00Z',
                completedAt: '2026-12-10T18:10:00Z',
              },
            ],
          }),
        }),
      );
      expect(tieRetryRes.status).toBe(200);
      const tieJson = (await tieRetryRes.json()) as {
        records: Array<{ currentStepIndex: number }>;
      };
      expect(tieJson.records[0]?.currentStepIndex).toBe(2);

      // 9. Verify EXPLAIN query plans parse cleanly and rollback_all.sql cleanly tears down all tables & functions,
      // followed by clean full-chain reinstall 0001 -> 0002 -> 0003 -> 0004.
      const explainJson = psql(
        ['-q', '-At', '-v', 'ON_ERROR_STOP=1'],
        `explain (format json) select * from public.user_progress where user_id = '22222222-2222-4222-8222-222222222222'::uuid order by lesson_id, lesson_version;`,
      );
      expect(explainJson).toContain('"Plan"');

      psql(['-v', 'ON_ERROR_STOP=1', '-f', path.join(MIGRATIONS_DIR, 'rollback_all.sql')]);
      const leftoverTables = psql(
        ['-q', '-At', '-v', 'ON_ERROR_STOP=1'],
        `select count(*) from information_schema.tables where table_schema = 'public';`,
      ).trim();
      expect(leftoverTables).toBe('0');

      psql(['-v', 'ON_ERROR_STOP=1', '-f', path.join(MIGRATIONS_DIR, '0001_initial_schema.sql')]);
      psql([
        '-v',
        'ON_ERROR_STOP=1',
        '-f',
        path.join(MIGRATIONS_DIR, '0002_rls_and_progress_upsert.sql'),
      ]);
      psql([
        '-v',
        'ON_ERROR_STOP=1',
        '-f',
        path.join(MIGRATIONS_DIR, '0003_revisions_and_withdrawals.sql'),
      ]);
      psql([
        '-v',
        'ON_ERROR_STOP=1',
        '-f',
        path.join(MIGRATIONS_DIR, '0004_integrity_seals_and_sync_indexes.sql'),
      ]);
      const restoredTables = psql(
        ['-q', '-At', '-v', 'ON_ERROR_STOP=1'],
        `select count(*) from information_schema.tables where table_schema = 'public';`,
      ).trim();
      expect(restoredTables).toBe('10');
    } finally {
      try {
        execFileSync(path.join(pgBin, 'pg_ctl'), ['-D', dataDir, 'stop', '-m', 'immediate'], {
          stdio: 'pipe',
        });
      } catch {
        // Ignore if not started
      }
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  }, 40_000);
});
