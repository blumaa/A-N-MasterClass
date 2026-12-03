// Platform admins part of the fake repo. Same rules as supabase/migrations/*_platform_admins.sql
// (set_platform_admin). actorId stands in for auth.uid().
import { ConstraintError, SELF_ADMIN } from '../errors';
import type { Repo } from '../repo';
import type { Db } from './db';

type PlatformAdminRepo = Pick<Repo, 'platformAdmins' | 'setPlatformAdmin'>;

export function createFakePlatformAdminRepo(db: Db): PlatformAdminRepo {
  return {
    platformAdmins: async () =>
      db.profiles
        .filter((p) => p.isPlatformAdmin)
        .map((p) => ({ ...p }))
        .sort((a, b) => a.email.localeCompare(b.email)),
    async setPlatformAdmin({ email, on, actorId }) {
      const profile = db.profiles.find((p) => p.email === email.toLowerCase());
      if (!profile) return null;
      if (profile.id === actorId && !on) throw new ConstraintError(SELF_ADMIN);
      profile.isPlatformAdmin = on;
      return profile.id;
    },
  };
}
