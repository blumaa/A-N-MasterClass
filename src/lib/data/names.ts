import type { Repo } from './repo';
import type { Space } from './types';

/** Fallback when a space profile is missing (account deleted or never named). */
export const UNKNOWN_NAME = 'Member';

/** What visitors see of a person (G40). An email address is never a name. */
export const firstName = (displayName: string): string => {
  const first = displayName.trim().split(/\s+/)[0]!;
  return first === '' || first.includes('@') ? UNKNOWN_NAME : first;
};

/** Display names of a space, by profile id. */
export async function spaceNames(repo: Repo, spaceId: string): Promise<ReadonlyMap<string, string>> {
  return new Map((await repo.spaceProfiles(spaceId)).map((sp) => [sp.profileId, sp.displayName]));
}

/** Same, with everyone else of its organization: club members and buyers known only there (G32, G45). */
export async function organizationNames(repo: Repo, space: Space): Promise<ReadonlyMap<string, string>> {
  return spaceNames(repo, space.organizationId);
}

/** Name in the organization, kept once set. Never a whole email address: other members see it. */
export async function joinOrganization(service: Repo, organizationId: string, person: { id: string; displayName: string }): Promise<void> {
  const displayName = person.displayName.replace(/^(\S+)@\S+$/, '$1');
  await service.ensureSpaceProfile({ spaceId: organizationId, profileId: person.id, displayName });
}
