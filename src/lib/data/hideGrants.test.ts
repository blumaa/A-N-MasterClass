import { describe, expect, it } from 'vitest';
import { createFakeRepo } from './fake/fakeRepo';
import { SEED_IDS, seedDb } from './fake/seed';
import { hideGrants } from './hideGrants';

const NOW = new Date('2026-11-10T12:00:00Z');
const { alexander, program, student } = SEED_IDS;

describe('hideGrants', () => {
  const repo = createFakeRepo(seedDb(NOW));

  it('the hidden person holds nothing', async () => {
    const r = hideGrants(repo, async () => student);
    expect(await r.grants(alexander, student, NOW)).toEqual([]);
    expect(await r.activeGrant(program, student, NOW)).toBeNull();
  });

  it('others keep theirs', async () => {
    for (const hidden of [null, SEED_IDS.assistant]) {
      const r = hideGrants(repo, async () => hidden);
      expect(await r.grants(alexander, student, NOW)).not.toEqual([]);
      expect(await r.activeGrant(program, student, NOW)).not.toBeNull();
    }
  });
});
