// Beta source discovery is a separate contract from a reviewed Ask answer.
export interface ReadingLink {
  title: string;
  url: string;
}
export function parseReadingLinks(raw: unknown): ReadingLink[] | null {
  if (
    !raw ||
    typeof raw !== 'object' ||
    !('links' in raw) ||
    !Array.isArray(raw.links) ||
    raw.links.length > 3
  )
    return null;
  const links: ReadingLink[] = [];
  for (const hit of raw.links) {
    if (
      !hit ||
      typeof hit.title !== 'string' ||
      !hit.title.trim() ||
      hit.title.length > 500 ||
      typeof hit.url !== 'string' ||
      !/^https:\/\/qaf\.ai\/(?:ar\/|en\/)?passages\/[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(
        hit.url,
      )
    )
      return null;
    links.push({ title: hit.title, url: hit.url });
  }
  return links;
}
