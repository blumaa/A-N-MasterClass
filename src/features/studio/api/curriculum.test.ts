import { beforeEach, describe, expect, it } from 'vitest';
import { resolveViewer, type Viewer } from '@/lib/auth/viewer';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { curriculum, quizEditor, studioPrograms } from './curriculum';

const NOW = new Date('2026-11-10T12:00:00Z');
let repo: FakeRepo;

beforeEach(() => {
  repo = createFakeRepo(seedDb(NOW));
});

const as = async (profileId: string | null, space = 'alexander'): Promise<Viewer> =>
  (await resolveViewer(repo, space, profileId))!;

describe('studio reads', () => {
  it('lists programs to editors only', async () => {
    expect((await studioPrograms(repo, await as(SEED_IDS.assistant)))?.map((p) => p.slug)).toEqual(['shibari-101', 'pattern-pack']);
    expect(await studioPrograms(repo, await as(SEED_IDS.student))).toBeNull();
  });

  it('returns lessons with their steps, in order', async () => {
    const tree = (await curriculum(repo, await as(SEED_IDS.alexanderOwner), 'shibari-101'))!;
    expect(tree.lessons.map((l) => l.steps.length)).toEqual([2, 2, 1, 1]);
    expect(tree.lessons[0]?.steps.map((s) => s.step.id)).toEqual(['step-intro', 'step-safety']);
  });

  it('offers only library lessons the program does not have yet', async () => {
    const loose = await repo.createLesson({ spaceId: SEED_IDS.alexander, title: 'Loose' });
    await repo.createLesson({ spaceId: SEED_IDS.natasha, title: 'Not ours' });
    const tree = (await curriculum(repo, await as(SEED_IDS.alexanderOwner), 'shibari-101'))!;
    expect(tree.freeLessons.map((l) => l.id)).toEqual([loose.id]);
  });

  it('counts the programs that hold each lesson', async () => {
    const other = await repo.createProduct({ spaceId: SEED_IDS.alexander, kind: 'program', slug: 'second', title: 'Second' });
    await repo.addLesson(other.id, 'lesson-welcome');
    const tree = (await curriculum(repo, await as(SEED_IDS.alexanderOwner), 'shibari-101'))!;
    expect(tree.lessonUses).toMatchObject({ 'lesson-welcome': 2, 'lesson-basics': 1 });
  });

  it('names the quizzes of each lesson for the lock', async () => {
    const quiz = await repo.addQuiz('step-safety');
    const tree = (await curriculum(repo, await as(SEED_IDS.alexanderOwner), 'shibari-101'))!;
    const step = await repo.step('step-safety');
    expect(tree.lessons[0]?.quizzes).toEqual([{ id: quiz.id, label: `${step?.title}: Quiz` }]);
    expect(tree.lessons[1]?.quizzes).toEqual([]);
  });

  it('hides another space’s program', async () => {
    expect(await curriculum(repo, await as(SEED_IDS.natashaOwner, 'natasha'), 'shibari-101')).toBeNull();
  });

  it('shows the quiz key to editors only', async () => {
    expect(await quizEditor(repo, await as(SEED_IDS.student), [])).toBeNull();
  });
});
