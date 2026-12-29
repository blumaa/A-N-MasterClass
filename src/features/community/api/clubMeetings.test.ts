import { beforeEach, describe, expect, it } from 'vitest';
import { resolveViewer } from '@/lib/auth/viewer';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import type { NewMeetup } from '@/lib/data/repo';
import { clubChannelPath, clubDates, clubMeetingDates, clubScope, clubsMeetings } from './clubMeetings';
import { meetupCommand, meetupItem, meetupsBetween, meetupSeries, nearMeetups } from './meetups';

// Real clock: leaving a club compares with now.
const NOW = new Date();
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const at = (ms: number) => new Date(NOW.getTime() + ms);
let repo: FakeRepo;
let book: string;
let film: string;

const as = async (id: string | null) => (await resolveViewer(repo, 'natasha', id))!;
const scope = async (id: string | null, clubId = book) => clubScope(repo, await as(id), clubId, NOW);
const groupOf = async (clubId: string) => (await repo.accessGroups(SEED_IDS.hubCommunity)).find((g) => g.clubId === clubId)!.id;

async function club(slug: string) {
  const { id } = await repo.createProduct({ spaceId: SEED_IDS.natasha, kind: 'club', slug, title: slug });
  await repo.updateProduct(id, { status: 'published' });
  return id;
}
const meeting = async (clubId: string, extra: Partial<NewMeetup> = {}) =>
  repo.createMeetup({
    communityId: SEED_IDS.hubCommunity,
    accessGroupId: await groupOf(clubId),
    channelId: null,
    title: 'Chapter 1',
    description: '',
    location: 'https://zoom.us/j/1',
    timeZone: 'UTC',
    startsAt: at(DAY),
    endsAt: at(DAY + HOUR),
    createdAt: NOW,
    repeat: null,
    ...extra,
  });

beforeEach(async () => {
  repo = createFakeRepo(seedDb(NOW));
  [book, film] = [await club('book'), await club('film')];
  await repo.joinClub(book, SEED_IDS.student);
});

describe('clubScope', () => {
  it('opens for joined members and staff of the space, not for others', async () => {
    expect(await scope(SEED_IDS.student)).not.toBeNull();
    expect(await scope(SEED_IDS.natashaOwner)).not.toBeNull();
    expect(await scope(SEED_IDS.student, film)).toBeNull();
    expect(await scope(SEED_IDS.assistant)).toBeNull();
    expect(await scope(null)).toBeNull();
  });

  it('shows the meetings of this club only', async () => {
    await repo.joinClub(film, SEED_IDS.student);
    const [mine, other] = [await meeting(book), await meeting(film)];
    for (const who of [SEED_IDS.student, SEED_IDS.natashaOwner]) {
      const s = (await scope(who))!;
      const list = nearMeetups((await meetupSeries(repo, s.viewer, s.community, s.access, NOW))!);
      expect(list.upcoming.map((m) => m.id)).toEqual([mine.id]);
      expect(await meetupItem(repo, s.viewer, s.community, s.access, other.id, NOW)).toBeNull();
    }
  });

  it('links to the club channel, null once it is deleted', async () => {
    const s = (await scope(SEED_IDS.student))!;
    const channel = (await repo.channels(SEED_IDS.hubCommunity)).find((c) => c.accessGroupId === s.groupId)!;
    expect(await clubChannelPath(repo, s)).toBe(`/community/${s.community.slug}/channels/${channel.id}`);
    await repo.deleteChannel(channel.id);
    expect(await clubChannelPath(repo, s)).toBeNull();
  });
});

describe('RSVP from the space', () => {
  it('works for members; leaving drops coming RSVPs, keeps past ones', async () => {
    const [next, over] = [await meeting(book), await meeting(book, { startsAt: at(-2 * HOUR), endsAt: at(-HOUR) })];
    const rsvp = async (who: string) => meetupCommand(repo, await as(who), { op: 'rsvp', meetupId: next.id, occurrence: 0, on: true }, NOW);
    expect(await rsvp(SEED_IDS.assistant)).toMatchObject({ error: 'not_found' });
    expect(await rsvp(SEED_IDS.student)).toEqual({ ok: true });
    await repo.setRsvp(over.id, 0, SEED_IDS.student, true, at(-3 * HOUR));
    await repo.leaveClub(book, SEED_IDS.student);
    expect(await repo.meetupRsvps(next.id)).toEqual([]);
    expect(await repo.meetupRsvps(over.id)).toHaveLength(1);
  });
});

describe('meetupsBetween', () => {
  it('lists what starts in the range: moved dates where they are now, cancelled ones gone', async () => {
    const weekly = { freq: 'weekly', every: 1, days: [], count: 6, until: null } as const;
    const m = await meeting(book, { repeat: { ...weekly, days: [] } });
    const edit = { meetupId: m.id, title: null, description: null, startsAt: null, endsAt: null, replayVimeoId: null, cancelled: false };
    await repo.setMeetupOccurrence({ ...edit, occurrence: 1, cancelled: true });
    await repo.setMeetupOccurrence({ ...edit, occurrence: 5, startsAt: at(3 * DAY), endsAt: at(3 * DAY + HOUR) });
    const s = (await scope(SEED_IDS.student))!;
    const series = (await meetupSeries(repo, s.viewer, s.community, s.access, NOW))!;
    expect(meetupsBetween(series, NOW, at(16 * DAY)).map((i) => i.occurrence)).toEqual([0, 5, 2]);
    expect(meetupsBetween(series, at(30 * DAY), at(60 * DAY))).toEqual([]);
  });
});

describe('clubDates', () => {
  it('one month of the club in the viewer zone, else in the zone of the meetings', async () => {
    const startsAt = new Date('2030-01-31T23:30:00Z');
    await meeting(book, { startsAt, endsAt: new Date('2030-02-01T00:30:00Z') });
    const s = (await scope(SEED_IDS.student))!;
    const dates = async (month: string, viewerZone: string | null) => (await clubDates(repo, s, { month, viewerZone, now: NOW }))!;
    expect(await dates('2030-01', null)).toMatchObject({ timeZone: 'UTC', month: { key: '2030-01' }, items: [{ title: 'Chapter 1' }] });
    expect((await dates('2030-01', 'Europe/Berlin')).items).toEqual([]);
    expect((await dates('2030-02', 'Europe/Berlin')).items).toHaveLength(1);
  });
});

describe('clubsMeetings', () => {
  it('meetings of the given clubs within reach, each traced to its club', async () => {
    const [mine] = [await meeting(book), await meeting(film)];
    const found = async (ids: string[]) => clubsMeetings(repo, await as(SEED_IDS.student), ids, NOW);
    const both = (await found([book, film]))!;
    const { upcoming } = nearMeetups(both.series);
    expect(upcoming.map((m) => m.id)).toEqual([mine.id]);
    expect(both.clubOf.get(upcoming[0]!.accessGroupId)).toBe(book);
    expect(await found([film])).toBeNull();
    expect(await found([])).toBeNull();
  });
});

describe('clubMeetingDates', () => {
  const dates = () => clubMeetingDates(repo, NOW, at(26 * HOUR));

  it('dates of all clubs in the window, soonest first; other groups left out', async () => {
    const chapter = await meeting(book);
    const reel = await meeting(film, { title: 'Reel', startsAt: at(HOUR), endsAt: at(2 * HOUR) });
    await meeting(book, { startsAt: at(3 * DAY), endsAt: at(3 * DAY + HOUR) });
    await meeting(book, { accessGroupId: SEED_IDS.hubMembers });
    expect(await dates()).toEqual([
      { clubId: film, meetupId: reel.id, occurrence: 0, key: reel.id, title: 'Reel', startsAt: at(HOUR), timeZone: 'UTC' },
      { clubId: book, meetupId: chapter.id, occurrence: 0, key: chapter.id, title: 'Chapter 1', startsAt: at(DAY), timeZone: 'UTC' },
    ]);
  });

  it('a date moved in counts, a cancelled one does not', async () => {
    const { id } = await meeting(book, { startsAt: at(-6 * DAY), endsAt: at(-6 * DAY + HOUR), repeat: { freq: 'weekly', every: 1, days: [], count: null, until: null } });
    const same = { title: null, description: null, startsAt: null, endsAt: null, replayVimeoId: null, cancelled: false };
    await repo.setMeetupOccurrence({ ...same, meetupId: id, occurrence: 1, cancelled: true });
    await repo.setMeetupOccurrence({ ...same, meetupId: id, occurrence: 3, startsAt: at(2 * HOUR), endsAt: at(3 * HOUR) });
    expect((await dates()).map((d) => d.occurrence)).toEqual([3]);
  });
});
