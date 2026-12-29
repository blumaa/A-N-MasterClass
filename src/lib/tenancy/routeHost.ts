// Host header + path -> route, looking up custom hosts in space_domains. The only async step
// of tenancy; resolveHost and routeFor stay pure.
import type { FindHost } from './hostLookup';
import { resolveHost } from './resolveHost';
import { routeFor, type Route } from './routeFor';

export async function routeHost(rawHost: string | null, pathname: string, platformHost: string, findHost: FindHost): Promise<Route> {
  const resolution = resolveHost(rawHost, platformHost);
  return routeFor(resolution, pathname, resolution.kind === 'custom' ? await findHost(resolution.host) : null);
}

/** Set by the proxy: slug whose page is served. A client's own value never gets through. */
export const SERVED_SPACE_HEADER = 'x-served-space';

export const servedSlug = (route: { rewrite: string }): string => route.rewrite.split('/')[1]!;

/** Space slug a request belongs to (Server Actions). Null on the platform host: it is no space (G45).
 * `served` only picks between a space and the organization on the same address (G55). */
export async function spaceSlugForHost(
  rawHost: string | null,
  platformHost: string,
  findHost: FindHost,
  served: string | null = null,
): Promise<string | null> {
  const resolution = resolveHost(rawHost, platformHost);
  if (resolution.kind === 'subdomain') return resolution.slug;
  if (resolution.kind !== 'custom') return null;
  const found = await findHost(resolution.host);
  if (!found) return null;
  return found.organizationSlug && served === found.organizationSlug ? found.organizationSlug : found.slug;
}
