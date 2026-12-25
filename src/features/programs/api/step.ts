// Step page data + Complete & Continue (G6, G7). Parts only leave the server when the step is open.
import type { Viewer } from '@/lib/auth/viewer';
import type { Repo } from '@/lib/data/repo';
import { isFileKind, type Part } from '@/lib/data/types';
import type { StepAccess } from '@/lib/programs/access';
import { downloadName } from '@/lib/format/bytes';
import { programOutline, type Outline, type OutlineStep } from './outline';
import { quizViews, type QuizView } from './quizView';

export type StepView = {
  outline: Outline;
  step: OutlineStep & { description: string | null };
  access: StepAccess;
  parts: Part[];
  /** Quiz parts by id: questions (no key) and the viewer's latest attempt. */
  quizzes: Record<string, QuizView>;
  prevStepId: string | null;
  nextStepId: string | null;
};

export async function stepView(
  repo: Repo,
  viewer: Viewer,
  programSlug: string,
  stepId: string,
  now: Date,
): Promise<StepView | null> {
  const outline = await programOutline(repo, viewer, programSlug, now);
  if (!outline) return null;
  const flat = outline.lessons.flatMap((l) => l.steps);
  const at = flat.findIndex((s) => s.id === stepId);
  const found = flat[at];
  if (!found) return null;
  const row = await repo.step(stepId);
  const parts = found.access.kind === 'open' ? await repo.parts(stepId) : [];
  const quizzes = await quizViews(repo, viewer.profile?.id ?? null, outline.program.id, parts);
  return {
    outline,
    step: { ...found, description: row?.description ?? null },
    access: found.access,
    parts,
    quizzes,
    prevStepId: flat[at - 1]?.id ?? null,
    nextStepId: flat[at + 1]?.id ?? null,
  };
}

/** Whether the viewer may open a step in any program that holds it (the community StepGate). */
export async function stepOpen(repo: Repo, viewer: Viewer, stepId: string, now: Date): Promise<boolean> {
  const programs = await Promise.all((await repo.programsWithStep(stepId)).map((id) => repo.product(id)));
  const views = await Promise.all(
    programs.map((p) => (p?.spaceId === viewer.space.id ? stepView(repo, viewer, p.slug, stepId, now) : null)),
  );
  return views.some((v) => v?.access.kind === 'open');
}

/**
 * File of a picture, document or audio part, or null unless the viewer may read its step (stepView
 * gives parts only for an open step; RLS checks again). `name` = save-as name (documents); none = shown or played inline.
 */
export async function partFile(
  repo: Repo,
  viewer: Viewer,
  programSlug: string,
  stepId: string,
  partId: string,
  now: Date,
): Promise<{ path: string; name?: string } | null> {
  const view = await stepView(repo, viewer, programSlug, stepId, now);
  const part = view?.parts.find((p) => p.id === partId);
  const file = part?.resource;
  if (!file?.filePath || !isFileKind(file.kind)) return null;
  if (file.kind !== 'document') return { path: file.filePath };
  return { path: file.filePath, name: downloadName(part?.title ?? file.title, file.filePath) };
}

export type CompleteResult = { ok: true; nextStepId: string | null } | { ok: false; error: 'signed_out' | 'not_found' | 'not_open' };

export async function completeStep(
  repo: Repo,
  viewer: Viewer,
  programSlug: string,
  stepId: string,
  done: boolean,
  now: Date,
): Promise<CompleteResult> {
  if (!viewer.profile) return { ok: false, error: 'signed_out' };
  const view = await stepView(repo, viewer, programSlug, stepId, now);
  if (!view) return { ok: false, error: 'not_found' };
  if (view.access.kind !== 'open') return { ok: false, error: 'not_open' };
  await repo.setStepComplete(viewer.profile.id, view.outline.program.id, stepId, done);
  return { ok: true, nextStepId: view.nextStepId };
}
