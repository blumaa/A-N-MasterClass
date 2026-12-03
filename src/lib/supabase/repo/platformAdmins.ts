// Supabase Repo: platform admins. Semantics mirror src/lib/data/fake/fakePlatformAdminRepo.ts; rules
// live in *_platform_admins.sql (set_platform_admin) and the profiles_read policy.
import type { Repo } from '@/lib/data/repo';
import { unwrap, unwrapMaybe, type RepoCtx } from './context';
import { toProfile } from './mapCore';

export type PlatformAdminRepo = Pick<Repo, 'platformAdmins' | 'setPlatformAdmin'>;

export function createPlatformAdminRepo({ db }: RepoCtx): PlatformAdminRepo {
  return {
    async platformAdmins() {
      const rows = unwrap(await (await db()).from('profiles').select('*').eq('is_platform_admin', true).order('email'));
      return rows.map(toProfile);
    },
    async setPlatformAdmin({ email, on }) {
      // actorId unused: the function reads auth.uid(). Null data = no account with the email.
      return unwrapMaybe(await (await db()).rpc('set_platform_admin', { admin_email: email, make_admin: on }));
    },
  };
}
