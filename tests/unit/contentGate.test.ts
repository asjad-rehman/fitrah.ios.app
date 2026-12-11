import { describe, expect, it } from 'vitest';
import {
  draftCatalog,
  getDraftSandboxCatalog,
  getPublishedCatalog,
  parseAndValidateCatalog,
  rawDraftCatalog,
} from '../../src/content';

describe('Content schema & publication gate', () => {
  it('excludes all unreviewed draft lessons and guides from public views', () => {
    const published = getPublishedCatalog(draftCatalog);
    expect(published.stages).toHaveLength(6);
    expect(published.lessons).toHaveLength(0);
    expect(published.guides).toHaveLength(0);
    expect(published.exercisesById.size).toBe(0);
    expect(published.sourcesById.size).toBe(0);
  });

  it('exposes draft fixtures only through the explicit sandbox query', () => {
    const sandbox = getDraftSandboxCatalog(draftCatalog);
    expect(sandbox.lessons.length).toBeGreaterThanOrEqual(1);
    expect(sandbox.guides.length).toBeGreaterThanOrEqual(1);
    expect(sandbox.lessons.every((l) => l.status === 'draft')).toBe(true);
  });

  it('rejects a published lesson that lacks human approval or verified sources', () => {
    const brokenPublished = structuredClone(rawDraftCatalog) as unknown as Record<string, unknown>;
    const lessons = brokenPublished.lessons as Array<Record<string, unknown>>;
    lessons[0] = {
      ...lessons[0],
      status: 'published',
    };

    expect(() => parseAndValidateCatalog(brokenPublished)).toThrow(/failed publication gate/i);
  });

  it('rejects a published lesson whose approvedVersion does not match version', () => {
    const mismatched = structuredClone(rawDraftCatalog) as unknown as Record<string, unknown>;
    const sources = mismatched.sources as Array<Record<string, unknown>>;
    sources[0] = {
      ...sources[0],
      type: 'scholarly',
      verificationStatus: 'verified',
      verifiedBy: 'Dr. Test Reviewer',
      verifiedAt: '2026-12-10T00:00:00Z',
    };
    const lessons = mismatched.lessons as Array<Record<string, unknown>>;
    lessons[0] = {
      ...lessons[0],
      version: 2,
      status: 'published',
      review: {
        decision: 'approved',
        reviewerName: 'Dr. Test Reviewer',
        reviewerRole: 'Islamic Studies Reviewer',
        reviewedAt: '2026-12-10T00:00:00Z',
        approvedVersion: 1,
      },
    };

    expect(() => parseAndValidateCatalog(mismatched)).toThrow(/Approved version does not match/i);
  });

  it('publishes only properly reviewed items with verified sources and excludes withdrawn items', () => {
    const validMixed = structuredClone(rawDraftCatalog) as unknown as Record<string, unknown>;
    const sources = validMixed.sources as Array<Record<string, unknown>>;
    sources[0] = {
      ...sources[0],
      type: 'scholarly',
      work: 'Verified Test Reference',
      locator: 'Section 1, p. 12',
      license: 'CC BY 4.0',
      verificationStatus: 'verified',
      verifiedBy: 'Dr. Test Reviewer',
      verifiedAt: '2026-12-10T00:00:00Z',
    };

    const lessons = validMixed.lessons as Array<Record<string, unknown>>;
    lessons[0] = {
      ...lessons[0],
      version: 1,
      status: 'published',
      review: {
        decision: 'approved',
        reviewerName: 'Dr. Test Reviewer',
        reviewerRole: 'Islamic Studies Reviewer',
        reviewedAt: '2026-12-10T00:00:00Z',
        approvedVersion: 1,
      },
    };

    const guides = validMixed.guides as Array<Record<string, unknown>>;
    guides[0] = {
      ...guides[0],
      status: 'withdrawn',
      review: {
        decision: 'withdrawn',
        notes: 'Withdrawn for revision',
      },
    };

    const validated = parseAndValidateCatalog(validMixed);
    const published = getPublishedCatalog(validated);

    expect(published.lessons).toHaveLength(1);
    expect(published.lessons[0]?.id).toBe('lesson-believe-who-is-allah');
    expect(published.guides).toHaveLength(0);
    expect(published.exercisesById.has('ex-believe-who-is-allah-1')).toBe(true);
    expect(published.sourcesById.has('src-draft-believe-01')).toBe(true);
    expect(published.sourcesById.has('src-draft-practice-wudu')).toBe(false);

    const sandbox = getDraftSandboxCatalog(validated);
    expect(sandbox.guides.some((g) => g.status === 'withdrawn')).toBe(false);
  });

  it('rejects malformed content with missing foreign keys', () => {
    const invalid = structuredClone(rawDraftCatalog) as unknown as Record<string, unknown>;
    const lessons = invalid.lessons as Array<Record<string, unknown>>;
    lessons[0] = {
      ...lessons[0],
      stageId: 'nonexistent-stage',
    };

    expect(() => parseAndValidateCatalog(invalid)).toThrow(/unknown stage/i);
  });

  it('rejects an exercise with a missing source record', () => {
    const invalid = structuredClone(rawDraftCatalog) as unknown as Record<string, unknown>;
    const exercises = invalid.exercises as Array<Record<string, unknown>>;
    exercises[0] = { ...exercises[0], sourceIds: ['missing-source'] };

    expect(() => parseAndValidateCatalog(invalid)).toThrow(/Exercise.*missing source/i);
  });

  it('requires verification identity and date for published source records', () => {
    const invalid = structuredClone(rawDraftCatalog) as unknown as Record<string, unknown>;
    const sources = invalid.sources as Array<Record<string, unknown>>;
    sources[0] = {
      ...sources[0],
      type: 'scholarly',
      verificationStatus: 'verified',
    };
    const lessons = invalid.lessons as Array<Record<string, unknown>>;
    lessons[0] = {
      ...lessons[0],
      status: 'published',
      review: {
        decision: 'approved',
        reviewerName: 'Test Reviewer',
        reviewerRole: 'Islamic Studies Reviewer',
        reviewedAt: '2026-12-10T00:00:00Z',
        approvedVersion: 1,
      },
    };

    expect(() => parseAndValidateCatalog(invalid)).toThrow(/not human-verified/i);
  });
});
