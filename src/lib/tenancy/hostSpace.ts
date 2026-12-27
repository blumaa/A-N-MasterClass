// Which space answers on a custom host, and on which host it lives (G47).
import { isHubSpace } from '@/config/platform';
import type { Repo } from '@/lib/data/repo';
import type { Space, SpaceDomain } from '@/lib/data/types';

/** host: main host of the space; null while it has none. */
export type HostSpace = { slug: string; host: string | null };

type Tenant = Pick<Space, 'id' | 'organizationId' | 'slug'>;

/** Free Vercel addresses carry no wildcard, so no spaces below them. */
export const isFreeHost = (host: string): boolean => host.endsWith('.vercel.app');

/** Own bought domain, else `<name>.<domain of the organization>`, else the free address, else none. */
export function mainHost(space: Tenant, primaryDomains: readonly SpaceDomain[]): string | null {
  const hostOf = (id: string) => primaryDomains.find((d) => d.spaceId === id)?.host ?? null;
  const own = hostOf(space.id);
  if (own && !isFreeHost(own)) return own;
  const organization = isHubSpace(space) ? null : hostOf(space.organizationId);
  return organization && !isFreeHost(organization) ? `${space.slug}.${organization}` : own;
}

type HostRepo = Pick<Repo, 'spaceByHost' | 'spaceBySlug' | 'primaryDomains'>;

/** `<name>.<domain>`: a space of the organization that owns the domain. */
async function spaceBelow(repo: HostRepo, host: string): Promise<Space | null> {
  const dot = host.indexOf('.');
  const hub = await repo.spaceByHost(host.slice(dot + 1));
  if (!hub || !isHubSpace(hub)) return null;
  const space = await repo.spaceBySlug(host.slice(0, dot));
  return space && !isHubSpace(space) && space.organizationId === hub.id ? space : null;
}

export async function hostSpace(repo: HostRepo, host: string): Promise<HostSpace | null> {
  const space = (await repo.spaceByHost(host)) ?? (await spaceBelow(repo, host));
  return space && { slug: space.slug, host: mainHost(space, await repo.primaryDomains()) };
}
