import { beforeEach, describe, expect, it } from 'vitest';
import { HUB_SLUG } from '@/config/platform';
import { myThings } from '@/features/platform/api/myThings';
import { resolveViewer } from '@/lib/auth/viewer';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { homeDates } from './dates';

const NOW = new Date();
const DAY = 86_400_000;
const at = (days: number, plus = 0) => new Date(NOW.getTime() + days * DAY + plus);
let repo: FakeRepo;
let meetingId: string;

async function dates(range: { from: Date; to: Date } | null, who: string = SEED_IDS.student) {
  const viewer = (await resolveViewer(repo, HUB_SLUG, who))!;
  const mine = await myThings(repo, { organizationId: SEED_IDS.hub, platformOrigin: 'http://localhost:3000', profileId: who, now: NOW });
  return homeDates(repo, viewer, mine, range, NOW);
}

beforeEach(async () => {
  repo = createFakeRepo(seedDb(NOW));
  const { id } = await repo.createProduct({ spaceId: SEED_IDS.natasha, kind: 'club', slug: 'book', title: 'Book club' });
  await repo.updateProduct(id, { status: 'published' });
  await repo.joinClub(id, SEED_IDS.student);
  const group = (await repo.accessGroups(SEED_IDS.hubCommunity)).find((g) => g.clubId === id)!;
  const meeting = await repo.createMeetup({
    communityId: SEED_IDS.hubCommunity,
    accessGroupId: group.id,
    channelId: null,
    title: 'Chapter 1',
    description: '',
    location: 'https://zoom.us/j/1',
    timeZone: 'UTC',
    startsAt: at(2),
    endsAt: at(2, 3_600_000),
    createdAt: NOW,
    repeat: null,
  });
  meetingId = meeting.id;
  await repo.setRsvp(meetingId, 0, SEED_IDS.student, true, NOW);
  const session = {
    id: 's1',
    productId: SEED_IDS.coaching,
    spaceId: SEED_IDS.alexander,
    clientId: SEED_IDS.student,
    title: 'First session',
    startsAt: at(1),
    endsAt: at(1, 3_600_000),
    status: 'scheduled' as const,
    agenda: '',
    location: null,
    googleEventId: null,
    createdAt: NOW,
    cancelledAt: null,
  };
  repo.db.coachingSessions = [session, { ...session, id: 's0', title: 'Over', startsAt: at(-1), endsAt: at(-1, 3_600_000) }];
});

describe('homeDates', () => {
  it('coming up: club meetings and coaching of all spaces, soonest first, linked into their space', async () => {
    expect(await dates(null)).toMatchObject([
      { kind: 'coaching', title: 'First session', of: 'Private Coaching', space: 'Alexander', going: null },
      {
        kind: 'club',
        title: 'Chapter 1',
        of: 'Book club',
        space: 'Natasha',
        going: true,
        href: `/open/natasha?next=${encodeURIComponent(`/clubs/book/meetings/${meetingId}`)}`,
      },
    ]);
  });

  it('a range takes what starts in it, past dates too', async () => {
    expect((await dates({ from: at(-2), to: at(1, 1) })).map((d) => d.title)).toEqual(['Over', 'First session']);
    expect(await dates({ from: at(5), to: at(9) })).toEqual([]);
  });

  it('shows nothing of others', async () => {
    expect(await dates(null, SEED_IDS.assistant)).toEqual([]);
  });
});
