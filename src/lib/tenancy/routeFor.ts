// Host resolution + path -> where the proxy sends the request. Pure.
import type { HostSpace } from './hostSpace';
import { isOrganizationPage } from './organizationPages';
import type { HostResolution } from './resolveHost';
import { isValidSlug, PLATFORM_SEGMENT } from './slug';

export { PLATFORM_SEGMENT };

/** movedTo: the space has another main host now; page visits go there (G47). */
export type Route = { rewrite: string; movedTo?: string } | { notFound: true };

const under = (segment: string, pathname: string): string =>
  pathname === '/' ? `/${segment}` : `/${segment}${pathname}`;

const space = (slug: string, pathname: string): Route =>
  isValidSlug(slug) ? { rewrite: under(slug, pathname) } : { notFound: true };

// `found`: what `space_domains` knows about a custom host (null = nothing).
export function routeFor(resolution: HostResolution, pathname: string, found?: HostSpace | null): Route {
  switch (resolution.kind) {
    case 'platform':
      return { rewrite: under(PLATFORM_SEGMENT, pathname) };
    case 'subdomain':
      return space(resolution.slug, pathname);
    case 'custom': {
      if (!found) return { notFound: true };
      const moved = found.host && found.host !== resolution.host ? { movedTo: found.host } : {};
      // Space and organization on one address (G55): the path says whose page it is.
      const slug = found.organizationSlug && isOrganizationPage(pathname) ? found.organizationSlug : found.slug;
      return { ...space(slug, pathname), ...moved };
    }
    case 'unknown':
      return { notFound: true };
  }
}
