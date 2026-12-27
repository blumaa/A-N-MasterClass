// Platform people part of the fake repo. Same rules as supabase/migrations/*_platform_people.sql
// (set_platform_role, create_own_space). actorId stands in for auth.uid().
import { ConstraintError, SELF_ROLE } from '../errors';
import type { Repo } from '../repo';
import type { Db } from './db';
import { ensureNamed } from './fakePeopleRepo';
import { insertSpace, organizationAdmins } from './fakeSpaces';

type PlatformPeopleRepo = Pick<
  Repo,
  'platformPeople' | 'setPlatformAdmin' | 'createOwnSpace' | 'ownedSpaces' | 'accountStates' | 'spaceOwners'
>;

export function createFakePlatformPeopleRepo(db: Db, id: (prefix: string) => string): PlatformPeopleRepo {
  const profile = (profileId: string) => db.profiles.find((p) => p.id === profileId);
  return {
    platformPeople: async () =>
      db.profiles
        .filter((p) => p.isPlatformAdmin)
        .map((p) => ({ ...p }))
        .sort((a, b) => a.email.localeCompare(b.email)),
    async setPlatformAdmin({ email, isAdmin, actorId }) {
      const row = db.profiles.find((p) => p.email === email.toLowerCase());
      if (!row) return null;
      if (row.id === actorId) throw new ConstraintError(SELF_ROLE);
      row.isPlatformAdmin = isAdmin;
      return row.id;
    },
    async createOwnSpace({ organizationId, slug, name, ownerName, actorId }) {
      if (!profile(actorId)?.isPlatformAdmin && !organizationAdmins(db, organizationId).includes(actorId)) {
        throw new Error('admin of the organization required');
      }
      const space = insertSpace(db, id, { organizationId, slug, name, isTest: false });
      db.members.push({ spaceId: space.id, profileId: actorId, role: 'owner' });
      ensureNamed(db, space.id, actorId, ownerName);
      return space.id;
    },
    ownedSpaces: async (profileId) => {
      const owned = new Set(db.members.filter((m) => m.profileId === profileId && m.role === 'owner').map((m) => m.spaceId));
      return db.spaces
        .filter((s) => owned.has(s.id))
        .map((s) => ({ ...s }))
        .sort((a, b) => a.name.localeCompare(b.name));
    },
    // Fake data has no sign-in history: lastSignInAt stays null.
    accountStates: async (profileIds, spaceId) =>
      profileIds
        .filter((pid) => profile(pid))
        .map((pid) => {
          const open = db.claimTokens.filter((t) => t.profileId === pid && t.spaceId === spaceId && t.usedAt === null);
          const newest = open.reduce<Date | null>((max, t) => (max && max >= t.expiresAt ? max : t.expiresAt), null);
          return { profileId: pid, lastSignInAt: null, linkExpiresAt: newest };
        }),
    spaceOwners: async () =>
      db.members
        .filter((m) => m.role === 'owner')
        .map((m) => ({ spaceId: m.spaceId, profileId: m.profileId, email: profile(m.profileId)?.email ?? '' })),
  };
}
