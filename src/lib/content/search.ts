// Search over library content, shared by the Studio content library and the member library (G35, G39).
import type { Resource } from '@/lib/data/types';
import { docText } from '@/lib/doc/doc';

export const wordsOfResource = (r: Resource): string => [r.title, r.altText, r.url, r.text && docText(r.text), ...r.tags].join(' ');

/** True for text that has every word of the query. Blank query: always. */
export function wordMatcher(query: string): (text: string) => boolean {
  const wanted = query.toLowerCase().split(/\s+/).filter(Boolean);
  return (text) => {
    const lower = text.toLowerCase();
    return wanted.every((w) => lower.includes(w));
  };
}

export const tagsOf = (resources: readonly Resource[]): string[] =>
  [...new Set(resources.flatMap((r) => r.tags))].toSorted((a, b) => a.localeCompare(b));

export type ContentFilter<K extends string> = { kind: K | null; query: string; tag: string | null };

const one = (value: string | string[] | undefined): string => (typeof value === 'string' ? value.trim() : '');

/** Address (?type=&q=&tag=, see LibrarySearch) to filter. An unknown type is ignored. */
export function contentFilterOf<K extends string>(
  query: Record<string, string | string[] | undefined>,
  kinds: readonly K[],
): ContentFilter<K> {
  const type = one(query.type);
  return { kind: kinds.find((k) => k === type) ?? null, query: one(query.q), tag: one(query.tag) || null };
}
