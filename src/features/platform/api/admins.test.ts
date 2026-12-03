import { beforeEach, describe, expect, it } from 'vitest';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { NO_ACCOUNT, platformAdmins, runAdminCommand } from './admins';

const me = SEED_IDS.platformAdmin;
let repo: FakeRepo;
beforeEach(() => {
  repo = createFakeRepo(seedDb(new Date('2026-12-03T12:00:00Z')));
});

const emails = async () => (await platformAdmins(repo)).map((p) => p.email);

describe('platform admins', () => {
  it('adds and removes an admin by email', async () => {
    expect(await runAdminCommand(repo, { op: 'addAdmin', email: 'alexander@example.test' }, me)).toEqual({ ok: true });
    expect(await emails()).toEqual(['alexander@example.test', 'platform@example.test']);
    expect(await runAdminCommand(repo, { op: 'removeAdmin', email: 'alexander@example.test' }, me)).toEqual({ ok: true });
    expect(await emails()).toEqual(['platform@example.test']);
  });

  it('explains an unknown email and self-removal', async () => {
    expect(await runAdminCommand(repo, { op: 'addAdmin', email: 'nobody@example.test' }, me)).toEqual({
      ok: false,
      error: 'invalid',
      message: NO_ACCOUNT,
    });
    expect(await runAdminCommand(repo, { op: 'removeAdmin', email: 'platform@example.test' }, me)).toEqual({
      ok: false,
      error: 'invalid',
      message: 'You cannot remove yourself.',
    });
    expect(await emails()).toEqual(['platform@example.test']);
  });
});
