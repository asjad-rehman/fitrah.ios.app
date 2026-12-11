import { parseReadingLinks, validateAskRequest } from '../../packages/contracts/src';
import { FixedWindowRateLimiter } from './rateLimit';

type Secrets = { QAF_API_KEY?: string; BETA_ACCESS_CODE?: string };
const reply = (status: number, body: unknown) =>
  Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  });
async function readJson(body: ReadableStream<Uint8Array> | null, max: number) {
  if (!body) throw new Error('missing');
  const reader = body.getReader(),
    decoder = new TextDecoder();
  let n = 0,
    text = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      n += value.byteLength;
      if (n > max) {
        await reader.cancel();
        throw new RangeError('limit');
      }
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } finally {
    reader.releaseLock();
  }
}
export function createQafLookup(fetchProvider: typeof fetch = fetch) {
  const limiter = new FixedWindowRateLimiter({ maxRequests: 6, windowMs: 60000 });
  return async (req: Request, env: Secrets) => {
    if (req.method !== 'POST') return reply(405, { error: 'method' });
    if (!env.QAF_API_KEY || !env.BETA_ACCESS_CODE || env.BETA_ACCESS_CODE.length < 20)
      return reply(503, { error: 'unavailable' });
    if (req.headers.get('authorization') !== 'Bearer ' + env.BETA_ACCESS_CODE)
      return reply(401, { error: 'access' });
    if (!limiter.check('private-beta', Date.now()).allowed) return reply(429, { error: 'limit' });
    if (req.headers.get('content-type')?.split(';')[0]?.trim() !== 'application/json')
      return reply(415, { error: 'format' });
    let body;
    try {
      body = await readJson(req.body, 8192);
    } catch (e) {
      return reply(e instanceof RangeError ? 413 : 400, { error: 'input' });
    }
    if (
      !body ||
      body.consent !== true ||
      Object.keys(body).some((k) => !['question', 'consent'].includes(k))
    )
      return reply(400, { error: 'consent_or_input' });
    const validated = validateAskRequest({ question: body.question }, new Set());
    if (!validated.ok) return reply(400, { error: 'input' });
    const controller = new AbortController(),
      timer = setTimeout(() => controller.abort(), 12000);
    try {
      const upstream = await fetchProvider('https://api.qaf.ai/v1/search', {
        method: 'POST',
        redirect: 'error',
        signal: controller.signal,
        headers: { Authorization: 'Bearer ' + env.QAF_API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: validated.data.question, locale: 'en', limit: 3 }),
      });
      if (!upstream.ok) {
        await upstream.body?.cancel();
        return reply(upstream.status === 429 ? 429 : 502, {
          error: upstream.status === 429 ? 'limit' : 'provider',
        });
      }
      const data = await readJson(upstream.body, 512 * 1024);
      const links = parseReadingLinks({ links: data?.results });
      return links ? reply(200, { links }) : reply(502, { error: 'provider' });
    } catch {
      return reply(502, { error: 'provider' });
    } finally {
      clearTimeout(timer);
    }
  };
}
