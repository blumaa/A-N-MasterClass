// Which space answers on a custom host, and on which host it lives (G47).
import { isHubSpace } from '@/config/platform';
import type { Repo } from '@/lib/data/repo';
import type { Space, SpaceDomain } from '@/lib/data/types';

/** host: main host of the space; null while it has none. organizationSlug: its organization lives here too (G55). */
export type HostSpace = { slug: string; host: string | null; organizationSlug?: string };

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

type SharedRepo = Pick<Repo, 'organizationSpaces'>;
type HostRepo = SharedRepo & Pick<Repo, 'spaceByHost' | 'spaceBySlug' | 'spaceById' | 'primaryDomains'>;

/** An organization without an address lives at the address of its only space that has one (G55). */
async function sharedWith(repo: SharedRepo, organization: Tenant, domains: readonly SpaceDomain[]): Promise<{ spaceId: string; host: string } | null> {
  if (mainHost(organization, domains)) return null;
  const withHost = (await repo.organizationSpaces(organization.id)).flatMap((space) => {
    const host = mainHost(space, domains);
    return host ? [{ spaceId: space.id, host }] : [];
  });
  return withHost.length === 1 ? withHost[0]! : null;
}

/** Host a space or organization is reached on: its main host, else the one an organization shares (G55). */
export async function addressHost(repo: SharedRepo, space: Tenant, domains: readonly SpaceDomain[]): Promise<string | null> {
  const own = mainHost(space, domains);
  if (own || !isHubSpace(space)) return own;
  return (await sharedWith(repo, space, domains))?.host ?? null;
}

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
  if (!space) return null;
  const domains = await repo.primaryDomains();
  const found = { slug: space.slug, host: mainHost(space, domains) };
  const organization = isHubSpace(space) ? null : await repo.spaceById(space.organizationId);
  const shared = organization && (await sharedWith(repo, organization, domains));
  return organization && shared?.spaceId === space.id ? { ...found, organizationSlug: organization.slug } : found;
}
