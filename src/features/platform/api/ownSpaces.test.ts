import { beforeEach, describe, expect, it } from 'vitest';
import { resolveViewer } from '@/lib/auth/viewer';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { FIDDLE_IDS, seedFiddle } from '@/lib/data/fake/seedFiddle';
import { organizationSpaces, runOwnSpaceCommand } from './ownSpaces';

const NOW = new Date('2026-12-10T12:00:00Z');
/** Serves <slug>.localhost: every space has an address. */
const LOCAL = 'http://localhost:3000';
/** Serves no subdomains: only a connected domain counts. */
const LIVE = 'https://platform.vercel.app';
let repo: FakeRepo;
beforeEach(() => {
  repo = createFakeRepo(seedFiddle(seedDb(NOW)));
});

const alexander = (slug = 'discover') => resolveViewer(repo, slug, SEED_IDS.alexanderOwner);
const create = { op: 'create', name: 'Banjo Club', slug: 'banjo-club' } as const;
const status = (slug: string, to: 'live' | 'archived') => ({ op: 'setStatus', slug, status: to }) as const;
const listed = async (profileId: string) =>
  (await organizationSpaces(repo, await resolveViewer(repo, 'discover', profileId), LOCAL))?.spaces.map((s) => [s.space.slug, s.own]);

describe('spaces of an organization', () => {
  it('an admin makes a draft space and runs it; other admins do not see the draft', async () => {
    expect(await runOwnSpaceCommand(repo, await alexander(), create, LOCAL)).toEqual({ ok: true, slug: 'banjo-club' });
    const made = (await repo.spaceBySlug('banjo-club'))!;
    expect(made).toMatchObject({ status: 'draft', organizationId: SEED_IDS.hub });
    expect(await listed(SEED_IDS.alexanderOwner)).toEqual([['alexander', true], ['banjo-club', true], ['natasha', false]]);
    expect(await listed(SEED_IDS.natashaOwner)).toEqual([['alexander', false], ['natasha', true]]);
    expect((await resolveViewer(repo, 'banjo-club', SEED_IDS.natashaOwner))?.role).toBeNull();
  });

  it('nobody else: members, a space that is not the hub, admins of another organization', async () => {
    const forbidden = { ok: false, error: 'forbidden' };
    expect(await runOwnSpaceCommand(repo, await resolveViewer(repo, 'discover', SEED_IDS.student), create, LOCAL)).toEqual(forbidden);
    expect(await runOwnSpaceCommand(repo, await alexander('alexander'), create, LOCAL)).toEqual(forbidden);
    expect(await runOwnSpaceCommand(repo, await resolveViewer(repo, 'discover', FIDDLE_IDS.owner), create, LOCAL)).toEqual(forbidden);
    expect(await organizationSpaces(repo, await alexander('alexander'), LOCAL)).toBeNull();
    expect(await listed(SEED_IDS.student)).toBeUndefined();
  });

  it('opens an own space once it has a web address, hides it, opens it again', async () => {
    await runOwnSpaceCommand(repo, await alexander(), create, LOCAL);
    const refused = await runOwnSpaceCommand(repo, await alexander(), status('banjo-club', 'live'), LIVE);
    expect(refused).toMatchObject({ ok: false, error: 'invalid', message: expect.stringContaining('web address') });
    for (const to of ['live', 'archived', 'live'] as const) {
      expect(await runOwnSpaceCommand(repo, await alexander(), status('banjo-club', to), LOCAL)).toEqual({ ok: true, slug: 'banjo-club' });
      expect((await repo.spaceBySlug('banjo-club'))?.status).toBe(to);
    }
  });

  it('opens nothing before the organization has a mailbox', async () => {
    await runOwnSpaceCommand(repo, await alexander(), create, LOCAL);
    repo.db.organizationMail = [];
    const refused = await runOwnSpaceCommand(repo, await alexander(), status('banjo-club', 'live'), LOCAL);
    expect(refused).toMatchObject({ ok: false, error: 'invalid', message: expect.stringContaining('mailbox') });
    expect((await repo.spaceBySlug('banjo-club'))?.status).toBe('draft');
  });

  it('never the space of another admin; explains a taken address', async () => {
    expect(await runOwnSpaceCommand(repo, await alexander(), status('natasha', 'archived'), LOCAL)).toEqual({ ok: false, error: 'not_found' });
    expect(await runOwnSpaceCommand(repo, await alexander(), { ...create, slug: 'natasha' }, LOCAL)).toEqual({
      ok: false,
      error: 'invalid',
      message: 'That address is already taken.',
    });
  });

  it('a platform admin sees every space but makes new ones on the platform', async () => {
    const seen = await organizationSpaces(repo, await resolveViewer(repo, 'discover', SEED_IDS.platformAdmin), LOCAL);
    expect(seen).toMatchObject({ canCreate: false, spaces: [{ own: false }, { own: false }] });
  });
});
