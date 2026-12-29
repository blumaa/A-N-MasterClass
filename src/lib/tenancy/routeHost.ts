// Host header + path -> route, looking up custom hosts in space_domains. The only async step
// of tenancy; resolveHost and routeFor stay pure.
import type { FindHost } from './hostLookup';
import { resolveHost } from './resolveHost';
import { routeFor, type Route } from './routeFor';

export async function routeHost(rawHost: string | null, pathname: string, platformHost: string, findHost: FindHost): Promise<Route> {
  const resolution = resolveHost(rawHost, platformHost);
  return routeFor(resolution, pathname, resolution.kind === 'custom' ? await findHost(resolution.host) : null);
}

/** Space slug a request belongs to (Server Actions). Null on the platform host: it is no space (G45). */
export async function spaceSlugForHost(rawHost: string | null, platformHost: string, findHost: FindHost): Promise<string | null> {
  const resolution = resolveHost(rawHost, platformHost);
  if (resolution.kind === 'subdomain') return resolution.slug;
  if (resolution.kind === 'custom') return (await findHost(resolution.host))?.slug ?? null;
  return null;
}
