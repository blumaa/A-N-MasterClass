'use server';
// One Server Action for every program and content library form. Space from Host (actionViewer), never from the form.
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { actionViewer } from '@/lib/auth/actionViewer';
import { failureMessage } from '@/lib/data/commandResult';
import { getRepo } from '@/lib/data/getRepo';
import { drainSoon } from '@/lib/storage/cleanup';
import { editContent } from './api/edit';
import { contentFromForm } from './contentFromForm';
import { landingOf } from './landing';

export type EditState = { message: string } | null;

const FORBIDDEN = 'You do not have permission to edit programs.';

export async function editContentAction(_prev: EditState, form: FormData): Promise<EditState> {
  const parsed = contentFromForm(form);
  if (!parsed.ok) return { message: parsed.message };
  const viewer = await actionViewer();
  if (!viewer) return { message: FORBIDDEN };

  const result = await editContent(getRepo(), viewer, parsed.command);
  if (!result.ok) return { message: failureMessage(result, FORBIDDEN) };
  drainSoon();
  const landing = landingOf(parsed.command, result.id, form.get('redirectTo'));
  // Before redirect: a list in a shared layout keeps its old rows otherwise.
  refresh();
  if (landing) redirect(landing);
  return null;
}
