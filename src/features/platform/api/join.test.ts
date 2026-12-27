import { beforeEach, describe, expect, it } from 'vitest';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { seedDb, SEED_IDS } from '@/lib/data/fake/seed';
import type { Space } from '@/lib/data/types';
import { joinHub } from './join';

const NOW = new Date('2026-12-14T12:00:00Z');
let repo: FakeRepo;
let hub: Space;

beforeEach(() => {
  repo = createFakeRepo(seedDb(NOW));
  hub = repo.db.spaces.find((s) => s.id === SEED_IDS.hub)!;
});

describe('join an organization (G29)', () => {
  it('new email: account, hub profile and contact', async () => {
    const result = await joinHub(repo, hub, 'new@example.com');
    if (!result.ok) throw new Error('expected ok');
    const profile = await repo.profileByEmail('new@example.com');
    expect(result.profileId).toBe(profile?.id);
    expect(repo.db.spaceProfiles.some((p) => p.spaceId === SEED_IDS.hub && p.profileId === result.profileId)).toBe(true);
    const contact = repo.db.contacts.find((c) => c.email === 'new@example.com');
    expect([contact?.spaceId, contact?.profileId]).toEqual([SEED_IDS.hub, result.profileId]);
  });

  it('known email: no new account, sign in instead', async () => {
    await repo.createProfile('known@example.com');
    const before = repo.db.spaceProfiles.length;
    expect(await joinHub(repo, hub, 'known@example.com')).toEqual({ ok: false, reason: 'exists' });
    expect(repo.db.spaceProfiles.length).toBe(before);
  });
});
