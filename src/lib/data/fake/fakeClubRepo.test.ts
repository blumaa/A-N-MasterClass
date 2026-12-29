import { beforeEach, describe, expect, it } from 'vitest';
import { CLUB_IN_USE, CLUB_PAID } from '../errors';
import type { Product } from '../types';
import { createFakeRepo, type FakeRepo } from './fakeRepo';
import { SEED_IDS, seedDb } from './seed';

const NOW = new Date('2026-12-24T12:00:00Z');
const HUB = SEED_IDS.hubCommunity;
let repo: FakeRepo;
let club: Product;

const make = (slug: string, title: string) => repo.createProduct({ spaceId: SEED_IDS.natasha, kind: 'club', slug, title });
const groupOf = async (clubId: string) => (await repo.accessGroups(HUB)).find((g) => g.clubId === clubId);
const channelsOf = async (clubId: string) => {
  const group = await groupOf(clubId);
  return (await repo.channels(HUB)).filter((c) => c.accessGroupId === group?.id);
};

beforeEach(async () => {
  repo = createFakeRepo(seedDb(NOW));
  club = await make('book-club', 'Book club');
});

describe('clubs (G32)', () => {
  it('a new club gets its hub group and one channel; a space has many clubs beside its own group', async () => {
    const film = await make('film-club', 'Film club');
    await repo.createAccessGroup({ communityId: HUB, title: 'Natasha', spaceId: SEED_IDS.natasha });
    expect(await groupOf(club.id)).toMatchObject({ title: 'Book club', spaceId: SEED_IDS.natasha, isDefault: false });
    expect(await groupOf(film.id)).toMatchObject({ title: 'Film club' });
    expect((await channelsOf(club.id)).map((c) => c.title)).toEqual(['Book club']);
  });

  it('rename reaches the group, and the channel while it has the club name', async () => {
    await repo.updateProduct(club.id, { title: 'Reading club' });
    expect((await groupOf(club.id))?.title).toBe('Reading club');
    const [channel] = await channelsOf(club.id);
    expect(channel!.title).toBe('Reading club');
    await repo.updateChannel(channel!.id, { title: 'Chat corner' });
    await repo.updateProduct(club.id, { title: 'Novel club' });
    expect((await channelsOf(club.id)).map((c) => c.title)).toEqual(['Chat corner']);
  });

  it('join and leave, twice is fine', async () => {
    await repo.updateProduct(club.id, { status: 'published' });
    await repo.joinClub(club.id, SEED_IDS.student);
    await repo.joinClub(club.id, SEED_IDS.student);
    expect((await repo.clubMembers(club.id)).map((m) => m.profileId)).toEqual([SEED_IDS.student]);
    expect((await repo.clubsJoined(SEED_IDS.student)).map((m) => m.clubId)).toEqual([club.id]);
    await repo.leaveClub(club.id, SEED_IDS.student);
    await repo.leaveClub(club.id, SEED_IDS.student);
    expect(await repo.clubMembers(club.id)).toEqual([]);
  });

  it('nobody joins a draft club or a program', async () => {
    await expect(repo.joinClub(club.id, SEED_IDS.student)).rejects.toThrow('not a published club');
    await expect(repo.joinClub(SEED_IDS.program, SEED_IDS.student)).rejects.toThrow('not a published club');
  });

  it('delete removes the club, its members, group and channel; other products stay', async () => {
    await repo.updateProduct(club.id, { status: 'published' });
    await repo.joinClub(club.id, SEED_IDS.student);
    const group = (await groupOf(club.id))!;
    await repo.deleteClub(club.id);
    expect(await repo.product(club.id)).toBeNull();
    expect(await repo.accessGroup(group.id)).toBeNull();
    expect((await repo.channels(HUB)).some((c) => c.accessGroupId === group.id)).toBe(false);
    expect(await repo.clubsJoined(SEED_IDS.student)).toEqual([]);
    await repo.deleteClub(SEED_IDS.program);
    expect(await repo.product(SEED_IDS.program)).not.toBeNull();
  });

  it('member export lists clubs, erase leaves them', async () => {
    await repo.updateProduct(club.id, { status: 'published' });
    await repo.joinClub(club.id, SEED_IDS.student);
    expect(await repo.memberSpaceData(SEED_IDS.natasha, SEED_IDS.student)).toMatchObject({ clubs: [{ club: 'Book club' }] });
    await repo.eraseMemberSpace(SEED_IDS.natasha, SEED_IDS.student);
    expect(await repo.clubsJoined(SEED_IDS.student)).toEqual([]);
  });
});

describe('paid clubs (G44)', () => {
  const { student, assistant } = SEED_IDS;
  const PAST = new Date('2020-01-01T00:00:00Z');
  const give = (profileId = student) => repo.createGrant({ productId: club.id, profileId, source: 'manual' });
  const members = async () => (await repo.clubMembers(club.id)).map((m) => [m.profileId, m.byGrant]);
  let offerId: string;

  beforeEach(async () => {
    await repo.updateProduct(club.id, { status: 'published' });
    await repo.joinClub(club.id, assistant);
    offerId = (await repo.createOffer({ spaceId: SEED_IDS.natasha, slug: 'o', title: 'O', priceCents: 100, currency: 'EUR' })).id;
    await repo.setOfferItems(offerId, [{ productId: club.id, accessGroupId: null }]);
    await repo.updateOffer(offerId, { status: 'published' });
  });

  it('only buyers join; buying joins; earlier free members stay', async () => {
    await expect(repo.joinClub(club.id, student)).rejects.toThrow(CLUB_PAID);
    await give();
    expect(await members()).toEqual([[assistant, false], [student, true]]);
  });

  it('membership ends with the grant, and comes back when paid again', async () => {
    const grant = await give();
    await repo.setGrantExpiry(grant.id, PAST);
    expect(await members()).toEqual([[assistant, false]]);
    expect(await repo.clubsJoined(student)).toEqual([]);
    await repo.setGrantExpiry(grant.id, null);
    expect(await members()).toHaveLength(2);
  });

  it('who left while paying stays out on renewal, and may join again', async () => {
    const grant = await give();
    await repo.leaveClub(club.id, student);
    await repo.setGrantExpiry(grant.id, new Date('2099-01-01T00:00:00Z'));
    expect(await members()).toHaveLength(1);
    await repo.joinClub(club.id, student);
    expect(await members()).toHaveLength(2);
  });

  it('free again: an ended buyer joins as anyone', async () => {
    await repo.revokeGrant((await give()).id);
    await repo.updateOffer(offerId, { status: 'draft' });
    await repo.joinClub(club.id, student);
    expect(await members()).toContainEqual([student, false]);
  });

  it('the daily job drops ended memberships only', async () => {
    const grant = await give();
    expect(await repo.dropEndedClubMembers()).toBe(0);
    await repo.revokeGrant(grant.id);
    expect(await repo.dropEndedClubMembers()).toBe(1);
    expect(repo.db.clubMembers.map((m) => m.profileId)).toEqual([assistant]);
  });

  it('is not deleted while in an offer or held', async () => {
    await expect(repo.deleteClub(club.id)).rejects.toThrow(CLUB_IN_USE);
    await repo.setOfferItems(offerId, []);
    const grant = await give();
    await expect(repo.deleteClub(club.id)).rejects.toThrow(CLUB_IN_USE);
    await repo.revokeGrant(grant.id);
    await repo.deleteClub(club.id);
    expect(await repo.product(club.id)).toBeNull();
  });
});

describe('club emails', () => {
  const { student, assistant, natashaOwner } = SEED_IDS;
  const meeting = () => ({ clubId: club.id, meetupId: 'meet', occurrence: 2 });

  beforeEach(async () => {
    await repo.updateProduct(club.id, { status: 'published' });
    await repo.joinClub(club.id, student);
  });

  it('are on after joining; each kind goes off alone', async () => {
    expect(await repo.clubMembers(club.id)).toMatchObject([{ emailReminders: true, emailMessages: true }]);
    await repo.setClubEmails(club.id, student, { emailReminders: false });
    expect(await repo.clubMembers(club.id)).toMatchObject([{ emailReminders: false, emailMessages: true }]);
    await repo.setClubEmails(club.id, assistant, { emailReminders: false });
    expect(await repo.clubMembers(club.id)).toHaveLength(1);
  });

  it('are kept newest first, with counts once sent', async () => {
    const first = await repo.addClubEmail({ clubId: club.id, sentBy: natashaOwner, subject: 'One', body: 'Hi' });
    await repo.addClubEmail({ clubId: club.id, sentBy: natashaOwner, subject: 'Two', body: 'Hi' });
    await repo.finishClubEmail(first.id, { sent: 3, failed: 1 });
    expect(await repo.clubEmails(club.id)).toMatchObject([
      { subject: 'Two', sent: null, failed: null },
      { subject: 'One', sent: 3, failed: 1 },
    ]);
  });

  it('claims a reminder once per person and date; leaving forgets it', async () => {
    expect(await repo.claimClubReminders(meeting(), [student])).toEqual([student]);
    expect(await repo.claimClubReminders(meeting(), [student])).toEqual([]);
    expect(await repo.claimClubReminders({ ...meeting(), occurrence: 3 }, [student])).toEqual([student]);
    await repo.leaveClub(club.id, student);
    expect(repo.db.clubRemindersSent).toEqual([]);
  });

  it('are part of member data, and lose their sender when that person is erased', async () => {
    await repo.addClubEmail({ clubId: club.id, sentBy: student, subject: 'One', body: 'Hi' });
    await repo.claimClubReminders(meeting(), [student]);
    expect(await repo.memberSpaceData(SEED_IDS.natasha, student)).toMatchObject({
      clubs: [{ club: 'Book club', email_reminders: true, email_messages: true }],
      club_reminders: [{ occurrence: 2 }],
      club_emails_sent: [{ club: 'Book club', subject: 'One' }],
    });
    await repo.eraseMemberSpace(SEED_IDS.natasha, student);
    expect(repo.db.clubRemindersSent).toEqual([]);
    expect(await repo.clubEmails(club.id)).toMatchObject([{ sentBy: null }]);
  });
});
