import type { LessonProgressRecord } from '../../packages/contracts/src';
import type { ProgressSyncRepository } from './progressSync';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface PostgresProgressRow {
  lesson_id: string;
  lesson_version: number;
  status: 'in_progress' | 'completed';
  current_step_index: number;
  selected_option_id: string | null;
  updated_at: string;
  completed_at: string | null;
  review_due_at: string | null;
}

/**
 * Minimal database-driver-agnostic PostgreSQL executor boundary.
 * Can be backed by local `psql` in disposable tests, Postgres.js / pg in Node,
 * or Hyperdrive / Supabase REST-RPC when founder approves live P1 persistence.
 */
export interface PostgresSyncExecutor {
  syncBatchAsAuthenticated(
    userId: string,
    records: LessonProgressRecord[],
  ): Promise<PostgresProgressRow[]>;
  fetchProgressAsAuthenticated(userId: string): Promise<PostgresProgressRow[]>;
}

function mapRowToContract(row: PostgresProgressRow): LessonProgressRecord {
  return {
    lessonId: row.lesson_id,
    lessonVersion: row.lesson_version,
    status: row.status,
    currentStepIndex: row.current_step_index,
    ...(row.selected_option_id ? { selectedOptionId: row.selected_option_id } : {}),
    updatedAt: new Date(row.updated_at).toISOString(),
    ...(row.completed_at ? { completedAt: new Date(row.completed_at).toISOString() } : {}),
    ...(row.review_due_at ? { reviewDueAt: new Date(row.review_due_at).toISOString() } : {}),
  };
}

function assertValidUuid(userId: string): string {
  if (!UUID_RE.test(userId)) {
    throw new Error('Principal userId must be a valid UUID.');
  }
  return userId;
}

/**
 * PostgreSQL-backed ProgressSyncRepository delegating atomic batch merge & RLS owner enforcement
 * directly to public.sync_user_progress_batch(jsonb) as role `authenticated`.
 */
export function createPostgresProgressSyncRepository(
  executor: PostgresSyncExecutor,
): ProgressSyncRepository {
  return {
    async syncProgressBatch(
      userId: string,
      records: LessonProgressRecord[],
    ): Promise<LessonProgressRecord[]> {
      const safeUserId = assertValidUuid(userId);
      const rows = await executor.syncBatchAsAuthenticated(safeUserId, records);
      return rows.map(mapRowToContract);
    },

    async fetchUserProgress(userId: string): Promise<LessonProgressRecord[]> {
      const safeUserId = assertValidUuid(userId);
      const rows = await executor.fetchProgressAsAuthenticated(safeUserId);
      return rows.map(mapRowToContract);
    },
  };
}
