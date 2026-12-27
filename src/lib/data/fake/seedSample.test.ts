import { describe, expect, it } from 'vitest';
import { cheapestOffers } from '@/lib/commerce/cheapestOffers';
import { createFakeRepo } from './fakeRepo';
import { SEED_IDS, seedDb } from './seed';
import { SAMPLE_IDS, seedSample } from './seedSample';

const NOW = new Date('2026-06-01T10:00:00Z');
const repo = createFakeRepo(seedSample(seedDb(NOW), NOW));
const { student, hub } = SEED_IDS;

describe('seedSample', () => {
  it('sells every program and the coaching; the club is free', async () => {
    const offers = await cheapestOffers(repo, SEED_IDS.alexander);
    const { program, patterns, coaching } = SEED_IDS;
    expect([program, patterns, coaching, SAMPLE_IDS.club].map((id) => offers.get(id)?.priceCents)).toEqual([12_000, 2_500, 30_000, undefined]);
  });

  it('has a newcomer with nothing yet', async () => {
    expect(await repo.clubsJoined(SAMPLE_IDS.newcomer)).toEqual([]);
    expect((await repo.personProfile(hub, SAMPLE_IDS.newcomer))?.displayName).toBe('Kim');
  });

  it('gives Robin a club with two coming meetings and a message', async () => {
    expect((await repo.clubsJoined(student)).map((c) => c.clubId)).toEqual([SAMPLE_IDS.club]);
    expect(repo.db.meetups.every((m) => m.startsAt > NOW)).toBe(true);
    expect(await repo.dmThreads(student)).toHaveLength(1);
  });

  it('no id is used twice', () => {
    const { db } = repo;
    for (const rows of [db.products, db.offers, db.channels, db.accessGroups, db.posts, db.comments, db.messages, db.meetups]) {
      expect(new Set(rows.map((r) => r.id)).size).toBe(rows.length);
    }
  });
});
