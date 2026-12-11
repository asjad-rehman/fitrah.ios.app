import { describe, expect, it } from 'vitest';
import {
  contentBundle,
  publishedLessons,
  publishedPracticeGuides,
} from '@/content/fixtures';
import {
  assertValidContentBundle,
  filterPublishedLessons,
  filterPublishedPracticeGuides,
  isPubliclyPublished,
  validateContentBundle,
  type Lesson,
  type PracticeGuide,
} from '@/content/schema';

describe('content schema validation and publication review gate', () => {
  it('validates the built-in content bundle cleanly', () => {
    const result = validateContentBundle(contentBundle);
    expect(result.ok).toBe(true);
    expect(() => assertValidContentBundle(contentBundle)).not.toThrow();
  });

  it('rejects malformed content bundles and unknown cross-references', () => {
    const invalidShape = validateContentBundle({ stages: 'not-an-array' });
    expect(invalidShape.ok).toBe(false);

    const brokenRef = validateContentBundle({
      ...contentBundle,
      lessons: [
        {
          ...contentBundle.lessons[0],
          stageId: 'stage-does-not-exist',
          sourceIds: ['src-missing'],
          exerciseIds: ['ex-missing'],
        },
      ],
    });
    expect(brokenRef.ok).toBe(false);
    if (!brokenRef.ok) {
      expect(brokenRef.errors.some((e) => e.message.includes('unknown stage'))).toBe(true);
      expect(brokenRef.errors.some((e) => e.message.includes('unknown source'))).toBe(true);
      expect(brokenRef.errors.some((e) => e.message.includes('unknown exercise'))).toBe(true);
    }
  });

  it('excludes all draft, unreviewed, withdrawn, and development fixture lessons from public views', () => {
    expect(publishedLessons).toHaveLength(0);
    expect(publishedPracticeGuides).toHaveLength(0);

    const baseLesson: Lesson = {
      ...contentBundle.lessons[0],
      id: 'lesson-test-1',
      slug: 'test-1',
      isDevelopmentFixture: false,
      status: 'draft',
      reviewMetadata: null,
    };

    const publishedValid: Lesson = {
      ...baseLesson,
      id: 'lesson-published-valid',
      slug: 'published-valid',
      status: 'published',
      version: 2,
      reviewMetadata: {
        reviewerName: 'Qualified Reviewer',
        reviewerRole: 'Islamic Studies Reviewer',
        reviewedAt: '2026-12-10',
        decision: 'approved',
        reviewedVersion: 2,
      },
    };

    const publishedStaleVersion: Lesson = {
      ...publishedValid,
      id: 'lesson-published-stale',
      slug: 'published-stale',
      version: 3, // edited after v2 review
    };

    const publishedFixture: Lesson = {
      ...publishedValid,
      id: 'lesson-published-fixture',
      slug: 'published-fixture',
      isDevelopmentFixture: true,
    };

    const withdrawnLesson: Lesson = {
      ...publishedValid,
      id: 'lesson-withdrawn',
      slug: 'withdrawn',
      status: 'withdrawn',
    };

    const approvedNotPublished: Lesson = {
      ...publishedValid,
      id: 'lesson-approved-only',
      slug: 'approved-only',
      status: 'approved',
    };

    const result = filterPublishedLessons([
      baseLesson,
      publishedValid,
      publishedStaleVersion,
      publishedFixture,
      withdrawnLesson,
      approvedNotPublished,
    ]);

    expect(result.map((l) => l.id)).toEqual(['lesson-published-valid']);
    expect(isPubliclyPublished(publishedStaleVersion)).toBe(false);
    expect(isPubliclyPublished(publishedFixture)).toBe(false);
  });

  it('excludes unreviewed practice guides from published practice queries', () => {
    const draftGuide: PracticeGuide = contentBundle.practiceGuides[0];
    const approvedPublishedGuide: PracticeGuide = {
      ...draftGuide,
      id: 'guide-wudu-published',
      status: 'published',
      version: 1,
      reviewMetadata: {
        reviewerName: 'Qualified Reviewer',
        reviewerRole: 'Fiqh Reviewer',
        reviewedAt: '2026-12-10',
        decision: 'approved',
        reviewedVersion: 1,
      },
    };

    const filtered = filterPublishedPracticeGuides([draftGuide, approvedPublishedGuide]);
    expect(filtered.map((g) => g.id)).toEqual(['guide-wudu-published']);
  });
});
