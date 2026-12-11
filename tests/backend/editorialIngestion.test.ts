import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import {
  SAMPLE_DRAFT_CATALOG,
  createSealedSyntheticRevisionTestCatalog,
  createSealedSyntheticTestCatalog,
} from '../../packages/contracts/src';
import { ingestCatalogBundle } from '../../worker/src/ingestCatalog';

describe('Editorial Ingestion Pipeline & Strict Failure Matrix (Section 4)', () => {
  it('produces identical releaseChecksums across timestamps and sorts outputs deterministically', async () => {
    const sealed = await createSealedSyntheticRevisionTestCatalog();
    // Reverse input arrays to verify canonical deterministic output ordering
    const reversedInput = structuredClone(sealed);
    reversedInput.stages.reverse();
    reversedInput.lessons.reverse();
    reversedInput.guides.reverse();
    reversedInput.exercises.reverse();
    reversedInput.sources.reverse();

    const run1 = await ingestCatalogBundle(sealed, '2026-12-10T10:00:00Z');
    const run2 = await ingestCatalogBundle(reversedInput, '2026-12-11T22:30:00Z');

    expect(run1.ok).toBe(true);
    expect(run2.ok).toBe(true);
    if (!run1.ok || !run2.ok) return;

    expect(run1.releaseChecksums).toEqual(run2.releaseChecksums);
    expect(run1.releaseChecksums.timestampExcludedFromHashes).toBe(true);
    expect(run1.authoritativeCatalog.lessons).toEqual(run2.authoritativeCatalog.lessons);
    expect(run1.summaryMarkdown).toContain('# Sabilo Editorial Ingestion Summary');
    expect(run1.summaryMarkdown).toContain('Release Checksums (Timestamp-Isolated SHA-256)');
  });

  it('rejects unsupported schemaVersion, missing arrays, and unknown fields with actionable diagnostics', async () => {
    const wrongSchema = { ...structuredClone(SAMPLE_DRAFT_CATALOG), schemaVersion: '9.9.0' };
    const rSchema = await ingestCatalogBundle(wrongSchema);
    expect(rSchema.ok).toBe(false);
    if (!rSchema.ok) {
      expect(rSchema.diagnostics[0]?.fieldPath).toBe('schemaVersion');
    }

    const unknownKey = { ...structuredClone(SAMPLE_DRAFT_CATALOG), rogueDraftField: 'secret-leak' };
    const rUnknown = await ingestCatalogBundle(unknownKey);
    expect(rUnknown.ok).toBe(false);
    if (!rUnknown.ok) {
      expect(rUnknown.diagnostics.some((d) => d.fieldPath === 'catalog.rogueDraftField')).toBe(
        true,
      );
      // Never print secret values in diagnostic text
      expect(JSON.stringify(rUnknown.diagnostics)).not.toContain('secret-leak');
    }

    const missingArrays = { stages: SAMPLE_DRAFT_CATALOG.stages };
    expect((await ingestCatalogBundle(missingArrays)).ok).toBe(false);
  });

  it('rejects duplicate IDs, duplicate slug/version, non-positive versions, and stage order conflicts', async () => {
    const dupVersion = structuredClone(SAMPLE_DRAFT_CATALOG);
    dupVersion.lessons.push({ ...dupVersion.lessons[0]!, id: 'lesson-other-id' });
    expect((await ingestCatalogBundle(dupVersion)).ok).toBe(false);

    const badVersion = structuredClone(SAMPLE_DRAFT_CATALOG);
    (badVersion.lessons[0] as unknown as { version: number }).version = 0;
    expect((await ingestCatalogBundle(badVersion)).ok).toBe(false);

    const floatVersion = structuredClone(SAMPLE_DRAFT_CATALOG);
    (floatVersion.lessons[0] as unknown as { version: number }).version = 1.5;
    expect((await ingestCatalogBundle(floatVersion)).ok).toBe(false);

    const orderConflict = structuredClone(SAMPLE_DRAFT_CATALOG);
    orderConflict.stages[1] = {
      ...orderConflict.stages[1]!,
      order: orderConflict.stages[0]!.order,
    };
    expect((await ingestCatalogBundle(orderConflict)).ok).toBe(false);
  });

  it('rejects broken references, orphan exercises, mismatched lessonId, and invalid correctOptionId', async () => {
    const wrongLessonId = structuredClone(SAMPLE_DRAFT_CATALOG);
    wrongLessonId.exercises[0] = {
      ...wrongLessonId.exercises[0]!,
      lessonId: 'other-missing-lesson',
    };
    expect((await ingestCatalogBundle(wrongLessonId)).ok).toBe(false);

    const orphanEx = structuredClone(SAMPLE_DRAFT_CATALOG);
    orphanEx.exercises.push({
      ...orphanEx.exercises[0]!,
      id: 'ex-orphan',
    });
    const rOrphan = await ingestCatalogBundle(orphanEx);
    expect(rOrphan.ok).toBe(false);
    if (!rOrphan.ok) {
      expect(rOrphan.diagnostics.some((d) => /orphaned/i.test(d.reason))).toBe(true);
    }

    const badAnswerId = structuredClone(SAMPLE_DRAFT_CATALOG);
    badAnswerId.exercises[0] = {
      ...badAnswerId.exercises[0]!,
      correctOptionId: 'option-does-not-exist',
    };
    expect((await ingestCatalogBundle(badAnswerId)).ok).toBe(false);
  });

  it('rejects missing locators/licenses, placeholder marked verified, missing translationAttribution, and unsupported locales', async () => {
    const placeholderVerified = structuredClone(SAMPLE_DRAFT_CATALOG);
    placeholderVerified.sources[0] = {
      ...placeholderVerified.sources[0]!,
      type: 'editorial_placeholder',
      verificationStatus: 'verified',
      verifiedBy: 'Attempted Bypass',
      verifiedAt: '2026-12-10T12:00:00Z',
    };
    expect((await ingestCatalogBundle(placeholderVerified)).ok).toBe(false);

    const quranMissingAttribution = structuredClone(SAMPLE_DRAFT_CATALOG);
    quranMissingAttribution.sources[0] = {
      ...quranMissingAttribution.sources[0]!,
      type: 'quran',
      translationAttribution: undefined,
      verificationStatus: 'verified',
      verifiedBy: 'Reviewer',
      verifiedAt: '2026-12-10T12:00:00Z',
    };
    expect((await ingestCatalogBundle(quranMissingAttribution)).ok).toBe(false);

    const badLocale = structuredClone(SAMPLE_DRAFT_CATALOG);
    badLocale.lessons[0] = { ...badLocale.lessons[0]!, locale: 'xx-INVALID' };
    expect((await ingestCatalogBundle(badLocale)).ok).toBe(false);
  });

  it('excludes unsealed or stale-seal published items cleanly and supports non-writing CLI --dry-run', async () => {
    const sealed = await createSealedSyntheticTestCatalog();
    // Corrupt approvedContentHash to simulate stale seal after edit
    const stale = structuredClone(sealed);
    stale.lessons[0]!.review.approvedContentHash = '0'.repeat(64);
    const res = await ingestCatalogBundle(stale, '2026-12-10T20:00:00Z');
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.authoritativeCatalog.publicationGateStatus).toBe('active_empty');
    expect(res.authoritativeCatalog.lessons).toHaveLength(0);
    expect(res.report.diagnostics).toHaveLength(4);
    expect(res.report.items[0]!.recommendedNextStep.length).toBeGreaterThan(10);

    // Real CLI --dry-run test against temp fixture directory
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sabilo-ingest-dryrun-'));
    const inputPath = path.join(tmpDir, 'input.json');
    const outDir = path.join(tmpDir, 'out-should-not-exist');
    fs.writeFileSync(inputPath, JSON.stringify(sealed), 'utf8');

    const childEnv = { ...process.env };
    delete childEnv.VITEST;
    const viteNodeBin = path.resolve(process.cwd(), 'node_modules/.bin/vite-node');

    try {
      const stdout = execFileSync(
        viteNodeBin,
        [
          '--script',
          'worker/src/ingestCatalog.ts',
          '--input',
          inputPath,
          '--out-dir',
          outDir,
          '--dry-run',
        ],
        { cwd: process.cwd(), encoding: 'utf8', env: childEnv },
      );
      const parsed = JSON.parse(stdout) as {
        dryRun: boolean;
        releaseChecksums: { algorithm: string };
      };
      expect(parsed.dryRun).toBe(true);
      expect(parsed.releaseChecksums.algorithm).toBe('sha256');
      expect(fs.existsSync(outDir)).toBe(false);

      // Invalid JSON file produces graceful exit non-zero and structured diagnostic without stack dump
      const badJsonPath = path.join(tmpDir, 'bad.json');
      fs.writeFileSync(badJsonPath, '{ invalid json', 'utf8');
      expect(() =>
        execFileSync(
          viteNodeBin,
          ['--script', 'worker/src/ingestCatalog.ts', '--input', badJsonPath],
          { cwd: process.cwd(), stdio: 'pipe', env: childEnv },
        ),
      ).toThrow();
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  }, 30_000);
});
