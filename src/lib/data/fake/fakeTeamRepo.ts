// Studio team part of the fake repo. Same rules as supabase/migrations/*_team.sql
// (space_staff, add_staff, drop_staff_ticks trigger).
import { STAFF_ROLES } from '@/lib/auth/capabilities';
import { ALREADY_MEMBER, ConstraintError } from '../errors';
import type { Repo } from '../repo';
import type { Db } from './db';

type TeamRepo = Pick<Repo, 'staff' | 'addStaff' | 'setMemberRole' | 'removeMember'>;

export function createFakeTeamRepo(db: Db): TeamRepo {
  const isMember = (spaceId: string, profileId: string) => (m: Db['members'][number]) =>
    m.spaceId === spaceId && m.profileId === profileId;
  return {
    staff: async (spaceId) =>
      db.members
        .filter((m) => m.spaceId === spaceId)
        .map((m) => {
          const email = db.profiles.find((p) => p.id === m.profileId)?.email ?? '';
          const name = db.spaceProfiles.find((p) => p.spaceId === spaceId && p.profileId === m.profileId)?.displayName;
          return { profileId: m.profileId, role: m.role, displayName: name ?? email, email };
        }),
    async addStaff(row) {
      if (!STAFF_ROLES.includes(row.role)) throw new ConstraintError('staff role must be admin, assistant or support');
      const profile = db.profiles.find((p) => p.email === row.email.toLowerCase());
      if (!profile) return null;
      if (db.members.some(isMember(row.spaceId, profile.id))) throw new ConstraintError(ALREADY_MEMBER);
      db.members.push({ spaceId: row.spaceId, profileId: profile.id, role: row.role });
      if (!db.spaceProfiles.some((p) => p.spaceId === row.spaceId && p.profileId === profile.id)) {
        db.spaceProfiles.push({ spaceId: row.spaceId, profileId: profile.id, displayName: row.displayName, avatarPath: null, bio: null });
      }
      return profile.id;
    },
    async setMemberRole(spaceId, profileId, role) {
      const row = db.members.find(isMember(spaceId, profileId));
      if (row) row.role = role;
    },
    async removeMember(spaceId, profileId) {
      db.members = db.members.filter((m) => !isMember(spaceId, profileId)(m));
      const products = new Set(db.products.filter((p) => p.spaceId === spaceId).map((p) => p.id));
      db.communityStaff = db.communityStaff.filter((t) => !(t.profileId === profileId && products.has(t.communityId)));
    },
  };
}
