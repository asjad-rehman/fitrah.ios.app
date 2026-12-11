import http from 'node:http';
import { describe, expect, it } from 'vitest';
import {
  CONTRACT_VERSION,
  SAMPLE_DRAFT_CATALOG,
  createSyntheticTestCatalog,
  type AskSuccessResponse,
} from '../../packages/contracts/src';
import { FixedWindowRateLimiter, createWorkerApp } from '../../worker/src';

describe('Worker API & publication gate', () => {
  it('serves an empty authoritative catalog by default and reports health without credentials', async () => {
    const app = createWorkerApp({ catalog: SAMPLE_DRAFT_CATALOG });

    const healthRes = await app.fetch(new Request('http://localhost/api/health'));
    expect(healthRes.status).toBe(200);
    expect(healthRes.headers.get('X-Sabilo-Contract-Version')).toBe(CONTRACT_VERSION);
    const healthJson = (await healthRes.json()) as Record<string, unknown>;
    expect(healthJson).toMatchObject({
      status: 'ok',
      contractVersion: CONTRACT_VERSION,
      publicationGateStatus: 'active_empty',
      publishedLessonCount: 0,
      publishedGuideCount: 0,
      askConfigured: false,
    });

    const catRes = await app.fetch(new Request('http://localhost/api/catalog'));
    expect(catRes.status).toBe(200);
    expect(catRes.headers.get('Cache-Control')).toBe('public, max-age=60');
    const catJson = (await catRes.json()) as Record<string, unknown>;
    expect(catJson.publicationGateStatus).toBe('active_empty');
    expect(catJson.lessons).toEqual([]);
    expect(catJson.guides).toEqual([]);
    expect(catJson.exercises).toEqual([]);
    expect(catJson.sources).toEqual([]);
    expect((catJson.stages as unknown[]).length).toBe(6);
  });

  it('rejects unsupported methods, media types, oversized bodies, malformed JSON, and invalid lessonId', async () => {
    const app = createWorkerApp({ catalog: SAMPLE_DRAFT_CATALOG, maxAskBodyBytes: 256 });

    const wrongCatalogMethod = await app.fetch(
      new Request('http://localhost/api/catalog', { method: 'POST' }),
    );
    expect(wrongCatalogMethod.status).toBe(405);

    const wrongAskMethod = await app.fetch(
      new Request('http://localhost/api/ask', { method: 'GET' }),
    );
    expect(wrongAskMethod.status).toBe(405);

    const badMediaType = await app.fetch(
      new Request('http://localhost/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: '{"question":"hello"}',
      }),
    );
    expect(badMediaType.status).toBe(415);

    const oversized = await app.fetch(
      new Request('http://localhost/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: 'x'.repeat(300) }),
      }),
    );
    expect(oversized.status).toBe(413);

    const malformedJson = await app.fetch(
      new Request('http://localhost/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{not-json',
      }),
    );
    expect(malformedJson.status).toBe(400);

    const unknownKey = await app.fetch(
      new Request('http://localhost/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: 'hello', extra: true }),
      }),
    );
    expect(unknownKey.status).toBe(400);

    const draftLessonRef = await app.fetch(
      new Request('http://localhost/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: 'Tell me about this lesson',
          lessonId: 'lesson-believe-who-is-allah',
        }),
      }),
    );
    expect(draftLessonRef.status).toBe(400);
    const errJson = (await draftLessonRef.json()) as { error: { code: string; message: string } };
    expect(errJson.error.code).toBe('invalid_request');
    expect(errJson.error.message).toMatch(/published lesson/i);
  });

  it('returns 503 unavailable when Ask retriever is unconfigured and enforces rate limits', async () => {
    let tick = 1_000_000;
    const app = createWorkerApp({
      catalog: SAMPLE_DRAFT_CATALOG,
      rateLimiter: new FixedWindowRateLimiter({ maxRequests: 2, windowMs: 60_000 }),
      now: () => new Date(tick),
    });

    const req = () =>
      new Request('http://localhost/api/ask', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '203.0.113.10',
        },
        body: JSON.stringify({ question: 'What does Sabilo cover?' }),
      });

    const r1 = await app.fetch(req());
    expect(r1.status).toBe(503);
    expect(r1.headers.get('Cache-Control')).toBe('no-store');
    const j1 = (await r1.json()) as { error: { code: string } };
    expect(j1.error.code).toBe('unavailable');

    const r2 = await app.fetch(req());
    expect(r2.status).toBe(503);

    const r3 = await app.fetch(req());
    expect(r3.status).toBe(429);
    expect(r3.headers.get('Retry-After')).toBeTruthy();

    tick += 61_000;
    const r4 = await app.fetch(req());
    expect(r4.status).toBe(503);
  });

  it('verifies citations, abstains on unverified citations/empty retrieval, and isolates upstream errors', async () => {
    const testCatalog = createSyntheticTestCatalog();

    // 1. Unverified citation -> abstain cleanly
    const appWithBadCitations = createWorkerApp({
      catalog: testCatalog,
      askRetriever: {
        async retrieve(): Promise<AskSuccessResponse> {
          return {
            answer: 'Claim with unverified citation',
            citations: [{ sourceId: 'src-fabricated', locator: '99:99', title: 'Invented Source' }],
            uncertainty: null,
          };
        },
      },
    });
    const abstainRes = await appWithBadCitations.fetch(
      new Request('http://localhost/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: 'Question?', lessonId: 'lesson-believe-who-is-allah' }),
      }),
    );
    expect(abstainRes.status).toBe(200);
    const abstainJson = (await abstainRes.json()) as AskSuccessResponse;
    expect(abstainJson.citations).toEqual([]);
    expect(abstainJson.uncertainty).toBeTruthy();

    // 2. Valid verified citation -> 200 success
    const appWithVerified = createWorkerApp({
      catalog: testCatalog,
      askRetriever: {
        async retrieve(): Promise<AskSuccessResponse> {
          return {
            answer: 'Verified summary grounded in the test catalog source.',
            citations: [
              {
                sourceId: 'src-test-verified-01',
                locator: 'Test Section 1.1',
                title: 'Test Fixture Scholarly Work (Not Real Guidance)',
              },
            ],
            uncertainty: null,
          };
        },
      },
    });
    const okRes = await appWithVerified.fetch(
      new Request('http://localhost/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: 'Question?', lessonId: 'lesson-believe-who-is-allah' }),
      }),
    );
    expect(okRes.status).toBe(200);
    const okJson = (await okRes.json()) as AskSuccessResponse;
    expect(okJson.citations).toHaveLength(1);
    expect(okJson.citations[0]?.sourceId).toBe('src-test-verified-01');

    // 3. Upstream timeout/error -> 502 without leaking internal error details
    const appWithFailure = createWorkerApp({
      catalog: testCatalog,
      askTimeoutMs: 25,
      askRetriever: {
        async retrieve(_req, signal): Promise<AskSuccessResponse> {
          return new Promise((_resolve, reject) => {
            signal.addEventListener('abort', () =>
              reject(new Error('SECRET_TOKEN_12345 upstream timeout')),
            );
          });
        },
      },
    });
    const failRes = await appWithFailure.fetch(
      new Request('http://localhost/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: 'Slow question?' }),
      }),
    );
    expect(failRes.status).toBe(502);
    const failText = await failRes.text();
    expect(failText).not.toContain('SECRET_TOKEN_12345');
    expect(failText).not.toContain('Slow question?');
  });

  it('serves GET /api/catalog and POST /api/ask over real Node HTTP without credentials', async () => {
    const app = createWorkerApp({ catalog: SAMPLE_DRAFT_CATALOG });
    const server = http.createServer(async (req, res) => {
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      const chunks: Buffer[] = [];
      for await (const chunk of req) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      const response = await app.fetch(
        new Request(`http://127.0.0.1:${port}${req.url ?? '/'}`, {
          method: req.method,
          headers: req.headers as Record<string, string>,
          body: req.method === 'GET' ? undefined : Buffer.concat(chunks),
        }),
      );
      res.statusCode = response.status;
      response.headers.forEach((value, key) => res.setHeader(key, value));
      res.end(await response.text());
    });

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      const catalogRes = await fetch(`http://127.0.0.1:${port}/api/catalog`);
      expect(catalogRes.status).toBe(200);
      const catalogJson = (await catalogRes.json()) as {
        contractVersion: string;
        publicationGateStatus: string;
        lessons: unknown[];
        guides: unknown[];
      };
      expect(catalogJson.contractVersion).toBe(CONTRACT_VERSION);
      expect(catalogJson.publicationGateStatus).toBe('active_empty');
      expect(catalogJson.lessons).toEqual([]);
      expect(catalogJson.guides).toEqual([]);

      const askRes = await fetch(`http://127.0.0.1:${port}/api/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: 'What is Sabilo?' }),
      });
      expect(askRes.status).toBe(503);
      const askErr = (await askRes.json()) as { error: { code: string } };
      expect(askErr.error.code).toBe('unavailable');
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
