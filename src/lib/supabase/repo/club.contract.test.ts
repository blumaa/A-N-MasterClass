// Clubs Supabase repo against the linked project, as the service client (RLS: supabase/tests/510-clubs).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CLUB_IN_USE, CLUB_NOT_OPEN, CLUB_PAID } from '@/lib/data/errors';
import type { Product } from '@/lib/data/types';
import { createClubRepo, type ClubRepo } from './club';
import { createCommerceRepo } from './commerce';
import { createCommunityRepo, type CommunityRepo } from './community';
import { createCoreRepo, type CoreRepo } from './core';
import { createEventsRepo, type EventsRepo } from './events';
import { createContractSpace, contractEnabled, type ContractSpace } from './testing/contractSpace';

describe.skipIf(!contractEnabled)('club repo (Supabase contract)', () => {
  let fx: ContractSpace;
  let repo: ClubRepo;
  let core: CoreRepo;
  let community: CommunityRepo;
  let meetups: EventsRepo;
  /** Community of the organization. */
  let hubId: string;
  let clubSpace: string;
  let member: string;
  let club: Product;

  const groupOf = async (clubId: string) => (await community.accessGroups(hubId)).find((g) => g.clubId === clubId);

  beforeAll(async () => {
    fx = await createContractSpace('club');
    const ctx = { db: async () => fx.admin, admin: () => fx.admin };
    repo = createClubRepo(ctx);
    core = createCoreRepo(ctx);
    community = createCommunityRepo(ctx);
    meetups = createEventsRepo(ctx);
    hubId = (await core.createProduct({ spaceId: fx.spaceId, kind: 'community', slug: 'community', title: 'Community' })).id;
    clubSpace = await fx.newSpace('club', fx.spaceId);
    member = await fx.newUser('member');
    club = await core.createProduct({ spaceId: clubSpace, kind: 'club', slug: 'book-club', title: 'Book club' });
  }, 60_000);
  afterAll(() => fx?.cleanup(), 60_000);

  it('a new club has a hub group with one channel', async () => {
    const group = await groupOf(club.id);
    expect(group).toMatchObject({ title: 'Book club', spaceId: clubSpace, isDefault: false });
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

  it('email choices, sent emails, one reminder per person and date', async () => {
    await repo.joinClub(club.id, member);
    await repo.setClubEmails(club.id, member, { emailMessages: false });
    expect(await repo.clubMembers(club.id)).toMatchObject([{ emailReminders: true, emailMessages: false }]);

    const email = await repo.addClubEmail({ clubId: club.id, sentBy: member, subject: 'Hi', body: 'There' });
    await repo.finishClubEmail(email.id, { sent: 1, failed: 0 });
    expect(await repo.clubEmails(club.id)).toMatchObject([{ subject: 'Hi', sentBy: member, sent: 1, failed: 0 }]);
    expect((await core.profilesByIds([member])).map((p) => p.id)).toEqual([member]);

    const group = (await groupOf(club.id))!;
    const startsAt = new Date(Date.now() + 86_400_000);
    const meetup = await meetups.createMeetup({
      communityId: hubId,
      accessGroupId: group.id,
      title: 'Chapter 1',
      channelId: null,
      description: '',
      location: 'https://example.test/call',
      repeat: null,
      createdAt: new Date(),
      startsAt,
      endsAt: new Date(startsAt.getTime() + 3_600_000),
      timeZone: 'Europe/Berlin',
    });
    const date = { clubId: club.id, meetupId: meetup.id, occurrence: 0 };
    expect(await repo.claimClubReminders(date, [member])).toEqual([member]);
    expect(await repo.claimClubReminders(date, [member])).toEqual([]);
  });

  it('paid club (G44): bought, not joined; ends with access; not deleted while sold or held', async () => {
    const commerce = createCommerceRepo({ db: async () => fx.admin, admin: () => fx.admin });
    const paid = await core.createProduct({ spaceId: clubSpace, kind: 'club', slug: 'paid-club', title: 'Paid club' });
    await core.updateProduct(paid.id, { status: 'published' });
    const offer = await commerce.createOffer({ spaceId: clubSpace, slug: 'paid-club', title: 'Paid club', priceCents: 1000, currency: 'EUR' });
    await commerce.setOfferItems(offer.id, [{ productId: paid.id, accessGroupId: null }]);
    await commerce.updateOffer(offer.id, { status: 'published' });
    // The rule is for members; the service client may do more.
    const memberDb = await fx.signIn('member', member);
    const asMember = createClubRepo({ db: async () => memberDb, admin: () => fx.admin });
    await expect(asMember.joinClub(paid.id, member)).rejects.toThrow(CLUB_PAID);
    await expect(repo.deleteClub(paid.id)).rejects.toThrow(CLUB_IN_USE);

    const grant = await core.createGrant({ productId: paid.id, profileId: member, source: 'manual' });
    expect(await repo.clubMembers(paid.id)).toMatchObject([{ profileId: member, byGrant: true }]);
    await commerce.setOfferItems(offer.id, []);
    await expect(repo.deleteClub(paid.id)).rejects.toThrow(CLUB_IN_USE);
    await core.revokeGrant(grant.id);
    expect(await repo.clubMembers(paid.id)).toEqual([]);
    expect(await repo.dropEndedClubMembers()).toBeGreaterThanOrEqual(1);
    await repo.deleteClub(paid.id);
    expect(await core.product(paid.id)).toBeNull();
  });

  it('delete takes the group; other product kinds stay', async () => {
    const program = await core.createProduct({ spaceId: clubSpace, kind: 'program', slug: 'p', title: 'P' });
    await repo.deleteClub(program.id);
    expect(await core.product(program.id)).not.toBeNull();
    await repo.deleteClub(club.id);
    expect(await core.product(club.id)).toBeNull();
    expect(await groupOf(club.id)).toBeUndefined();
  });
});
