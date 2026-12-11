import http from 'node:http';
import { describe, expect, it } from 'vitest';
import {
  SAMPLE_EMPTY_PUBLISHED_CATALOG_RESPONSE,
  checkContractCompatibility,
  createSealedSyntheticTestCatalog,
  createSyntheticTestCatalog,
  parseCompatibleCatalogResponse,
  projectPublishedCatalog,
  validatePublishedCatalogResponse,
} from '../../packages/contracts/src';
import { createWorkerApp } from '../../worker/src/app';
import productionWorker from '../../worker/src/index';
import { createLocalNodeServer } from '../../worker/src/localServer';
import { FixedWindowRateLimiter } from '../../worker/src/rateLimit';

function listenLocal(server: http.Server): Promise<{ port: number; close: () => Promise<void> }> {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (!addr || typeof addr === 'string') {
        reject(new Error('Expected TCP port address'));
        return;
      }
      resolve({
        port: addr.port,
        close: () =>
          new Promise<void>((resClose, rejClose) =>
            server.close((err) => (err ? rejClose(err) : resClose())),
          ),
      });
    });
  });
}

describe('Contract Compatibility Matrix (Section 5)', () => {
  it('accepts 1.0.0, 1.1.0, and forward 1.2.0 additive fields, while rejecting unsupported 2.0.0 major', async () => {
    expect(checkContractCompatibility('1.0.0')).toBe('backward_compatible');
    expect(checkContractCompatibility('1.1.0')).toBe('exact');
    expect(checkContractCompatibility('1.2.0')).toBe('forward_minor_compatible');
    expect(checkContractCompatibility('2.0.0')).toBe('unsupported_major');

    // 1.0.0 response shape works cleanly
    const v1Payload = {
      ...SAMPLE_EMPTY_PUBLISHED_CATALOG_RESPONSE,
      contractVersion: '1.0.0',
    };
    delete (v1Payload as { withdrawnNotices?: unknown }).withdrawnNotices;
    expect(validatePublishedCatalogResponse(v1Payload).ok).toBe(true);
    expect(parseCompatibleCatalogResponse(v1Payload).ok).toBe(true);

    // 1.2.0 future minor response with new optional top-level & lesson fields is accepted cleanly without failing
    const futureMinorPayload = {
      ...SAMPLE_EMPTY_PUBLISHED_CATALOG_RESPONSE,
      contractVersion: '1.2.0',
      futureOptionalHint: 'ignored-by-1.1-client',
    };
    const minorCheck = parseCompatibleCatalogResponse(futureMinorPayload);
    expect(minorCheck.ok).toBe(true);
    expect(minorCheck.compatibility).toBe('forward_minor_compatible');

    // 2.0.0 unsupported major fails with explicit unsupported_major signal so client does not misrender guidance
    const unsupportedMajor = {
      ...SAMPLE_EMPTY_PUBLISHED_CATALOG_RESPONSE,
      contractVersion: '2.0.0',
    };
    const majorCheck = parseCompatibleCatalogResponse(unsupportedMajor);
    expect(majorCheck.ok).toBe(false);
    expect(majorCheck.compatibility).toBe('unsupported_major');
    expect(validatePublishedCatalogResponse(unsupportedMajor).ok).toBe(false);
  });
});

describe('Worker Security, Cache Invalidation & Real TCP HTTP Edge Cases (Section 8)', () => {
  it('proves production entrypoint ignores X-Sabilo-Test-Scenario headers unconditionally', async () => {
    for (const scenario of ['rate_limited', 'upstream_failure', 'abstain']) {
      const res = await productionWorker.fetch(
        new Request('https://sabilo.example/api/ask', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Sabilo-Test-Scenario': scenario,
          },
          body: JSON.stringify({ question: 'Does production trust test headers?' }),
        }),
      );
      expect(res.status).toBe(503);
      const body = (await res.json()) as { error: { code: string } };
      expect(body.error.code).toBe('unavailable');
    }
  });

  it('prevents rate-limit evasion via spoofed X-Forwarded-For headers when trustProxyHeaders != forwarded', async () => {
    const appNoTrust = createWorkerApp({
      trustProxyHeaders: 'none',
      rateLimiter: new FixedWindowRateLimiter({ maxRequests: 1, windowMs: 60_000 }),
    });

    const first = await appNoTrust.fetch(
      new Request('https://sabilo.example/api/ask', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Forwarded-For': '198.51.100.1',
        },
        body: JSON.stringify({ question: 'First request' }),
      }),
    );
    expect(first.status).toBe(503);

    // Attacker rotates X-Forwarded-For -> still rate-limited!
    const spoofed = await appNoTrust.fetch(
      new Request('https://sabilo.example/api/ask', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Forwarded-For': '203.0.113.99',
          'CF-Connecting-IP': '203.0.113.100',
        },
        body: JSON.stringify({ question: 'Spoofed IP attempt' }),
      }),
    );
    expect(spoofed.status).toBe(429);
  });

  it('excludes unsealed published content by default', async () => {
    const app = createWorkerApp({ catalog: createSyntheticTestCatalog() });
    const res = await app.fetch(new Request('https://sabilo.example/api/catalog'));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ lessons: [], guides: [], exercises: [], sources: [] });
  });

  it('enforces ETag / If-None-Match 304 and invalidates ETag + tightens max-age on withdrawal', async () => {
    const sealed = await createSealedSyntheticTestCatalog();
    const activeApp = createWorkerApp({ catalog: sealed, catalogMaxAgeSeconds: 60 });

    const res1 = await activeApp.fetch(new Request('https://sabilo.example/api/catalog'));
    expect(res1.status).toBe(200);
    const etag1 = res1.headers.get('etag');
    expect(etag1).toMatch(/^"sabilo-[a-f0-9]+"$/);
    expect(res1.headers.get('cache-control')).toBe('public, max-age=60, must-revalidate');

    const notModified = await activeApp.fetch(
      new Request('https://sabilo.example/api/catalog', {
        headers: { 'If-None-Match': etag1! },
      }),
    );
    expect(notModified.status).toBe(304);
    expect(notModified.headers.get('etag')).toBe(etag1);

    // Withdraw the published item -> ETag MUST change immediately and max-age tightens
    const withdrawnCatalog = structuredClone(sealed);
    withdrawnCatalog.lessons[0] = {
      ...withdrawnCatalog.lessons[0]!,
      status: 'withdrawn',
      withdrawnAt: '2026-12-10T21:00:00Z',
      withdrawalReason: 'private reason',
      correctionNote: 'private correction',
      review: {
        ...withdrawnCatalog.lessons[0]!.review,
        decision: 'withdrawn',
      },
    };
    const withdrawnApp = createWorkerApp({ catalog: withdrawnCatalog, catalogMaxAgeSeconds: 60 });
    const res2 = await withdrawnApp.fetch(
      new Request('https://sabilo.example/api/catalog', {
        headers: { 'If-None-Match': etag1! },
      }),
    );
    expect(res2.status).toBe(200);
    expect(res2.headers.get('etag')).not.toBe(etag1);
    expect(res2.headers.get('cache-control')).toBe('public, max-age=15, must-revalidate');
    const wire = await res2.text();
    expect(wire).not.toContain('private reason');
    expect(wire).not.toContain('private correction');
    const body2 = projectPublishedCatalog(withdrawnCatalog);
    expect(body2.lessons).toHaveLength(0);
  });

  it('exercises real TCP HTTP behavior: CORS preflight allowlist, chunked 413 abort, malformed paths, and client disconnect', async () => {
    const server = createLocalNodeServer({
      allowedCorsOrigins: ['https://app.sabilo.example'],
      maxAskBodyBytes: 256,
    });
    const { port, close } = await listenLocal(server);

    try {
      // 1. CORS preflight: allowed origin reflected; untrusted origin omitted
      const allowedPreflight = await fetch(`http://127.0.0.1:${port}/api/ask`, {
        method: 'OPTIONS',
        headers: { Origin: 'https://app.sabilo.example' },
      });
      expect(allowedPreflight.status).toBe(204);
      expect(allowedPreflight.headers.get('access-control-allow-origin')).toBe(
        'https://app.sabilo.example',
      );

      const disallowedPreflight = await fetch(`http://127.0.0.1:${port}/api/ask`, {
        method: 'OPTIONS',
        headers: { Origin: 'https://evil.example' },
      });
      expect(disallowedPreflight.status).toBe(204);
      expect(disallowedPreflight.headers.get('access-control-allow-origin')).toBeNull();
      expect(disallowedPreflight.headers.get('vary')).toBe('Origin');

      // 2. Malformed path & unsupported HTTP method
      const badRoute = await fetch(`http://127.0.0.1:${port}/api/unknown/..%2fetc`);
      expect(badRoute.status).toBe(404);
      const wrongMethod = await fetch(`http://127.0.0.1:${port}/api/catalog`, { method: 'PUT' });
      expect(wrongMethod.status).toBe(405);

      // 3. Oversized chunked transfer-encoding (no Content-Length) aborted cleanly over real socket
      const chunkStatus = await new Promise<number>((resolve, reject) => {
        const req = http.request(
          {
            host: '127.0.0.1',
            port,
            path: '/api/ask',
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Transfer-Encoding': 'chunked',
            },
          },
          (res) => {
            res.resume();
            res.on('end', () => resolve(res.statusCode ?? 0));
          },
        );
        req.on('error', reject);
        req.write('{"question":"');
        req.write('x'.repeat(1024));
        req.end('"}');
      });
      expect(chunkStatus).toBe(413);

      // 4. Mid-stream client disconnect does not crash the HTTP server; subsequent requests keep working
      await new Promise<void>((resolve) => {
        const req = http.request({
          host: '127.0.0.1',
          port,
          path: '/api/ask',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Transfer-Encoding': 'chunked',
          },
        });
        req.on('error', () => resolve());
        req.write('{"question":"partial');
        setTimeout(() => {
          req.destroy();
          resolve();
        }, 20);
      });

      const healthyAfterDisconnect = await fetch(`http://127.0.0.1:${port}/api/health`);
      expect(healthyAfterDisconnect.status).toBe(200);
    } finally {
      await close();
    }
  });
});
