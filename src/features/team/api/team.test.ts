import { beforeEach, describe, expect, it } from 'vitest';
import { hashClaimToken } from '@/lib/auth/claimToken';
import { resolveViewer, type Viewer } from '@/lib/auth/viewer';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { runTeamCommand, studioTeam } from './team';

const NOW = new Date('2026-12-01T12:00:00Z');
let repo: FakeRepo;
beforeEach(() => {
  repo = createFakeRepo(seedDb(NOW));
});

const as = async (profileId: string | null): Promise<Viewer> => (await resolveViewer(repo, 'alexander', profileId))!;
const run = async (who: string, command: Parameters<typeof runTeamCommand>[2]) => runTeamCommand(repo, await as(who), command, NOW);
const invite = (email: string, role: 'admin' | 'assistant' | 'support' = 'support') =>
  ({ op: 'invite', email, displayName: 'Kim', role }) as const;

describe('studioTeam', () => {
  it('staff.manage only; owner first, then by role; owner and self are not editable', async () => {
    expect(await studioTeam(repo, await as(SEED_IDS.assistant))).toBeNull();
    expect(await studioTeam(repo, await as(SEED_IDS.student))).toBeNull();
    await repo.addMember({ spaceId: SEED_IDS.alexander, profileId: SEED_IDS.student, role: 'admin' });
    const rows = (await studioTeam(repo, await as(SEED_IDS.student)))!;
    expect(rows.map((r) => [r.displayName, r.role, r.editable])).toEqual([
      ['Alexander', 'owner', false],
      ['Robin (student)', 'admin', false],
      ['Sam (assistant)', 'assistant', true],
    ]);
  });
});

describe('runTeamCommand', () => {
  it('invites a new email: account, staff row, space profile and a one-time sign-in link', async () => {
    const result = await run(SEED_IDS.alexanderOwner, invite('kim@example.test', 'assistant'));
    expect(result).toMatchObject({ ok: true, claimToken: expect.any(String) });
    const kim = (await repo.profileByEmail('kim@example.test'))!;
    expect(await repo.member(SEED_IDS.alexander, kim.id)).toMatchObject({ role: 'assistant' });
    const token = result.ok ? result.claimToken! : '';
    expect(await repo.consumeClaimToken(SEED_IDS.alexander, hashClaimToken(token), NOW)).toMatchObject({ profileId: kim.id });
  });

  it('adds an existing account without a sign-in link (no takeover of an existing account)', async () => {
    expect(await run(SEED_IDS.alexanderOwner, invite('NATASHA@example.test'))).toEqual({ ok: true });
    expect(await repo.member(SEED_IDS.alexander, SEED_IDS.natashaOwner)).toMatchObject({ role: 'support' });
  });

  it('refuses without staff.manage, and twice for the same person', async () => {
    expect(await run(SEED_IDS.assistant, invite('kim@example.test'))).toEqual({ ok: false, error: 'forbidden' });
    expect(await run(SEED_IDS.alexanderOwner, invite('assistant@example.test'))).toEqual({
      ok: false,
      error: 'invalid',
      message: 'That person is already on the team.',
    });
  });

  it('changes a role and removes staff; never the owner or yourself', async () => {
    expect(await run(SEED_IDS.alexanderOwner, { op: 'setRole', profileId: SEED_IDS.assistant, role: 'admin' })).toEqual({ ok: true });
    expect(await repo.member(SEED_IDS.alexander, SEED_IDS.assistant)).toMatchObject({ role: 'admin' });
    expect(await run(SEED_IDS.assistant, { op: 'setRole', profileId: SEED_IDS.alexanderOwner, role: 'support' })).toMatchObject({
      ok: false,
      error: 'invalid',
    });
    expect(await run(SEED_IDS.assistant, { op: 'remove', profileId: SEED_IDS.assistant })).toMatchObject({ ok: false, error: 'invalid' });
    expect(await run(SEED_IDS.alexanderOwner, { op: 'remove', profileId: SEED_IDS.student })).toEqual({ ok: false, error: 'not_found' });
    expect(await run(SEED_IDS.alexanderOwner, { op: 'remove', profileId: SEED_IDS.assistant })).toEqual({ ok: true });
    expect(await repo.member(SEED_IDS.alexander, SEED_IDS.assistant)).toBeNull();
  });
});
