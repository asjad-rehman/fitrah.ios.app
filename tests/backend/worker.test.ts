import http from 'node:http';
import { describe, expect, it } from 'vitest';
import {
  CONTRACT_VERSION,
  SAMPLE_DRAFT_CATALOG,
  createSealedSyntheticTestCatalog,
  type AskSuccessResponse,
} from '../../packages/contracts/src';
import { FixedWindowRateLimiter, createWorkerApp } from '../../worker/src';
import { createLocalNodeServer } from '../../worker/src/localServer';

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
    expect(catRes.headers.get('Cache-Control')).toBe('public, max-age=60, must-revalidate');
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

  it('cancels oversized chunked request streams without Content-Length before buffering', async () => {
    const app = createWorkerApp({ catalog: SAMPLE_DRAFT_CATALOG, maxAskBodyBytes: 128 });
    let chunksPulled = 0;
    let canceledReason: unknown = null;

    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        chunksPulled += 1;
        controller.enqueue(new TextEncoder().encode('x'.repeat(64)));
      },
      cancel(reason) {
        canceledReason = reason ?? 'canceled';
      },
    });

    const response = await app.fetch(
      new Request('http://localhost/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: stream,
        duplex: 'half',
      } as RequestInit),
    );

    expect(response.status).toBe(413);
    expect(canceledReason).toBeTruthy();
    expect(chunksPulled).toBeLessThanOrEqual(4);
  });

  it('rejects chunked oversized HTTP body without Content-Length on createLocalNodeServer', async () => {
    const server = createLocalNodeServer({
      catalog: SAMPLE_DRAFT_CATALOG,
      maxAskBodyBytes: 128,
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      const result = await new Promise<{ status: number; body: string }>((resolve, reject) => {
        const req = http.request(
          {
            hostname: '127.0.0.1',
            port,
            path: '/api/ask',
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Transfer-Encoding': 'chunked',
            },
          },
          (res) => {
            const out: Buffer[] = [];
            res.on('data', (chunk) => out.push(Buffer.from(chunk)));
            res.on('end', () =>
              resolve({
                status: res.statusCode ?? 0,
                body: Buffer.concat(out).toString('utf8'),
              }),
            );
          },
        );
        req.on('error', () => {
          // Socket may reset after 413 response if client keeps writing; ignore post-response reset.
        });
        req.write('{"question":"');
        req.write('a'.repeat(200));
        req.write('"}');
        req.end();
        setTimeout(() => reject(new Error('Chunked 413 test timed out')), 3000);
      });

      expect(result.status).toBe(413);
      const parsed = JSON.parse(result.body) as { error: { code: string } };
      expect(parsed.error.code).toBe('payload_too_large');
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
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

  it('verifies citation fields, abstains on mismatches, and times out a never-settling retriever', async () => {
    const testCatalog = await createSealedSyntheticTestCatalog();

    // 1. Unknown sourceId -> abstain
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

    // 2. Real sourceId but mismatched locator/title -> abstain
    const appWithMismatchedDetails = createWorkerApp({
      catalog: testCatalog,
      askRetriever: {
        async retrieve(): Promise<AskSuccessResponse> {
          return {
            answer: 'Claim with altered locator',
            citations: [
              {
                sourceId: 'src-test-verified-01',
                locator: 'Altered Section 99.9',
                title: 'Test Fixture Scholarly Work (Not Real Guidance)',
              },
            ],
            uncertainty: null,
          };
        },
      },
    });
    const mismatchRes = await appWithMismatchedDetails.fetch(
      new Request('http://localhost/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: 'Question?', lessonId: 'lesson-believe-who-is-allah' }),
      }),
    );
    expect(mismatchRes.status).toBe(200);
    const mismatchJson = (await mismatchRes.json()) as AskSuccessResponse;
    expect(mismatchJson.citations).toEqual([]);
    expect(mismatchJson.uncertainty).toBeTruthy();

    // 3. Valid verified citation matching source record -> 200 success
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

    // 4. Never-settling retriever that ignores AbortSignal -> hard timeout 502 without hanging
    const appWithHungRetriever = createWorkerApp({
      catalog: testCatalog,
      askTimeoutMs: 30,
      askRetriever: {
        retrieve(): Promise<AskSuccessResponse> {
          return new Promise<AskSuccessResponse>(() => {
            // Intentionally ignore signal and never settle
          });
        },
      },
    });
    const started = Date.now();
    const hungRes = await appWithHungRetriever.fetch(
      new Request('http://localhost/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: 'Never settling question?' }),
      }),
    );
    expect(hungRes.status).toBe(502);
    expect(Date.now() - started).toBeLessThan(1000);
    const hungText = await hungRes.text();
    expect(hungText).not.toContain('Never settling question?');
  });

  it('serves GET /api/catalog and POST /api/ask over real Node HTTP without credentials', async () => {
    const server = createLocalNodeServer({ catalog: SAMPLE_DRAFT_CATALOG });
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

      // Local test scenarios work on createLocalNodeServer while default app ignores them
      const rateLimitRes = await fetch(`http://127.0.0.1:${port}/api/ask`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Sabilo-Test-Scenario': 'rate_limited',
        },
        body: JSON.stringify({ question: 'What is Sabilo?' }),
      });
      expect(rateLimitRes.status).toBe(429);

      const abstainScenarioRes = await fetch(`http://127.0.0.1:${port}/api/ask`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Sabilo-Test-Scenario': 'abstain',
        },
        body: JSON.stringify({ question: 'What is Sabilo?' }),
      });
      expect(abstainScenarioRes.status).toBe(200);
      const abstainJson = (await abstainScenarioRes.json()) as AskSuccessResponse;
      expect(abstainJson.citations).toEqual([]);
      expect(abstainJson.uncertainty).toBeTruthy();

      const corsRes = await fetch(`http://127.0.0.1:${port}/api/catalog`, { method: 'OPTIONS' });
      expect(corsRes.status).toBe(204);
      expect(corsRes.headers.get('Access-Control-Allow-Origin')).toBe('*');
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it('ignores X-Sabilo-Test-Scenario when enableLocalTestScenarios is disabled (production default)', async () => {
    const app = createWorkerApp({ catalog: SAMPLE_DRAFT_CATALOG });
    const res = await app.fetch(
      new Request('http://localhost/api/ask', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Sabilo-Test-Scenario': 'abstain',
        },
        body: JSON.stringify({ question: 'What is Sabilo?' }),
      }),
    );
    expect(res.status).toBe(503);
  });
});
