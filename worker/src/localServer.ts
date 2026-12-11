import http from 'node:http';
import { CONTRACT_VERSION, MAX_PROGRESS_SYNC_BODY_BYTES } from '../../packages/contracts/src';
import { DEFAULT_MAX_ASK_BODY_BYTES, createWorkerApp, type WorkerAppOptions } from './app';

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
    ...options,
  });

  return http.createServer(async (req, res) => {
    let closeSocketAfterResponse = false;

    try {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, Authorization, X-Sabilo-Test-Scenario',
      );

      if (req.method === 'OPTIONS') {
        res.statusCode = 204;
        res.end();
        return;
      }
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
      res.end(text, () => {
        if (closeSocketAfterResponse) {
          req.destroy();
        }
      });
    } catch {
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(
          JSON.stringify({
            error: { code: 'upstream_failure', message: 'Internal local server error.' },
          }),
        );
      } else {
        res.end();
      }
    }
  });
}

const isMainEntry =
  typeof process !== 'undefined' &&
  !process.env.VITEST &&
  Array.isArray(process.argv) &&
  process.argv.some((arg) => arg.endsWith('localServer.ts'));

if (isMainEntry) {
  const port = Number(process.env.PORT ?? 8787);
  const host = process.env.HOST ?? '127.0.0.1';
  const server = createLocalNodeServer({ host, port });
  server.listen(port, host, () => {
    console.log(`Sabilo local credential-free backend running at http://${host}:${port}`);
  });
}
