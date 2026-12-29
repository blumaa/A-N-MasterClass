import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resolveViewer } from '@/lib/auth/viewer';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import type { Mail } from '@/lib/email/mail';
import { clubEmailToken, readClubEmailToken, type ClubMailer, type ClubMailerOf } from './clubMail';
import { clubEmailing, emailClub, NOT_SET_UP, type EmailClubCommand } from './emailClub';
import { sendClubReminders, type ReminderDate } from './reminders';
import { clubEmailChoice, stopClubEmail } from './unsubscribe';

const NOW = new Date('2026-12-25T12:00:00Z');
const SECRET = 's'.repeat(32);
const { natasha, natashaOwner, student, assistant } = SEED_IDS;
let repo: FakeRepo;
let clubId: string;
let mails: Mail[];
let mailer: ClubMailer;
const mailerOf: ClubMailerOf = async (organizationId) => (organizationId === SEED_IDS.hub ? mailer : null);

const as = async (id: string | null, space = 'natasha') => (await resolveViewer(repo, space, id))!;
const email = async (op: EmailClubCommand['op'] = 'send', who: string | null = natashaOwner, m: ClubMailer | null = mailer, space?: string) =>
  emailClub(repo, repo, await as(who, space), { op, clubId, subject: 'New book', body: 'We read https://example.test/book.' }, m);
const addressOf = async (id: string) => (await repo.profile(id))!.email;

beforeEach(async () => {
  repo = createFakeRepo(seedDb(NOW));
  clubId = (await repo.createProduct({ spaceId: natasha, kind: 'club', slug: 'book-club', title: 'Book club' })).id;
  await repo.updateProduct(clubId, { status: 'published' });
  for (const id of [student, assistant]) await repo.joinClub(clubId, id);
  mails = [];
  mailer = { organization: { name: 'Hub', origin: 'https://hub.test' }, secret: SECRET, send: async (m) => void mails.push(m) };
});

describe('emailClub', () => {
  it('one email per member who wants messages, with links to the club and to stop', async () => {
    await repo.setClubEmails(clubId, assistant, { emailMessages: false });
    expect(await email()).toEqual({ ok: true, message: 'Sent to 1 member' });
    expect(mails.map((m) => m.to)).toEqual([await addressOf(student)]);
    const [mail] = mails;
    expect(mail).toMatchObject({ subject: 'New book' });
    expect(mail!.fromName).toMatch(/ \(Hub\)$/);
    expect(mail!.text).toContain('Open club: https://hub.test/open/natasha?next=%2Fclubs%2Fbook-club');
    const token = clubEmailToken({ clubId, profileId: student, kind: 'messages' }, SECRET);
    expect(mail!.text).toContain(`https://hub.test/unsubscribe?token=${token}`);
    expect(mail!.unsubscribeUrl).toBe(`https://hub.test/api/club-emails/unsubscribe?token=${token}`);
  });

  it('keeps what was sent, by whom and to how many', async () => {
    vi.spyOn(console, 'error').mockImplementationOnce(() => {});
    const refused = await addressOf(assistant);
    const send = async (m: Mail) => {
      if (m.to === refused) throw new Error('no such mailbox');
    };
    expect(await email('send', natashaOwner, { ...mailer, send })).toEqual({ ok: true, message: 'Sent to 1 member, 1 not sent' });
    const owner = await as(natashaOwner);
    expect(await clubEmailing(repo, owner, clubId)).toMatchObject({
      recipients: 2,
      sent: [{ subject: 'New book', sent: 1, failed: 1, by: owner.displayName }],
    });
  });

  it('test: only to the sender, without a stop link, not kept', async () => {
    expect(await email('test')).toMatchObject({ ok: true });
    expect(mails).toHaveLength(1);
    expect(mails[0]!.to).toBe(await addressOf(natashaOwner));
    expect(mails[0]!.unsubscribeUrl).toBeUndefined();
    expect(mails[0]!.text).not.toContain('/unsubscribe');
    expect(await repo.clubEmails(clubId)).toEqual([]);
  });

  it('refuses members, visitors and other spaces; nothing goes out', async () => {
    expect(await email('send', student)).toEqual({ ok: false, error: 'forbidden' });
    expect(await email('send', null)).toEqual({ ok: false, error: 'forbidden' });
    expect(await email('send', SEED_IDS.alexanderOwner, mailer, 'alexander')).toEqual({ ok: false, error: 'not_found' });
    expect(await clubEmailing(repo, await as(student), clubId)).toBeNull();
    expect(mails).toEqual([]);
  });

  it('says why it cannot send: not set up, draft, nobody', async () => {
    expect(await email('send', natashaOwner, null)).toMatchObject({ message: NOT_SET_UP });
    await repo.updateProduct(clubId, { status: 'draft' });
    expect(await email()).toMatchObject({ message: expect.stringContaining('Publish the club first') });
    await repo.updateProduct(clubId, { status: 'published' });
    for (const id of [student, assistant]) await repo.setClubEmails(clubId, id, { emailMessages: false });
    expect(await email()).toMatchObject({ message: 'No member wants club messages right now.' });
    expect(await repo.clubEmails(clubId)).toEqual([]);
  });
});

describe('sendClubReminders', () => {
  let date: ReminderDate;
  beforeEach(async () => {
    const group = (await repo.accessGroups(SEED_IDS.hubCommunity)).find((g) => g.clubId === clubId)!;
    const startsAt = new Date('2026-12-26T18:00:00Z');
    const { id } = await repo.createMeetup({
      communityId: SEED_IDS.hubCommunity,
      accessGroupId: group.id,
      channelId: null,
      title: 'Chapter 1',
      description: '',
      location: 'https://zoom.test/secret',
      timeZone: 'Europe/Berlin',
      startsAt,
      endsAt: new Date('2026-12-26T19:00:00Z'),
      createdAt: NOW,
      repeat: null,
    });
    date = { clubId, meetupId: id, occurrence: 0, key: id, title: 'Chapter 1', startsAt, timeZone: 'Europe/Berlin' };
  });

  it('members with reminders on, in the meeting zone, never the video link', async () => {
    await repo.setClubEmails(clubId, assistant, { emailReminders: false });
    expect(await sendClubReminders(repo, mailerOf, [date])).toEqual({ sent: 1, failed: 0 });
    expect(mails[0]).toMatchObject({ to: await addressOf(student), subject: 'Book club: Chapter 1' });
    expect(mails[0]!.text).toContain('7:00 PM');
    expect(mails[0]!.text).toContain('opens 15 minutes before');
    expect(mails[0]!.text).toContain(encodeURIComponent(`/clubs/book-club/meetings/${date.key}`));
    expect(mails[0]!.text).not.toContain('zoom.test');
  });

  it('a second call sends nothing again', async () => {
    expect(await sendClubReminders(repo, mailerOf, [date])).toEqual({ sent: 2, failed: 0 });
    expect(await sendClubReminders(repo, mailerOf, [date])).toEqual({ sent: 0, failed: 0 });
  });

  it('organization that cannot send: none, and not marked as sent', async () => {
    expect(await sendClubReminders(repo, async () => null, [date])).toEqual({ sent: 0, failed: 0 });
    expect(await sendClubReminders(repo, mailerOf, [date])).toEqual({ sent: 2, failed: 0 });
  });

  it('draft club: none', async () => {
    await repo.updateProduct(clubId, { status: 'draft' });
    expect(await sendClubReminders(repo, mailerOf, [date])).toEqual({ sent: 0, failed: 0 });
  });
});

describe('stop link', () => {
  const token = () => clubEmailToken({ clubId, profileId: student, kind: 'reminders' }, SECRET);

  it('turns off that one kind; twice is fine', async () => {
    expect(await clubEmailChoice(repo, token(), SECRET)).toEqual({ club: 'Book club', label: 'Meeting reminders', on: true });
    expect([await stopClubEmail(repo, token(), SECRET), await stopClubEmail(repo, token(), SECRET)]).toEqual([true, true]);
    expect(await clubEmailChoice(repo, token(), SECRET)).toMatchObject({ on: false });
    expect((await repo.clubsJoined(student))[0]).toMatchObject({ emailReminders: false, emailMessages: true });
  });

  it('left the club: already off', async () => {
    await repo.leaveClub(clubId, student);
    expect(await clubEmailChoice(repo, token(), SECRET)).toMatchObject({ on: false });
  });

  it('bad link: refused', async () => {
    expect(readClubEmailToken('nope', SECRET)).toBeNull();
    expect(await clubEmailChoice(repo, 'nope', SECRET)).toBeNull();
    expect(await stopClubEmail(repo, token(), 'o'.repeat(32))).toBe(false);
  });
});
