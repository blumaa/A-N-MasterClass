// Custom host -> space with a small in-process TTL cache, so the proxy does not hit
// space_domains on every request. Misses are cached too (unknown hosts are the common bot case);
// failures are not, so a DB blip does not pin a 404.
import type { HostSpace } from './hostSpace';

export type FindHost = (host: string) => Promise<HostSpace | null>;

export type HostLookupOptions = {
  ttlMs: number;
  now?: () => number;
  /** Oldest entry is evicted past this size. */
  maxEntries?: number;
};

export function createHostLookup(find: FindHost, { ttlMs, now = Date.now, maxEntries = 1000 }: HostLookupOptions): FindHost {
  const cache = new Map<string, { found: HostSpace | null; expires: number }>();

  return async (host) => {
    const hit = cache.get(host);
    if (hit && hit.expires > now()) return hit.found;
    cache.delete(host);

    const found = await find(host);
    if (cache.size >= maxEntries) {
      const oldest = cache.keys().next();
      if (!oldest.done) cache.delete(oldest.value);
    }
    cache.set(host, { found, expires: now() + ttlMs });
    return found;
  };
}
