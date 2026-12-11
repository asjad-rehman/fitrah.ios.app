import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CONTRACT_VERSION,
  mobileContentAdapter,
  CHANGED_PRACTICE_PATHWAYS,
  PLANNED_PRACTICE_PATHWAYS,
  validateAdapterErrorPayload,
  validatePublishedCatalogResponse,
} from '../content/adapter.ts';
import {
  SAMPLE_ASK_ABSTENTION_SUCCESS,
  SAMPLE_ASK_REQUEST,
  SAMPLE_ASK_UNAVAILABLE_ERROR,
  SAMPLE_DRAFT_CATALOG,
  SAMPLE_EMPTY_PUBLISHED_CATALOG_RESPONSE,
  createSyntheticTestCatalog,
  projectPublishedCatalog,
  validateApiErrorResponse,
  validateAskSuccessResponse,
  validatePublishedCatalogResponse as sharedValidatePublishedCatalogResponse,
} from '../content/contracts.ts';
import {
  submitAskOfflineUnavailable,
  validateAskRequest,
  verifyResponseCitations,
} from '../features/assistant/contract.ts';

describe('mobile content adapter and shared @sabilo/contracts integration', () => {
  it('keeps public adapter catalog empty until scholarly approval while exposing planned direct Practice pathways', () => {
    const counts = mobileContentAdapter.getPublishedCount();
    assert.equal(counts.lessons, 0);
    assert.equal(counts.guides, 0);
    assert.equal(mobileContentAdapter.mode, 'shared_contracts_offline_adapter');
    assert.equal(PLANNED_PRACTICE_PATHWAYS.length, 3);
    for (const { slug, title, sectionCount } of CHANGED_PRACTICE_PATHWAYS) {
      const guide = mobileContentAdapter.getGuideBySlug(slug, { includeDraftSandbox: true });
      assert.equal(guide?.title, title);
      assert.equal(guide?.steps.length, sectionCount);
      assert.equal(
        mobileContentAdapter.getGuideBySlug(slug, { includeDraftSandbox: false }),
        undefined,
      );
    }
    assert.equal(
      mobileContentAdapter.getLessonBySlug('who-is-allah', { includeDraftSandbox: false }),
      undefined,
    );
    assert.ok(mobileContentAdapter.getLessonBySlug('who-is-allah', { includeDraftSandbox: true }));
  });

  it('validates shared fixtures through shared PublishedCatalogResponse and ApiErrorResponse validators', () => {
    const emptyCheck = validatePublishedCatalogResponse(SAMPLE_EMPTY_PUBLISHED_CATALOG_RESPONSE);
    assert.equal(emptyCheck.ok, true);
    if (emptyCheck.ok) {
      assert.equal(emptyCheck.data.lessons.length, 0);
      assert.equal(emptyCheck.data.guides.length, 0);
      assert.equal(sharedValidatePublishedCatalogResponse(emptyCheck.response).ok, true);
    }

    // Synthetic published test fixture from @sabilo/contracts must pass shared validator
    const syntheticPublished = projectPublishedCatalog(createSyntheticTestCatalog());
    const syntheticCheck = validatePublishedCatalogResponse(syntheticPublished);
    assert.equal(syntheticCheck.ok, true);
    if (syntheticCheck.ok) {
      assert.equal(syntheticCheck.data.lessons.length, 1);
      assert.equal(syntheticCheck.data.guides.length, 0);
    }

    // Wrong contractVersion must fail
    const wrongVersion = validatePublishedCatalogResponse({
      ...SAMPLE_EMPTY_PUBLISHED_CATALOG_RESPONSE,
      contractVersion: '9.9.9',
    });
    assert.equal(wrongVersion.ok, false);

    // Draft lessons smuggled into an authoritative catalog response must be rejected
    const leakedDraft = validatePublishedCatalogResponse({
      contractVersion: CONTRACT_VERSION,
      generatedAt: '2026-12-10T12:00:00.000Z',
      publicationGateStatus: 'published_available',
      stages: SAMPLE_DRAFT_CATALOG.stages,
      lessons: SAMPLE_DRAFT_CATALOG.lessons,
      guides: [],
      exercises: SAMPLE_DRAFT_CATALOG.exercises,
      sources: SAMPLE_DRAFT_CATALOG.sources,
    });
    assert.equal(leakedDraft.ok, false);

    // Shared Ask error fixture passes shared ApiErrorResponse validator
    assert.equal(validateApiErrorResponse(SAMPLE_ASK_UNAVAILABLE_ERROR).ok, true);
    assert.equal(validateAdapterErrorPayload(SAMPLE_ASK_UNAVAILABLE_ERROR).ok, true);
    assert.equal(
      validateAdapterErrorPayload({ error: { code: 'made_up_code', message: 'oops' } }).ok,
      false,
    );

    // Shared Ask abstention fixture passes shared AskSuccessResponse validator
    assert.equal(validateAskSuccessResponse(SAMPLE_ASK_ABSTENTION_SUCCESS).ok, true);
  });

  it('validates Ask request bounds, unknown fields, and unpublished lessonId via shared validator', () => {
    const empty = validateAskRequest({ question: '   ' }, new Set());
    assert.equal(empty.ok, false);
    if (!empty.ok) assert.equal(empty.error.error.code, 'invalid_request');

    const extraKey = validateAskRequest({ question: 'What is wudu?', extra: true }, new Set());
    assert.equal(extraKey.ok, false);

    const unpublishedLesson = validateAskRequest(
      { question: 'What is wudu?', lessonId: 'lesson-believe-who-is-allah' },
      new Set(),
    );
    assert.equal(unpublishedLesson.ok, false);

    const validSample = validateAskRequest(SAMPLE_ASK_REQUEST, new Set());
    assert.equal(validSample.ok, true);

    const validWithLesson = validateAskRequest(
      { question: '  What is wudu?  ', lessonId: 'lesson-pub-1' },
      new Set(['lesson-pub-1']),
    );
    assert.equal(validWithLesson.ok, true);
    if (validWithLesson.ok) assert.equal(validWithLesson.data.question, 'What is wudu?');
  });

  it('returns honest 503 unavailable matching shared ApiErrorResponse and abstains on unverified citations', () => {
    const res = submitAskOfflineUnavailable(SAMPLE_ASK_REQUEST, new Set());
    assert.equal(res.ok, false);
    assert.equal(res.status, 503);
    assert.equal(res.error.error.code, 'unavailable');
    assert.equal(validateApiErrorResponse(res.error).ok, true);

    const verifiedMap = new Map([
      [
        'src-verified-1',
        {
          id: 'src-verified-1',
          type: 'scholarly' as const,
          work: 'Verified Work',
          locator: '1:1',
          license: 'CC-BY',
          verificationStatus: 'verified' as const,
          verifiedBy: 'Scholar',
          verifiedAt: '2026-12-10T12:00:00Z',
        },
      ],
    ]);

    const check = verifyResponseCitations(
      {
        answer: 'Sample',
        citations: [{ sourceId: 'src-unverified', locator: '1:1', title: 'Test' }],
        uncertainty: null,
      },
      verifiedMap,
    );
    assert.equal(check.verified, false);
    assert.ok(check.abstention?.uncertainty);
    assert.equal(validateAskSuccessResponse(check.abstention).ok, true);
  });
});
