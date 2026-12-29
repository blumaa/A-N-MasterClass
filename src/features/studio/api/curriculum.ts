// Studio program outline: program > lessons > steps, with the quizzes a lesson can lock on and the
// library items that can still be added.
import { viewerCan, type Viewer } from '@/lib/auth/viewer';
import type { Repo } from '@/lib/data/repo';
import { isQuiz, type Lesson, type LessonStep, type Part, type Product, type ProgramLesson, type QuizQuestion, type Step } from '@/lib/data/types';
import { countUses } from './uses';

export type CurriculumLesson = ProgramLesson & { steps: LessonStep[]; quizzes: { id: string; label: string }[] };
export type Curriculum = {
  program: Product;
  lessons: CurriculumLesson[];
  /** Library lessons not in this program yet. */
  freeLessons: Lesson[];
  /** Every step of the library. */
  librarySteps: Step[];
  /** How many programs hold each lesson, by lesson id. */
  lessonUses: Record<string, number>;
};

export async function studioPrograms(repo: Repo, viewer: Viewer): Promise<Product[] | null> {
  if (!viewerCan(viewer, 'products.edit')) return null;
  return (await repo.products(viewer.space.id)).filter((p) => p.kind === 'program');
}

/** The program for its editors, else null. */
export async function studioProgram(repo: Repo, viewer: Viewer, slug: string): Promise<Product | null> {
  if (!viewerCan(viewer, 'products.edit')) return null;
  const program = await repo.productBySlug(viewer.space.id, slug);
  return program?.kind === 'program' ? program : null;
}

export async function curriculum(repo: Repo, viewer: Viewer, programSlug: string): Promise<Curriculum | null> {
  const program = await studioProgram(repo, viewer, programSlug);
  if (!program) return null;
  const [placed, allLessons, librarySteps, uses] = await Promise.all([
    repo.programLessons(program.id),
    repo.spaceLessons(viewer.space.id),
    repo.spaceSteps(viewer.space.id),
    repo.contentUses(viewer.space.id),
  ]);
  const steps = await repo.lessonSteps(placed.map((p) => p.lesson.id));
  const quizzes = await Promise.all(
    steps.map(async (s) =>
      (await repo.parts(s.step.id)).filter(isQuiz).map((p) => ({ id: p.id, label: `${s.step.title}: ${p.title ?? 'Quiz'}` })),
    ),
  );
  const inProgram = new Set(placed.map((p) => p.lesson.id));
  return {
    program,
    lessons: placed.map((p) => ({
      ...p,
      steps: steps.filter((s) => s.lessonId === p.lesson.id),
      quizzes: steps.flatMap((s, i) => (s.lessonId === p.lesson.id ? (quizzes[i] ?? []) : [])),
    })),
    freeLessons: allLessons.filter((l) => !inProgram.has(l.id)),
    librarySteps,
    lessonUses: countUses(uses.filter((u) => u.type === 'lessons')),
  };
}

/** A question with its answer key, for the Studio editor only. */
export type EditorQuestion = Omit<QuizQuestion, 'options'> & { options: { id: string; label: string; correct: boolean }[] };

/** Questions with keys by quiz part id. null = not an editor. */
export async function quizEditor(repo: Repo, viewer: Viewer, parts: Part[]): Promise<Record<string, EditorQuestion[]> | null> {
  if (!viewerCan(viewer, 'products.edit')) return null;
  const ids = parts.filter(isQuiz).map((p) => p.id);
  if (ids.length === 0) return {};
  const [questions, key] = await Promise.all([repo.quizQuestions(ids), repo.quizKey(ids)]);
  const byPart: Record<string, EditorQuestion[]> = Object.fromEntries(ids.map((id) => [id, []]));
  for (const q of questions) {
    byPart[q.partId]?.push({ ...q, options: q.options.map((o) => ({ ...o, correct: key.has(o.id) })) });
  }
  return byPart;
}
