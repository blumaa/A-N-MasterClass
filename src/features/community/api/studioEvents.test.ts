import { beforeEach, describe, expect, it } from 'vitest';
import { resolveViewer } from '@/lib/auth/viewer';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { editEvents, studioClubEvents, studioEvents, studioMeetup, type EventsCommand } from './studioEvents';

const NOW = new Date('2026-11-10T12:00:00Z');
const HOUR = 3_600_000;
const at = (h: number) => new Date(NOW.getTime() + h * HOUR);
let repo: FakeRepo;

beforeEach(() => {
  repo = createFakeRepo(seedDb(NOW));
});

const as = async (who: string) => (await resolveViewer(repo, 'alexander', who))!;
const run = async (who: string, cmd: EventsCommand) => editEvents(repo, await as(who), cmd, NOW);
const OWNER = SEED_IDS.alexanderOwner;
const CHALLENGE = {
  op: 'createChallenge',
  communityId: SEED_IDS.community,
  accessGroupId: SEED_IDS.members,
  title: 'Tie a day',
  description: '',
  prize: null,
  startsAt: at(1),
  endsAt: at(48),
  showBeforeStart: true,
} as const;
const MEETUP = {
  op: 'createMeetup',
  communityId: SEED_IDS.community,
  accessGroupId: SEED_IDS.members,
  channelId: null,
  title: 'Q&A',
  description: '',
  location: 'https://zoom.us/j/1',
  timeZone: 'Europe/Berlin',
  startsAt: at(24),
  endsAt: at(25),
  repeat: null,
} as const;
const idOf = (r: Awaited<ReturnType<typeof run>>): string => {
  if (!r.ok || !r.id) throw new Error(`expected id, got ${JSON.stringify(r)}`);
  return r.id;
};

describe('editEvents', () => {
  it('creates, updates and deletes challenges', async () => {
    const id = idOf(await run(OWNER, CHALLENGE));
    expect((await repo.challenge(id))?.createdAt).toEqual(NOW);
    expect(await run(OWNER, { op: 'updateChallenge', challengeId: id, patch: { title: 'Two a day' } })).toEqual({ ok: true });
    expect((await repo.challenge(id))?.title).toBe('Two a day');
    expect(await run(OWNER, { op: 'deleteChallenge', challengeId: id })).toEqual({ ok: true });
    expect(await repo.challenge(id)).toBeNull();
  });

  it('creates, updates and deletes meetups', async () => {
    const id = idOf(await run(OWNER, MEETUP));
    expect(await run(OWNER, { op: 'updateMeetup', meetupId: id, patch: { replayVimeoId: '123' } })).toEqual({ ok: true });
    expect((await repo.meetup(id))?.replayVimeoId).toBe('123');
    expect(await run(OWNER, { op: 'deleteMeetup', meetupId: id })).toEqual({ ok: true });
    expect(await repo.meetup(id)).toBeNull();
  });

  it('maps constraint violations to invalid', async () => {
    expect(await run(OWNER, { ...CHALLENGE, endsAt: at(0) })).toMatchObject({ ok: false, error: 'invalid' });
    expect(await run(OWNER, { ...MEETUP, location: 'http://x' })).toMatchObject({ ok: false, error: 'invalid' });
  });

  it('refuses viewers without products.edit and communities out of reach', async () => {
    expect(await run(SEED_IDS.student, CHALLENGE)).toEqual({ ok: false, error: 'forbidden' });
    expect(await run(SEED_IDS.assistant, CHALLENGE)).toEqual({ ok: false, error: 'not_found' });
    expect(await run(OWNER, { op: 'deleteMeetup', meetupId: 'nope' })).toEqual({ ok: false, error: 'not_found' });
  });
});

describe('occurrence ops', () => {
  it('edits and cancels occurrences of a meetup the viewer can edit', async () => {
    const id = idOf(await run(OWNER, { ...MEETUP, repeat: { freq: 'daily', every: 1, days: [], count: 3, until: null } }));
    const edit = { op: 'editOccurrence', meetupId: id, occurrence: 1, scope: 'this', patch: { title: 'Two' } } as const;
    expect(await run(OWNER, edit)).toEqual({ ok: true, id });
    expect(await run(OWNER, { op: 'cancelOccurrence', meetupId: id, occurrence: 2, scope: 'this' })).toEqual({ ok: true, id });
    expect(await run(OWNER, { ...edit, occurrence: 2 })).toMatchObject({ ok: false, error: 'invalid' });
    expect(await run(SEED_IDS.assistant, edit)).toEqual({ ok: false, error: 'not_found' });
    const view = await studioMeetup(repo, await as(OWNER), id, NOW);
    expect(view?.upcoming.map((o) => [o.title, o.cancelled])).toEqual([
      ['Q&A', false],
      ['Two', false],
      ['Q&A', true],
    ]);
    expect(await studioMeetup(repo, await as(SEED_IDS.student), id, NOW)).toBeNull();
  });
});

describe('studioEvents', () => {
  it('lists groups, channels, challenges with entry counts and meetups with RSVP counts', async () => {
    const c = idOf(await run(OWNER, CHALLENGE));
    const m = idOf(await run(OWNER, MEETUP));
    await repo.setRsvp(m, 0, SEED_IDS.student, true, NOW);
    const view = await studioEvents(repo, await as(OWNER), SEED_IDS.community);
    expect(view?.groups.map((g) => g.id)).toContain(SEED_IDS.members);
    expect(view?.channels.length).toBeGreaterThan(0);
    expect(view?.challenges.map((x) => [x.id, x.entryCount])).toEqual([[c, 0]]);
    expect(view?.meetups.map((x) => [x.id, x.rsvpCount])).toEqual([[m, 1]]);
    expect(await studioEvents(repo, await as(SEED_IDS.student), SEED_IDS.community)).toBeNull();
  });
});

describe('club meetings (G32)', () => {
  const ON = async (slug: string, who: string) => (await resolveViewer(repo, slug, who))!;
  const natasha = () => ON('natasha', SEED_IDS.natashaOwner);
  let clubId: string;
  let meeting: EventsCommand & { op: 'createMeetup' };

  beforeEach(async () => {
    clubId = (await repo.createProduct({ spaceId: SEED_IDS.natasha, kind: 'club', slug: 'book-club', title: 'Book club' })).id;
    const club = (await studioClubEvents(repo, await natasha(), clubId))!;
    meeting = { ...MEETUP, title: 'Chapter 1', communityId: club.communityId, accessGroupId: club.groupId, channelId: club.channels[0]!.id };
  });

  it('staff of the space list the club channel and meetings, nobody else', async () => {
    const id = idOf(await editEvents(repo, await natasha(), meeting, NOW));
    await repo.setRsvp(id, 0, SEED_IDS.student, true, NOW);
    const view = await studioClubEvents(repo, await natasha(), clubId);
    expect(view?.channels.map((c) => c.title)).toEqual(['Book club']);
    expect(view?.meetups.map((m) => [m.title, m.rsvpCount])).toEqual([['Chapter 1', 1]]);
    expect(await studioClubEvents(repo, await ON('natasha', SEED_IDS.student), clubId)).toBeNull();
    expect(await studioClubEvents(repo, await ON('alexander', OWNER), clubId)).toBeNull();
    expect(await studioClubEvents(repo, await natasha(), 'nope')).toBeNull();
  });

  it('staff of the space create, edit, cancel and delete them; other spaces cannot', async () => {
    const other = await ON('alexander', OWNER);
    expect(await editEvents(repo, other, meeting, NOW)).toEqual({ ok: false, error: 'not_found' });
    const id = idOf(await editEvents(repo, await natasha(), { ...meeting, repeat: { freq: 'weekly', every: 1, days: [], count: 3, until: null } }, NOW));
    const cancel = { op: 'cancelOccurrence', meetupId: id, occurrence: 1, scope: 'this' } as const;
    expect(await editEvents(repo, other, cancel, NOW)).toEqual({ ok: false, error: 'not_found' });
    expect(await studioMeetup(repo, other, id, NOW)).toBeNull();
    expect(await editEvents(repo, await natasha(), cancel, NOW)).toMatchObject({ ok: true });
    expect((await studioMeetup(repo, await natasha(), id, NOW))?.upcoming.map((o) => o.cancelled)).toEqual([false, true, false]);
    expect(await editEvents(repo, await natasha(), { op: 'updateMeetup', meetupId: id, patch: { title: 'Two' } }, NOW)).toEqual({ ok: true });
    expect(await editEvents(repo, await natasha(), { op: 'deleteMeetup', meetupId: id }, NOW)).toEqual({ ok: true });
  });

  it('opens meetings only: no challenges, no meetups of the whole community', async () => {
    const { op: _op, channelId: _channel, location: _location, timeZone: _zone, repeat: _repeat, ...rest } = meeting;
    const challenge = { op: 'createChallenge', prize: null, showBeforeStart: true, ...rest } as const;
    expect(await editEvents(repo, await natasha(), challenge, NOW)).toEqual({ ok: false, error: 'not_found' });
    expect(await editEvents(repo, await natasha(), { ...meeting, accessGroupId: SEED_IDS.hubMembers }, NOW)).toEqual({ ok: false, error: 'not_found' });
  });
});
