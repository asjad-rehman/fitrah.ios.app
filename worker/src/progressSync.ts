import { mergeProgressRecords, type LessonProgressRecord } from '../../packages/contracts/src';

export interface AuthenticatedPrincipal {
  userId: string;
  authSource: 'synthetic_test_principal' | 'verified_bearer';
}

export type PrincipalResolver = (request: Request) => Promise<AuthenticatedPrincipal | null>;

/**
 * Credential-free repository interface for account-bound progress sync.
 * Future live Supabase adapters must implement this interface behind RLS;
 * production Workers leave it unconfigured (returning 503 unavailable) until approved.
 */
export interface ProgressSyncRepository {
  syncProgressBatch(
    userId: string,
    records: LessonProgressRecord[],
  ): Promise<LessonProgressRecord[]>;
  fetchUserProgress(userId: string): Promise<LessonProgressRecord[]>;
}

/**
 * Local-harness-only principal resolver mapping synthetic Bearer tokens to synthetic user UUIDs.
 * NEVER enable this in production Workers or trust client-supplied user_id body fields.
 */
export function createSyntheticPrincipalResolver(
  tokensToUserIds: Readonly<Record<string, string>>,
): PrincipalResolver {
  return async (request: Request): Promise<AuthenticatedPrincipal | null> => {
    const authHeader = request.headers.get('authorization');
    if (!authHeader) return null;
    const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
    if (!match) return null;
    const token = match[1]!.trim();
    if (!Object.hasOwn(tokensToUserIds, token)) return null;
    const userId = tokensToUserIds[token];
    if (!userId) return null;
    return {
      userId,
      authSource: 'synthetic_test_principal',
    };
  };
}

export interface InMemoryProgressSyncOptions {
  /** Test-only hook invoked mid-transaction to verify full batch rollback and safe retry. */
  shouldFailWrite?: (userId: string, record: LessonProgressRecord, index: number) => boolean;
}

/**
 * Transactional in-memory ProgressSyncRepository for local harness and contract verification.
 * Commits either the full merged batch atomically or leaves stored records completely unchanged.
 */
export function createInMemoryProgressSyncRepository(
  options: InMemoryProgressSyncOptions = {},
): ProgressSyncRepository {
  const byUser = new Map<string, LessonProgressRecord[]>();

  return {
    async syncProgressBatch(
      userId: string,
      records: LessonProgressRecord[],
    ): Promise<LessonProgressRecord[]> {
      const existing = byUser.get(userId) ?? [];
      const snapshot = structuredClone(existing);

      try {
        for (let i = 0; i < records.length; i += 1) {
          const rec = records[i]!;
          if (options.shouldFailWrite?.(userId, rec, i)) {
            throw new Error('Simulated mid-batch persistence failure');
          }
        }
        const merged = mergeProgressRecords(snapshot, structuredClone(records)).sort((a, b) => {
          const idCmp = a.lessonId.localeCompare(b.lessonId);
          if (idCmp !== 0) return idCmp;
          return a.lessonVersion - b.lessonVersion;
        });
        byUser.set(userId, merged);
        return structuredClone(merged);
      } catch (err) {
        // Restore snapshot atomically on any failure
        byUser.set(userId, snapshot);
        throw err;
      }
    },

    async fetchUserProgress(userId: string): Promise<LessonProgressRecord[]> {
      return structuredClone(byUser.get(userId) ?? []);
    },
  };
}
