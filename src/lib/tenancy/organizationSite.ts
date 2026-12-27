// Where an organization (G45) lives: the public address of its hub, for links from its spaces and emails.
import type { Repo } from '@/lib/data/repo';
import { mainHost } from './hostSpace';
import { spaceAddress } from './origin';

export type OrganizationSite = { name: string; origin: string };

/** Null: unknown organization, or it has no address yet. */
export async function organizationSite(repo: Repo, platformOrigin: string, organizationId: string): Promise<OrganizationSite | null> {
  const [hub, domains] = await Promise.all([repo.spaceById(organizationId), repo.primaryDomains()]);
  const origin = hub && spaceAddress(platformOrigin, hub.slug, mainHost(hub, domains));
  return hub && origin ? { name: hub.name, origin } : null;
}
