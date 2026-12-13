export type Source = {
  title: string;
  url: string;
  snippet: string;
  origin: 'Wikipedia' | 'Semantic Scholar';
  meta?: string;
};

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

async function searchWikipedia(query: string): Promise<Source[]> {
  const url =
    'https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=4&srsearch=' +
    encodeURIComponent(query);
  const res = await fetch(url);
  if (!res.ok) throw new Error('wikipedia failed');
  const data = await res.json();
  const results = data?.query?.search;
  if (!Array.isArray(results)) return [];
  return results.map((r: { title: string; snippet: string }) => ({
    title: r.title,
    url: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(r.title.replace(/ /g, '_')),
    snippet: stripHtml(r.snippet),
    origin: 'Wikipedia' as const,
    meta: 'Encyclopedia overview',
  }));
}

async function searchSemanticScholar(query: string): Promise<Source[]> {
  const url =
    'https://api.semanticscholar.org/graph/v1/paper/search?fields=title,url,abstract,year,venue,citationCount&limit=5&query=' +
    encodeURIComponent(query);
  const res = await fetch(url);
  if (!res.ok) throw new Error('semantic scholar failed');
  const data = await res.json();
  const results = data?.data;
  if (!Array.isArray(results)) return [];
  return results
    .filter((p: { url?: string }) => !!p.url)
    .map((p: { title: string; url: string; abstract?: string; year?: number; venue?: string; citationCount?: number }) => ({
      title: p.title,
      url: p.url,
      snippet: p.abstract ? p.abstract.slice(0, 220) + (p.abstract.length > 220 ? '…' : '') : 'Peer-reviewed paper.',
      origin: 'Semantic Scholar' as const,
      meta: [p.venue, p.year, p.citationCount != null ? p.citationCount + ' citations' : null]
        .filter(Boolean)
        .join(' · '),
    }));
}

export async function findSources(query: string): Promise<{ sources: Source[]; error?: string }> {
  const results = await Promise.allSettled([searchWikipedia(query), searchSemanticScholar(query)]);
  const sources: Source[] = [];
  for (const r of results) if (r.status === 'fulfilled') sources.push(...r.value);
  if (!sources.length) return { sources, error: 'Could not reach the search indexes. Check your connection and try again.' };
  return { sources };
}
