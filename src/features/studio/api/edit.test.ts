import { beforeEach, describe, expect, it } from 'vitest';
import { resolveViewer, type Viewer } from '@/lib/auth/viewer';
import { CONTENT_IN_USE, QUIZ_QUESTION_OPTIONS } from '@/lib/data/errors';
import { createFakeRepo, type FakeRepo } from '@/lib/data/fake/fakeRepo';
import { SEED_IDS, seedDb } from '@/lib/data/fake/seed';
import { fromPlainText } from '@/lib/doc/doc';
import { libraryPath } from '@/lib/storage/uploadPath';
import { quizEditor } from './curriculum';
import { editContent, type ContentCommand } from './edit';

const NOW = new Date('2026-11-10T12:00:00Z');
const NOT_FOUND = { ok: false, error: 'not_found' };
let repo: FakeRepo;
let owner: Viewer;

const as = async (profileId: string | null, space = 'alexander'): Promise<Viewer> =>
  (await resolveViewer(repo, space, profileId))!;

beforeEach(async () => {
  repo = createFakeRepo(seedDb(NOW));
  owner = await as(SEED_IDS.alexanderOwner);
});

/** Runs a command that makes something; returns its id. */
async function made(c: ContentCommand): Promise<string> {
  const r = await editContent(repo, owner, c);
  if (!r.ok || !r.id) throw new Error(`failed: ${JSON.stringify(r)}`);
  return r.id;
}

describe('programs', () => {
  it('creates a program as draft', async () => {
    await made({ op: 'createProgram', title: 'Advanced', slug: 'advanced' });
    expect((await repo.productBySlug(SEED_IDS.alexander, 'advanced'))?.status).toBe('draft');
  });

  it('turns repo constraint errors into a result', async () => {
    expect(await editContent(repo, owner, { op: 'createProgram', title: 'Dup', slug: 'shibari-101' })).toEqual({
      ok: false,
      error: 'invalid',
      message: 'slug taken: shibari-101',
    });
  });
});

describe('who may edit', () => {
  it('refuses a student', async () => {
    const r = await editContent(repo, await as(SEED_IDS.student), { op: 'updateStep', stepId: 'step-intro', patch: { title: 'x' } });
    expect(r).toEqual({ ok: false, error: 'forbidden' });
  });

  it('refuses rows of another space, on either side of a placement', async () => {
    const stranger = await as(SEED_IDS.natashaOwner, 'natasha');
    const theirs = await repo.createStep({ spaceId: SEED_IDS.natasha, title: 'Theirs' });
    const theirResource = await repo.createResource({ spaceId: SEED_IDS.natasha, kind: 'text', title: 'Theirs' });
    const theirLesson = await repo.createLesson({ spaceId: SEED_IDS.natasha, title: 'Theirs' });
    const foreign: ContentCommand[] = [
      { op: 'updateProgram', programId: SEED_IDS.program, patch: { title: 'x' } },
      { op: 'updatePart', partId: 'part-intro-text', patch: {}, resource: { text: fromPlainText('hacked') } },
      { op: 'updateResource', resourceId: 'res-intro-text', patch: { title: 'x' } },
      { op: 'updateLesson', lessonId: 'lesson-basics', patch: { title: 'x' } },
      { op: 'updateProgramLesson', programLessonId: 'place-lesson-basics', patch: { releaseAfterDays: 1 } },
      { op: 'removeLesson', programLessonId: 'place-lesson-basics' },
      { op: 'removePart', partId: 'part-intro-text' },
      { op: 'addQuiz', stepId: 'step-intro' },
      { op: 'copyContent', type: 'steps', id: 'step-intro' },
      { op: 'deleteContent', type: 'resources', id: 'res-single' },
      { op: 'createStep', title: 'x', lessonId: 'lesson-basics' },
      { op: 'createLesson', title: 'x', programId: SEED_IDS.program },
      { op: 'createResource', kind: 'text', title: 'x', stepId: 'step-intro' },
      { op: 'addStep', lessonId: theirLesson.id, stepId: 'step-intro' },
      { op: 'addResource', stepId: theirs.id, resourceId: 'res-single' },
      { op: 'move', table: 'parts', id: 'part-intro-text', direction: 'up' },
    ];
    for (const c of foreign) expect(await editContent(repo, stranger, c), c.op).toEqual(NOT_FOUND);
    expect(await editContent(repo, owner, { op: 'addResource', stepId: 'step-intro', resourceId: theirResource.id })).toEqual(NOT_FOUND);
    expect(await editContent(repo, owner, { op: 'addLesson', programId: SEED_IDS.program, lessonId: theirLesson.id })).toEqual(NOT_FOUND);
    expect((await repo.resource('res-intro-text'))?.text).not.toEqual(fromPlainText('hacked'));
  });

  it('refuses missing rows', async () => {
    expect(await editContent(repo, owner, { op: 'removeStep', lessonStepId: 'nope' })).toEqual(NOT_FOUND);
  });
});

describe('building', () => {
  it('makes a lesson, step and text inside a program; all three are in the library', async () => {
    const lessonId = await made({ op: 'createLesson', title: 'Extra', programId: SEED_IDS.program });
    const stepId = await made({ op: 'createStep', title: 'Warm up', lessonId });
    const resourceId = await made({ op: 'createResource', kind: 'text', title: 'Intro', stepId });
    expect((await repo.programLessons(SEED_IDS.program)).at(-1)?.lesson.id).toBe(lessonId);
    expect((await repo.lessonSteps([lessonId])).map((s) => s.step.id)).toEqual([stepId]);
    expect((await repo.parts(stepId)).map((p) => p.resource?.id)).toEqual([resourceId]);
    expect((await repo.resources(SEED_IDS.alexander)).map((r) => r.id)).toContain(resourceId);
  });

  it('makes a resource with an uploaded file; only from the own library folder', async () => {
    const make = (filePath: string) =>
      editContent(repo, owner, { op: 'createResource', kind: 'audio', title: 'Talk', stepId: null, content: { filePath, fileSize: 9 } });
    const own = await make(`${SEED_IDS.alexander}/library/u1-talk.mp3`);
    expect(own.ok && (await repo.resource(own.id!))?.fileSize).toBe(9);
    expect((await make(`${SEED_IDS.natasha}/library/u1-talk.mp3`)).ok).toBe(false);
  });

  it('makes loose library items', async () => {
    const id = await made({ op: 'createStep', title: 'Loose', lessonId: null });
    expect((await repo.contentUses(SEED_IDS.alexander)).filter((u) => u.itemId === id)).toEqual([]);
  });

  it('reuses one resource in two steps: an edit in one shows in the other', async () => {
    const stepId = await made({ op: 'createStep', title: 'Again', lessonId: null });
    const partId = await made({ op: 'addResource', stepId, resourceId: 'res-intro-text' });
    await editContent(repo, owner, { op: 'updatePart', partId, patch: { title: 'Read first' }, resource: { title: 'New name' } });
    const first = await repo.part('part-intro-text');
    expect(first?.resource?.title).toBe('New name');
    expect(first?.title).toBeNull();
    expect((await repo.part(partId))?.title).toBe('Read first');
  });

  it('takes out without deleting', async () => {
    expect(await editContent(repo, owner, { op: 'removePart', partId: 'part-intro-text' })).toMatchObject({ ok: true });
    expect(await editContent(repo, owner, { op: 'removeLesson', programLessonId: 'place-lesson-basics' })).toMatchObject({ ok: true });
    expect(await repo.resource('res-intro-text')).not.toBeNull();
    expect(await repo.lesson('lesson-basics')).not.toBeNull();
  });

  it('deletes for good only what is not in use', async () => {
    const del = { op: 'deleteContent', type: 'resources', id: 'res-intro-text' } as const;
    expect(await editContent(repo, owner, del)).toEqual({ ok: false, error: 'invalid', message: CONTENT_IN_USE });
    await editContent(repo, owner, { op: 'removePart', partId: 'part-intro-text' });
    expect(await editContent(repo, owner, del)).toMatchObject({ ok: true });
    expect(await repo.resource('res-intro-text')).toBeNull();
  });

  it('copies an item, unused', async () => {
    const id = await made({ op: 'copyContent', type: 'steps', id: 'step-intro' });
    expect((await repo.step(id))?.status).toBe('draft');
  });

  it('moves a step inside its lesson', async () => {
    const [, second] = await repo.lessonSteps(['lesson-welcome']);
    await editContent(repo, await as(SEED_IDS.assistant), { op: 'move', table: 'lesson_steps', id: second!.id, direction: 'up' });
    expect((await repo.lessonSteps(['lesson-welcome'])).map((s) => s.step.id)).toEqual(['step-safety', 'step-intro']);
  });
});

describe('locks', () => {
  it('refuse a step from another program', async () => {
    const other = await made({ op: 'createProgram', title: 'O', slug: 'other' });
    const lessonId = await made({ op: 'createLesson', title: 'M', programId: other });
    const stepId = await made({ op: 'createStep', title: 'S', lessonId });
    expect(
      await editContent(repo, owner, { op: 'updateProgramLesson', programLessonId: 'place-lesson-basics', patch: { unlockAfterStepId: stepId } }),
    ).toEqual({ ok: false, error: 'invalid', message: 'gate step must belong to this program' });
  });

  it('take a quiz of this program only', async () => {
    const quiz = await made({ op: 'addQuiz', stepId: 'step-safety' });
    const lock = (unlockQuizPartId: string) =>
      editContent(repo, owner, { op: 'updateProgramLesson', programLessonId: 'place-lesson-week2', patch: { unlockQuizPartId } });
    expect(await lock(quiz)).toMatchObject({ ok: true });
    expect((await repo.programLesson('place-lesson-week2'))?.unlockQuizPartId).toBe(quiz);
    expect(await lock('part-safety-text')).toEqual({ ok: false, error: 'invalid', message: 'gate quiz must be a quiz in this program' });
  });
});

describe('files', () => {
  const LEGACY = 'shibari-101/safety.pdf';
  const upload = libraryPath({ spaceId: SEED_IDS.alexander, id: 'a', fileName: 'Guide.pdf' });
  const setFile = (filePath: string) =>
    editContent(repo, owner, { op: 'updatePart', partId: 'part-safety-pdf', patch: {}, resource: { filePath, fileSize: 1200 } });

  it('saves an uploaded file of the library folder', async () => {
    expect(await setFile(upload)).toMatchObject({ ok: true });
    expect(await repo.resource('res-safety-pdf')).toMatchObject({ filePath: upload, fileSize: 1200 });
  });

  it('keeps an unchanged (older) path', async () => {
    expect(await setFile(LEGACY)).toMatchObject({ ok: true });
  });

  it('refuses a path outside the library folder', async () => {
    const other = `${SEED_IDS.alexander}/${SEED_IDS.program}/x-a.pdf`;
    expect(await setFile(other)).toMatchObject({ ok: false, error: 'invalid' });
    expect(await setFile(libraryPath({ spaceId: SEED_IDS.natasha, id: 'x', fileName: 'a.pdf' }))).toMatchObject({ ok: false });
    expect((await repo.resource('res-safety-pdf'))?.filePath).toBe(LEGACY);
  });
});

describe('quizzes (G26)', () => {
  const options = [
    { label: 'Shears', correct: true },
    { label: 'Glue', correct: false },
  ];
  const quizPart = () => made({ op: 'addQuiz', stepId: 'step-safety' });

  it('adds, edits and deletes a question; the editor reads the key', async () => {
    const partId = await quizPart();
    const questionId = await made({ op: 'saveQuestion', partId, questionId: null, prompt: 'Tool?', options });
    await made({ op: 'saveQuestion', partId, questionId, prompt: 'Which tool?', options: [...options, { label: 'Rope', correct: true }] });
    const editor = await quizEditor(repo, owner, await repo.parts('step-safety'));
    expect(editor?.[partId]).toEqual([
      expect.objectContaining({
        prompt: 'Which tool?',
        options: [
          expect.objectContaining({ label: 'Shears', correct: true }),
          expect.objectContaining({ label: 'Glue', correct: false }),
          expect.objectContaining({ label: 'Rope', correct: true }),
        ],
      }),
    ]);
    expect(await editContent(repo, owner, { op: 'deleteQuestion', questionId })).toMatchObject({ ok: true });
  });

  it('refuses questions on a resource block or a question of another quiz', async () => {
    const ask = (partId: string, questionId: string | null) =>
      editContent(repo, owner, { op: 'saveQuestion', partId, questionId, prompt: 'Q', options });
    expect(await ask('part-safety-text', null)).toEqual(NOT_FOUND);
    const a = await quizPart();
    const b = await quizPart();
    const q = await repo.saveQuizQuestion({ partId: a, questionId: null, prompt: 'Q', options });
    expect(await ask(b, q)).toEqual(NOT_FOUND);
  });

  it('turns a bad question into an invalid result', async () => {
    const r = await editContent(repo, owner, {
      op: 'saveQuestion',
      partId: await quizPart(),
      questionId: null,
      prompt: 'Q',
      options: [{ label: 'Only', correct: true }],
    });
    expect(r).toEqual({ ok: false, error: 'invalid', message: QUIZ_QUESTION_OPTIONS });
  });
});

describe('member library (G39)', () => {
  it('owner switches it; an assistant may not, but may mark content', async () => {
    const assistant = await as(SEED_IDS.assistant);
    const on: ContentCommand = { op: 'switchMemberLibrary', on: true };
    expect(await editContent(repo, assistant, on)).toEqual({ ok: false, error: 'forbidden' });
    expect(await editContent(repo, owner, on)).toMatchObject({ ok: true });
    expect((await repo.spaceBySlug('alexander'))?.libraryOn).toBe(true);
    const mark = { op: 'updateResource', resourceId: 'res-single', patch: { inLibrary: true } } as const;
    expect(await editContent(repo, assistant, mark)).toMatchObject({ ok: true });
    expect((await repo.resource('res-single'))?.inLibrary).toBe(true);
  });

  it('a copy starts unmarked', async () => {
    await repo.updateResource('res-single', { inLibrary: true });
    const id = await made({ op: 'copyContent', type: 'resources', id: 'res-single' });
    expect((await repo.resource(id))?.inLibrary).toBe(false);
  });
});
