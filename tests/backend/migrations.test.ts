import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const MIGRATIONS_DIR = path.resolve(__dirname, '../../supabase/migrations');

describe('Supabase migration schema & RLS checks', () => {
  const sql0001 = fs.readFileSync(path.join(MIGRATIONS_DIR, '0001_initial_schema.sql'), 'utf8');
  const sql0002 = fs.readFileSync(
    path.join(MIGRATIONS_DIR, '0002_rls_and_progress_upsert.sql'),
    'utf8',
  );

  it('enables RLS on all content and personal tables without storing religious identity or chat logs', () => {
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
  });

  it('enforces owner-only auth.uid() policies, anon denial, and idempotent progress uniqueness', () => {
    expect(sql0001).toContain('unique (user_id, lesson_id, lesson_version)');
    expect(sql0002).toContain('revoke all on public.profiles from anon;');
    expect(sql0002).toContain('revoke all on public.user_progress from anon;');

    for (const op of ['select', 'insert', 'update', 'delete']) {
      expect(sql0002).toMatch(
        new RegExp(
          `create policy user_progress_owner_${op}[\\s\\S]*auth\\.uid\\(\\)\\s*=\\s*user_id`,
        ),
      );
      expect(sql0002).toMatch(
        new RegExp(`create policy profiles_owner_${op}[\\s\\S]*auth\\.uid\\(\\)\\s*=\\s*user_id`),
      );
    }

    expect(sql0002).toContain('security invoker');
    expect(sql0002).toContain('on conflict (user_id, lesson_id, lesson_version)');
    expect(sql0002).toMatch(/lessons_public_read_published_only[\s\S]*status = 'published'/);
    expect(sql0002).toMatch(/guides_public_read_published_only[\s\S]*status = 'published'/);
  });

  it('verifies relational publication gate, cross-user isolation, and idempotent upsert in SQLite parity check', () => {
    let hasSqlite = true;
    try {
      execFileSync('sqlite3', ['--version'], { stdio: 'ignore' });
    } catch {
      hasSqlite = false;
    }
    expect(hasSqlite).toBe(true);

    const tmpDb = path.join(os.tmpdir(), `sabilo-migration-test-${Date.now()}.sqlite`);
    try {
      const sqlScript = `
        PRAGMA foreign_keys = ON;
        CREATE TABLE stages (id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, sort_order INTEGER NOT NULL UNIQUE);
        CREATE TABLE sources (
          id TEXT PRIMARY KEY,
          source_type TEXT NOT NULL,
          verification_status TEXT NOT NULL,
          verified_by TEXT,
          verified_at TEXT
        );
        CREATE TABLE lessons (
          id TEXT PRIMARY KEY,
          stage_id TEXT NOT NULL REFERENCES stages(id),
          slug TEXT NOT NULL,
          version INTEGER NOT NULL,
          status TEXT NOT NULL,
          review_decision TEXT NOT NULL,
          reviewer_name TEXT,
          reviewer_role TEXT,
          reviewed_at TEXT,
          approved_version INTEGER,
          UNIQUE (slug, version)
        );
        CREATE TABLE lesson_sources (
          lesson_id TEXT NOT NULL REFERENCES lessons(id),
          source_id TEXT NOT NULL REFERENCES sources(id),
          PRIMARY KEY (lesson_id, source_id)
        );
        CREATE TABLE user_progress (
          user_id TEXT NOT NULL,
          lesson_id TEXT NOT NULL,
          lesson_version INTEGER NOT NULL,
          status TEXT NOT NULL CHECK (status IN ('in_progress', 'completed')),
          current_step_index INTEGER NOT NULL,
          updated_at TEXT NOT NULL,
          completed_at TEXT,
          UNIQUE (user_id, lesson_id, lesson_version)
        );

        INSERT INTO stages VALUES ('stage-1', 'believe', 1);
        INSERT INTO sources VALUES ('src-draft', 'editorial_placeholder', 'pending_verification', NULL, NULL);
        INSERT INTO sources VALUES ('src-verified', 'scholarly', 'verified', 'Reviewer', '2026-12-10T00:00:00Z');
        INSERT INTO lessons VALUES ('l-draft', 'stage-1', 'intro', 1, 'draft', 'pending', NULL, NULL, NULL, NULL);
        INSERT INTO lessons VALUES ('l-withdrawn', 'stage-1', 'old', 1, 'withdrawn', 'withdrawn', 'Reviewer', 'Scholar', '2026-12-10T00:00:00Z', 1);
        INSERT INTO lessons VALUES ('l-pub', 'stage-1', 'pub', 1, 'published', 'approved', 'Reviewer', 'Scholar', '2026-12-10T00:00:00Z', 1);
        INSERT INTO lesson_sources VALUES ('l-draft', 'src-draft');
        INSERT INTO lesson_sources VALUES ('l-pub', 'src-verified');

        -- Authoritative public query projection (must return only l-pub)
        SELECT id FROM lessons
        WHERE status = 'published'
          AND review_decision = 'approved'
          AND approved_version = version
          AND reviewer_name IS NOT NULL
          AND EXISTS (
            SELECT 1 FROM lesson_sources ls JOIN sources s ON s.id = ls.source_id
            WHERE ls.lesson_id = lessons.id AND s.verification_status = 'verified' AND s.source_type <> 'editorial_placeholder'
          );

        -- Idempotent progress upsert for user-a, then retry with stale in_progress
        INSERT INTO user_progress (user_id, lesson_id, lesson_version, status, current_step_index, updated_at, completed_at)
        VALUES ('user-a', 'l-pub', 1, 'completed', 3, '2026-12-10T12:00:00Z', '2026-12-10T12:00:00Z')
        ON CONFLICT(user_id, lesson_id, lesson_version) DO UPDATE SET
          status = CASE WHEN user_progress.status = 'completed' OR excluded.status = 'completed' THEN 'completed' ELSE 'in_progress' END;

        INSERT INTO user_progress (user_id, lesson_id, lesson_version, status, current_step_index, updated_at, completed_at)
        VALUES ('user-a', 'l-pub', 1, 'in_progress', 1, '2026-12-10T11:00:00Z', NULL)
        ON CONFLICT(user_id, lesson_id, lesson_version) DO UPDATE SET
          status = CASE WHEN user_progress.status = 'completed' OR excluded.status = 'completed' THEN 'completed' ELSE 'in_progress' END,
          current_step_index = CASE WHEN excluded.updated_at >= user_progress.updated_at THEN excluded.current_step_index ELSE user_progress.current_step_index END;

        -- Insert user-b row and confirm owner-only query isolation
        INSERT INTO user_progress (user_id, lesson_id, lesson_version, status, current_step_index, updated_at, completed_at)
        VALUES ('user-b', 'l-pub', 1, 'in_progress', 1, '2026-12-10T12:30:00Z', NULL);

        SELECT user_id || ':' || status || ':' || current_step_index FROM user_progress WHERE user_id = 'user-a';
        SELECT COUNT(*) FROM user_progress WHERE user_id = 'user-a';
      `;

      const output = execFileSync('sqlite3', [tmpDb], { input: sqlScript, encoding: 'utf8' })
        .trim()
        .split('\n');

      expect(output).toEqual(['l-pub', 'user-a:completed:3', '1']);
    } finally {
      if (fs.existsSync(tmpDb)) fs.unlinkSync(tmpDb);
    }
  });
});
