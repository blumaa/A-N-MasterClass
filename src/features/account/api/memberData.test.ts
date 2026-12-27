import { beforeEach, describe, expect, it } from 'vitest';
import { resolveViewer, type Viewer } from '@/lib/auth/viewer';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { deleteMyAccount, exportMyData, OWNER_CANNOT_DELETE } from './memberData';

const NOW = new Date('2026-11-12T12:00:00Z');
const { alexander, natasha, student, alexanderOwner } = SEED_IDS;
let repo: FakeRepo;

beforeEach(() => {
  repo = createFakeRepo(seedDb(NOW));
});

const as = async (profileId: string | null, space = 'alexander'): Promise<Viewer> =>
  (await resolveViewer(repo, space, profileId))!;

describe('exportMyData', () => {
  it('is the member data of this space', async () => {
    const data = await exportMyData(repo, await as(student));
    expect(data).toMatchObject({ account: { email: 'student@example.test' } });
  });

  it('is null for a visitor', async () => {
    expect(await exportMyData(repo, await as(null))).toBeNull();
  });
});

describe('deleteMyAccount', () => {
  it('is forbidden for a visitor', async () => {
    expect(await deleteMyAccount(repo, await as(null))).toEqual({ ok: false, error: 'forbidden' });
  });

  it('refuses the owner with a message', async () => {
    const result = await deleteMyAccount(repo, await as(alexanderOwner));
    expect(result).toMatchObject({ ok: false, error: 'invalid' });
    expect(repo.db.members.some((m) => m.spaceId === alexander && m.profileId === alexanderOwner)).toBe(true);
  });

  it('refuses the owner also from another space of the organization', async () => {
    expect(await deleteMyAccount(repo, await as(alexanderOwner, 'natasha'))).toMatchObject({ ok: false, message: OWNER_CANNOT_DELETE });
  });

  it('erases every space of the organization, keeps the login while another organization remains', async () => {
    const other = await repo.createOrganization({ slug: 'folk', name: 'Folk' });
    await repo.ensureSpaceProfile({ spaceId: other, profileId: student, displayName: 'Fiddler' });
    expect(await deleteMyAccount(repo, await as(student))).toEqual({ ok: true, accountDeleted: false });
    expect(repo.db.spaceProfiles.filter((p) => p.profileId === student)).toEqual([{ spaceId: other, profileId: student }]);
    expect(await repo.profile(student)).not.toBeNull();
  });

  it('deletes the login with the last organization', async () => {
    expect(await deleteMyAccount(repo, await as(student))).toEqual({ ok: true, accountDeleted: true });
    expect(await repo.profile(student)).toBeNull();
    expect(repo.db.members.some((m) => m.spaceId === natasha && m.profileId === student)).toBe(false);
  });
});
