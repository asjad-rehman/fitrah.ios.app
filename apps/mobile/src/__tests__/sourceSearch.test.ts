import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { OFFLINE, searchSources } from '../features/assistant/source-search.ts';

const ORIGIN = 'https://sabilo-ask-beta.example.workers.dev';
const real = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = real;
});
const answer = (fn: () => Promise<Response>) => {
  globalThis.fetch = (() => fn()) as typeof fetch;
};
const search = () =>
  searchSources(ORIGIN, 'tester-code', 'What is wudu?', new AbortController().signal);

describe('private source search', () => {
  it('says plainly when there is no connection, without the raw error', async () => {
    answer(() =>
      Promise.reject(new TypeError('java.net.UnknownHostException: Unable to resolve host')),
    );
    await assert.rejects(search, (e: Error) => e.message === OFFLINE);
  });

  it('lets a timeout through for the screen to report', async () => {
    answer(() => Promise.reject(Object.assign(new Error('aborted'), { name: 'AbortError' })));
    await assert.rejects(search, (e: Error) => e.name === 'AbortError');
  });

  it('turns server answers into plain messages', async () => {
    for (const [status, words] of [
      [401, /access code/],
      [429, /Wait a minute/],
      [502, /unavailable/],
    ] as const) {
      answer(() => Promise.resolve(new Response('{}', { status })));
      await assert.rejects(search, (e: Error) => words.test(e.message));
    }
  });

  it('rejects a reply that is not a list of sources', async () => {
    answer(() => Promise.resolve(new Response('not json', { status: 200 })));
    await assert.rejects(search, /could not be verified/);
  });

  it('refuses any address but the beta Worker', async () => {
    await assert.rejects(
      searchSources('https://example.com', 'c', 'q', new AbortController().signal),
      /Worker address/,
    );
  });
});
