import { beforeEach, describe, expect, it } from 'vitest';
import { ORGANIZATION_STAYS, SPACE_NEEDS_ORGANIZATION } from '../errors';
import { createFakeRepo, type FakeRepo } from './fakeRepo';
import { SEED_IDS, seedDb } from './seed';

const { hub, natasha, alexander, student, alexanderOwner } = SEED_IDS;
let repo: FakeRepo;

beforeEach(() => {
  repo = createFakeRepo(seedDb(new Date('2026-12-27T12:00:00Z')));
});

const community = async (organizationId: string) => (await repo.products(organizationId)).find((p) => p.kind === 'community')!;
const slugs = async (organizationId: string) => (await repo.organizationSpaces(organizationId)).map((s) => s.slug);

describe('organizations (G45)', () => {
  it('a new one has a hub, a community with General, and no people', async () => {
    const id = await repo.createOrganization({ slug: 'folk', name: 'Folk' });
    expect(await repo.spaceById(id)).toMatchObject({ organizationId: id, slug: 'folk', status: 'live' });
    expect((await repo.channels((await community(id)).id)).map((c) => c.title)).toEqual(['General']);
    expect(await slugs(id)).toEqual([]);
    expect(await repo.personProfile(id, student)).toBeNull();
  });

  it('disconnect: the space leaves with its people and its club, not its old group', async () => {
    const club = await repo.createProduct({ spaceId: natasha, kind: 'club', slug: 'book', title: 'Book club' });
    const id = await repo.createOrganization({ slug: 'folk', name: 'Folk', firstSpaceId: natasha });
    expect(await slugs(id)).toEqual(['natasha']);
    expect(await slugs(hub)).toEqual(['alexander']);
    const groups = await repo.accessGroups((await community(id)).id);
    expect(groups.filter((g) => g.clubId === club.id)).toHaveLength(1);
    expect((await repo.accessGroups(SEED_IDS.hubCommunity)).filter((g) => g.clubId === club.id)).toHaveLength(1);
    expect(await repo.personProfile(id, student)).toMatchObject({ displayName: 'Robin (student)' });
    expect(await repo.personProfile(id, alexanderOwner)).toBeNull();
  });

  it('names part after a move: a change in one never reaches the other', async () => {
    const id = await repo.createOrganization({ slug: 'folk', name: 'Folk', firstSpaceId: natasha });
    await repo.savePersonProfile({ organizationId: id, profileId: student, displayName: 'New', avatarPath: null, bio: null });
    expect((await repo.personProfile(hub, student))?.displayName).toBe('Robin (student)');
  });

  it('connect back: the profile there stays as it was', async () => {
    const id = await repo.createOrganization({ slug: 'folk', name: 'Folk', firstSpaceId: natasha });
    await repo.savePersonProfile({ organizationId: id, profileId: student, displayName: 'New', avatarPath: null, bio: null });
    await repo.moveSpace(natasha, hub);
    expect(await slugs(hub)).toEqual(['alexander', 'natasha']);
    expect((await repo.personProfile(hub, student))?.displayName).toBe('Robin (student)');
  });

  it('a hub never moves, a space never joins a plain space', async () => {
    const id = await repo.createOrganization({ slug: 'folk', name: 'Folk' });
    await expect(repo.moveSpace(id, hub)).rejects.toThrow(ORGANIZATION_STAYS);
    await expect(repo.moveSpace(natasha, alexander)).rejects.toThrow(SPACE_NEEDS_ORGANIZATION);
  });
});
