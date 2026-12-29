// Student view of a program: lessons, steps, access state, progress (G6, G7, G8, G26 quiz lock and certificate).
import { viewerCan, type Viewer } from '@/lib/auth/viewer';
import type { Repo } from '@/lib/data/repo';
import type { Lesson, Product, ProgramLesson, Step } from '@/lib/data/types';
import { stepAccess, type StepAccess } from '@/lib/programs/access';

export type OutlineStep = Pick<Step, 'id' | 'title' | 'status'> & { done: boolean; access: StepAccess };
export type OutlineLesson = Pick<Lesson, 'id' | 'title' | 'description' | 'status'> & {
  access: StepAccess;
  steps: OutlineStep[];
  completed: number;
};
export type Outline = {
  program: Product;
  lessons: OutlineLesson[];
  completed: number;
  total: number;
  continueStepId: string | null;
  hasAccess: boolean;
  isEditor: boolean;
  /** Certificates on, the viewer holds a grant and finished every counted step (G26). */
  certificateReady: boolean;
};

export async function programOutline(
  repo: Repo,
  viewer: Viewer,
  programSlug: string,
  now: Date,
): Promise<Outline | null> {
  const program = await repo.productBySlug(viewer.space.id, programSlug);
  if (!program || program.kind !== 'program') return null;
  const isEditor = viewerCan(viewer, 'products.edit');
  if (program.status !== 'published' && !isEditor) return null;

  const profileId = viewer.profile?.id ?? null;
  const [placed, grant, done] = await Promise.all([
    repo.programLessons(program.id),
    profileId ? repo.activeGrant(program.id, profileId, now) : null,
    profileId ? repo.completedStepIds(profileId, program.id) : new Set<string>(),
  ]);
  const gateQuizIds = placed.flatMap((p) => (p.unlockQuizPartId ? [p.unlockQuizPartId] : []));
  const [steps, attempts] = await Promise.all([
    repo.lessonSteps(placed.map((p) => p.lesson.id)),
    profileId ? repo.quizAttempts(profileId, program.id, gateQuizIds) : [],
  ]);
  const passedQuizPartIds = new Set(attempts.filter((a) => a.passed).map((a) => a.partId));

  const accessOf = (p: ProgramLesson, stepStatus: Step['status']): StepAccess =>
    stepAccess({
      productStatus: program.status,
      lessonStatus: p.lesson.status,
      stepStatus,
      unlockAfterStepId: p.unlockAfterStepId,
      unlockQuizPartId: p.unlockQuizPartId,
      releaseAfterDays: p.releaseAfterDays,
      releaseAt: p.releaseAt,
      grantedAt: grant?.grantedAt ?? null,
      completedStepIds: done,
      passedQuizPartIds,
      isEditor,
      now,
    });

  const lessons: OutlineLesson[] = [];
  // A step reused in two lessons of one program shows once, at its first place: one step page, one tick.
  const shown = new Set<string>();
  for (const p of placed) {
    if (p.lesson.status !== 'published' && !isEditor) continue;
    const lessonSteps: OutlineStep[] = [];
    for (const { lessonId, step } of steps) {
      if (lessonId !== p.lesson.id || shown.has(step.id) || (step.status !== 'published' && !isEditor)) continue;
      shown.add(step.id);
      lessonSteps.push({ id: step.id, title: step.title, status: step.status, done: done.has(step.id), access: accessOf(p, step.status) });
    }
    lessons.push({
      id: p.lesson.id,
      title: p.lesson.title,
      description: p.lesson.description,
      status: p.lesson.status,
      access: accessOf(p, 'published'),
      steps: lessonSteps,
      completed: lessonSteps.filter((s) => s.done).length,
    });
  }

  const flat = lessons.flatMap((l) => l.steps);
  const counted = lessons.flatMap((l) => (l.status === 'published' ? l.steps.filter((s) => s.status === 'published') : []));
  const completed = counted.filter((s) => s.done).length;
  const firstOpenTodo = flat.find((s) => s.access.kind === 'open' && !s.done);
  return {
    program,
    lessons,
    completed,
    total: counted.length,
    continueStepId: firstOpenTodo?.id ?? flat[0]?.id ?? null,
    hasAccess: isEditor || grant !== null,
    isEditor,
    certificateReady: program.certificates && grant !== null && counted.length > 0 && completed === counted.length,
  };
}
