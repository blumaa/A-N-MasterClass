// Content library part of the fake repo (G35-G37). Same rules as
// supabase/migrations/20261225000000_content_library.sql: same space, once per holder, in use, field checks.
import { VIMEO_REF } from '@/lib/video/vimeo';
import type { ContentRepo, ResourcePatch } from '../contentRepo';
import {
  ALT_TEXT_MAX,
  RESOURCE_TAGS_MAX,
  RESOURCE_TITLE_MAX,
  RESOURCE_URL_MAX,
  WEB_URL,
  type ContentType,
  type Lesson,
  type LessonStep,
  type Part,
  type ProgramLesson,
  type Resource,
  type Step,
} from '../contentTypes';
import {
  ALT_TEXT_TOO_LONG,
  ConstraintError,
  CONTENT_ALREADY_THERE,
  CONTENT_IN_USE,
  CONTENT_SPACE,
  INVALID_VIMEO_REF,
  QUIZ_PASS_PERCENT,
  RESOURCE_TAGS,
  RESOURCE_TITLE,
  RESOURCE_URL,
} from '../errors';
import type { Db } from './db';
import { removeQuizParts } from './fakeQuizRepo';
import { byPosition, must, nextPosition } from './rows';

export type FakeProgramLesson = Omit<ProgramLesson, 'lesson'> & { lessonId: string };
export type FakeLessonStep = Omit<LessonStep, 'step'> & { stepId: string };
/** resourceId null = quiz. */
export type FakePart = Omit<Part, 'resource'> & { resourceId: string | null };

const byTitle = <T extends { title: string }>(rows: T[]): T[] => rows.toSorted((a, b) => a.title.localeCompare(b.title));
const copyTitle = (title: string) => `Copy of ${title}`;

function checkTitle(title: string | undefined): void {
  if (title !== undefined && !title.trim()) throw new ConstraintError('title required');
}

function checkResource(p: ResourcePatch): void {
  if (p.title !== undefined && (!p.title.trim() || p.title.length > RESOURCE_TITLE_MAX)) throw new ConstraintError(RESOURCE_TITLE);
  if (p.url != null && (!WEB_URL.test(p.url) || p.url.length > RESOURCE_URL_MAX)) throw new ConstraintError(RESOURCE_URL);
  if (p.vimeoId != null && !VIMEO_REF.test(p.vimeoId)) throw new ConstraintError(INVALID_VIMEO_REF);
  if (p.fileSize != null && p.fileSize < 0) throw new ConstraintError('file size >= 0');
  if (p.altText != null && p.altText.length > ALT_TEXT_MAX) throw new ConstraintError(ALT_TEXT_TOO_LONG);
  if (p.tags && p.tags.length > RESOURCE_TAGS_MAX) throw new ConstraintError(RESOURCE_TAGS);
}

export function createFakeContentRepo(db: Db, id: (prefix: string) => string): ContentRepo {
  const resourceOf = (rid: string): Resource => must(db.resources.find((r) => r.id === rid), 'resource');
  const stepOf = (sid: string): Step => must(db.steps.find((s) => s.id === sid), 'step');
  const lessonOf = (lid: string): Lesson => must(db.lessons.find((l) => l.id === lid), 'lesson');
  const programOf = (pid: string) => must(db.products.find((p) => p.id === pid && p.kind === 'program'), 'program');

  const placedLesson = ({ lessonId, ...row }: FakeProgramLesson): ProgramLesson => ({ ...row, lesson: lessonOf(lessonId) });
  const placedStep = ({ stepId, ...row }: FakeLessonStep): LessonStep => ({ ...row, step: stepOf(stepId) });
  const toPart = ({ resourceId, ...row }: FakePart): Part => ({ ...row, resource: resourceId === null ? null : resourceOf(resourceId) });

  // SQL: trigger content_same_space.
  function sameSpace(a: { spaceId: string }, b: { spaceId: string }): void {
    if (a.spaceId !== b.spaceId) throw new ConstraintError(CONTENT_SPACE);
  }

  function insertPart(stepId: string, resourceId: string | null): Part {
    stepOf(stepId);
    const row: FakePart = {
      id: id('part'),
      stepId,
      resourceId,
      title: null,
      passPercent: null,
      position: nextPosition(db.parts.filter((p) => p.stepId === stepId)),
    };
    db.parts.push(row);
    return toPart(row);
  }

  // SQL: cascades from steps.
  function dropStep(stepId: string): void {
    removeQuizParts(db, new Set(db.parts.filter((p) => p.stepId === stepId).map((p) => p.id)));
    db.parts = db.parts.filter((p) => p.stepId !== stepId);
    db.stepProgress = db.stepProgress.filter((sp) => sp.stepId !== stepId);
    const comments = new Set(db.comments.filter((c) => c.targetType === 'step' && c.targetId === stepId).map((c) => c.id));
    db.reactions = db.reactions.filter((r) => !(r.targetType === 'comment' && comments.has(r.targetId)));
    db.comments = db.comments.filter((c) => !comments.has(c.id));
    db.notifications = db.notifications.filter((n) => n.stepId !== stepId);
    for (const p of db.programLessons) if (p.unlockAfterStepId === stepId) p.unlockAfterStepId = null;
    db.steps = db.steps.filter((s) => s.id !== stepId);
  }

  // SQL: trigger drop_stale_locks. A lock on something no longer in the program could never open.
  function dropStaleLocks(): void {
    const placed = (programId: string, stepId: string | undefined) =>
      db.programLessons.some(
        (p) => p.programId === programId && db.lessonSteps.some((ls) => ls.lessonId === p.lessonId && ls.stepId === stepId),
      );
    for (const p of db.programLessons) {
      if (p.unlockAfterStepId && !placed(p.programId, p.unlockAfterStepId)) p.unlockAfterStepId = null;
      const quizStep = db.parts.find((part) => part.id === p.unlockQuizPartId)?.stepId;
      if (p.unlockQuizPartId && !placed(p.programId, quizStep)) p.unlockQuizPartId = null;
    }
  }

  function copyPart(part: FakePart, stepId: string): void {
    const copy = { ...part, id: id('part'), stepId };
    db.parts.push(copy);
    for (const q of db.quizQuestions.filter((row) => row.partId === part.id)) {
      const question = { ...q, id: id('question'), partId: copy.id };
      db.quizQuestions.push(question);
      db.quizOptions.push(
        ...db.quizOptions.filter((o) => o.questionId === q.id).map((o) => ({ ...o, id: id('option'), questionId: question.id })),
      );
    }
  }

  const holders: Record<ContentType, (itemId: string) => boolean> = {
    resources: (rid) => db.parts.some((p) => p.resourceId === rid),
    steps: (sid) => db.lessonSteps.some((p) => p.stepId === sid),
    lessons: (lid) => db.programLessons.some((p) => p.lessonId === lid),
  };

  return {
    resources: async (spaceId) =>
      db.resources.filter((r) => r.spaceId === spaceId).toSorted((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
    resource: async (rid) => db.resources.find((r) => r.id === rid) ?? null,
    spaceSteps: async (spaceId) => byTitle(db.steps.filter((s) => s.spaceId === spaceId)),
    step: async (sid) => db.steps.find((s) => s.id === sid) ?? null,
    spaceLessons: async (spaceId) => byTitle(db.lessons.filter((l) => l.spaceId === spaceId)),
    lesson: async (lid) => db.lessons.find((l) => l.id === lid) ?? null,

    async contentUses(spaceId) {
      const steps = new Map(db.steps.filter((s) => s.spaceId === spaceId).map((s) => [s.id, s.title]));
      const lessons = new Map(db.lessons.filter((l) => l.spaceId === spaceId).map((l) => [l.id, l.title]));
      const programs = new Map(db.products.filter((p) => p.spaceId === spaceId).map((p) => [p.id, p.title]));
      const use = (type: ContentType, itemId: string, holderId: string, titles: Map<string, string>) => {
        const holderTitle = titles.get(holderId);
        return holderTitle === undefined ? [] : [{ type, itemId, holderId, holderTitle }];
      };
      return [
        ...db.parts.flatMap((p) => (p.resourceId === null ? [] : use('resources', p.resourceId, p.stepId, steps))),
        ...db.lessonSteps.flatMap((p) => use('steps', p.stepId, p.lessonId, lessons)),
        ...db.programLessons.flatMap((p) => use('lessons', p.lessonId, p.programId, programs)),
      ];
    },

    async createResource(input) {
      checkResource(input);
      const row: Resource = {
        text: null,
        url: null,
        vimeoId: null,
        aspect: null,
        filePath: null,
        fileSize: null,
        altText: null,
        tags: [],
        inLibrary: false,
        ...input,
        id: id('resource'),
        createdAt: new Date(),
      };
      db.resources.push(row);
      return row;
    },
    async updateResource(rid, patch) {
      checkResource(patch);
      const row = { ...resourceOf(rid), ...patch };
      db.resources = db.resources.map((r) => (r.id === rid ? row : r));
      return row;
    },
    async createStep(input) {
      checkTitle(input.title);
      const row: Step = { ...input, id: id('step'), description: null, status: 'draft' };
      db.steps.push(row);
      return row;
    },
    async updateStep(sid, patch) {
      checkTitle(patch.title);
      return Object.assign(stepOf(sid), patch);
    },
    async createLesson(input) {
      checkTitle(input.title);
      const row: Lesson = { ...input, id: id('lesson'), description: null, status: 'draft' };
      db.lessons.push(row);
      return row;
    },
    async updateLesson(lid, patch) {
      checkTitle(patch.title);
      return Object.assign(lessonOf(lid), patch);
    },

    async deleteContent(type, itemId) {
      if (holders[type](itemId)) throw new ConstraintError(CONTENT_IN_USE);
      if (type === 'resources') db.resources = db.resources.filter((r) => r.id !== itemId);
      if (type === 'steps') dropStep(itemId);
      if (type === 'lessons') {
        db.lessonSteps = db.lessonSteps.filter((p) => p.lessonId !== itemId);
        db.lessons = db.lessons.filter((l) => l.id !== itemId);
      }
    },
    async copyContent(type, itemId) {
      if (type === 'resources') {
        const from = resourceOf(itemId);
        const copy = { ...from, inLibrary: false, id: id('resource'), title: copyTitle(from.title).slice(0, RESOURCE_TITLE_MAX), createdAt: new Date() };
        db.resources.push(copy);
        return copy.id;
      }
      if (type === 'steps') {
        const from = stepOf(itemId);
        const copy: Step = { ...from, id: id('step'), title: copyTitle(from.title), status: 'draft' };
        db.steps.push(copy);
        for (const part of db.parts.filter((p) => p.stepId === itemId)) copyPart(part, copy.id);
        return copy.id;
      }
      const from = lessonOf(itemId);
      const copy: Lesson = { ...from, id: id('lesson'), title: copyTitle(from.title), status: 'draft' };
      db.lessons.push(copy);
      db.lessonSteps.push(
        ...db.lessonSteps.filter((p) => p.lessonId === itemId).map((p) => ({ ...p, id: id('place'), lessonId: copy.id })),
      );
      return copy.id;
    },

    programLessons: async (programId) => byPosition(db.programLessons.filter((p) => p.programId === programId)).map(placedLesson),
    async programLesson(pid) {
      const row = db.programLessons.find((p) => p.id === pid);
      return row ? placedLesson(row) : null;
    },
    async lessonSteps(lessonIds) {
      const ids = new Set(lessonIds);
      return byPosition(db.lessonSteps.filter((p) => ids.has(p.lessonId))).map(placedStep);
    },
    async lessonStep(pid) {
      const row = db.lessonSteps.find((p) => p.id === pid);
      return row ? placedStep(row) : null;
    },
    parts: async (stepId) => byPosition(db.parts.filter((p) => p.stepId === stepId)).map(toPart),
    async part(pid) {
      const row = db.parts.find((p) => p.id === pid);
      return row ? toPart(row) : null;
    },
    async programsWithStep(stepId) {
      const lessons = new Set(db.lessonSteps.filter((p) => p.stepId === stepId).map((p) => p.lessonId));
      return [...new Set(db.programLessons.filter((p) => lessons.has(p.lessonId)).map((p) => p.programId))];
    },

    async addLesson(programId, lessonId) {
      sameSpace(programOf(programId), lessonOf(lessonId));
      const siblings = db.programLessons.filter((p) => p.programId === programId);
      if (siblings.some((p) => p.lessonId === lessonId)) throw new ConstraintError(CONTENT_ALREADY_THERE);
      const row: FakeProgramLesson = {
        id: id('place'),
        programId,
        lessonId,
        position: nextPosition(siblings),
        unlockAfterStepId: null,
        unlockQuizPartId: null,
        releaseAfterDays: null,
        releaseAt: null,
      };
      db.programLessons.push(row);
      return placedLesson(row);
    },
    async updateProgramLesson(pid, patch) {
      if (patch.releaseAfterDays != null && patch.releaseAfterDays < 0) throw new ConstraintError('release_after_days >= 0');
      return placedLesson(Object.assign(must(db.programLessons.find((p) => p.id === pid), 'lesson'), patch));
    },
    async addStep(lessonId, stepId) {
      sameSpace(lessonOf(lessonId), stepOf(stepId));
      const siblings = db.lessonSteps.filter((p) => p.lessonId === lessonId);
      if (siblings.some((p) => p.stepId === stepId)) throw new ConstraintError(CONTENT_ALREADY_THERE);
      const row: FakeLessonStep = { id: id('place'), lessonId, stepId, position: nextPosition(siblings) };
      db.lessonSteps.push(row);
      return placedStep(row);
    },
    async addResource(stepId, resourceId) {
      sameSpace(stepOf(stepId), resourceOf(resourceId));
      return insertPart(stepId, resourceId);
    },
    addQuiz: async (stepId) => insertPart(stepId, null),
    async updatePart(pid, patch) {
      if (patch.passPercent != null && !(patch.passPercent >= 1 && patch.passPercent <= 100)) {
        throw new ConstraintError(QUIZ_PASS_PERCENT);
      }
      return toPart(Object.assign(must(db.parts.find((p) => p.id === pid), 'part'), patch));
    },
    async removeLesson(pid) {
      db.programLessons = db.programLessons.filter((p) => p.id !== pid);
      dropStaleLocks();
    },
    async removeStep(pid) {
      db.lessonSteps = db.lessonSteps.filter((p) => p.id !== pid);
      dropStaleLocks();
    },
    async removePart(pid) {
      removeQuizParts(db, new Set([pid]));
      db.parts = db.parts.filter((p) => p.id !== pid);
    },

    completedStepIds: async (profileId, programId) =>
      new Set(db.stepProgress.filter((sp) => sp.profileId === profileId && sp.programId === programId).map((sp) => sp.stepId)),
    async setStepComplete(profileId, programId, stepId, done) {
      const same = (sp: Db['stepProgress'][number]) => sp.profileId === profileId && sp.programId === programId && sp.stepId === stepId;
      if (!done) db.stepProgress = db.stepProgress.filter((sp) => !same(sp));
      else if (!db.stepProgress.some(same)) db.stepProgress.push({ profileId, programId, stepId, completedAt: new Date() });
    },
  };
}
