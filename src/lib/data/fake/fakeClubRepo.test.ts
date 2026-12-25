import { beforeEach, describe, expect, it } from 'vitest';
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

  it('clubs are not sold in offers', async () => {
    const offer = await repo.createOffer({ spaceId: SEED_IDS.natasha, slug: 'o', title: 'O', priceCents: 100, currency: 'EUR' });
    await expect(repo.setOfferItems(offer.id, [{ productId: club.id, accessGroupId: null }])).rejects.toThrow('clubs are not sold in offers');
  });

  it('member export lists clubs, erase leaves them', async () => {
    await repo.updateProduct(club.id, { status: 'published' });
    await repo.joinClub(club.id, SEED_IDS.student);
    expect(await repo.memberSpaceData(SEED_IDS.natasha, SEED_IDS.student)).toMatchObject({ clubs: [{ club: 'Book club' }] });
    await repo.eraseMemberSpace(SEED_IDS.natasha, SEED_IDS.student);
    expect(await repo.clubsJoined(SEED_IDS.student)).toEqual([]);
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
