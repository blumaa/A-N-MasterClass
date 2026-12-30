import { beforeEach, describe, expect, it } from 'vitest';
import { resolveViewer, type Viewer } from '@/lib/auth/viewer';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { fromPlainText } from '@/lib/doc/doc';
import { contentLibrary, libraryLesson, libraryResource, libraryStep } from './library';
import { filterLibrary, type LibraryFilter, NO_FILTER } from '../filterLibrary';

const NOW = new Date('2026-11-10T12:00:00Z');
let repo: FakeRepo;
let owner: Viewer;

const as = async (profileId: string | null, space = 'alexander'): Promise<Viewer> =>
  (await resolveViewer(repo, space, profileId))!;

beforeEach(async () => {
  repo = createFakeRepo(seedDb(NOW));
  owner = await as(SEED_IDS.alexanderOwner);
});

const items = async () => (await contentLibrary(repo, owner))!.items;

describe('contentLibrary', () => {
  it('lists resources, steps and lessons with how often each is used', async () => {
    const all = await items();
    expect(all.find((i) => i.id === 'res-safety-pdf')).toMatchObject({ type: 'resources', kind: 'document', uses: 1, status: null });
    expect(all.find((i) => i.id === 'step-intro')).toMatchObject({ type: 'steps', kind: 'step', uses: 1 });
    expect(all.find((i) => i.id === 'lesson-basics')).toMatchObject({ type: 'lessons', kind: 'lesson', uses: 1 });
  });

  it('counts a step once even when it holds the resource twice', async () => {
    await repo.addResource('step-safety', 'res-safety-pdf');
    expect((await items()).find((i) => i.id === 'res-safety-pdf')?.uses).toBe(1);
  });

  it('lists every tag', async () => {
    await repo.updateResource('res-single', { tags: ['Basics'] });
    expect((await contentLibrary(repo, owner))?.tags).toEqual(['Basics', 'safety', 'welcome']);
  });

  it('is for editors, own space only', async () => {
    expect(await contentLibrary(repo, await as(SEED_IDS.student))).toBeNull();
    const lib = await contentLibrary(repo, await as(SEED_IDS.natashaOwner, 'natasha'));
    expect(lib?.items.some((i) => i.id === 'step-intro')).toBe(false);
  });
});

describe('filterLibrary', () => {
  const all = async (filter: Partial<LibraryFilter>) => filterLibrary(await items(), { ...NO_FILTER, ...filter });
  const find = async (filter: Partial<LibraryFilter>) => (await all(filter)).resources.map((i) => i.id);

  it('words count for steps and lessons too; type and tag only for files', async () => {
    const plain = await all({});
    expect(await all({ kind: 'document', tag: 'safety' })).toMatchObject({ steps: plain.steps, lessons: plain.lessons });
    const none = await all({ query: 'zzz' });
    expect(none).toEqual({ resources: [], steps: [], lessons: [] });
  });

  it('filters by kind and tag', async () => {
    await repo.updateResource('res-single', { tags: ['Basics'] });
    expect(await find({ kind: 'document' })).toEqual(['res-safety-pdf']);
    expect(await find({ tag: 'Basics' })).toEqual(['res-single']);
  });

  it('searches every word in name, tags and written text, any case', async () => {
    const { id } = await repo.createResource({ spaceId: SEED_IDS.alexander, kind: 'text', title: 'Essay', text: fromPlainText('Trust and Surrender') });
    expect(await find({ query: 'surrender essay' })).toEqual([id]);
    expect(await find({ query: 'surrender missing' })).toEqual([]);
  });
});

describe('library item pages', () => {
  it('say where the item is used, with links', async () => {
    expect((await libraryResource(repo, owner, 'res-safety-pdf'))?.places).toMatchObject([
      { kind: 'Step', href: '/studio/library/steps/step-safety' },
    ]);
    expect((await libraryStep(repo, owner, 'step-intro'))?.places).toMatchObject([
      { kind: 'Lesson', href: '/studio/library/lessons/lesson-welcome' },
    ]);
    expect((await libraryLesson(repo, owner, 'lesson-welcome'))?.places).toMatchObject([
      { kind: 'Program', href: '/studio/programs/shibari-101' },
    ]);
  });

  it('a step comes with its blocks, quiz questions and everything to pick from', async () => {
    const quiz = await repo.addQuiz('step-safety');
    const data = (await libraryStep(repo, owner, 'step-safety'))!;
    expect(data.parts.at(-1)?.id).toBe(quiz.id);
    expect(data.quizzes).toEqual({ [quiz.id]: [] });
    expect(data.resources.map((r) => r.id)).toContain('res-single');
    expect(data.resourceUses['res-safety-pdf']).toBe(1);
  });

  it('are hidden from students and other spaces', async () => {
    const student = await as(SEED_IDS.student);
    const natasha = await as(SEED_IDS.natashaOwner, 'natasha');
    for (const viewer of [student, natasha]) {
      expect(await libraryResource(repo, viewer, 'res-single')).toBeNull();
      expect(await libraryStep(repo, viewer, 'step-intro')).toBeNull();
      expect(await libraryLesson(repo, viewer, 'lesson-welcome')).toBeNull();
    }
  });
});
