// Team Supabase repo against the linked project, signed in as the owner (space_staff and add_staff
// read auth.uid()). RLS and the owner rule are covered by 380-team.test.sql.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ALREADY_MEMBER, ConstraintError } from '@/lib/data/errors';
import { createTeamRepo, type TeamRepo } from './team';
import { contractEnabled, createContractSpace, type ContractSpace } from './testing/contractSpace';

describe.skipIf(!contractEnabled)('team repo (Supabase contract)', () => {
  let fx: ContractSpace;
  let repo: TeamRepo;
  let owner: string, helper: string;

  beforeAll(async () => {
    fx = await createContractSpace('team');
    [owner, helper] = await Promise.all([fx.newUser('owner'), fx.newUser('helper')]);
    const ins = await fx.admin.from('space_members').insert({ space_id: fx.spaceId, profile_id: owner, role: 'owner' });
    if (ins.error) throw ins.error;
    const client = await fx.signIn('owner', owner);
    repo = createTeamRepo({ db: async () => client, admin: () => fx.admin });
  });

  afterAll(async () => {
    await fx?.cleanup();
  });

  it('adds, lists, changes and removes staff', async () => {
    const row = { spaceId: fx.spaceId, email: fx.email('helper').toUpperCase(), role: 'support' as const, displayName: 'Helper' };
    expect(await repo.addStaff(row)).toBe(helper);
    await expect(repo.addStaff(row)).rejects.toThrow(new ConstraintError(ALREADY_MEMBER));
    expect(await repo.addStaff({ ...row, email: fx.email('nobody') })).toBeNull();
    expect(await repo.staff(fx.spaceId)).toContainEqual({ profileId: helper, role: 'support', displayName: 'Helper', email: fx.email('helper') });
    await repo.setMemberRole(fx.spaceId, helper, 'admin');
    expect((await repo.staff(fx.spaceId)).find((s) => s.profileId === helper)?.role).toBe('admin');
    await repo.removeMember(fx.spaceId, helper);
    expect((await repo.staff(fx.spaceId)).map((s) => s.profileId)).toEqual([owner]);
    await expect(repo.removeMember(fx.spaceId, helper)).rejects.toThrow('no staff row changed');
  });
});
