// Dev login switcher data (DATA_SOURCE=fake). Who can sign in on this space, or on the platform (null).
import { isHubSpace } from '@/config/platform';
import { ROLE_LABELS } from '@/lib/labels';
import type { Repo } from '@/lib/data/repo';
import type { Profile, Space } from '@/lib/data/types';

/** `role`: label of a staff or platform role; null = student. */
export type DevProfile = { id: string; email: string; displayName: string; role: string | null };

/** An organization: everyone who joined it. A space: its staff and buyers. */
async function peopleOf(repo: Repo, space: Space): Promise<Profile[]> {
  if (!isHubSpace(space)) return repo.profilesInSpace(space.id);
  return repo.profilesByIds((await repo.spaceProfiles(space.id)).map((p) => p.profileId));
}

export async function devProfiles(repo: Repo, space: Space | null): Promise<DevProfile[]> {
  if (!space) {
    const people = await repo.platformPeople();
    return people.map(({ id, email, isPlatformAdmin }) => ({ id, email, displayName: email, role: isPlatformAdmin ? 'Super admin' : 'Creator' }));
  }
  const [profiles, names] = await Promise.all([peopleOf(repo, space), repo.spaceProfiles(space.id)]);
  const members = await Promise.all(profiles.map((p) => repo.member(space.id, p.id)));
  return profiles.map((p, i) => {
    const role = members[i]?.role;
    return {
      id: p.id,
      email: p.email,
      displayName: names.find((n) => n.profileId === p.id)?.displayName ?? p.email,
      role: role ? ROLE_LABELS[role] : null,
    };
  });
}

/** Sign-in target must be on the list: a client could post any profile id. */
export async function canSignInAs(repo: Repo, space: Space | null, profileId: string): Promise<boolean> {
  return (await (space ? peopleOf(repo, space) : repo.platformPeople())).some((p) => p.id === profileId);
}
