// One entry point for every change to programs and the content library (G35-G37).
// Each command checks the capability (G15) and that every row it names lives in the viewer's space
// (tenant wall before RLS). Files are uploaded first (FileUpload, ImageUpload); a new path must sit in the
// space's library folder. DB triggers queue objects of deleted or replaced files (storage_trash).
import { viewerCan, type Viewer } from '@/lib/auth/viewer';
import type { CommandResult } from '@/lib/data/commandResult';
import { ConstraintError } from '@/lib/data/errors';
import type {
  Direction,
  LessonPatch,
  PartPatch,
  ProductPatch,
  ProgramLessonPatch,
  QuizQuestionInput,
  Repo,
  ResourcePatch,
  StepPatch,
} from '@/lib/data/repo';
import { isQuiz, type ContentType, type ResourceKind } from '@/lib/data/types';
import { isLibraryPath } from '@/lib/storage/uploadPath';

export type ContentCommand =
  // Member library on or off for the whole space (G39): needs settings.manage.
  | { op: 'switchMemberLibrary'; on: boolean }
  | { op: 'createProgram'; title: string; slug: string }
  | { op: 'updateProgram'; programId: string; patch: ProductPatch }
  // Library items. A parent id also puts the new item at the end of that parent.
  | { op: 'createResource'; kind: ResourceKind; title: string; stepId: string | null; content?: ResourcePatch }
  | { op: 'updateResource'; resourceId: string; patch: ResourcePatch }
  | { op: 'createStep'; title: string; lessonId: string | null }
  | { op: 'updateStep'; stepId: string; patch: StepPatch }
  | { op: 'createLesson'; title: string; programId: string | null }
  | { op: 'updateLesson'; lessonId: string; patch: LessonPatch }
  | { op: 'copyContent'; type: ContentType; id: string }
  | { op: 'deleteContent'; type: ContentType; id: string }
  // Places. Taking out never deletes.
  | { op: 'addLesson'; programId: string; lessonId: string }
  | { op: 'updateProgramLesson'; programLessonId: string; patch: ProgramLessonPatch }
  | { op: 'removeLesson'; programLessonId: string }
  | { op: 'addStep'; lessonId: string; stepId: string }
  | { op: 'removeStep'; lessonStepId: string }
  | { op: 'addResource'; stepId: string; resourceId: string }
  | { op: 'addQuiz'; stepId: string }
  | { op: 'updatePart'; partId: string; patch: PartPatch; resource: ResourcePatch | null }
  | { op: 'removePart'; partId: string }
  | ({ op: 'saveQuestion' } & QuizQuestionInput)
  | { op: 'deleteQuestion'; questionId: string }
  | { op: 'move'; table: MoveTable; id: string; direction: Direction };

export const MOVE_TABLES = ['program_lessons', 'lesson_steps', 'parts'] as const;
type MoveTable = (typeof MOVE_TABLES)[number];

// The space a row belongs to; null = row missing.
type Space = Promise<string | null>;

const spaceOf = (repo: Repo) => {
  const program = async (id: string): Space => {
    const p = await repo.product(id);
    return p?.kind === 'program' ? p.spaceId : null;
  };
  const content = async (type: ContentType, id: string): Space => {
    const row = await (type === 'resources' ? repo.resource(id) : type === 'steps' ? repo.step(id) : repo.lesson(id));
    return row?.spaceId ?? null;
  };
  const programLesson = async (id: string): Space => (await repo.programLesson(id))?.lesson.spaceId ?? null;
  const lessonStep = async (id: string): Space => (await repo.lessonStep(id))?.step.spaceId ?? null;
  const part = async (id: string): Space => {
    const p = await repo.part(id);
    return p && content('steps', p.stepId);
  };
  /** Only a quiz part owns questions; an edited question must already belong to it. */
  const quiz = async (partId: string, questionId: string | null): Space => {
    const [p, question] = await Promise.all([repo.part(partId), questionId ? repo.quizQuestion(questionId) : null]);
    if (!p || !isQuiz(p) || (questionId && question?.partId !== partId)) return null;
    return content('steps', p.stepId);
  };
  const question = async (id: string): Space => {
    const q = await repo.quizQuestion(id);
    return q && part(q.partId);
  };
  return { program, content, programLesson, lessonStep, part, quiz, question };
};

/** The space of every row the command names. */
function spacesOf(repo: Repo, c: ContentCommand): Space[] {
  const of = spaceOf(repo);
  switch (c.op) {
    case 'createProgram':
    case 'switchMemberLibrary':
      return [];
    case 'updateProgram':
      return [of.program(c.programId)];
    case 'createResource':
      return c.stepId ? [of.content('steps', c.stepId)] : [];
    case 'updateResource':
      return [of.content('resources', c.resourceId)];
    case 'createStep':
      return c.lessonId ? [of.content('lessons', c.lessonId)] : [];
    case 'updateStep':
    case 'addQuiz':
      return [of.content('steps', c.stepId)];
    case 'createLesson':
      return c.programId ? [of.program(c.programId)] : [];
    case 'updateLesson':
      return [of.content('lessons', c.lessonId)];
    case 'copyContent':
    case 'deleteContent':
      return [of.content(c.type, c.id)];
    case 'addLesson':
      return [of.program(c.programId), of.content('lessons', c.lessonId)];
    case 'updateProgramLesson':
    case 'removeLesson':
      return [of.programLesson(c.programLessonId)];
    case 'addStep':
      return [of.content('lessons', c.lessonId), of.content('steps', c.stepId)];
    case 'removeStep':
      return [of.lessonStep(c.lessonStepId)];
    case 'addResource':
      return [of.content('steps', c.stepId), of.content('resources', c.resourceId)];
    case 'updatePart':
    case 'removePart':
      return [of.part(c.partId)];
    case 'saveQuestion':
      return [of.quiz(c.partId, c.questionId)];
    case 'deleteQuestion':
      return [of.question(c.questionId)];
    case 'move':
      return [{ program_lessons: of.programLesson, lesson_steps: of.lessonStep, parts: of.part }[c.table](c.id)];
  }
}

/** A changed file path must be an upload in the library folder; an unchanged (older) one may stay. */
function checkFile(viewer: Viewer, filePath: string | null | undefined, current: string | null): void {
  if (filePath && filePath !== current && !isLibraryPath(filePath, viewer.space.id)) throw new ConstraintError('Upload the file again.');
}

async function saveResource(repo: Repo, viewer: Viewer, id: string, patch: ResourcePatch): Promise<void> {
  if (patch.filePath) checkFile(viewer, patch.filePath, (await repo.resource(id))?.filePath ?? null);
  await repo.updateResource(id, patch);
}

/** A lock points at a step or quiz of the same program. */
async function checkLocks(repo: Repo, programLessonId: string, patch: ProgramLessonPatch): Promise<void> {
  const programId = (await repo.programLesson(programLessonId))?.programId ?? '';
  const inProgram = async (stepId: string) => (await repo.programsWithStep(stepId)).includes(programId);
  if (patch.unlockAfterStepId && !(await inProgram(patch.unlockAfterStepId))) {
    throw new ConstraintError('gate step must belong to this program');
  }
  if (patch.unlockQuizPartId) {
    const quiz = await repo.part(patch.unlockQuizPartId);
    if (!quiz || !isQuiz(quiz) || !(await inProgram(quiz.stepId))) {
      throw new ConstraintError('gate quiz must be a quiz in this program');
    }
  }
}

/** Runs the command; returns the id of what it made. */
async function run(repo: Repo, viewer: Viewer, c: ContentCommand): Promise<string | undefined> {
  const spaceId = viewer.space.id;
  switch (c.op) {
    case 'switchMemberLibrary':
      return void (await repo.updateSpace(spaceId, { libraryOn: c.on }));
    case 'createProgram':
      return (await repo.createProduct({ spaceId, kind: 'program', slug: c.slug, title: c.title })).id;
    case 'updateProgram':
      return void (await repo.updateProduct(c.programId, c.patch));
    case 'createResource': {
      checkFile(viewer, c.content?.filePath, null);
      const { id } = await repo.createResource({ spaceId, kind: c.kind, title: c.title, ...c.content });
      if (c.stepId) await repo.addResource(c.stepId, id);
      return id;
    }
    case 'updateResource':
      return void (await saveResource(repo, viewer, c.resourceId, c.patch));
    case 'createStep': {
      const { id } = await repo.createStep({ spaceId, title: c.title });
      if (c.lessonId) await repo.addStep(c.lessonId, id);
      return id;
    }
    case 'updateStep':
      return void (await repo.updateStep(c.stepId, c.patch));
    case 'createLesson': {
      const { id } = await repo.createLesson({ spaceId, title: c.title });
      if (c.programId) await repo.addLesson(c.programId, id);
      return id;
    }
    case 'updateLesson':
      return void (await repo.updateLesson(c.lessonId, c.patch));
    case 'copyContent':
      return repo.copyContent(c.type, c.id);
    case 'deleteContent':
      return void (await repo.deleteContent(c.type, c.id));
    case 'addLesson':
      return (await repo.addLesson(c.programId, c.lessonId)).id;
    case 'updateProgramLesson':
      await checkLocks(repo, c.programLessonId, c.patch);
      return void (await repo.updateProgramLesson(c.programLessonId, c.patch));
    case 'removeLesson':
      return void (await repo.removeLesson(c.programLessonId));
    case 'addStep':
      return (await repo.addStep(c.lessonId, c.stepId)).id;
    case 'removeStep':
      return void (await repo.removeStep(c.lessonStepId));
    case 'addResource':
      return (await repo.addResource(c.stepId, c.resourceId)).id;
    case 'addQuiz':
      return (await repo.addQuiz(c.stepId)).id;
    case 'updatePart': {
      const resource = c.resource && (await repo.part(c.partId))?.resource;
      if (c.resource && resource) await saveResource(repo, viewer, resource.id, c.resource);
      return void (await repo.updatePart(c.partId, c.patch));
    }
    case 'removePart':
      return void (await repo.removePart(c.partId));
    case 'saveQuestion':
      return repo.saveQuizQuestion({ partId: c.partId, questionId: c.questionId, prompt: c.prompt, options: c.options });
    case 'deleteQuestion':
      return void (await repo.deleteQuizQuestion(c.questionId));
    case 'move':
      return void (await repo.move(c.table, c.id, c.direction));
  }
}

export async function editContent(repo: Repo, viewer: Viewer, c: ContentCommand): Promise<CommandResult> {
  if (!viewerCan(viewer, c.op === 'switchMemberLibrary' ? 'settings.manage' : 'products.edit')) return { ok: false, error: 'forbidden' };
  const spaces = await Promise.all(spacesOf(repo, c));
  if (spaces.some((id) => id !== viewer.space.id)) return { ok: false, error: 'not_found' };
  try {
    return { ok: true, id: await run(repo, viewer, c) };
  } catch (e) {
    if (e instanceof ConstraintError) return { ok: false, error: 'invalid', message: e.message };
    throw e;
  }
}
