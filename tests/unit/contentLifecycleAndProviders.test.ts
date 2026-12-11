import { describe, expect, it } from 'vitest';
import {
  buildReviewReadinessReport,
  computeContentIntegrityHash,
  validateLifecycleTransition,
  type LifecycleItem,
  type LifecycleSource,
} from '../../worker/content-lifecycle/lifecycle';
import {
  createQafProviderBoundary,
  type VerifiedSourceLookup,
} from '../../worker/providers/qafAdapter';

describe('Content review lifecycle & SHA-256 integrity seal', () => {
  const verifiedSource: LifecycleSource = {
    id: 'src-verified-1',
    type: 'scholarly',
    work: 'Verified Creed Primer',
    locator: 'Chapter 1, p. 4',
    translationAttribution: 'Verified Translation',
    license: 'CC BY 4.0',
    verificationStatus: 'verified',
    verifiedBy: 'Dr. Reviewer',
    verifiedAt: '2026-12-10T10:00:00Z',
  };

  const draftSource: LifecycleSource = {
    id: 'src-draft-1',
    type: 'editorial_placeholder',
    work: 'Draft Slot',
    locator: 'Pending',
    license: 'Draft only',
    verificationStatus: 'pending_verification',
  };

  const sources = new Map<string, LifecycleSource>([
    [verifiedSource.id, verifiedSource],
    [draftSource.id, draftSource],
  ]);

  function makeSampleItem(): LifecycleItem {
    return {
      id: 'lesson-believe-1',
      version: 1,
      status: 'draft',
      title: 'Beginning with clarity',
      objective: 'Understand core foundational terms calmly.',
      schoolScope: 'General introductory consensus.',
      sourceIds: ['src-verified-1'],
      religiousPayload: {
        steps: [{ id: 's1', body: ['Original approved explanation.'] }],
      },
      review: {
        decision: 'pending',
      },
    };
  }

  it('blocks shortcut transitions from draft directly to published', async () => {
    const item = makeSampleItem();
    const res = await validateLifecycleTransition(item, 'published', sources);
    expect(res.allowed).toBe(false);
    expect(res.reasons.some((r) => r.includes('not permitted'))).toBe(true);
  });

  it('seals approved content with SHA-256 hash and detects silent post-approval claim edits', async () => {
    const item = makeSampleItem();
    item.status = 'approved';
    const hash = await computeContentIntegrityHash(item);
    item.review = {
      decision: 'approved',
      reviewerName: 'Dr. Reviewer',
      reviewerRole: 'Islamic Scholar',
      reviewedAt: '2026-12-10T12:00:00Z',
      approvedVersion: 1,
      approvedContentHash: hash,
    };

    const validPub = await validateLifecycleTransition(item, 'published', sources);
    expect(validPub.allowed).toBe(true);

    // Silent post-approval edit to claim body invalidates integrity seal
    const tampered: LifecycleItem = {
      ...item,
      religiousPayload: {
        steps: [{ id: 's1', body: ['Silently altered religious claim.'] }],
      },
    };
    const tamperedPub = await validateLifecycleTransition(tampered, 'published', sources);
    expect(tamperedPub.allowed).toBe(false);
    expect(tamperedPub.reasons.some((r) => /hash mismatch/i.test(r))).toBe(true);
  });

  it('generates an accurate scholarly review readiness report for draft items', async () => {
    const draftItem = makeSampleItem();
    draftItem.sourceIds = ['src-draft-1'];

    const report = await buildReviewReadinessReport([draftItem], sources);
    expect(report).toHaveLength(1);
    expect(report[0]?.readyForScholarlyReview).toBe(false);
    expect(report[0]?.blockers.some((b) => b.includes('pending human verification'))).toBe(true);
    expect(report[0]?.integrityHash).toMatch(/^[a-f0-9]{64}$/);
  });
});

describe('Qaf P1 adapter boundary (credential-free)', () => {
  const verifiedSources = new Map<string, VerifiedSourceLookup>([
    [
      'src-verified-1',
      {
        id: 'src-verified-1',
        type: 'scholarly',
        work: 'Verified Reference',
        locator: 'Sec 2.1',
        url: 'https://example.org/ref',
        verificationStatus: 'verified',
      },
    ],
    [
      'src-unverified',
      {
        id: 'src-unverified',
        type: 'editorial_placeholder',
        work: 'Draft Slot',
        locator: 'Pending',
        verificationStatus: 'pending_verification',
      },
    ],
  ]);

  it('returns unavailable when API key is missing without calling fetch', async () => {
    let fetchCalled = false;
    const adapter = createQafProviderBoundary({
      fetchImpl: async () => {
        fetchCalled = true;
        return new Response('{}');
      },
    });

    const outcome = await adapter.searchVerifiedCitations('What is wudu?', verifiedSources);
    expect(outcome.status).toBe('unavailable');
    expect(fetchCalled).toBe(false);
  });

  it('handles rate limits, malformed responses, and never-settling upstream timeouts safely', async () => {
    const rateLimited = createQafProviderBoundary({
      apiKey: 'test-only-key',
      fetchImpl: async () => new Response('Too many requests', { status: 429 }),
    });
    expect((await rateLimited.searchVerifiedCitations('test', verifiedSources)).status).toBe(
      'upstream_failure',
    );

    const malformed = createQafProviderBoundary({
      apiKey: 'test-only-key',
      fetchImpl: async () => new Response('{"unexpected":true}', { status: 200 }),
    });
    expect((await malformed.searchVerifiedCitations('test', verifiedSources)).status).toBe(
      'upstream_failure',
    );

    const hung = createQafProviderBoundary({
      apiKey: 'test-only-key',
      timeoutMs: 25,
      fetchImpl: () => new Promise<Response>(() => {}),
    });
    const started = Date.now();
    const hungRes = await hung.searchVerifiedCitations('test', verifiedSources);
    expect(hungRes.status).toBe('upstream_failure');
    expect(Date.now() - started).toBeLessThan(1000);
  });

  it('constructs citations strictly from verified Sabilo SourceRecords and abstains on unverified hits', async () => {
    const adapter = createQafProviderBoundary({
      apiKey: 'test-only-key',
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            results: [
              { sourceId: 'src-unverified', title: 'Invented', locator: '99:99' },
              { sourceId: 'src-verified-1', title: 'Tampered upstream title', locator: '0:0' },
            ],
          }),
          { status: 200 },
        ),
    });

    const res = await adapter.searchVerifiedCitations('test query', verifiedSources);
    expect(res.status).toBe('grounded');
    if (res.status === 'grounded') {
      expect(res.citations).toEqual([
        {
          sourceId: 'src-verified-1',
          locator: 'Sec 2.1',
          title: 'Verified Reference',
          url: 'https://example.org/ref',
        },
      ]);
    }
  });
});
