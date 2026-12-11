import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CONTRACT_VERSION,
  SAMPLE_ASK_ABSTENTION_SUCCESS,
  SAMPLE_ASK_REQUEST,
  SAMPLE_ASK_UNAVAILABLE_ERROR,
  SAMPLE_DRAFT_CATALOG,
  SAMPLE_EMPTY_PUBLISHED_CATALOG_RESPONSE,
  buildAskAbstentionResponse,
  buildGroundedCitation,
  createSyntheticTestCatalog,
  mergeProgressRecords,
  parseContentCatalog,
  projectDraftSandboxCatalog,
  projectPublishedCatalog,
  salvageGuestProgressPayload,
  validateApiErrorResponse,
  validateAskRequest,
  validateAskSuccessResponse,
  validateContentCatalog,
  validateGuestPreferences,
  validatePublishedCatalogResponse,
  verifyAskCitations,
  type LessonProgressRecord,
  type SourceRecord,
} from '../../packages/contracts/src';

describe('@sabilo/contracts platform neutrality', () => {
  it('uses zero DOM or Node runtime APIs inside packages/contracts/src', () => {
    const contractsDir = path.resolve(__dirname, '../../packages/contracts/src');
    const files = fs.readdirSync(contractsDir).filter((f) => f.endsWith('.ts'));
    expect(files.length).toBeGreaterThanOrEqual(5);

    const forbiddenPatterns = [
      /\bwindow\b/,
      /\bdocument\b/,
      /\blocalStorage\b/,
      /\bsessionStorage\b/,
      /['"]node:/,
      /\bprocess\.env\b/,
      /\brequire\(/,
    ];

    for (const file of files) {
      const content = fs.readFileSync(path.join(contractsDir, file), 'utf8');
      for (const pattern of forbiddenPatterns) {
        expect(content, `${file} matched forbidden pattern ${pattern}`).not.toMatch(pattern);
      }
    }
  });
});

describe('@sabilo/contracts content catalog & publication gate', () => {
  it('validates SAMPLE_DRAFT_CATALOG and projects an empty authoritative published catalog', () => {
    const validated = parseContentCatalog(SAMPLE_DRAFT_CATALOG);
    const published = projectPublishedCatalog(validated, '2026-12-10T19:00:00Z');

    expect(published.contractVersion).toBe(CONTRACT_VERSION);
    expect(published.publicationGateStatus).toBe('active_empty');
    expect(published.stages).toHaveLength(6);
    expect(published.lessons).toEqual([]);
    expect(published.guides).toEqual([]);
    expect(published.exercises).toEqual([]);
    expect(published.sources).toEqual([]);
    expect(validatePublishedCatalogResponse(published).ok).toBe(true);
    expect(validatePublishedCatalogResponse(SAMPLE_EMPTY_PUBLISHED_CATALOG_RESPONSE).ok).toBe(true);
  });

  it('rejects duplicate IDs, duplicate versions, broken foreign keys, and unapproved published items', () => {
    const dupLesson = structuredClone(SAMPLE_DRAFT_CATALOG);
    dupLesson.lessons.push({ ...dupLesson.lessons[0]! });
    const dupRes = validateContentCatalog(dupLesson);
    expect(dupRes.ok).toBe(false);
    if (!dupRes.ok) {
      expect(dupRes.issues.some((i) => /Duplicate/i.test(i.message))).toBe(true);
    }

    const dupStageOrder = structuredClone(SAMPLE_DRAFT_CATALOG);
    dupStageOrder.stages[1] = { ...dupStageOrder.stages[1]!, order: 1 };
    expect(validateContentCatalog(dupStageOrder).ok).toBe(false);

    const brokenStageRef = structuredClone(SAMPLE_DRAFT_CATALOG);
    brokenStageRef.lessons[0] = { ...brokenStageRef.lessons[0]!, stageId: 'stage-missing' };
    expect(validateContentCatalog(brokenStageRef).ok).toBe(false);

    const unapprovedPub = structuredClone(SAMPLE_DRAFT_CATALOG);
    unapprovedPub.lessons[0] = { ...unapprovedPub.lessons[0]!, status: 'published' };
    expect(() => parseContentCatalog(unapprovedPub)).toThrow(/publication gate/i);

    const unverifiedSourcePub = createSyntheticTestCatalog();
    unverifiedSourcePub.sources[0] = {
      ...unverifiedSourcePub.sources[0]!,
      type: 'editorial_placeholder',
    };
    expect(() => parseContentCatalog(unverifiedSourcePub)).toThrow(/not human-verified/i);
  });

  it('projects only approved published lessons/guides and excludes withdrawn/draft siblings', () => {
    const mixed = createSyntheticTestCatalog();
    // Add an extra draft lesson, draft exercise, draft source, and a withdrawn guide
    mixed.sources.push(SAMPLE_DRAFT_CATALOG.sources[0]!);
    mixed.exercises.push({
      ...SAMPLE_DRAFT_CATALOG.exercises[0]!,
      id: 'ex-draft-extra',
      lessonId: 'lesson-draft-extra',
      sourceIds: ['src-draft-believe-01'],
    });
    mixed.lessons.push({
      ...SAMPLE_DRAFT_CATALOG.lessons[0]!,
      id: 'lesson-draft-extra',
      slug: 'draft-extra',
      status: 'draft',
      exerciseIds: ['ex-draft-extra'],
      sourceIds: ['src-draft-believe-01'],
    });
    mixed.guides[0] = {
      ...mixed.guides[0]!,
      status: 'withdrawn',
      withdrawnAt: '2026-12-10T00:00:00Z',
      review: { decision: 'withdrawn', notes: 'Withdrawn pending revision' },
    };

    const validated = parseContentCatalog(mixed);
    const published = projectPublishedCatalog(validated);

    expect(published.publicationGateStatus).toBe('published_available');
    expect(published.lessons).toHaveLength(1);
    expect(published.lessons[0]?.id).toBe('lesson-believe-who-is-allah');
    expect(published.guides).toEqual([]);
    expect(published.exercises.map((e) => e.id)).toEqual(['ex-believe-who-is-allah-1']);
    expect(published.sources.map((s) => s.id)).toEqual(['src-test-verified-01']);

    const sandbox = projectDraftSandboxCatalog(validated);
    expect(sandbox.guides.some((g) => g.status === 'withdrawn')).toBe(false);

    // Reject a tampered response containing a draft lesson
    const tampered = {
      ...published,
      lessons: [...published.lessons, SAMPLE_DRAFT_CATALOG.lessons[0]!],
    };
    expect(validatePublishedCatalogResponse(tampered).ok).toBe(false);
  });
});

describe('@sabilo/contracts progress, preferences & Ask contracts', () => {
  it('salvages valid progress records from partially corrupt JSON and merges idempotently', () => {
    const partial = JSON.stringify({
      schemaVersion: 1,
      anonymousId: 'guest-mobile-1',
      records: [
        {
          lessonId: 'lesson-1',
          lessonVersion: 1,
          status: 'in_progress',
          currentStepIndex: 2,
          updatedAt: '2026-12-10T10:00:00Z',
        },
        { lessonId: '', lessonVersion: -1, status: 'bad' },
      ],
      rehearsedGuideSteps: { 'guide-wudu-basics': ['wudu-1-intention'] },
    });

    const salvaged = salvageGuestProgressPayload(partial, 'guest-fallback');
    expect(salvaged.recovered).toBe(true);
    expect(salvaged.store.records).toHaveLength(1);
    expect(salvaged.store.rehearsedGuideSteps['guide-wudu-basics']).toEqual(['wudu-1-intention']);

    const remote: LessonProgressRecord[] = [
      {
        lessonId: 'lesson-1',
        lessonVersion: 1,
        status: 'completed',
        currentStepIndex: 3,
        updatedAt: '2026-12-10T12:00:00Z',
        completedAt: '2026-12-10T12:00:00Z',
      },
    ];
    const m1 = mergeProgressRecords(salvaged.store.records, remote);
    const m2 = mergeProgressRecords(m1, remote);
    expect(m1).toEqual(m2);
    expect(m1).toHaveLength(1);
    expect(m1[0]?.status).toBe('completed');
  });

  it('validates guest preferences and Ask sample payloads', () => {
    expect(
      validateGuestPreferences({
        schemaVersion: 1,
        startingPoint: 'exploring',
        onboardingCompleted: true,
        draftSandboxEnabled: false,
        updatedAt: '2026-12-10T10:00:00Z',
      }).ok,
    ).toBe(true);

    expect(validateAskRequest(SAMPLE_ASK_REQUEST, new Set()).ok).toBe(true);
    expect(validateApiErrorResponse(SAMPLE_ASK_UNAVAILABLE_ERROR).ok).toBe(true);
    expect(validateAskSuccessResponse(SAMPLE_ASK_ABSTENTION_SUCCESS).ok).toBe(true);

    const uncited = validateAskSuccessResponse({
      answer: 'Uncited answer',
      citations: [],
      uncertainty: null,
    });
    expect(uncited.ok).toBe(false);

    const verifiedSource: SourceRecord = {
      id: 'src-test-verified-01',
      type: 'scholarly',
      work: 'Test Fixture Scholarly Work (Not Real Guidance)',
      locator: 'Test Section 1.1',
      license: 'Test Fixture Only',
      url: 'https://example.org/verified-source',
      verificationStatus: 'verified',
      verifiedBy: 'Test Scholarly Reviewer',
      verifiedAt: '2026-12-10T12:00:00Z',
    };
    const verifiedMap = new Map<string, SourceRecord>([[verifiedSource.id, verifiedSource]]);

    const groundedCitation = buildGroundedCitation(verifiedSource);
    const validGrounded = verifyAskCitations(
      { answer: 'Verified claim', citations: [groundedCitation], uncertainty: null },
      verifiedMap,
    );
    expect(validGrounded.verified).toBe(true);
    expect(validateAskSuccessResponse(validGrounded.response, verifiedMap).ok).toBe(true);

    // Mismatched title under a real sourceId must fail and abstain
    const badTitle = verifyAskCitations(
      {
        answer: 'Claim',
        citations: [{ ...groundedCitation, title: 'Fabricated Book Title' }],
        uncertainty: null,
      },
      verifiedMap,
    );
    expect(badTitle.verified).toBe(false);
    expect(badTitle.response.citations).toEqual([]);

    // Mismatched locator under a real sourceId must fail and abstain
    const badLocator = verifyAskCitations(
      {
        answer: 'Claim',
        citations: [{ ...groundedCitation, locator: '99:999' }],
        uncertainty: null,
      },
      verifiedMap,
    );
    expect(badLocator.verified).toBe(false);
    expect(badLocator.response.citations).toEqual([]);

    // Mismatched url under a real sourceId must fail and abstain
    const badUrl = verifyAskCitations(
      {
        answer: 'Claim',
        citations: [{ ...groundedCitation, url: 'https://evil.example.org/phish' }],
        uncertainty: null,
      },
      verifiedMap,
    );
    expect(badUrl.verified).toBe(false);

    const unverifiedCit = verifyAskCitations(
      {
        answer: 'Claim',
        citations: [{ sourceId: 'fake-id', locator: '1:1', title: 'Fake' }],
        uncertainty: null,
      },
      verifiedMap,
    );
    expect(unverifiedCit.verified).toBe(false);
    expect(unverifiedCit.response).toEqual(
      buildAskAbstentionResponse(
        'Retrieval citation did not match a verified published source record.',
      ),
    );
  });
});
