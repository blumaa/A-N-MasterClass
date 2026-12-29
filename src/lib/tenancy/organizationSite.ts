// Where a space or an organization (its hub, G45) lives: public name and address, for links in emails and from other sites.
import type { Repo } from '@/lib/data/repo';
import type { Space, SpaceDomain } from '@/lib/data/types';
import { addressHost, mainHost } from './hostSpace';
import { spaceAddress } from './origin';

export type Site = { name: string; origin: string };

/** Address of a space or organization: its own, else the one an organization shares with its space (G55), else null. */
export async function siteAddress(
  repo: Pick<Repo, 'organizationSpaces'>,
  platformOrigin: string,
  space: Space,
  domains: readonly SpaceDomain[],
): Promise<string | null> {
  return (
    spaceAddress(platformOrigin, space.slug, mainHost(space, domains)) ??
    spaceAddress(platformOrigin, space.slug, await addressHost(repo, space, domains))
  );
}

/** Null: unknown space, or it has no address yet. */
export async function spaceSite(repo: Repo, platformOrigin: string, spaceId: string): Promise<Site | null> {
  const [space, domains] = await Promise.all([repo.spaceById(spaceId), repo.primaryDomains()]);
  const origin = space && (await siteAddress(repo, platformOrigin, space, domains));
  return space && origin ? { name: space.name, origin } : null;
}

/** An organization's id is its hub's. */
export const organizationSite = spaceSite;
