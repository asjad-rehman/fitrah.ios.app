import { describe, it, expect, vi } from 'vitest';
import { createQafLookup } from '../../worker/src/qafLookup';
const env = { QAF_API_KEY: 'example-provider', BETA_ACCESS_CODE: 'example-private-tester-code' };
const url = 'https://qaf.ai/en/passages/00000000-0000-4000-8000-000000000000';
function request(body: unknown, code = env.BETA_ACCESS_CODE) {
  return new Request('https://beta.test/api/ask/sources', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + code, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}
describe('private Qaf reading links', () => {
  it('requires both secrets, tester access, consent and a valid question before contacting Qaf', async () => {
    const upstream = vi.fn(),
      lookup = createQafLookup(upstream);
    expect((await lookup(request({}), {})).status).toBe(503);
    expect((await lookup(request({}, 'wrong'), env)).status).toBe(401);
    for (const body of [
      { question: 'sample' },
      { consent: true, question: ' ' },
      { consent: true, question: 'sample', other: 1 },
    ])
      expect((await lookup(request(body), env)).status).toBe(400);
    expect((await lookup(request({ question: 'x'.repeat(9000), consent: true }), env)).status).toBe(
      413,
    );
    expect(upstream).not.toHaveBeenCalled();
  });
  it('maps real fields to links without leaking the passage, question or key', async () => {
    const upstream = vi
      .fn()
      .mockResolvedValue(
        Response.json({ results: [{ id: '1', title: 'Book, p. 1', url, text: 'private sample' }] }),
      );
    const resp = await createQafLookup(upstream)(
      request({ question: 'Example topic', consent: true }),
      env,
    );
    expect(resp.status).toBe(200);
    expect(await resp.json()).toEqual({ links: [{ title: 'Book, p. 1', url }] });
    expect(resp.headers.get('cache-control')).toBe('no-store');
    const [endpoint, options] = upstream.mock.calls[0]!;
    expect(endpoint).toBe('https://api.qaf.ai/v1/search');
    expect(JSON.parse(options.body)).toEqual({ query: 'Example topic', locale: 'en', limit: 3 });
  });
  it.each([
    ['wrong link', { results: [{ url: 'https://other.test', title: 'test' }] }, 200, 502],
    ['quota', {}, 429, 429],
    ['bad shape', {}, 200, 502],
    ['missing key', {}, 403, 502],
    ['empty', { results: [] }, 200, 200],
  ] as const)('%s', async (_, json, status, expected) => {
    const resp = await createQafLookup(async () => Response.json(json, { status }))(
      request({ question: 'Example', consent: true }),
      env,
    );
    expect(resp.status).toBe(expected);
  });
});
