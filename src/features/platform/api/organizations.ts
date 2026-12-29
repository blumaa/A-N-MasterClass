// Organizations (G45): an organization is its hub space. Platform owner only: makes them, connects a space
// to one, or gives a space its own. The caller checks the platform admin flag; SQL checks it again.
import { isHubSpace } from '@/config/platform';
import type { Repo } from '@/lib/data/repo';
import type { Space, SpaceDomain } from '@/lib/data/types';
import type { OrganizationCommand } from '../forms';
import { spaceLinks, type SpaceLink } from './addresses';
import { closingState, type ClosingState } from './closing';
import { guarded, type PlatformResult } from './result';
import { platformSpaces, type PlatformSpaceRow } from './spaces';

export type OrganizationOption = { id: string; slug: string; name: string };
export type OrganizationRow = SpaceLink & { spaces: Space[]; closed: boolean };
export type OrganizationDetail = SpaceLink & { domains: SpaceDomain[]; spaces: PlatformSpaceRow[]; /** Address it sends email from. */ mailbox: string | null; closing: ClosingState | null };

/** Every organization the person may see, by name. */
export const organizationOptions = async (repo: Repo): Promise<OrganizationOption[]> =>
  (await repo.spaces()).filter(isHubSpace).map(({ id, slug, name }) => ({ id, slug, name }));

/** Every organization with its address and its spaces. */
export async function platformOrganizations(repo: Repo, platformOrigin: string): Promise<OrganizationRow[]> {
  const [all, closings] = await Promise.all([repo.spaces(), repo.closings()]);
  const closed = new Set(closings.map((c) => c.organizationId));
  const links = await spaceLinks(repo, platformOrigin, all.filter(isHubSpace));
  return links.map((link) => ({ ...link, spaces: all.filter((s) => s.organizationId === link.space.id && !isHubSpace(s)), closed: closed.has(link.space.id) }));
}

/** service: counts what is left of closing it, over every member. */
export async function platformOrganization(repo: Repo, service: Repo, platformOrigin: string, slug: string, now: Date): Promise<OrganizationDetail | null> {
  const hub = await repo.spaceBySlug(slug);
  if (!hub || !isHubSpace(hub)) return null;
  const [[link], domains, spaces, mail, closing] = await Promise.all([
    spaceLinks(repo, platformOrigin, [hub]),
    repo.spaceDomains(hub.id),
    platformSpaces(repo, platformOrigin),
    repo.organizationMail(hub.id),
    closingState(service, hub.id, now),
  ]);
  return link ? { ...link, domains, spaces: spaces.filter((s) => s.space.organizationId === hub.id), mailbox: mail?.address ?? null, closing } : null;
}

export function runOrganizationCommand(repo: Repo, command: OrganizationCommand): Promise<PlatformResult> {
  return guarded(async () => {
    if (command.op === 'createOrganization') {
      await repo.createOrganization({ slug: command.slug, name: command.name });
      return { ok: true, slug: command.slug };
    }
    const space = await repo.spaceBySlug(command.space);
    if (!space || isHubSpace(space)) return { ok: false, error: 'not_found' };
    if (command.op === 'connect') await repo.moveSpace(space.id, command.organizationId);
    else await repo.createOrganization({ slug: command.slug, name: command.name, firstSpaceId: space.id });
    return { ok: true, slug: space.slug };
  });
}
