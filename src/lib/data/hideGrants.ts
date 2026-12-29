// Repo that hides one person's purchases (G38 "See as someone who hasn't paid"). The single place every
// access check reads them from, so programs, coaching, paid clubs, groups and Buy buttons all follow.
import type { Repo } from './repo';

/** `hidden`: whose grants, and clubs joined through one, read as none; null = nobody's. */
export const hideGrants = (repo: Repo, hidden: () => Promise<string | null>): Repo => ({
  ...repo,
  grants: async (spaceId, profileId, now) => ((await hidden()) === profileId ? [] : repo.grants(spaceId, profileId, now)),
  activeGrant: async (productId, profileId, now) => ((await hidden()) === profileId ? null : repo.activeGrant(productId, profileId, now)),
  clubsJoined: async (profileId) => {
    const [clubs, who] = await Promise.all([repo.clubsJoined(profileId), hidden()]);
    return who === profileId ? clubs.filter((c) => !c.byGrant) : clubs;
  },
});
