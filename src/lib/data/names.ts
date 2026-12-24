import { HUB_SLUG } from '@/config/platform';
import type { Repo } from './repo';

/** Fallback when a space profile is missing (account deleted or never named). */
export const UNKNOWN_NAME = 'Member';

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
