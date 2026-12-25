// Studio form -> ContentCommand. Every editor form posts `op` plus its fields.
// Only fields present in the form go into a patch; blank optional fields become null.
import type { Direction, ResourcePatch, StepPatch } from '@/lib/data/repo';
import { CONTENT_TYPES, PUBLISH_STATUSES, RESOURCE_KINDS } from '@/lib/data/types';
import { parseDoc } from '@/lib/doc/doc';
import { coverField, field, flag, parser, readWhole, titleAndSlug } from '@/lib/forms/commands';
import { FormError, optional, type FormReader as Reader } from '@/lib/forms/formReader';
import { quizOptionsOf } from '@/lib/programs/quiz';
import { vimeoRefOf } from '@/lib/video/vimeo';
import { MOVE_TABLES, type ContentCommand } from './api/edit';
import { LIBRARY_KINDS } from './contentKinds';

const DIRECTIONS: readonly Direction[] = ['up', 'down'];
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const asText = (v: string): string => v;
function asDays(v: string): number {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0) throw new FormError('Days must be a whole number, 0 or more.');
  return n;
}
function asDate(v: string): Date {
  if (!DATE.test(v)) throw new FormError('Use a date like 2026-12-01.');
  return new Date(`${v}T00:00:00Z`);
}
function asPercent(v: string): number {
  if (!/^\d+$/.test(v)) throw new FormError('Pass mark must be a whole number.');
  return Number(v);
}
function asVimeoId(v: string): string {
  const id = vimeoRefOf(v);
  if (!id) throw new FormError('Paste a Vimeo link or video id.');
  return id;
}

// Upload field: path + size travel together; a blank path clears both. Images (ImageUpload) send no size.
function fileFields(r: Reader) {
  const path = r.raw('filePath');
  if (path === undefined) return {};
  if (path === '') return { filePath: null, fileSize: null };
  return { filePath: path, fileSize: r.raw('fileSize') === undefined ? null : readWhole(r, 'fileSize', 'file size') };
}

function statusField(r: Reader) {
  return r.raw('status') === undefined ? {} : { status: r.oneOf('status', PUBLISH_STATUSES) };
}
function titleField(r: Reader) {
  return r.raw('title') === undefined ? {} : { title: r.required('title') };
}

const isEmpty = (patch: object): boolean => Object.keys(patch).length === 0;

/** "Rope, Floor work" -> ['Rope', 'Floor work']: blanks and repeats (any case) drop. */
function asTags(v: string): string[] {
  const byKey = new Map<string, string>();
  for (const tag of v.split(',').map((t) => t.trim()).filter(Boolean)) {
    if (!byKey.has(tag.toLowerCase())) byKey.set(tag.toLowerCase(), tag);
  }
  return [...byKey.values()];
}

/** Resource fields present in the form (ResourceFields). Part forms use the same names. */
function resourcePatch(r: Reader): ResourcePatch {
  const video = r.raw('video');
  return {
    ...titleField(r),
    ...optional(r, 'text', parseDoc),
    ...optional(r, 'url', asText),
    ...(video === undefined ? {} : { vimeoId: video === '' ? null : asVimeoId(video) }),
    ...fileFields(r),
    ...optional(r, 'altText', asText),
    ...field(r, 'tags', () => asTags(r.raw('tags') ?? '')),
    ...field(r, 'inLibrary', () => flag(r, 'inLibrary')),
  };
}

const stepPatch = (r: Reader): StepPatch => ({ ...titleField(r), ...optional(r, 'description', asText), ...statusField(r) });
const parent = (r: Reader, name: string): string | null => r.raw(name) || null;

/** "Make new" on the library page: one form, any kind, not placed anywhere yet. */
function newItem(r: Reader): ContentCommand {
  const kind = r.oneOf('kind', LIBRARY_KINDS);
  const title = r.required('title');
  if (kind === 'step') return { op: 'createStep', title, lessonId: null };
  if (kind === 'lesson') return { op: 'createLesson', title, programId: null };
  return { op: 'createResource', kind, title, stepId: null };
}

export const contentFromForm = parser<ContentCommand, 'createItem'>({
  switchMemberLibrary: (r) => ({ op: 'switchMemberLibrary', on: flag(r, 'on') }),
  createItem: newItem,
  createProgram: (r) => ({ op: 'createProgram', ...titleAndSlug(r) }),
  updateProgram: (r) => ({
    op: 'updateProgram',
    programId: r.required('programId'),
    patch: {
      ...titleField(r),
      ...optional(r, 'subtitle', asText),
      ...statusField(r),
      ...field(r, 'certificates', () => flag(r, 'certificates')),
      ...coverField(r),
    },
  }),
  createResource: (r) => ({
    op: 'createResource',
    kind: r.oneOf('kind', RESOURCE_KINDS),
    title: r.required('title'),
    stepId: parent(r, 'stepId'),
  }),
  updateResource: (r) => ({ op: 'updateResource', resourceId: r.required('resourceId'), patch: resourcePatch(r) }),
  createStep: (r) => ({ op: 'createStep', title: r.required('title'), lessonId: parent(r, 'lessonId') }),
  updateStep: (r) => ({ op: 'updateStep', stepId: r.required('stepId'), patch: stepPatch(r) }),
  createLesson: (r) => ({ op: 'createLesson', title: r.required('title'), programId: parent(r, 'programId') }),
  updateLesson: (r) => ({ op: 'updateLesson', lessonId: r.required('lessonId'), patch: stepPatch(r) }),
  copyContent: (r) => ({ op: 'copyContent', type: r.oneOf('type', CONTENT_TYPES), id: r.required('id') }),
  deleteContent: (r) => ({ op: 'deleteContent', type: r.oneOf('type', CONTENT_TYPES), id: r.required('id') }),
  addLesson: (r) => ({ op: 'addLesson', programId: r.required('programId'), lessonId: r.required('lessonId') }),
  updateProgramLesson: (r) => ({
    op: 'updateProgramLesson',
    programLessonId: r.required('programLessonId'),
    patch: {
      ...optional(r, 'unlockAfterStepId', asText),
      ...optional(r, 'unlockQuizPartId', asText),
      ...optional(r, 'releaseAfterDays', asDays),
      ...optional(r, 'releaseAt', asDate),
    },
  }),
  removeLesson: (r) => ({ op: 'removeLesson', programLessonId: r.required('programLessonId') }),
  addStep: (r) => ({ op: 'addStep', lessonId: r.required('lessonId'), stepId: r.required('stepId') }),
  removeStep: (r) => ({ op: 'removeStep', lessonStepId: r.required('lessonStepId') }),
  addResource: (r) => ({ op: 'addResource', stepId: r.required('stepId'), resourceId: r.required('resourceId') }),
  addQuiz: (r) => ({ op: 'addQuiz', stepId: r.required('stepId') }),
  // One form for the block: `heading` and `passPercent` are the block's own, the rest is its resource.
  updatePart: (r) => {
    const resource = resourcePatch(r);
    return {
      op: 'updatePart',
      partId: r.required('partId'),
      patch: {
        ...(r.raw('heading') === undefined ? {} : { title: r.raw('heading') || null }),
        ...optional(r, 'passPercent', asPercent),
      },
      resource: isEmpty(resource) ? null : resource,
    };
  },
  removePart: (r) => ({ op: 'removePart', partId: r.required('partId') }),
  // Option rows: label inputs named `option`, ticked `correct` boxes carry the row index.
  saveQuestion: (r) => ({
    op: 'saveQuestion',
    partId: r.required('partId'),
    questionId: r.raw('questionId') || null,
    prompt: r.required('prompt'),
    options: quizOptionsOf(r.rows('option'), r.all('correct')),
  }),
  deleteQuestion: (r) => ({ op: 'deleteQuestion', questionId: r.required('questionId') }),
  move: (r) => ({
    op: 'move',
    table: r.oneOf('table', MOVE_TABLES),
    id: r.required('id'),
    direction: r.oneOf('direction', DIRECTIONS),
  }),
});
