// Host resolution + path -> where the proxy sends the request. Pure.
import { HUB_SLUG } from '@/config/platform';
import type { HostResolution } from './resolveHost';
import { isValidSlug, PLATFORM_SEGMENT } from './slug';

export { PLATFORM_SEGMENT };

export type Route = { rewrite: string } | { notFound: true };

const under = (segment: string, pathname: string): string =>
  pathname === '/' ? `/${segment}` : `/${segment}${pathname}`;

// First path segments the platform host serves from the hub space (G29). Rest: platform pages.
export const HUB_PATHS: readonly string[] = [
  'community',
  'events',
  'members',
  'messages',
  'moderation',
  'notifications',
  'settings',
  'account',
  'studio',
  'handoff',
  'manifest.webmanifest',
  'push-sw.js',
  'brand-icon.svg',
];

const isHubPath = (pathname: string): boolean => HUB_PATHS.includes(pathname.split('/')[1] ?? '');

// Hub lives on the platform host only, never on its own subdomain or custom domain.
const space = (slug: string | null | undefined, pathname: string): Route =>
  slug && slug !== HUB_SLUG && isValidSlug(slug) ? { rewrite: under(slug, pathname) } : { notFound: true };

// `customSlug`: slug found in `space_domains` for a custom host (null = none).
export function routeFor(resolution: HostResolution, pathname: string, customSlug?: string | null): Route {
  switch (resolution.kind) {
    case 'platform':
      return { rewrite: under(isHubPath(pathname) ? HUB_SLUG : PLATFORM_SEGMENT, pathname) };
    case 'subdomain':
      return space(resolution.slug, pathname);
    case 'custom':
      return space(customSlug, pathname);
    case 'unknown':
      return { notFound: true };
  }
}
