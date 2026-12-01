// Fake Repo: studio people. Mirrors SQL add_person (*_people.sql); capability checks live in the DAL here.
import type { Repo } from '../repo';
import type { Db } from './db';

type PeopleRepo = Pick<Repo, 'addPerson'>;

/** Space profile for the person unless they have one (name kept), as `on conflict do nothing`. */
export function ensureNamed(db: Db, spaceId: string, profileId: string, displayName: string): void {
  if (db.spaceProfiles.some((p) => p.spaceId === spaceId && p.profileId === profileId)) return;
  db.spaceProfiles.push({ spaceId, profileId, displayName, avatarPath: null, bio: null });
}

export function createFakePeopleRepo(db: Db): PeopleRepo {
  return {
    async addPerson(row) {
      const profile = db.profiles.find((p) => p.email === row.email.toLowerCase());
      if (!profile) return null;
      ensureNamed(db, row.spaceId, profile.id, row.displayName);
      return profile.id;
    },
  };
}
