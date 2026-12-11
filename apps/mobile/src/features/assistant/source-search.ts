import { parseReadingLinks } from '../../content/contracts';
export function workerOrigin(raw: string) {
  const clean = raw.trim().replace(/\/$/, '');
  return /^https:\/\/sabilo-ask-beta\.[a-z0-9-]+\.workers\.dev$/.test(clean) ? clean : null;
}
export async function searchSources(
  origin: string,
  code: string,
  question: string,
  signal: AbortSignal,
) {
  const url = workerOrigin(origin);
  if (!url) throw new Error('Enter the Sabilo beta Worker address.');
  const res = await fetch(url + '/api/ask/sources', {
    method: 'POST',
    redirect: 'error',
    headers: { Authorization: 'Bearer ' + code.trim(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, consent: true }),
    signal,
  });
  if (!res.ok)
    throw new Error(
      res.status === 401
        ? 'Check the private beta access code.'
        : res.status === 429
          ? 'Search is at its limit. Please try again later.'
          : 'Source search is unavailable. Your lessons still work offline.',
    );
  const links = parseReadingLinks(await res.json());
  if (!links) throw new Error('The source list could not be verified.');
  return links;
}
