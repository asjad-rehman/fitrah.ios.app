import { parseReadingLinks } from '../../content/contracts';

export const OFFLINE = 'Search needs an internet connection. Your lessons still work offline.';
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
  let res: Response;
  try {
    res = await fetch(url + '/api/ask/sources', {
      method: 'POST',
      redirect: 'error',
      headers: {
        Authorization: 'Bearer ' + code.trim(),
        'Content-Type': 'application/json',
        'User-Agent': 'Sabilo-Mobile/1.0',
      },
      body: JSON.stringify({ question, consent: true }),
      signal,
    });
  } catch (e) {
    // A timeout is reported by the screen. Anything else is the network, and its
    // raw message names hosts and Java classes, so it is never shown.
    if (e instanceof Error && e.name === 'AbortError') throw e;
    throw new Error(OFFLINE);
  }
  if (!res.ok)
    throw new Error(
      res.status === 401
        ? 'Check the private beta access code.'
        : res.status === 429
          ? 'Search is busy. Wait a minute, then try again.'
          : 'Source search is unavailable. Your lessons still work offline.',
    );
  const links = parseReadingLinks(await res.json().catch(() => null));
  if (!links) throw new Error('The source list could not be verified.');
  return links;
}
