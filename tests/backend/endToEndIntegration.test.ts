import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CONTRACT_VERSION,
  SAMPLE_DRAFT_CATALOG,
  createSealedSyntheticRevisionTestCatalog,
  parseCompatibleCatalogResponse,
  reconcileProgressWithCatalog,
  validateApiErrorResponse,
  validateProgressSyncResponse,
  validatePublishedCatalogResponse,
  type PublishedCatalogResponse,
} from '../../packages/contracts/src';
import { ingestCatalogBundle } from '../../worker/src/ingestCatalog';
import { buildLocalScenarioOptions, createLocalNodeServer } from '../../worker/src/localServer';

function listenLocal(server: http.Server): Promise<{ port: number; close: () => Promise<void> }> {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (!addr || typeof addr === 'string') {
        reject(new Error('Expected TCP port address'));
        return;
      }
      resolve({
        port: addr.port,
        close: () =>
          new Promise<void>((resClose, rejClose) =>
            server.close((err) => (err ? rejClose(err) : resClose())),
          ),
      });
    });
  });
}

describe('Developer Integration Kit End-to-End Flow (Section 13 PR F)', () => {
  it('connects packaged editorial catalog -> ingestion -> local TCP server -> client validator -> progress sync', async () => {
    const revCatalog = await createSealedSyntheticRevisionTestCatalog();
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sabilo-e2e-kit-'));

    try {
      // 1. Package via ingestion pipeline & verify checksums + packaged artifact files
      const ingested = await ingestCatalogBundle(revCatalog, '2026-12-11T00:00:00.000Z');
      expect(ingested.ok).toBe(true);
      if (!ingested.ok) return;

      const packagedCatalogPath = path.join(tmpDir, 'published-catalog.json');
      fs.writeFileSync(
        packagedCatalogPath,
        JSON.stringify(ingested.authoritativeCatalog, null, 2),
        'utf8',
      );
      const diskCatalog = validatePublishedCatalogResponse(
        JSON.parse(fs.readFileSync(packagedCatalogPath, 'utf8')) as unknown,
      );
      if (!diskCatalog.ok) throw new Error(JSON.stringify(diskCatalog.issues));

      // 2. Launch local server in reproducible `progress_sync_local` scenario over TCP
      const scenarioOpts = await buildLocalScenarioOptions('progress_sync_local');
      const packaged = diskCatalog.data;
      const server = createLocalNodeServer({
        ...scenarioOpts,
        now: () => new Date(packaged.generatedAt),
        catalog: {
          stages: packaged.stages,
          lessons: [
            ...packaged.lessons,
            ...revCatalog.lessons.filter((l) => l.status !== 'published'),
          ],
          guides: [
            ...packaged.guides,
            ...revCatalog.guides.filter((g) => g.status !== 'published'),
          ],
          exercises: [
            ...packaged.exercises,
            ...revCatalog.exercises.filter(
              (exercise) => !packaged.exercises.some((published) => published.id === exercise.id),
            ),
          ],
          sources: [
            ...packaged.sources,
            ...revCatalog.sources.filter(
              (source) => !packaged.sources.some((published) => published.id === source.id),
            ),
          ],
        },
      });
      const { port, close } = await listenLocal(server);

      try {
        const catalogRes = await fetch(`http://127.0.0.1:${port}/api/catalog`);
        expect(catalogRes.status).toBe(200);
        expect(catalogRes.headers.get('x-sabilo-contract-version')).toBe(CONTRACT_VERSION);
        const body = (await catalogRes.json()) as unknown;

        const compat = parseCompatibleCatalogResponse(body);
        expect(body).toEqual(packaged);
        expect(compat.ok).toBe(true);
        expect(compat.compatibility).toBe('exact');
        if (!compat.ok) return;

        const servedCatalog: PublishedCatalogResponse = compat.data;
        expect(servedCatalog.lessons.map((l) => l.id)).toEqual(['lesson-believe-who-is-allah-v2']);
        expect(servedCatalog.withdrawnNotices).toHaveLength(2);

        // 3. Reconcile guest records containing v1 superseded + draft sandbox + v2 active
        const syncRes = await fetch(`http://127.0.0.1:${port}/api/progress/sync`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer sabilo-dev-token',
          },
          body: JSON.stringify({
            schemaVersion: 1,
            clientSyncId: 'e2e-sync-01',
            records: [
              {
                lessonId: 'lesson-believe-who-is-allah',
                lessonVersion: 1,
                status: 'completed',
                currentStepIndex: 2,
                selectedOptionId: 'opt-creator-mercy',
                updatedAt: '2026-12-10T18:00:00Z',
                completedAt: '2026-12-10T18:00:00Z',
              },
              {
                lessonId: 'lesson-believe-who-is-allah-v2',
                lessonVersion: 2,
                status: 'in_progress',
                currentStepIndex: 1,
                updatedAt: '2026-12-11T00:05:00Z',
              },
            ],
          }),
        });
        expect(syncRes.status).toBe(200);
        const syncJson = (await syncRes.json()) as unknown;
        const validatedSync = validateProgressSyncResponse(syncJson);
        expect(validatedSync.ok).toBe(true);
        if (!validatedSync.ok) return;

        const v1Entry = validatedSync.data.reconciliation.find((e) => e.record.lessonVersion === 1);
        const v2Entry = validatedSync.data.reconciliation.find((e) => e.record.lessonVersion === 2);
        expect(v1Entry?.state).toBe('superseded');
        expect(v1Entry?.latestLessonId).toBe('lesson-believe-who-is-allah-v2');
        expect(v2Entry?.state).toBe('active');

        // Also test draft_sandbox offline detection against SAMPLE_DRAFT_CATALOG
        const offlineReconciled = reconcileProgressWithCatalog(
          [
            {
              lessonId: SAMPLE_DRAFT_CATALOG.lessons[0]!.id,
              lessonVersion: 1,
              status: 'completed',
              currentStepIndex: 2,
              updatedAt: '2026-12-10T12:00:00Z',
              completedAt: '2026-12-10T12:00:00Z',
            },
          ],
          { ...servedCatalog, withdrawnNotices: [] },
          { draftCatalog: SAMPLE_DRAFT_CATALOG },
        );
        expect(offlineReconciled[0]?.state).toBe('draft_sandbox');
        expect(offlineReconciled[0]?.countsTowardApprovedCompletion).toBe(false);

        // 4. Exercise Ask scenario simulation over real HTTP for mobile UI testing
        const ask429 = await fetch(`http://127.0.0.1:${port}/api/ask`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Sabilo-Test-Scenario': 'rate_limited',
          },
          body: JSON.stringify({ question: 'Check rate limited state' }),
        });
        expect(ask429.status).toBe(429);
        expect(validateApiErrorResponse(await ask429.json()).ok).toBe(true);
      } finally {
        await close();
      }
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
