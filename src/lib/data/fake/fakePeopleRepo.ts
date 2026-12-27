// Fake Repo: studio people. Mirrors SQL add_person (*_people.sql); capability checks live in the DAL here.
import type { Repo } from '../repo';
import type { PersonProfile } from '../types';
import type { Db } from './db';
import { must } from './rows';

type PeopleRepo = Pick<Repo, 'addPerson'>;

const organizationOf = (db: Db, spaceId: string): string => must(db.spaces.find((s) => s.id === spaceId), 'space').organizationId;

/** Person of an organization: name there, and on the hub. SQL person_profiles insert + its trigger. */
export function joinOrganization(db: Db, person: PersonProfile): void {
  const { organizationId, profileId } = person;
  if (db.personProfiles.some((p) => p.organizationId === organizationId && p.profileId === profileId)) return;
  db.personProfiles.push({ ...person });
  addToSpace(db, organizationId, profileId);
}

function addToSpace(db: Db, spaceId: string, profileId: string): void {
  if (db.spaceProfiles.some((p) => p.spaceId === spaceId && p.profileId === profileId)) return;
  db.spaceProfiles.push({ spaceId, profileId });
}

/** Puts a person in a space; the name counts only for someone with none in its organization. SQL add_space_profile. */
export function ensureNamed(db: Db, spaceId: string, profileId: string, displayName: string): void {
  joinOrganization(db, { organizationId: organizationOf(db, spaceId), profileId, displayName, avatarPath: null, bio: null });
  addToSpace(db, spaceId, profileId);
}

/** Profile of someone who belongs to the space. */
export function personIn(db: Db, spaceId: string, profileId: string): PersonProfile | undefined {
  if (!db.spaceProfiles.some((p) => p.spaceId === spaceId && p.profileId === profileId)) return undefined;
  return personOf(db, organizationOf(db, spaceId), profileId);
}

export const personOf = (db: Db, organizationId: string, profileId: string): PersonProfile | undefined =>
  db.personProfiles.find((p) => p.organizationId === organizationId && p.profileId === profileId);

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
