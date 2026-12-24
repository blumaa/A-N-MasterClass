// Fake Repo: studio people. Mirrors SQL add_person (*_people.sql); capability checks live in the DAL here.
import type { Repo } from '../repo';
import type { PersonProfile } from '../types';
import type { Db } from './db';

type PeopleRepo = Pick<Repo, 'addPerson'>;

/** Puts a person in a space; the name counts only for someone with none yet. SQL add_space_profile. */
export function ensureNamed(db: Db, spaceId: string, profileId: string, displayName: string): void {
  if (!db.personProfiles.some((p) => p.profileId === profileId)) {
    db.personProfiles.push({ profileId, displayName, avatarPath: null, bio: null });
  }
  if (!db.spaceProfiles.some((p) => p.spaceId === spaceId && p.profileId === profileId)) {
    db.spaceProfiles.push({ spaceId, profileId });
  }
}

/** Profile of someone who belongs to the space. */
export const personIn = (db: Db, spaceId: string, profileId: string): PersonProfile | undefined =>
  db.spaceProfiles.some((p) => p.spaceId === spaceId && p.profileId === profileId)
    ? db.personProfiles.find((p) => p.profileId === profileId)
    : undefined;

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
