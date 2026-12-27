// Platform admin DAL (G1): spaces, their owners and domains. The caller checks the platform admin
// flag; RLS (is_platform_admin) checks it again. Owner sign-in links: each new one cancels that
// owner's older unused links for the space.
import { isHubSpace } from '@/config/platform';
import { replaceClaimLink } from '@/lib/auth/claimLinks';
import type { Repo } from '@/lib/data/repo';
import type { Space, SpaceDomain } from '@/lib/data/types';
import { accountStatus, type AccountStatus } from '../accountStatus';
import type { NewSpaceInput, SpacesCommand } from '../forms';
import { spaceLinks, type SpaceLink } from './addresses';
import { guarded, type PlatformResult } from './result';

/** owners: emails of its admins. */
export type PlatformSpaceRow = SpaceLink & { organization: string; owners: string[] };
export type SpaceOwnerDetail = { profileId: string; email: string; displayName: string; status: AccountStatus };
export type PlatformSpaceDetail = SpaceLink & { domains: SpaceDomain[]; owners: SpaceOwnerDetail[] };

const NOT_FOUND: PlatformResult = { ok: false, error: 'not_found' };

const ownerLink = (repo: Repo, spaceId: string, profileId: string, now: Date) => replaceClaimLink(repo, { spaceId, profileId }, now);

/** New draft space with its owner (existing account reused) and a sign-in link for the owner. */
async function createSpaceWithOwner(repo: Repo, input: NewSpaceInput, now: Date): Promise<PlatformResult> {
  const space = await repo.createSpace({ organizationId: input.organizationId, slug: input.slug, name: input.name, isTest: input.isTest });
  const owner = (await repo.profileByEmail(input.ownerEmail)) ?? (await repo.createProfile(input.ownerEmail));
  await repo.addMember({ spaceId: space.id, profileId: owner.id, role: 'owner' });
  await repo.ensureSpaceProfile({ spaceId: space.id, profileId: owner.id, displayName: input.ownerName });
  return { ok: true, slug: space.slug, claimToken: await ownerLink(repo, space.id, owner.id, now) };
}

async function ownerLinkFor(repo: Repo, space: Space, profileId: string, now: Date): Promise<PlatformResult> {
  const member = await repo.member(space.id, profileId);
  if (member?.role !== 'owner') return NOT_FOUND;
  return { ok: true, slug: space.slug, claimToken: await ownerLink(repo, space.id, profileId, now) };
}

const ownsDomain = async (repo: Repo, space: Space, host: string) => (await repo.spaceDomains(space.id)).some((d) => d.host === host);

type SpaceCommand = Exclude<SpacesCommand, { op: 'create' }>;

async function runOnSpace(repo: Repo, space: Space, command: SpaceCommand, now: Date): Promise<PlatformResult> {
  const done: PlatformResult = { ok: true, slug: space.slug };
  switch (command.op) {
    case 'setStatus':
      await repo.updateSpace(space.id, { status: command.status });
      return done;
    case 'addDomain':
      await repo.addSpaceDomain({ host: command.host, spaceId: space.id, isPrimary: command.isPrimary });
      return done;
    case 'removeDomain':
      if (!(await ownsDomain(repo, space, command.host))) return NOT_FOUND;
      await repo.removeSpaceDomain(command.host);
      return done;
    case 'makePrimary':
      if (!(await ownsDomain(repo, space, command.host))) return NOT_FOUND;
      await repo.setPrimaryDomain(command.host);
      return done;
    case 'ownerLink':
      return ownerLinkFor(repo, space, command.profileId, now);
  }
}

export function runPlatformCommand(repo: Repo, command: SpacesCommand, now: Date): Promise<PlatformResult> {
  return guarded(async () => {
    if (command.op === 'create') return createSpaceWithOwner(repo, command, now);
    const space = await repo.spaceBySlug(command.slug);
    return space ? runOnSpace(repo, space, command, now) : NOT_FOUND;
  });
}

/** Every space with its organization, address and admin emails. Organizations themselves have their own list. */
export async function platformSpaces(repo: Repo, platformOrigin: string): Promise<PlatformSpaceRow[]> {
  const [spaces, owners] = await Promise.all([repo.spaces(), repo.spaceOwners()]);
  const links = await spaceLinks(repo, platformOrigin, spaces.filter((s) => !isHubSpace(s)));
  const names = new Map(spaces.map((s) => [s.id, s.name]));
  return links.map((link) => ({
    ...link,
    organization: names.get(link.space.organizationId) ?? '',
    owners: owners.filter((o) => o.spaceId === link.space.id).map((o) => o.email),
  }));
}

export async function platformSpace(repo: Repo, platformOrigin: string, slug: string, now: Date): Promise<PlatformSpaceDetail | null> {
  const space = await repo.spaceBySlug(slug);
  if (!space) return null;
  const [links, domains, members, profiles] = await Promise.all([
    spaceLinks(repo, platformOrigin, [space]),
    repo.spaceDomains(space.id),
    repo.members(space.id),
    repo.spaceProfiles(space.id),
  ]);
  const ownerIds = members.filter((m) => m.role === 'owner').map((m) => m.profileId);
  const [states, emails] = await Promise.all([
    repo.accountStates(ownerIds, space.id),
    Promise.all(ownerIds.map(async (id) => (await repo.profile(id))?.email ?? '')),
  ]);
  const names = new Map(profiles.map((p) => [p.profileId, p.displayName]));
  const stateOf = new Map(states.map((s) => [s.profileId, s]));
  const owners = ownerIds.map((profileId, i) => ({
    profileId,
    email: emails[i] ?? '',
    displayName: names.get(profileId) ?? '',
    status: accountStatus(stateOf.get(profileId), now),
  }));
  const link = links[0];
  return link ? { ...link, domains, owners } : null;
}
