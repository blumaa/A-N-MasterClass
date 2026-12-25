import { HUB_SLUG } from '@/config/platform';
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

/** Same, with the Discover name for people who have none in the space (club members, G32). */
export async function spaceOrHubNames(repo: Repo, spaceId: string): Promise<ReadonlyMap<string, string>> {
  const hub = await repo.spaceBySlug(HUB_SLUG);
  const [hubNames, own] = await Promise.all([hub ? spaceNames(repo, hub.id) : [], spaceNames(repo, spaceId)]);
  return new Map([...hubNames, ...own]);
}

/** First name shown in Discover, kept once set. Never a whole email address: other members see it. */
export async function ensureHubName(service: Repo, person: { id: string; displayName: string }): Promise<Space | null> {
  const hub = await service.spaceBySlug(HUB_SLUG);
  if (!hub) return null;
  const displayName = person.displayName.replace(/^(\S+)@\S+$/, '$1');
  await service.ensureSpaceProfile({ spaceId: hub.id, profileId: person.id, displayName });
  return hub;
}
