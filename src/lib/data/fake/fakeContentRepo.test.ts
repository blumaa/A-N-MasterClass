import { beforeEach, describe, expect, it } from 'vitest';
import { ALT_TEXT_MAX, RESOURCE_TAGS_MAX, RESOURCE_TITLE_MAX } from '../contentTypes';
import {
  ALT_TEXT_TOO_LONG,
  CONTENT_ALREADY_THERE,
  CONTENT_IN_USE,
  CONTENT_SPACE,
  INVALID_VIMEO_REF,
  RESOURCE_TAGS,
  RESOURCE_TITLE,
  RESOURCE_URL,
} from '../errors';
import { createFakeRepo, type FakeRepo } from './fakeRepo';
import { SEED_IDS, seedDb } from './seed';

const spaceId = SEED_IDS.alexander;
const program = SEED_IDS.program;
let repo: FakeRepo;

beforeEach(() => {
  repo = createFakeRepo(seedDb(new Date('2026-11-10T12:00:00Z')));
});

const lessonIds = async (id = program) => (await repo.programLessons(id)).map((p) => p.lesson.id);
const stepIds = async (lessonId: string) => (await repo.lessonSteps([lessonId])).map((p) => p.step.id);

describe('placements', () => {
  it('adds lessons, steps and blocks at the end; new lessons and steps are drafts', async () => {
    const lesson = await repo.createLesson({ spaceId, title: 'New' });
    expect(lesson.status).toBe('draft');
    await repo.addLesson(program, lesson.id);
    expect((await lessonIds()).at(-1)).toBe(lesson.id);
    const step = await repo.createStep({ spaceId, title: 'New step' });
    expect(step.status).toBe('draft');
    await repo.addStep('lesson-welcome', step.id);
    expect(await stepIds('lesson-welcome')).toEqual(['step-intro', 'step-safety', step.id]);
    await repo.addResource(step.id, 'res-safety-pdf');
    await repo.addQuiz(step.id);
    expect((await repo.parts(step.id)).map((p) => [p.position, p.resource?.id ?? null])).toEqual([[0, 'res-safety-pdf'], [1, null]]);
  });

  it('moves a step among the steps of its lesson only', async () => {
    await repo.move('lesson_steps', 'place-step-safety', 'up');
    expect(await stepIds('lesson-welcome')).toEqual(['step-safety', 'step-intro']);
    await repo.move('lesson_steps', 'place-step-safety', 'up'); // already first: no-op
    expect(await stepIds('lesson-welcome')).toEqual(['step-safety', 'step-intro']);
    expect(await stepIds('lesson-basics')).toEqual(['step-single-column', 'step-double-column']);
  });

  it('refuses the same item twice and items of another space', async () => {
    await expect(repo.addLesson(program, 'lesson-welcome')).rejects.toThrow(CONTENT_ALREADY_THERE);
    await expect(repo.addStep('lesson-welcome', 'step-intro')).rejects.toThrow(CONTENT_ALREADY_THERE);
    await expect(repo.addLesson('prod-floor-work', 'lesson-welcome')).rejects.toThrow(CONTENT_SPACE);
    const foreign = await repo.createStep({ spaceId: SEED_IDS.natasha, title: 'Hers' });
    await expect(repo.addStep('lesson-welcome', foreign.id)).rejects.toThrow(CONTENT_SPACE);
    await expect(repo.addResource(foreign.id, 'res-safety-pdf')).rejects.toThrow(CONTENT_SPACE);
  });

  it('taking out keeps the content and clears locks that could never open', async () => {
    expect((await repo.programLesson('place-lesson-basics'))?.unlockAfterStepId).toBe('step-safety');
    await repo.removeStep('place-step-safety');
    expect(await repo.step('step-safety')).not.toBeNull();
    expect((await repo.programLesson('place-lesson-basics'))?.unlockAfterStepId).toBeNull();
    const quiz = await repo.addQuiz('step-intro');
    await repo.updateProgramLesson('place-lesson-basics', { unlockQuizPartId: quiz.id });
    await repo.removeLesson('place-lesson-welcome');
    expect(await repo.lesson('lesson-welcome')).not.toBeNull();
    expect((await repo.programLesson('place-lesson-basics'))?.unlockQuizPartId).toBeNull();
  });

  it('keeps a lock while another lesson of the program still has the step', async () => {
    await repo.addStep('lesson-week2', 'step-safety');
    await repo.removeStep('place-step-safety');
    expect((await repo.programLesson('place-lesson-basics'))?.unlockAfterStepId).toBe('step-safety');
  });

  it('shows an edit everywhere the item is used', async () => {
    const other = await repo.createProduct({ spaceId, kind: 'program', slug: 'other', title: 'Other' });
    await repo.addLesson(other.id, 'lesson-welcome');
    await repo.updateLesson('lesson-welcome', { title: 'Hello' });
    expect((await repo.programLessons(other.id))[0]?.lesson.title).toBe('Hello');
    expect((await repo.programLessons(program))[0]?.lesson.title).toBe('Hello');
    expect((await repo.programsWithStep('step-intro')).toSorted()).toEqual([program, other.id].toSorted());
  });
});

describe('library', () => {
  it('lists where things are used', async () => {
    const uses = await repo.contentUses(spaceId);
    expect(uses).toContainEqual({ type: 'resources', itemId: 'res-safety-pdf', holderId: 'step-safety', holderTitle: 'Safety first' });
    expect(uses).toContainEqual({ type: 'steps', itemId: 'step-safety', holderId: 'lesson-welcome', holderTitle: 'Welcome' });
    expect(uses).toContainEqual({ type: 'lessons', itemId: 'lesson-welcome', holderId: program, holderTitle: 'Shibari 101' });
    expect(await repo.contentUses(SEED_IDS.natasha)).toEqual([]);
  });

  it('refuses to delete what is in use, deletes the rest', async () => {
    await expect(repo.deleteContent('resources', 'res-safety-pdf')).rejects.toThrow(CONTENT_IN_USE);
    await expect(repo.deleteContent('steps', 'step-safety')).rejects.toThrow(CONTENT_IN_USE);
    await expect(repo.deleteContent('lessons', 'lesson-welcome')).rejects.toThrow(CONTENT_IN_USE);
    await repo.removePart('part-safety-pdf');
    await repo.deleteContent('resources', 'res-safety-pdf');
    expect(await repo.resource('res-safety-pdf')).toBeNull();
  });

  it('deleting a step drops its blocks and progress; the resources stay', async () => {
    await repo.setStepComplete(SEED_IDS.student, program, 'step-safety', true);
    await repo.removeStep('place-step-safety');
    await repo.deleteContent('steps', 'step-safety');
    expect(await repo.parts('step-safety')).toEqual([]);
    expect(await repo.completedStepIds(SEED_IDS.student, program)).toEqual(new Set());
    expect(await repo.resource('res-safety-pdf')).not.toBeNull();
  });

  it('copies: resource alone, step with blocks and quiz, lesson with the same steps', async () => {
    const res = await repo.copyContent('resources', 'res-safety-pdf');
    expect(await repo.resource(res)).toMatchObject({ title: 'Copy of Safety checklist (PDF)', filePath: 'shibari-101/safety.pdf' });
    const quiz = await repo.addQuiz('step-safety');
    await repo.saveQuizQuestion({ partId: quiz.id, questionId: null, prompt: 'Q', options: [{ label: 'A', correct: true }, { label: 'B', correct: false }] });
    const step = await repo.copyContent('steps', 'step-safety');
    expect(await repo.step(step)).toMatchObject({ title: 'Copy of Safety first', status: 'draft' });
    const parts = await repo.parts(step);
    expect(parts.map((p) => p.resource?.id ?? null)).toEqual(['res-safety-text', 'res-safety-pdf', null]);
    expect((await repo.quizQuestions([parts[2]!.id])).map((q) => q.prompt)).toEqual(['Q']);
    const lesson = await repo.copyContent('lessons', 'lesson-welcome');
    expect(await stepIds(lesson)).toEqual(['step-intro', 'step-safety']);
  });

  it('checks fields like SQL; rows read earlier keep their values', async () => {
    const make = (patch: object) => repo.createResource({ spaceId, kind: 'link', title: 'T', ...patch });
    await expect(make({ title: ' ' })).rejects.toThrow(RESOURCE_TITLE);
    await expect(make({ title: 'x'.repeat(RESOURCE_TITLE_MAX + 1) })).rejects.toThrow(RESOURCE_TITLE);
    await expect(make({ url: 'javascript:alert(1)' })).rejects.toThrow(RESOURCE_URL);
    await expect(make({ vimeoId: 'abc' })).rejects.toThrow(INVALID_VIMEO_REF);
    await expect(make({ altText: 'x'.repeat(ALT_TEXT_MAX + 1) })).rejects.toThrow(ALT_TEXT_TOO_LONG);
    await expect(make({ tags: Array.from({ length: RESOURCE_TAGS_MAX + 1 }, String) })).rejects.toThrow(RESOURCE_TAGS);
    await expect(make({ fileSize: -1 })).rejects.toThrow(/file size/);
    const row = await make({ url: 'https://a.example' });
    await repo.updateResource(row.id, { url: 'https://b.example' });
    expect(row.url).toBe('https://a.example');
  });
});

describe('progress', () => {
  it('ticks once and un-ticks, per program', async () => {
    await repo.setStepComplete('u1', 'p1', 'st', true);
    await repo.setStepComplete('u1', 'p1', 'st', true);
    expect(await repo.completedStepIds('u1', 'p1')).toEqual(new Set(['st']));
    expect(await repo.completedStepIds('u1', 'p2')).toEqual(new Set());
    await repo.setStepComplete('u1', 'p1', 'st', false);
    expect(await repo.completedStepIds('u1', 'p1')).toEqual(new Set());
  });
});
