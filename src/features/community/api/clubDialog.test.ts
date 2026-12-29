import { beforeEach, describe, expect, it } from 'vitest';
import { resolveViewer } from '@/lib/auth/viewer';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import type { NewMeetup } from '@/lib/data/repo';
import type { Meetup } from '@/lib/data/types';
import { clubDialog, type DialogParams } from './clubDialog';
import { clubScope } from './clubMeetings';

const NOW = new Date();
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const at = (ms: number) => new Date(NOW.getTime() + ms);
let repo: FakeRepo;
let club: string;

const open = async (params: DialogParams) => {
  const viewer = (await resolveViewer(repo, 'natasha', SEED_IDS.natashaOwner))!;
  return clubDialog(repo, (await clubScope(repo, viewer, club, NOW))!, params, NOW);
};
const meeting = async (extra: Partial<NewMeetup> = {}): Promise<Meetup> => {
  const group = (await repo.accessGroups(SEED_IDS.hubCommunity)).find((g) => g.clubId === club)!;
  return repo.createMeetup({
    communityId: SEED_IDS.hubCommunity,
    accessGroupId: group.id,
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
};
const WEEKLY = { freq: 'weekly', every: 1, days: [], count: null, until: null } as const;

beforeEach(async () => {
  repo = createFakeRepo(seedDb(NOW));
  club = (await repo.createProduct({ spaceId: SEED_IDS.natasha, kind: 'club', slug: 'book', title: 'Book' })).id;
});

describe('clubDialog', () => {
  it('add: the picked day, with the join link of the newest meeting', async () => {
    expect(await open({ add: '2030-01-07' })).toEqual({ kind: 'add', date: '2030-01-07', location: '' });
    await meeting({ location: 'https://zoom.us/j/old', createdAt: at(-DAY) });
    await meeting({ location: 'https://zoom.us/j/new' });
    expect(await open({ add: '2030-01-07' })).toMatchObject({ location: 'https://zoom.us/j/new' });
  });

  it('edit: a one-off opens whole, a date of a series opens alone', async () => {
    const [once, weekly] = [await meeting(), await meeting({ repeat: { ...WEEKLY, days: [] } })];
    expect(await open({ edit: once.id })).toMatchObject({ kind: 'meeting', meetup: { id: once.id }, ended: false });
    expect(await open({ edit: `${weekly.id}_2` })).toMatchObject({ kind: 'date', meeting: { id: weekly.id, occurrence: 2 } });
    expect(await open({ series: weekly.id })).toMatchObject({ kind: 'meeting', meetup: { id: weekly.id } });
  });

  it('knows when a one-off is over (replay field)', async () => {
    const over = await meeting({ startsAt: at(-2 * HOUR), endsAt: at(-HOUR) });
    expect(await open({ edit: over.id })).toMatchObject({ kind: 'meeting', ended: true });
  });

  it('nothing to open: no params, bad day, unknown or foreign meeting', async () => {
    const other = (await repo.createProduct({ spaceId: SEED_IDS.natasha, kind: 'club', slug: 'film', title: 'Film' })).id;
    const group = (await repo.accessGroups(SEED_IDS.hubCommunity)).find((g) => g.clubId === other)!;
    const foreign = await meeting({ accessGroupId: group.id });
    for (const params of [{}, { add: 'soon' }, { add: '2030-02-31' }, { edit: 'nope' }, { edit: foreign.id }, { series: foreign.id }, { add: ['2030-01-07', 'x'] }])
      expect(await open(params)).toBeNull();
  });
});
