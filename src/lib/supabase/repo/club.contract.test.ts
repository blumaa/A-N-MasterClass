// Clubs Supabase repo against the linked project, as the service client (RLS: supabase/tests/510-clubs).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { HUB_SLUG } from '@/config/platform';
import { CLUB_NOT_OPEN } from '@/lib/data/errors';
import type { Product } from '@/lib/data/types';
import { createClubRepo, type ClubRepo } from './club';
import { createCommunityRepo, type CommunityRepo } from './community';
import { createCoreRepo, type CoreRepo } from './core';
import { createContractSpace, contractEnabled, type ContractSpace } from './testing/contractSpace';

describe.skipIf(!contractEnabled)('club repo (Supabase contract)', () => {
  let fx: ContractSpace;
  let repo: ClubRepo;
  let core: CoreRepo;
  let community: CommunityRepo;
  let hubId: string;
  let member: string;
  let club: Product;

  const groupOf = async (clubId: string) => (await community.accessGroups(hubId)).find((g) => g.clubId === clubId);

  beforeAll(async () => {
    fx = await createContractSpace('club');
    const ctx = { db: async () => fx.admin, admin: () => fx.admin };
    repo = createClubRepo(ctx);
    core = createCoreRepo(ctx);
    community = createCommunityRepo(ctx);
    const hub = (await core.spaceBySlug(HUB_SLUG))!;
    hubId = (await core.products(hub.id)).find((p) => p.kind === 'community')!.id;
    member = await fx.newUser('member');
    club = await core.createProduct({ spaceId: fx.spaceId, kind: 'club', slug: 'book-club', title: 'Book club' });
  }, 60_000);
  afterAll(() => fx?.cleanup(), 60_000);

  it('a new club has a hub group with one channel', async () => {
    const group = await groupOf(club.id);
    expect(group).toMatchObject({ title: 'Book club', spaceId: fx.spaceId, isDefault: false });
    const channels = (await community.channels(hubId)).filter((c) => c.accessGroupId === group?.id);
    expect(channels).toMatchObject([{ title: 'Book club', kind: 'feed', privacy: 'public', readOnly: false }]);
  });

  it('join and leave, twice is fine; draft refused', async () => {
    await expect(repo.joinClub(club.id, member)).rejects.toThrow(CLUB_NOT_OPEN);
    await core.updateProduct(club.id, { status: 'published' });
    await repo.joinClub(club.id, member);
    await repo.joinClub(club.id, member);
    expect(await repo.clubMembers(club.id)).toMatchObject([{ clubId: club.id, profileId: member }]);
    expect((await repo.clubsJoined(member)).map((m) => m.clubId)).toEqual([club.id]);
    await repo.leaveClub(club.id, member);
    await repo.leaveClub(club.id, member);
    expect(await repo.clubMembers(club.id)).toEqual([]);
  });

  it('delete takes the group; other product kinds stay', async () => {
    const program = await core.createProduct({ spaceId: fx.spaceId, kind: 'program', slug: 'p', title: 'P' });
    await repo.deleteClub(program.id);
    expect(await core.product(program.id)).not.toBeNull();
    await repo.deleteClub(club.id);
    expect(await core.product(club.id)).toBeNull();
    expect(await groupOf(club.id)).toBeUndefined();
  });
});
