import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resolveViewer } from '@/lib/auth/viewer';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { FIDDLE_IDS, seedFiddle } from '@/lib/data/fake/seedFiddle';
import { mailbox, NEEDS_PASSWORD, REFUSED, saveMailbox, UNREACHABLE, type MailboxDeps } from './mailbox';

let repo: FakeRepo;
let tryOut: ReturnType<typeof vi.fn<MailboxDeps['tryOut']>>;
beforeEach(() => {
  repo = createFakeRepo(seedFiddle(seedDb(new Date('2026-12-27T12:00:00Z'))));
  tryOut = vi.fn<MailboxDeps['tryOut']>(async () => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

const as = (profileId: string | null, slug = 'discover') => resolveViewer(repo, slug, profileId);
const box = { address: 'new@example.com', host: 'mail.example.com', port: 465, password: 'pw' } as const;
const save = async (profileId: string, input: Parameters<typeof saveMailbox>[2] = box, slug?: string) =>
  saveMailbox({ repo, storedPassword: repo.organizationMailPassword, tryOut }, await as(profileId, slug), input);

describe('mailbox of an organization', () => {
  it('any admin connects it; the test email goes to that admin', async () => {
    expect(await save(SEED_IDS.natashaOwner)).toEqual({ ok: true });
    expect(tryOut).toHaveBeenCalledWith(expect.objectContaining({ address: 'new@example.com', password: 'pw' }), expect.objectContaining({ to: 'natasha@example.test' }));
    expect((await mailbox(repo, await as(SEED_IDS.alexanderOwner)))?.mail).toMatchObject({ address: 'new@example.com' });
  });

  it('nobody else sees or sets it: members, helpers, admins of another organization, from a space', async () => {
    for (const [who, slug] of [[SEED_IDS.student, 'discover'], [SEED_IDS.assistant, 'discover'], [FIDDLE_IDS.owner, 'discover'], [SEED_IDS.alexanderOwner, 'old-time-fiddle'], [SEED_IDS.alexanderOwner, 'alexander']] as const) {
      expect(await mailbox(repo, await as(who, slug))).toBeNull();
      expect(await save(who, box, slug)).toEqual({ ok: false, error: 'forbidden' });
    }
    expect(tryOut).not.toHaveBeenCalled();
  });

  it('keeps the password for the same mailbox, asks for it when server or address change', async () => {
    await save(SEED_IDS.alexanderOwner);
    expect(await save(SEED_IDS.alexanderOwner, { ...box, port: 587, password: null })).toEqual({ ok: true });
    expect(await repo.organizationMailPassword(SEED_IDS.hub)).toBe('pw');
    tryOut.mockClear();
    for (const other of [{ host: 'evil.example.com' }, { address: 'other@example.com' }]) {
      expect(await save(SEED_IDS.alexanderOwner, { ...box, password: null, ...other })).toMatchObject({ message: NEEDS_PASSWORD });
    }
    expect(tryOut).not.toHaveBeenCalled();
  });

  it.each([['EAUTH', REFUSED], ['ETIMEDOUT', UNREACHABLE]])('%s: nothing saved', async (code, message) => {
    const before = await repo.organizationMail(SEED_IDS.hub);
    tryOut.mockRejectedValue(Object.assign(new Error('x'), { code }));
    expect(await save(SEED_IDS.alexanderOwner)).toMatchObject({ ok: false, message });
    expect(await repo.organizationMail(SEED_IDS.hub)).toEqual(before);
  });
});
