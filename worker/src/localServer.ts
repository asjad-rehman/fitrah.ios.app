import http from 'node:http';
import {
  CONTRACT_VERSION,
  MAX_PROGRESS_SYNC_BODY_BYTES,
  SAMPLE_DRAFT_CATALOG,
  createSealedSyntheticRevisionTestCatalog,
  createSealedSyntheticTestCatalog,
  type ContentCatalog,
} from '../../packages/contracts/src';
import { DEFAULT_MAX_ASK_BODY_BYTES, createWorkerApp, type WorkerAppOptions } from './app';
import {
  createInMemoryProgressSyncRepository,
  createSyntheticPrincipalResolver,
} from './progressSync';

export interface LocalNodeServerOptions extends WorkerAppOptions {
  host?: string;
  port?: number;
}

/**
 * Creates a Node HTTP server that streams untrusted request bodies directly into the
 * Fetch handler with an immediate byte-cap guard before buffering.
 */
export function createLocalNodeServer(options: LocalNodeServerOptions = {}) {
  const host = options.host ?? '127.0.0.1';
  const defaultAskMaxBytes = options.maxAskBodyBytes ?? DEFAULT_MAX_ASK_BODY_BYTES;
  const progressSyncMaxBytes = options.maxProgressSyncBodyBytes ?? MAX_PROGRESS_SYNC_BODY_BYTES;
  const app = createWorkerApp({
    enableLocalTestScenarios: true,
    trustProxyHeaders: 'none',
    allowedCorsOrigins: ['*'],
    ...options,
  });

  return http.createServer(async (req, res) => {
    let closeSocketAfterResponse = false;

    try {
      const rawUrl = req.url ?? '/';
      const maxBodyBytes = rawUrl.startsWith('/api/progress/sync')
        ? progressSyncMaxBytes
        : defaultAskMaxBytes;
      const address = req.socket.address();
      const socketPort =
        address &&
        typeof address === 'object' &&
        'port' in address &&
        typeof address.port === 'number'
          ? address.port
          : 8787;
      const port = options.port ?? socketPort;
      const requestUrl = `http://${host}:${port}${req.url ?? '/'}`;

      const contentLengthHeader = req.headers['content-length'];
      if (contentLengthHeader) {
        const declared = Number(contentLengthHeader);
        if (Number.isFinite(declared) && declared > maxBodyBytes) {
          req.pause();
          res.statusCode = 413;
          res.setHeader('Connection', 'close');
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.setHeader('X-Content-Type-Options', 'nosniff');
          res.setHeader('X-Sabilo-Contract-Version', CONTRACT_VERSION);
          res.end(
            JSON.stringify({
              error: {
                code: 'payload_too_large',
                message: `Request body exceeds ${maxBodyBytes} bytes.`,
              },
            }),
            () => {
              req.destroy();
            },
          );
          return;
        }
      }

      const headers = new Headers();
      for (const [key, value] of Object.entries(req.headers)) {
        if (typeof value === 'string') {
          headers.set(key, value);
        } else if (Array.isArray(value)) {
          headers.set(key, value.join(', '));
        }
      }

      const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
      let fetchBody: ReadableStream<Uint8Array> | undefined;

      if (hasBody) {
        let bytesRead = 0;
        const iterator = req[Symbol.asyncIterator]();

        fetchBody = new ReadableStream<Uint8Array>({
          async pull(controller) {
            try {
              const { value, done } = await iterator.next();
              if (done) {
                controller.close();
                return;
              }
              const chunk = Buffer.isBuffer(value) ? value : Buffer.from(value);
              bytesRead += chunk.byteLength;
              if (bytesRead > maxBodyBytes) {
                // Stop reading further data from the socket; send 413 before tearing down TCP.
                req.pause();
                closeSocketAfterResponse = true;
              }
              controller.enqueue(new Uint8Array(chunk));
            } catch (err) {
              controller.error(err);
            }
          },
          cancel() {
            req.pause();
            closeSocketAfterResponse = true;
          },
        });
      }

      const fetchRequest = new Request(requestUrl, {
        method: req.method ?? 'GET',
        headers,
        body: fetchBody,
        ...(hasBody ? { duplex: 'half' as const } : {}),
      });

      const response = await app.fetch(fetchRequest);
      res.statusCode = response.status;
      if (closeSocketAfterResponse) {
        res.setHeader('Connection', 'close');
      }
      response.headers.forEach((value, key) => {
        res.setHeader(key, value);
      });
      const text = await response.text();
      if (!res.writableEnded && !res.destroyed) {
        res.end(text, () => {
          if (closeSocketAfterResponse) {
            req.destroy();
          }
        });
      }
    } catch {
      if (!res.headersSent && !res.writableEnded && !res.destroyed) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(
          JSON.stringify({
            error: { code: 'upstream_failure', message: 'Internal local server error.' },
          }),
        );
      } else if (!res.writableEnded && !res.destroyed) {
        res.end();
      }
    }
  });
}

export type LocalDevScenario =
  'active_empty' | 'synthetic_published' | 'withdrawn_revision' | 'progress_sync_local';

/**
 * Resolves a reproducible credential-free fixture configuration for local mobile/emulator testing.
 * Test-only fixtures MUST NEVER be used as real Sabilo religious guidance.
 */
export async function buildLocalScenarioOptions(
  scenario: LocalDevScenario = 'active_empty',
): Promise<WorkerAppOptions> {
  if (scenario === 'synthetic_published') {
    const catalog: ContentCatalog = await createSealedSyntheticTestCatalog();
    return { catalog, requireIntegritySeal: true };
  }
  if (scenario === 'withdrawn_revision') {
    const catalog: ContentCatalog = await createSealedSyntheticRevisionTestCatalog();
    return { catalog, requireIntegritySeal: true };
  }
  if (scenario === 'progress_sync_local') {
    const catalog: ContentCatalog = await createSealedSyntheticRevisionTestCatalog();
    return {
      catalog,
      draftReconciliationCatalog: SAMPLE_DRAFT_CATALOG,
      requireIntegritySeal: true,
      progressSyncRepository: createInMemoryProgressSyncRepository(),
      principalResolver: createSyntheticPrincipalResolver({
        'sabilo-dev-token': '11111111-1111-4111-8111-111111111111',
      }),
    };
  }
  return { catalog: SAMPLE_DRAFT_CATALOG };
}

function parseLocalServerArgs(argv: string[]): {
  host?: string;
  port?: number;
  scenario: LocalDevScenario;
} {
  let host: string | undefined;
  let port: number | undefined;
  let scenario: LocalDevScenario =
    (process.env.SABILO_LOCAL_SCENARIO as LocalDevScenario | undefined) ?? 'active_empty';

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]!;
    if (arg.startsWith('--scenario=')) {
      scenario = arg.slice('--scenario='.length) as LocalDevScenario;
    } else if (arg === '--scenario' && argv[i + 1]) {
      scenario = argv[i + 1] as LocalDevScenario;
      i += 1;
    } else if (arg.startsWith('--host=')) {
      host = arg.slice('--host='.length);
    } else if (arg === '--host' && argv[i + 1]) {
      host = argv[i + 1];
      i += 1;
    } else if (arg.startsWith('--port=')) {
      port = Number(arg.slice('--port='.length));
    } else if (arg === '--port' && argv[i + 1]) {
      port = Number(argv[i + 1]);
      i += 1;
    }
  }
  return { host, port, scenario };
}

const isMainEntry =
  typeof process !== 'undefined' &&
  !process.env.VITEST &&
  Array.isArray(process.argv) &&
  process.argv.some((arg) => arg.endsWith('localServer.ts'));

if (isMainEntry) {
  void (async () => {
    const scriptIdx = process.argv.findIndex((arg) => arg.endsWith('localServer.ts'));
    const parsed = parseLocalServerArgs(process.argv.slice(scriptIdx + 1));
    const port = parsed.port ?? Number(process.env.SABILO_LOCAL_PORT ?? process.env.PORT ?? 8787);
    const host = parsed.host ?? process.env.SABILO_LOCAL_HOST ?? process.env.HOST ?? '127.0.0.1';
    const scenarioOptions = await buildLocalScenarioOptions(parsed.scenario);
    const server = createLocalNodeServer({ host, port, ...scenarioOptions });
    server.listen(port, host, () => {
      console.log(
        `Sabilo local credential-free backend (${parsed.scenario}) running at http://${host}:${port}`,
      );
    });
  })();
}
