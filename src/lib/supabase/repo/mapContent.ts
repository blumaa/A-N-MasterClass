// Row -> domain mappers for the content library.
import type { Lesson, LessonStep, Part, ProgramLesson, Resource, Step } from '@/lib/data/contentTypes';
import { docOf } from '@/lib/doc/doc';
import { toDate, toDateOrNull, type Row } from './context';

/** Resource.text lives in resources.body as a TipTap document (older rows: a plain string). */
export const toResource = (r: Row<'resources'>): Resource => ({
  id: r.id,
  spaceId: r.space_id,
  kind: r.kind as Resource['kind'],
  title: r.title,
  text: docOf(r.body),
  url: r.url,
  vimeoId: r.vimeo_id,
  aspect: r.aspect,
  filePath: r.file_path,
  fileSize: r.file_size,
  altText: r.alt_text,
  tags: r.tags,
  inLibrary: r.in_library,
  createdAt: toDate(r.created_at),
});

type StepRow = Pick<Row<'steps'>, 'id' | 'space_id' | 'title' | 'description' | 'status'>;

/** Lessons and steps carry the same fields. */
export const toStep = (r: StepRow): Step => ({
  id: r.id,
  spaceId: r.space_id,
  title: r.title,
  description: r.description,
  status: r.status as Step['status'],
});

export const toProgramLesson = (r: Row<'program_lessons'>, lesson: Lesson): ProgramLesson => ({
  id: r.id,
  programId: r.program_id,
  position: r.position,
  unlockAfterStepId: r.unlock_after_step_id,
  unlockQuizPartId: r.unlock_quiz_part_id,
  releaseAfterDays: r.release_after_days,
  releaseAt: toDateOrNull(r.release_at),
  lesson,
});

export const toLessonStep = (r: Row<'lesson_steps'>, step: Step): LessonStep => ({
  id: r.id,
  lessonId: r.lesson_id,
  position: r.position,
  step,
});

export type PartRow = Row<'parts'> & { resources: Row<'resources'> | null };

export function toPart(r: PartRow): Part {
  // resource null means quiz, so a hidden resource must never pass for one.
  if (r.resource_id !== null && r.resources === null) throw new Error(`part ${r.id}: resource not readable`);
  return {
    id: r.id,
    stepId: r.step_id,
    position: r.position,
    title: r.title,
    passPercent: r.pass_percent,
    resource: r.resources && toResource(r.resources),
  };
}
