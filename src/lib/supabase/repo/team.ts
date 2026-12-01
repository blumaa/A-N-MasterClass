// Supabase Repo: studio team. Semantics mirror src/lib/data/fake/fakeTeamRepo.ts; rules live in
// *_team.sql (space_staff, add_staff, drop_staff_ticks) and the space_members policies.
import type { Repo } from '@/lib/data/repo';
import type { StaffEntry } from '@/lib/data/types';
import { unwrap, unwrapMaybe, type RepoCtx } from './context';

export type TeamRepo = Pick<Repo, 'staff' | 'addStaff' | 'setMemberRole' | 'removeMember'>;

/** RLS hides a refused update/delete as zero rows; the DAL checked first, so zero rows is a fault. */
function one(rows: unknown[], what: string): void {
  if (rows.length !== 1) throw new Error(`${what}: no staff row changed`);
}

export function createTeamRepo({ db }: RepoCtx): TeamRepo {
  return {
    async staff(spaceId) {
      return unwrap(await (await db()).rpc('space_staff', { target_space: spaceId })).map((r) => ({
        profileId: r.profile_id,
        role: r.role as StaffEntry['role'],
        displayName: r.display_name,
        email: r.email,
      }));
    },
    async addStaff(row) {
      // Null data = no account with the email.
      return unwrapMaybe(
        await (await db()).rpc('add_staff', {
          target_space: row.spaceId,
          staff_email: row.email,
          staff_role: row.role,
          staff_name: row.displayName,
        }),
      );
    },
    async setMemberRole(spaceId, profileId, role) {
      const rows = unwrap(
        await (await db())
          .from('space_members')
          .update({ role })
          .eq('space_id', spaceId)
          .eq('profile_id', profileId)
          .select('profile_id'),
      );
      one(rows, 'setMemberRole');
    },
    async removeMember(spaceId, profileId) {
      const rows = unwrap(
        await (await db()).from('space_members').delete().eq('space_id', spaceId).eq('profile_id', profileId).select('profile_id'),
      );
      one(rows, 'removeMember');
    },
  };
}
