import { beforeEach, describe, expect, it } from 'vitest';
import { resolveViewer } from '@/lib/auth/viewer';
import type { ViewAs } from '@/lib/auth/viewAsMode';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { hideGrants } from '@/lib/data/hideGrants';
import { memberLibrary, memberResource, type MemberFilter } from './memberLibrary';

const NOW = new Date('2026-11-10T12:00:00Z');
const all: MemberFilter = { kind: null, query: '', tag: null };
let repo: FakeRepo;

const view = async (who: string | null, viewAs: ViewAs | null = null) => (await resolveViewer(repo, 'alexander', who, { viewAs }))!;
const open = async (who: string | null, filter = all) => memberLibrary(repo, await view(who), filter, NOW);
const titles = async (filter: Partial<MemberFilter>) => {
  const l = await open(SEED_IDS.student, { ...all, ...filter });
  return l.state === 'open' ? l.items.map((i) => i.id).toSorted() : l.state;
};

beforeEach(async () => {
  repo = createFakeRepo(seedDb(NOW));
  await repo.updateSpace(SEED_IDS.alexander, { libraryOn: true });
  for (const id of ['res-safety-pdf', 'res-intro-video']) await repo.updateResource(id, { inLibrary: true });
});

describe('memberLibrary', () => {
  it('off: nobody, not even the owner', async () => {
    await repo.updateSpace(SEED_IDS.alexander, { libraryOn: false });
    expect(await open(SEED_IDS.alexanderOwner)).toEqual({ state: 'off' });
    expect(await memberResource(repo, await view(SEED_IDS.student), 'res-safety-pdf', NOW)).toBeNull();
  });

  it('closed to visitors and to people with nothing in this space', async () => {
    expect(await open(null)).toEqual({ state: 'closed' });
    expect(await open(SEED_IDS.natashaOwner)).toEqual({ state: 'closed' });
    expect(await memberResource(repo, await view(SEED_IDS.natashaOwner), 'res-safety-pdf', NOW)).toBeNull();
  });

  it('members see only what is marked', async () => {
    expect(await titles({})).toEqual(['res-intro-video', 'res-safety-pdf']);
    const student = await view(SEED_IDS.student);
    expect((await memberResource(repo, student, 'res-safety-pdf', NOW))?.title).toBe('Safety checklist (PDF)');
    expect(await memberResource(repo, student, 'res-safety-text', NOW)).toBeNull();
  });

  it('searches by word, type and tag', async () => {
    expect(await titles({ query: 'CHECKLIST safety' })).toEqual(['res-safety-pdf']);
    expect(await titles({ kind: 'video' })).toEqual(['res-intro-video']);
    expect(await titles({ tag: 'safety' })).toEqual(['res-safety-pdf']);
  });

  it('joining a published club is enough; a draft club is not', async () => {
    const club = await repo.createProduct({ spaceId: SEED_IDS.alexander, kind: 'club', slug: 'book-club', title: 'Book club' });
    await repo.updateProduct(club.id, { status: 'published' });
    await repo.joinClub(club.id, SEED_IDS.natashaOwner);
    expect((await open(SEED_IDS.natashaOwner)).state).toBe('open');
    await repo.updateProduct(club.id, { status: 'draft' });
    expect((await open(SEED_IDS.natashaOwner)).state).toBe('closed');
  });

  it('previews: "as member" opens it, "has not paid" does not', async () => {
    const hidden = hideGrants(repo, async () => SEED_IDS.alexanderOwner);
    const state = async (as: ViewAs) => (await memberLibrary(hidden, await view(SEED_IDS.alexanderOwner, as), all, NOW)).state;
    expect(await state('member')).toBe('open');
    expect(await state('unpaid')).toBe('closed');
  });
});
