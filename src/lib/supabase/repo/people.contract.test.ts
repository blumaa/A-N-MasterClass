// People Supabase repo against the linked project, signed in as the owner (add_person reads
// auth.uid()). The capability rule is covered by 390-people.test.sql.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createPeopleRepo, type PeopleRepo } from './people';
import { contractEnabled, createContractSpace, type ContractSpace } from './testing/contractSpace';

describe.skipIf(!contractEnabled)('people repo (Supabase contract)', () => {
  let fx: ContractSpace;
  let repo: PeopleRepo;
  let student: string;

  beforeAll(async () => {
    fx = await createContractSpace('people');
    const owner = await fx.newUser('owner');
    student = await fx.newUser('student');
    const ins = await fx.admin.from('space_members').insert({ space_id: fx.spaceId, profile_id: owner, role: 'owner' });
    if (ins.error) throw ins.error;
    const client = await fx.signIn('owner', owner);
    repo = createPeopleRepo({ db: async () => client, admin: () => fx.admin });
  });

  afterAll(async () => {
    await fx?.cleanup();
  });

  it('adds an existing account with a space profile; null for an unknown email', async () => {
    expect(await repo.addPerson({ spaceId: fx.spaceId, email: fx.email('student').toUpperCase(), displayName: 'Stu' })).toBe(student);
    const sp = await fx.admin.from('space_profiles').select('person_profiles(display_name)').eq('space_id', fx.spaceId).eq('profile_id', student).single();
    expect(sp.data?.person_profiles.display_name).toBe('Stu');
    expect(await repo.addPerson({ spaceId: fx.spaceId, email: fx.email('nobody'), displayName: 'N' })).toBeNull();
  });
});
