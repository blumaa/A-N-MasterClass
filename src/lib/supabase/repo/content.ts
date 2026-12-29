// Supabase Repo: content library, placements, progress (G35-G37). Semantics mirror
// src/lib/data/fake/fakeContentRepo.ts; rules live in 20261225000000_content_library.sql.
import type { ContentRepo, ResourcePatch, StepPatch } from '@/lib/data/contentRepo';
import type { ContentUse, LessonStep, ProgramLesson } from '@/lib/data/contentTypes';
import type { Json } from '@/lib/db/database.types';
import { check, defined, everyRow, isoOrNull, nextPosition, unwrap, unwrapMaybe, type Row, type RepoCtx } from './context';
import { toLessonStep, toPart, toProgramLesson, toResource, toStep } from './mapContent';

const PROGRAM_LESSON = '*, lessons(*)';
const LESSON_STEP = '*, steps(*)';
const PART = '*, resources(*)';

// RLS hides draft lessons and steps from members: their placements come back with a null embed.
const placedLesson = (r: Row<'program_lessons'> & { lessons: Row<'lessons'> | null }): ProgramLesson[] =>
  r.lessons ? [toProgramLesson(r, toStep(r.lessons))] : [];
const placedStep = (r: Row<'lesson_steps'> & { steps: Row<'steps'> | null }): LessonStep[] =>
  r.steps ? [toLessonStep(r, toStep(r.steps))] : [];

const resourceColumns = (p: ResourcePatch) =>
  defined({
    body: p.text as Json | undefined,
    url: p.url,
    vimeo_id: p.vimeoId,
    aspect: p.aspect,
    file_path: p.filePath,
    file_size: p.fileSize,
    alt_text: p.altText,
    tags: p.tags,
    in_library: p.inLibrary,
  });
const stepColumns = (p: StepPatch) => defined({ title: p.title, description: p.description, status: p.status });

export function createContentRepo({ db }: RepoCtx): ContentRepo {
  return {
    async resources(spaceId) {
      const supabase = await db();
      const rows = await everyRow((from, to) =>
        supabase.from('resources').select('*').eq('space_id', spaceId).order('created_at', { ascending: false }).order('id').range(from, to),
      );
      return rows.map(toResource);
    },
    async resource(id) {
      const row = unwrapMaybe(await (await db()).from('resources').select('*').eq('id', id).maybeSingle());
      return row && toResource(row);
    },
    async spaceSteps(spaceId) {
      return unwrap(await (await db()).from('steps').select('*').eq('space_id', spaceId).order('title')).map(toStep);
    },
    async step(id) {
      const row = unwrapMaybe(await (await db()).from('steps').select('*').eq('id', id).maybeSingle());
      return row && toStep(row);
    },
    async spaceLessons(spaceId) {
      return unwrap(await (await db()).from('lessons').select('*').eq('space_id', spaceId).order('title')).map(toStep);
    },
    async lesson(id) {
      const row = unwrapMaybe(await (await db()).from('lessons').select('*').eq('id', id).maybeSingle());
      return row && toStep(row);
    },
    async contentUses(spaceId) {
      const c = await db();
      const [parts, steps, lessons] = await Promise.all([
        c.from('parts').select('resource_id, steps!inner(id, title)').eq('steps.space_id', spaceId).not('resource_id', 'is', null),
        c.from('lesson_steps').select('step_id, lessons!inner(id, title)').eq('lessons.space_id', spaceId),
        c.from('program_lessons').select('lesson_id, products!inner(id, title)').eq('products.space_id', spaceId),
      ]);
      const use = (type: ContentUse['type'], itemId: string, holder: { id: string; title: string }): ContentUse => ({
        type,
        itemId,
        holderId: holder.id,
        holderTitle: holder.title,
      });
      return [
        ...unwrap(parts).map((r) => use('resources', r.resource_id!, r.steps)),
        ...unwrap(steps).map((r) => use('steps', r.step_id, r.lessons)),
        ...unwrap(lessons).map((r) => use('lessons', r.lesson_id, r.products)),
      ];
    },

    async createResource({ spaceId, kind, title, ...content }) {
      const row = unwrap(
        await (await db())
          .from('resources')
          .insert({ space_id: spaceId, kind, title, ...resourceColumns(content) })
          .select('*')
          .single(),
      );
      return toResource(row);
    },
    async updateResource(id, { title, ...content }) {
      const row = unwrap(
        await (await db())
          .from('resources')
          .update({ ...defined({ title }), ...resourceColumns(content) })
          .eq('id', id)
          .select('*')
          .single(),
      );
      return toResource(row);
    },
    async createStep({ spaceId, title }) {
      return toStep(unwrap(await (await db()).from('steps').insert({ space_id: spaceId, title }).select('*').single()));
    },
    async updateStep(id, patch) {
      return toStep(unwrap(await (await db()).from('steps').update(stepColumns(patch)).eq('id', id).select('*').single()));
    },
    async createLesson({ spaceId, title }) {
      return toStep(unwrap(await (await db()).from('lessons').insert({ space_id: spaceId, title }).select('*').single()));
    },
    async updateLesson(id, patch) {
      return toStep(unwrap(await (await db()).from('lessons').update(stepColumns(patch)).eq('id', id).select('*').single()));
    },

    // Foreign keys without cascade refuse while in use; comments, progress and quizzes of a step cascade.
    async deleteContent(type, id) {
      check(await (await db()).from(type).delete().eq('id', id));
    },
    async copyContent(type, id) {
      return unwrap(await (await db()).rpc('copy_content', { target_table: type, target_id: id }));
    },

    async programLessons(programId) {
      return unwrap(
        await (await db()).from('program_lessons').select(PROGRAM_LESSON).eq('program_id', programId).order('position'),
      ).flatMap(placedLesson);
    },
    async programLesson(id) {
      const row = unwrapMaybe(await (await db()).from('program_lessons').select(PROGRAM_LESSON).eq('id', id).maybeSingle());
      return (row && placedLesson(row)[0]) ?? null;
    },
    async lessonSteps(lessonIds) {
      if (lessonIds.length === 0) return [];
      return unwrap(
        await (await db()).from('lesson_steps').select(LESSON_STEP).in('lesson_id', [...lessonIds]).order('position'),
      ).flatMap(placedStep);
    },
    async lessonStep(id) {
      const row = unwrapMaybe(await (await db()).from('lesson_steps').select(LESSON_STEP).eq('id', id).maybeSingle());
      return (row && placedStep(row)[0]) ?? null;
    },
    async parts(stepId) {
      return unwrap(await (await db()).from('parts').select(PART).eq('step_id', stepId).order('position')).map(toPart);
    },
    async part(id) {
      const row = unwrapMaybe(await (await db()).from('parts').select(PART).eq('id', id).maybeSingle());
      return row && toPart(row);
    },
    async programsWithStep(stepId) {
      const rows = unwrap(
        await (await db()).from('program_lessons').select('program_id, lessons!inner(lesson_steps!inner(step_id))').eq('lessons.lesson_steps.step_id', stepId),
      );
      return [...new Set(rows.map((r) => r.program_id))];
    },

    async addLesson(programId, lessonId) {
      const c = await db();
      const position = await nextPosition(c, 'program_lessons', 'program_id', programId);
      const row = unwrap(
        await c.from('program_lessons').insert({ program_id: programId, lesson_id: lessonId, position }).select('*, lessons!inner(*)').single(),
      );
      return toProgramLesson(row, toStep(row.lessons));
    },
    async updateProgramLesson(id, patch) {
      const row = unwrap(
        await (await db())
          .from('program_lessons')
          .update(
            defined({
              unlock_after_step_id: patch.unlockAfterStepId,
              unlock_quiz_part_id: patch.unlockQuizPartId,
              release_after_days: patch.releaseAfterDays,
              release_at: isoOrNull(patch.releaseAt),
            }),
          )
          .eq('id', id)
          .select('*, lessons!inner(*)')
          .single(),
      );
      return toProgramLesson(row, toStep(row.lessons));
    },
    async addStep(lessonId, stepId) {
      const c = await db();
      const position = await nextPosition(c, 'lesson_steps', 'lesson_id', lessonId);
      const row = unwrap(
        await c.from('lesson_steps').insert({ lesson_id: lessonId, step_id: stepId, position }).select('*, steps!inner(*)').single(),
      );
      return toLessonStep(row, toStep(row.steps));
    },
    async addResource(stepId, resourceId) {
      const c = await db();
      const position = await nextPosition(c, 'parts', 'step_id', stepId);
      return toPart(unwrap(await c.from('parts').insert({ step_id: stepId, resource_id: resourceId, position }).select(PART).single()));
    },
    async addQuiz(stepId) {
      const c = await db();
      const position = await nextPosition(c, 'parts', 'step_id', stepId);
      return toPart(unwrap(await c.from('parts').insert({ step_id: stepId, kind: 'quiz', position }).select(PART).single()));
    },
    async updatePart(id, patch) {
      const row = unwrap(
        await (await db())
          .from('parts')
          .update(defined({ title: patch.title, pass_percent: patch.passPercent }))
          .eq('id', id)
          .select(PART)
          .single(),
      );
      return toPart(row);
    },
    async removeLesson(id) {
      check(await (await db()).from('program_lessons').delete().eq('id', id));
    },
    async removeStep(id) {
      check(await (await db()).from('lesson_steps').delete().eq('id', id));
    },
    async removePart(id) {
      check(await (await db()).from('parts').delete().eq('id', id));
    },

    async completedStepIds(profileId, programId) {
      const rows = unwrap(
        await (await db()).from('step_progress').select('step_id').eq('profile_id', profileId).eq('program_id', programId),
      );
      return new Set(rows.map((r) => r.step_id));
    },
    async setStepComplete(profileId, programId, stepId, done) {
      const c = await db();
      const row = { profile_id: profileId, program_id: programId, step_id: stepId };
      check(
        done
          ? await c.from('step_progress').upsert(row, { onConflict: 'profile_id,program_id,step_id', ignoreDuplicates: true })
          : await c.from('step_progress').delete().match(row),
      );
    },
  };
}
