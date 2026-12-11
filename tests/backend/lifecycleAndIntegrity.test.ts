import { describe, expect, it } from 'vitest';
import {
  SAMPLE_DRAFT_CATALOG,
  buildLifecycleReadinessReport,
  computeGuideIntegrityHash,
  computeLessonIntegrityHash,
  createSealedSyntheticRevisionTestCatalog,
  createSealedSyntheticTestCatalog,
  projectPublishedCatalogVerified,
  resetApprovalAfterClaimEdit,
  validateContentTransition,
  validateContentCatalog,
  verifyGuideIntegritySeal,
  verifyLessonIntegritySeal,
  type Guide,
  type Lesson,
  type SourceRecord,
} from '../../packages/contracts/src';
import { createWorkerApp } from '../../worker/src/app';
import { ingestCatalogBundle } from '../../worker/src/ingestCatalog';

describe('Canonical SHA-256 Integrity Seal (Section 3)', () => {
  it('produces identical hashes across key-reordered inputs and verifies sealed synthetic fixtures', async () => {
    const sealed = await createSealedSyntheticTestCatalog();
    const lesson = sealed.lessons[0]!;
    const exercisesById = new Map(sealed.exercises.map((e) => [e.id, e]));
    const sourcesById = new Map(sealed.sources.map((s) => [s.id, s]));

    const hashA = await computeLessonIntegrityHash(lesson, exercisesById, sourcesById);
    // Reorder object keys & audience array (set) while preserving visible step/option order
    const reorderedLesson: Lesson = {
      ...lesson,
      audience: [...lesson.audience].reverse(),
      steps: lesson.steps.map((s) => ({
        schoolNote: s.schoolNote,
        excerpt: s.excerpt
          ? {
              translation: s.excerpt.translation,
              arabic: s.excerpt.arabic,
              label: s.excerpt.label,
              transliteration: s.excerpt.transliteration,
            }
          : undefined,
        body: [...s.body],
        title: s.title,
        id: s.id,
      })),
    };
    const hashB = await computeLessonIntegrityHash(reorderedLesson, exercisesById, sourcesById);
    expect(hashA).toBe(hashB);
    expect(hashA).toMatch(/^[a-f0-9]{64}$/);

    const verifyRes = await verifyLessonIntegritySeal(reorderedLesson, exercisesById, sourcesById);
    expect(verifyRes.ok).toBe(true);
  });

  it('allows explicitly documented presentation-only metadata updates without breaking the seal', async () => {
    const sealed = await createSealedSyntheticTestCatalog();
    const exercisesById = new Map(sealed.exercises.map((e) => [e.id, e]));
    const sourcesById = new Map(sealed.sources.map((s) => [s.id, s]));

    const updatedPresentation: Lesson = {
      ...sealed.lessons[0]!,
      author: 'Updated Editorial Formatting Credit',
      durationMinutes: 6,
      review: {
        ...sealed.lessons[0]!.review,
        notes: 'Formatting note added post-approval.',
      },
    };
    const res = await verifyLessonIntegritySeal(updatedPresentation, exercisesById, sourcesById);
    expect(res.ok).toBe(true);
  });

  it('invalidates the seal on any change to translations, steps order, schoolScope, exercise feedback/answer, or sources', async () => {
    const sealed = await createSealedSyntheticTestCatalog();
    const baseLesson = sealed.lessons[0]!;
    const exercisesById = new Map(sealed.exercises.map((e) => [e.id, e]));
    const sourcesById = new Map(sealed.sources.map((s) => [s.id, s]));

    // 1. Change lesson step wording / translation
    const changedTranslation: Lesson = {
      ...baseLesson,
      steps: [
        { ...baseLesson.steps[0]!, body: ['Subtly altered religious claim post-approval.'] },
        ...baseLesson.steps.slice(1),
      ],
    };
    expect(
      (await verifyLessonIntegritySeal(changedTranslation, exercisesById, sourcesById)).ok,
    ).toBe(false);

    // 2. Reorder steps (learner sees different order)
    if (baseLesson.steps.length >= 2) {
      const reorderedSteps: Lesson = {
        ...baseLesson,
        steps: [...baseLesson.steps].reverse(),
      };
      expect((await verifyLessonIntegritySeal(reorderedSteps, exercisesById, sourcesById)).ok).toBe(
        false,
      );
    }

    // 3. Change schoolScope
    const changedScope: Lesson = { ...baseLesson, schoolScope: 'Hanafi-only override' };
    expect((await verifyLessonIntegritySeal(changedScope, exercisesById, sourcesById)).ok).toBe(
      false,
    );

    // 4. Change exercise correctOptionId or option feedback
    const baseEx = sealed.exercises[0]!;
    const tamperedFeedbackMap = new Map(exercisesById);
    tamperedFeedbackMap.set(baseEx.id, {
      ...baseEx,
      options: [
        { ...baseEx.options[0]!, feedback: 'Altered exercise feedback.' },
        ...baseEx.options.slice(1),
      ],
    });
    expect((await verifyLessonIntegritySeal(baseLesson, tamperedFeedbackMap, sourcesById)).ok).toBe(
      false,
    );

    const tamperedAnswerMap = new Map(exercisesById);
    tamperedAnswerMap.set(baseEx.id, {
      ...baseEx,
      correctOptionId: baseEx.options[1]!.id,
    });
    expect((await verifyLessonIntegritySeal(baseLesson, tamperedAnswerMap, sourcesById)).ok).toBe(
      false,
    );

    // 5. Modify referenced source record locator or replace source
    const tamperedSources = new Map<string, SourceRecord>(sourcesById);
    const origSource = sourcesById.get(baseLesson.sourceIds[0]!)!;
    tamperedSources.set(origSource.id, { ...origSource, locator: 'Changed Chapter 9.9' });
    expect((await verifyLessonIntegritySeal(baseLesson, exercisesById, tamperedSources)).ok).toBe(
      false,
    );
  });

  it('seals guide instructional steps, Arabic/translation fields, and schoolScope against tampering', async () => {
    const baseSource: SourceRecord = {
      id: 'src-guide-test',
      type: 'scholarly',
      work: 'Test Guide Reference',
      locator: 'Section 2.1',
      translationAttribution: 'Test Attribution',
      license: 'Test Fixture Only',
      verificationStatus: 'verified',
      verifiedBy: 'Dr. Guide Reviewer',
      verifiedAt: '2026-12-10T12:00:00Z',
    };
    const guide: Guide = {
      ...SAMPLE_DRAFT_CATALOG.guides[0]!,
      status: 'approved',
      sourceIds: [baseSource.id],
      review: {
        decision: 'approved',
        reviewerName: 'Dr. Guide Reviewer',
        reviewerRole: 'Fiqh Reviewer',
        reviewedAt: '2026-12-10T12:00:00Z',
        approvedVersion: 1,
      },
    };
    const sourcesById = new Map([[baseSource.id, baseSource]]);
    guide.review.approvedContentHash = await computeGuideIntegrityHash(guide, sourcesById);
    expect((await verifyGuideIntegritySeal(guide, sourcesById)).ok).toBe(true);

    const tamperedGuide: Guide = {
      ...guide,
      steps: [
        { ...guide.steps[0]!, instruction: 'Modified post-review practice instruction.' },
        ...guide.steps.slice(1),
      ],
    };
    expect((await verifyGuideIntegritySeal(tamperedGuide, sourcesById)).ok).toBe(false);
  });
});

describe('Unified Content Lifecycle & Ingestion Seal Gate (Section 2)', () => {
  it('enforces transition graph, actor permissions, and claim-edit invalidation', async () => {
    const sealed = await createSealedSyntheticTestCatalog();
    const sourcesById = new Map(sealed.sources.map((s) => [s.id, s]));
    const exercisesById = new Map(sealed.exercises.map((e) => [e.id, e]));

    // Published item cannot revert directly to draft or mutate claims in-place
    const revertAttempt = await validateContentTransition({
      itemType: 'lesson',
      item: sealed.lessons[0]!,
      nextStatus: 'draft',
      actor: 'author_editor',
      sourcesById,
      exercisesById,
    });
    expect(revertAttempt.allowed).toBe(false);
    expect(() => resetApprovalAfterClaimEdit(sealed.lessons[0]!)).toThrow(
      /new incremented version/i,
    );

    // Approved item returns to draft cleanly with cleared seal on claim change
    const approvedItem: Lesson = { ...sealed.lessons[0]!, status: 'approved' };
    const unauthorizedPublish = await validateContentTransition({
      itemType: 'lesson',
      item: approvedItem,
      nextStatus: 'published',
      actor: 'author_editor',
      sourcesById,
      exercisesById,
    });
    expect(unauthorizedPublish.allowed).toBe(false);

    const publishBlockedOnClaimChange = await validateContentTransition({
      itemType: 'lesson',
      item: approvedItem,
      nextStatus: 'published',
      actor: 'publisher_gate',
      sourcesById,
      exercisesById,
      claimChanged: true,
    });
    expect(publishBlockedOnClaimChange.allowed).toBe(false);

    const resetDraft = resetApprovalAfterClaimEdit(approvedItem, 'Clarified nuance before release');
    expect(resetDraft.status).toBe('draft');
    expect(resetDraft.review.decision).toBe('pending');
    expect(resetDraft.review.approvedContentHash).toBeUndefined();
  });

  it('excludes tampered or unsealed published items from authoritative ingestion & Worker responses', async () => {
    const sealed = await createSealedSyntheticTestCatalog();
    const tampered = structuredClone(sealed);
    tampered.lessons[0]!.steps[0]!.body = ['Silent post-approval edit that must fail the seal.'];

    const ingestRes = await ingestCatalogBundle(tampered, '2026-12-10T20:00:00Z');
    expect(ingestRes.ok).toBe(true);
    if (!ingestRes.ok) return;

    expect(ingestRes.authoritativeCatalog.publicationGateStatus).toBe('active_empty');
    expect(ingestRes.authoritativeCatalog.lessons).toHaveLength(0);
    const lessonReport = ingestRes.report.items.find((i) => i.id === tampered.lessons[0]!.id);
    expect(lessonReport?.includedInPublishedCatalog).toBe(false);
    expect(lessonReport?.reasons.some((r) => /Integrity seal mismatch/i.test(r))).toBe(true);

    // Worker GET /api/catalog also refuses to serve tampered sealed items
    const worker = createWorkerApp({ catalog: tampered, requireIntegritySeal: true });
    const catRes = await worker.fetch(new Request('http://127.0.0.1:8787/api/catalog'));
    const body = (await catRes.json()) as { lessons: unknown[]; publicationGateStatus: string };
    expect(body.publicationGateStatus).toBe('active_empty');
    expect(body.lessons).toHaveLength(0);
  });

  it('rejects silent schoolScope changes across superseded revisions unless documented in correctionNote', async () => {
    const revCatalog = await createSealedSyntheticRevisionTestCatalog();
    // Verification passes when schoolScope matches
    expect(validateContentCatalog(revCatalog).ok).toBe(true);

    const brokenScope = structuredClone(revCatalog);
    brokenScope.lessons[1] = {
      ...brokenScope.lessons[1]!,
      schoolScope: 'Narrowed single-school ruling without notice',
    };
    const check = validateContentCatalog(brokenScope);
    expect(check.ok).toBe(false);
    if (!check.ok) {
      expect(check.issues.some((i) => i.message.includes('schoolScope'))).toBe(true);
    }

    // Passes when correctionNote explicitly explains the schoolScope change
    brokenScope.lessons[0] = {
      ...brokenScope.lessons[0]!,
      correctionNote: 'v2 updated schoolScope explanation for clarity.',
    };
    expect(validateContentCatalog(brokenScope).ok).toBe(true);
  });

  it('projects verified sealed published catalogs cleanly and summarizes lifecycle readiness', async () => {
    const sealed = await createSealedSyntheticRevisionTestCatalog();
    const { catalog, excluded } = await projectPublishedCatalogVerified(
      sealed,
      '2026-12-10T20:00:00Z',
    );
    expect(catalog.publicationGateStatus).toBe('published_available');
    expect(catalog.lessons.map((l) => l.id)).toEqual(['lesson-believe-who-is-allah-v2']);
    expect(
      excluded.some((e) => e.id === 'lesson-believe-who-is-allah' && e.status === 'superseded'),
    ).toBe(true);

    const readiness = await buildLifecycleReadinessReport(sealed);
    const v2Entry = readiness.find((e) => e.id === 'lesson-believe-who-is-allah-v2');
    expect(v2Entry?.publishable).toBe(true);
    expect(v2Entry?.readyForScholarlyReview).toBe(true);
  });
});
