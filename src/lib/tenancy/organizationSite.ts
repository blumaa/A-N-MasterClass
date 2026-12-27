// Where a space or an organization (its hub, G45) lives: public name and address, for links in emails and from other sites.
import type { Repo } from '@/lib/data/repo';
import { mainHost } from './hostSpace';
import { spaceAddress } from './origin';

export type Site = { name: string; origin: string };

/** Null: unknown space, or it has no address yet. */
export async function spaceSite(repo: Repo, platformOrigin: string, spaceId: string): Promise<Site | null> {
  const [space, domains] = await Promise.all([repo.spaceById(spaceId), repo.primaryDomains()]);
  const origin = space && spaceAddress(platformOrigin, space.slug, mainHost(space, domains));
  return space && origin ? { name: space.name, origin } : null;
}

/** An organization's id is its hub's. */
export const organizationSite = spaceSite;
