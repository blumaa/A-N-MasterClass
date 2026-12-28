import { beforeEach, describe, expect, it } from 'vitest';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { FIDDLE_IDS, seedFiddle } from '@/lib/data/fake/seedFiddle';
import { organizationOptions, platformOrganization, platformOrganizations, runOrganizationCommand } from './organizations';

const NOW = new Date('2026-12-27T12:00:00Z');
const ORIGIN = 'https://platform.example.com';

let repo: FakeRepo;
beforeEach(() => {
  repo = createFakeRepo(seedFiddle(seedDb(NOW), NOW));
});

const names = (rows: { space: { name: string } }[]) => rows.map((r) => r.space.name);
const spacesOf = async (slug: string) => names((await platformOrganization(repo, repo, ORIGIN, slug, NOW))?.spaces ?? []);

it('lists organizations only, never their spaces', async () => {
  expect(await organizationOptions(repo)).toEqual([
    { id: SEED_IDS.hub, slug: 'discover', name: 'Discover Kinbaku' },
    { id: FIDDLE_IDS.organization, slug: 'old-time-fiddle', name: 'Old-Time Fiddle' },
  ]);
});

it('each organization comes with its own spaces only', async () => {
  const rows = await platformOrganizations(repo, ORIGIN);
  expect(rows.map((r) => [r.space.slug, r.spaces.map((s) => s.slug)])).toEqual([
    ['discover', ['alexander', 'natasha']],
    ['old-time-fiddle', ['fiddle']],
  ]);
});

describe('one organization', () => {
  it('shows its address, domains and spaces with their admins', async () => {
    await repo.addSpaceDomain({ host: 'fiddle.example.com', spaceId: FIDDLE_IDS.organization, isPrimary: true });
    const detail = (await platformOrganization(repo, repo, ORIGIN, 'old-time-fiddle', NOW))!;
    expect(detail.address).toBe('https://fiddle.example.com');
    expect(detail.domains.map((d) => d.host)).toEqual(['fiddle.example.com']);
    expect(detail.spaces.map((s) => [s.space.slug, s.owners])).toEqual([['fiddle', ['fiddle@example.test']]]);
  });

  it('a space is not an organization', async () => {
    expect(await platformOrganization(repo, repo, ORIGIN, 'fiddle', NOW)).toBeNull();
    expect(await platformOrganization(repo, repo, ORIGIN, 'nope', NOW)).toBeNull();
  });

  it('closed: says so in the list and on its page', async () => {
    await repo.closeOrganization(FIDDLE_IDS.organization);
    expect((await platformOrganizations(repo, ORIGIN)).map((r) => r.closed)).toEqual([false, true]);
    expect((await platformOrganization(repo, repo, ORIGIN, 'old-time-fiddle', NOW))!.closing).toMatchObject({ ended: false });
    expect((await platformOrganization(repo, repo, ORIGIN, 'discover', NOW))!.closing).toBeNull();
  });
});

describe('changes', () => {
  it('makes an empty organization; a taken short name is refused', async () => {
    const create = { op: 'createOrganization' as const, name: 'Banjo', slug: 'banjo' };
    expect(await runOrganizationCommand(repo, create)).toEqual({ ok: true, slug: 'banjo' });
    expect(await spacesOf('banjo')).toEqual([]);
    expect(await runOrganizationCommand(repo, create)).toMatchObject({ ok: false, error: 'invalid' });
  });

  it('connect: the space leaves one organization and joins the other', async () => {
    expect(await runOrganizationCommand(repo, { op: 'connect', space: 'fiddle', organizationId: SEED_IDS.hub })).toEqual({ ok: true, slug: 'fiddle' });
    expect(await spacesOf('discover')).toContain('Fiddle School');
    expect(await spacesOf('old-time-fiddle')).toEqual([]);
  });

  it('disconnect: the space gets an organization of its own', async () => {
    expect(await runOrganizationCommand(repo, { op: 'disconnect', space: 'natasha', name: 'Embodiment', slug: 'embodiment-home' })).toEqual({ ok: true, slug: 'natasha' });
    expect(await spacesOf('embodiment-home')).toHaveLength(1);
    expect(await spacesOf('discover')).toHaveLength(1);
  });

  it('refuses an organization as the space, and a space as the organization', async () => {
    expect(await runOrganizationCommand(repo, { op: 'connect', space: 'old-time-fiddle', organizationId: SEED_IDS.hub })).toEqual({ ok: false, error: 'not_found' });
    expect(await runOrganizationCommand(repo, { op: 'connect', space: 'fiddle', organizationId: SEED_IDS.alexander })).toMatchObject({ ok: false, error: 'invalid' });
  });
});
