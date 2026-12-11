import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CONTRACT_VERSION,
  mobileContentAdapter,
  PLANNED_PRACTICE_PATHWAYS,
  validateAdapterErrorPayload,
  validatePublishedCatalogResponse,
} from '../content/adapter.ts';
import { rawDraftCatalog } from '../content/fixtures/draftCurriculum.ts';
import {
  submitAskOfflineUnavailable,
  validateAskRequest,
  verifyResponseCitations,
} from '../features/assistant/contract.ts';

describe('mobile content adapter and honest Ask contract', () => {
  it('keeps public adapter catalog empty until scholarly approval while exposing planned direct Practice pathways', () => {
    const counts = mobileContentAdapter.getPublishedCount();
    assert.equal(counts.lessons, 0);
    assert.equal(counts.guides, 0);
    assert.equal(PLANNED_PRACTICE_PATHWAYS.length, 3);
    assert.equal(
      mobileContentAdapter.getLessonBySlug('who-is-allah', { includeDraftSandbox: false }),
      undefined,
    );
    assert.ok(
      mobileContentAdapter.getLessonBySlug('who-is-allah', { includeDraftSandbox: true }),
    );
  });

  it('validates PublishedCatalogResponse and ApiErrorResponse payloads at the adapter boundary', () => {
    const validEmpty = validatePublishedCatalogResponse({
      contractVersion: CONTRACT_VERSION,
      generatedAt: '2026-12-10T12:00:00.000Z',
      publicationGateStatus: 'active_empty',
      stages: rawDraftCatalog.stages,
      lessons: [],
      guides: [],
      exercises: [],
      sources: [],
    });
    assert.equal(validEmpty.ok, true);

    const wrongVersion = validatePublishedCatalogResponse({
      contractVersion: '9.9.9',
      generatedAt: '2026-12-10T12:00:00.000Z',
      publicationGateStatus: 'active_empty',
      stages: rawDraftCatalog.stages,
      lessons: [],
      guides: [],
      exercises: [],
      sources: [],
    });
    assert.equal(wrongVersion.ok, false);

    // Draft lesson smuggled into catalog response must be rejected
    const leakedDraft = validatePublishedCatalogResponse({
      contractVersion: CONTRACT_VERSION,
      generatedAt: '2026-12-10T12:00:00.000Z',
      publicationGateStatus: 'published_available',
      stages: rawDraftCatalog.stages,
      lessons: rawDraftCatalog.lessons,
      guides: [],
      exercises: rawDraftCatalog.exercises,
      sources: rawDraftCatalog.sources,
    });
    assert.equal(leakedDraft.ok, false);

    const validErr = validateAdapterErrorPayload({
      error: { code: 'payload_too_large', message: 'Request body exceeds limit', requestId: 'req-1' },
    });
    assert.equal(validErr.ok, true);

    const badErr = validateAdapterErrorPayload({
      error: { code: 'made_up_code', message: 'oops' },
    });
    assert.equal(badErr.ok, false);
  });

  it('validates Ask request bounds, unknown fields, and unpublished lessonId', () => {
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

    const valid = validateAskRequest(
      { question: '  What is wudu?  ', lessonId: 'lesson-pub-1' },
      new Set(['lesson-pub-1']),
    );
    assert.equal(valid.ok, true);
    if (valid.ok) assert.equal(valid.data.question, 'What is wudu?');
  });

  it('returns honest 503 unavailable when Ask is offline and abstains on unverified citations', () => {
    const res = submitAskOfflineUnavailable({ question: 'What is wudu?' }, new Set());
    assert.equal(res.ok, false);
    assert.equal(res.status, 503);
    assert.equal(res.error.error.code, 'unavailable');

    const check = verifyResponseCitations(
      {
        answer: 'Sample',
        citations: [{ sourceId: 'src-unverified', locator: '1:1', title: 'Test' }],
        uncertainty: null,
      },
      new Set(['src-verified-1']),
    );
    assert.equal(check.verified, false);
    assert.ok(check.abstention?.uncertainty);
  });
});
