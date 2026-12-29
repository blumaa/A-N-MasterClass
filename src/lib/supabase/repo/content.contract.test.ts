// Content library Supabase repo against the linked project, as the service client (RLS: 550-content-library.test.sql).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { ContentRepo } from '@/lib/data/contentRepo';
import { ALT_TEXT_MAX } from '@/lib/data/contentTypes';
import { ALT_TEXT_TOO_LONG, ConstraintError, CONTENT_ALREADY_THERE, CONTENT_IN_USE, RESOURCE_URL } from '@/lib/data/errors';
import { fromPlainText } from '@/lib/doc/doc';
import { createContentRepo } from './content';
import { createCoreRepo, type CoreRepo } from './core';
import { contractEnabled, createContractSpace, type ContractSpace } from './testing/contractSpace';
import { publishedStep } from './testing/publishedStep';

describe.skipIf(!contractEnabled)('content repo (Supabase contract)', () => {
  let fx: ContractSpace;
  let core: CoreRepo;
  let content: ContentRepo;
  let spaceId: string;

  beforeAll(async () => {
    fx = await createContractSpace('content');
    spaceId = fx.spaceId;
    const ctx = { db: async () => fx.admin, admin: () => fx.admin };
    core = createCoreRepo(ctx);
    content = createContentRepo(ctx);
  });

  afterAll(async () => {
    await fx?.cleanup();
  });

  const program = (slug: string) => core.createProduct({ spaceId, kind: 'program', slug, title: slug });

  it('places lessons, steps and resources in order; move swaps; taking out keeps the item', async () => {
    const prog = await program('content-a');
    const [l1, l2] = [await content.createLesson({ spaceId, title: 'L1' }), await content.createLesson({ spaceId, title: 'L2' })];
    const p1 = await content.addLesson(prog.id, l1.id);
    const p2 = await content.addLesson(prog.id, l2.id);
    expect([p1.position, p2.position]).toEqual([0, 1]);
    await core.move('program_lessons', p2.id, 'up');
    expect((await content.programLessons(prog.id)).map((p) => p.lesson.title)).toEqual(['L2', 'L1']);
    await expect(content.addLesson(prog.id, l1.id)).rejects.toThrow(CONTENT_ALREADY_THERE);
    const releaseAt = new Date('2027-01-01T00:00:00Z');
    expect((await content.updateProgramLesson(p1.id, { releaseAt })).releaseAt).toEqual(releaseAt);
    await expect(content.updateProgramLesson(p1.id, { releaseAfterDays: -1 })).rejects.toBeInstanceOf(ConstraintError);

    const step = await content.createStep({ spaceId, title: 'S' });
    await content.addStep(l1.id, step.id);
    expect((await content.lessonSteps([l1.id, l2.id])).map((s) => s.step.id)).toEqual([step.id]);
    expect(await content.lessonSteps([])).toEqual([]);
    expect(await content.programsWithStep(step.id)).toEqual([prog.id]);
    const text = await content.createResource({ spaceId, kind: 'text', title: 'Text', text: fromPlainText('Hello') });
    const part = await content.addResource(step.id, text.id);
    const quiz = await content.addQuiz(step.id);
    expect((await content.parts(step.id)).map((p) => [p.id, p.resource?.title ?? null])).toEqual([[part.id, 'Text'], [quiz.id, null]]);

    const uses = await content.contentUses(spaceId);
    expect(uses).toContainEqual({ type: 'resources', itemId: text.id, holderId: step.id, holderTitle: 'S' });
    expect(uses).toContainEqual({ type: 'lessons', itemId: l1.id, holderId: prog.id, holderTitle: 'content-a' });
    await expect(content.deleteContent('resources', text.id)).rejects.toThrow(CONTENT_IN_USE);
    await content.removePart(part.id);
    expect((await content.resource(text.id))?.text).toEqual(fromPlainText('Hello'));
    await content.deleteContent('resources', text.id);
    expect(await content.resource(text.id)).toBeNull();
  });

  it('keeps resource fields and checks mirror SQL', async () => {
    const video = await content.createResource({ spaceId, kind: 'video', title: 'V', vimeoId: '123456/abc0', tags: ['a', 'b'] });
    expect(video).toMatchObject({ vimeoId: '123456/abc0', tags: ['a', 'b'] });
    await expect(content.updateResource(video.id, { vimeoId: 'abc' })).rejects.toBeInstanceOf(ConstraintError);
    await expect(content.updateResource(video.id, { altText: 'x'.repeat(ALT_TEXT_MAX + 1) })).rejects.toThrow(ALT_TEXT_TOO_LONG);
    await expect(content.updateResource(video.id, { fileSize: -1 })).rejects.toBeInstanceOf(ConstraintError);
    await expect(content.createResource({ spaceId, kind: 'link', title: 'X', url: 'ftp://x' })).rejects.toThrow(RESOURCE_URL);
    expect((await content.resources(spaceId)).map((r) => r.id)).toContain(video.id);
    const copy = await content.copyContent('resources', video.id);
    expect(await content.resource(copy)).toMatchObject({ title: 'Copy of V', vimeoId: '123456/abc0' });
  });

  it('ticks and unticks a step idempotently, per program', async () => {
    const [a, b] = [await program('content-b'), await program('content-c')];
    const step = await publishedStep(content, spaceId, a.id);
    const student = await fx.newUser('progress');
    await content.setStepComplete(student, a.id, step, true);
    await content.setStepComplete(student, a.id, step, true);
    expect(await content.completedStepIds(student, a.id)).toEqual(new Set([step]));
    expect(await content.completedStepIds(student, b.id)).toEqual(new Set());
    await content.setStepComplete(student, a.id, step, false);
    expect(await content.completedStepIds(student, a.id)).toEqual(new Set());
  });
});
