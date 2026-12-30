import { describe, expect, it } from 'vitest';
import { contentFromForm } from './contentFromForm';

const form = (fields: Record<string, string>): FormData => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};

describe('contentFromForm', () => {
  it('derives the program slug from the title when blank', () => {
    expect(contentFromForm(form({ op: 'createProgram', title: 'Floor Work', slug: '' }))).toEqual({
      ok: true,
      command: { op: 'createProgram', title: 'Floor Work', slug: 'floor-work' },
    });
  });

  it('makes a resource with its content in one go', () => {
    const made = (fields: Record<string, string>) => contentFromForm(form({ op: 'createResource', title: 'Knots', ...fields }));
    const base = { op: 'createResource', title: 'Knots', stepId: null };
    expect(made({ kind: 'audio', filePath: 's/library/a.mp3', fileSize: '9' })).toEqual({
      ok: true,
      command: { ...base, kind: 'audio', content: { filePath: 's/library/a.mp3', fileSize: 9 } },
    });
    expect(made({ kind: 'link', url: 'https://a.example' })).toEqual({ ok: true, command: { ...base, kind: 'link', content: { url: 'https://a.example' } } });
    expect(made({ kind: 'video', video: 'nope' }).ok).toBe(false);
  });

  it('reads the program certificate toggle (G26)', () => {
    expect(contentFromForm(form({ op: 'updateProgram', programId: 'p', title: 'Floor', certificates: 'true' }))).toEqual({
      ok: true,
      command: { op: 'updateProgram', programId: 'p', patch: { title: 'Floor', certificates: true } },
    });
  });

  it('reads the program cover, blank as removed', () => {
    expect(contentFromForm(form({ op: 'updateProgram', programId: 'p', coverPath: 's/site/c.jpg' }))).toEqual({
      ok: true,
      command: { op: 'updateProgram', programId: 'p', patch: { coverPath: 's/site/c.jpg' } },
    });
    expect(contentFromForm(form({ op: 'updateProgram', programId: 'p', coverPath: '' }))).toEqual({
      ok: true,
      command: { op: 'updateProgram', programId: 'p', patch: { coverPath: null } },
    });
  });

  it('patches only fields the form sent, blanks become null', () => {
    const r = contentFromForm(
      form({ op: 'updateProgramLesson', programLessonId: 'm', unlockAfterStepId: '', releaseAfterDays: '7', releaseAt: '' }),
    );
    expect(r).toEqual({
      ok: true,
      command: { op: 'updateProgramLesson', programLessonId: 'm', patch: { unlockAfterStepId: null, releaseAfterDays: 7, releaseAt: null } },
    });
  });

  it('reads a fixed release date as UTC midnight', () => {
    const r = contentFromForm(form({ op: 'updateProgramLesson', programLessonId: 'm', releaseAt: '2026-12-01' }));
    expect(r.ok && r.command.op === 'updateProgramLesson' && r.command.patch.releaseAt).toEqual(new Date('2026-12-01T00:00:00Z'));
  });

  it('turns a pasted Vimeo link into an id and refuses other links', () => {
    expect(contentFromForm(form({ op: 'updateResource', resourceId: 'p', video: 'https://vimeo.com/76979871' }))).toEqual({
      ok: true,
      command: { op: 'updateResource', resourceId: 'p', patch: { vimeoId: '76979871' } },
    });
    expect(contentFromForm(form({ op: 'updateResource', resourceId: 'p', video: 'https://youtube.com/x' }))).toEqual({
      ok: false,
      message: 'Paste a Vimeo link or video id.',
    });
  });

  it('keeps the unlisted hash of a Vimeo link', () => {
    expect(contentFromForm(form({ op: 'updateResource', resourceId: 'p', video: 'https://vimeo.com/76979871/abcdef0123' }))).toEqual({
      ok: true,
      command: { op: 'updateResource', resourceId: 'p', patch: { vimeoId: '76979871/abcdef0123' } },
    });
  });

  it('reads an image: path without size, description; blank description clears it', () => {
    expect(contentFromForm(form({ op: 'updateResource', resourceId: 'p', filePath: 's/p/a.jpg', altText: 'A tie' }))).toEqual({
      ok: true,
      command: { op: 'updateResource', resourceId: 'p', patch: { filePath: 's/p/a.jpg', fileSize: null, altText: 'A tie' } },
    });
    expect(contentFromForm(form({ op: 'updateResource', resourceId: 'p', altText: '' }))).toEqual({
      ok: true,
      command: { op: 'updateResource', resourceId: 'p', patch: { altText: null } },
    });
  });

  it('reads an uploaded file path + size; blank path clears both', () => {
    expect(contentFromForm(form({ op: 'updateResource', resourceId: 'p', filePath: 's/p/a.pdf', fileSize: '1200' }))).toEqual({
      ok: true,
      command: { op: 'updateResource', resourceId: 'p', patch: { filePath: 's/p/a.pdf', fileSize: 1200 } },
    });
    expect(contentFromForm(form({ op: 'updateResource', resourceId: 'p', filePath: '', fileSize: '' }))).toEqual({
      ok: true,
      command: { op: 'updateResource', resourceId: 'p', patch: { filePath: null, fileSize: null } },
    });
    expect(contentFromForm(form({ op: 'updateResource', resourceId: 'p', filePath: 's/p/a.pdf', fileSize: '-1' })).ok).toBe(false);
  });

  it('refuses unknown ops, kinds, statuses and bad numbers', () => {
    expect(contentFromForm(form({ op: 'dropTable' })).ok).toBe(false);
    expect(contentFromForm(form({ op: 'createResource', title: 't', kind: 'poll' })).ok).toBe(false);
    expect(contentFromForm(form({ op: 'updateStep', stepId: 's', status: 'live' })).ok).toBe(false);
    expect(contentFromForm(form({ op: 'updateProgramLesson', programLessonId: 'm', releaseAfterDays: 'soon' })).ok).toBe(false);
    expect(contentFromForm(form({ op: 'addLesson', programId: '', lessonId: 'x'})).ok).toBe(false);
  });

  it('parses moves', () => {
    expect(contentFromForm(form({ op: 'move', table: 'lesson_steps', id: 's', direction: 'up' }))).toEqual({
      ok: true,
      command: { op: 'move', table: 'lesson_steps', id: 's', direction: 'up' },
    });
  });

  it('reads a quiz question: rows keep their index, blank rows drop, ticked rows are correct', () => {
    const f = form({ op: 'saveQuestion', partId: 'p1', questionId: '', prompt: ' Which? ' });
    for (const label of ['Shears', '', 'Rope', '']) f.append('option', label);
    f.append('correct', '2');
    expect(contentFromForm(f)).toEqual({
      ok: true,
      command: {
        op: 'saveQuestion',
        partId: 'p1',
        questionId: null,
        prompt: 'Which?',
        options: [
          { label: 'Shears', correct: false },
          { label: 'Rope', correct: true },
        ],
      },
    });
    expect(contentFromForm(form({ op: 'deleteQuestion', questionId: 'q1' }))).toEqual({
      ok: true,
      command: { op: 'deleteQuestion', questionId: 'q1' },
    });
  });

  it('reads a pass mark and a quiz lock; blank clears them', () => {
    expect(contentFromForm(form({ op: 'updatePart', partId: 'p', passPercent: '80' }))).toMatchObject({
      command: { patch: { passPercent: 80 } },
    });
    expect(contentFromForm(form({ op: 'updatePart', partId: 'p', passPercent: '' }))).toMatchObject({
      command: { patch: { passPercent: null } },
    });
    expect(contentFromForm(form({ op: 'updatePart', partId: 'p', passPercent: 'most' })).ok).toBe(false);
    expect(contentFromForm(form({ op: 'updateProgramLesson', programLessonId: 'm', unlockQuizPartId: 'qz' }))).toMatchObject({
      command: { patch: { unlockQuizPartId: 'qz' } },
    });
  });

  it('makes a library item, loose or inside a parent', () => {
    expect(contentFromForm(form({ op: 'createResource', kind: 'audio', title: 'Talk' }))).toEqual({
      ok: true,
      command: { op: 'createResource', kind: 'audio', title: 'Talk', stepId: null },
    });
    expect(contentFromForm(form({ op: 'createStep', title: 'Warm up', lessonId: 'l1' }))).toEqual({
      ok: true,
      command: { op: 'createStep', title: 'Warm up', lessonId: 'l1' },
    });
  });

  it('reads tags as a list without blanks or repeats', () => {
    expect(contentFromForm(form({ op: 'updateResource', resourceId: 'r', title: 'A', tags: ' Rope, floor work,, rope ' }))).toEqual({
      ok: true,
      command: { op: 'updateResource', resourceId: 'r', patch: { title: 'A', tags: ['Rope', 'floor work'] } },
    });
    expect(contentFromForm(form({ op: 'updateResource', resourceId: 'r', tags: '' }))).toMatchObject({ command: { patch: { tags: [] } } });
  });

  it('splits a block form: heading is the block, the rest is its resource', () => {
    expect(contentFromForm(form({ op: 'updatePart', partId: 'p', heading: 'Read this', title: 'Guide', url: 'https://a.example' }))).toEqual({
      ok: true,
      command: { op: 'updatePart', partId: 'p', patch: { title: 'Read this' }, resource: { title: 'Guide', url: 'https://a.example' } },
    });
    expect(contentFromForm(form({ op: 'updatePart', partId: 'p', heading: '', passPercent: '80' }))).toEqual({
      ok: true,
      command: { op: 'updatePart', partId: 'p', patch: { title: null, passPercent: 80 }, resource: null },
    });
  });

  it('refuses an unknown content type', () => {
    expect(contentFromForm(form({ op: 'deleteContent', type: 'programs', id: 'x' })).ok).toBe(false);
  });
});
