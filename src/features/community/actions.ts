'use server';
// Studio community forms, mark-all-read and push settings. Space from Host (actionViewer), never from the form.
// Member writes (posts, comments, reactions) need the programs StepGate and live in app/.
import { refresh } from 'next/cache';
import { actionViewer } from '@/lib/auth/actionViewer';
import { siteViewers } from '@/lib/auth/siteViewers';
import { failureMessage } from '@/lib/data/commandResult';
import { getRepo } from '@/lib/data/getRepo';
import { drainSoon } from '@/lib/storage/cleanup';
import { markSiteRead } from './api/notifications';
import { savePushTypes } from './api/pushSettings';
import { editCommunity } from './api/studio';
import { studioCommunityCommandFromForm } from './commandFromForm';

export type EditState = { message: string } | null;

const FORBIDDEN = 'You do not have permission to edit communities.';

export async function editCommunityAction(_prev: EditState, form: FormData): Promise<EditState> {
  const parsed = studioCommunityCommandFromForm(form);
  if (!parsed.ok) return { message: parsed.message };
  const viewer = await actionViewer();
  if (!viewer) return { message: FORBIDDEN };

  const { command } = parsed;
  const result = await editCommunity(getRepo(), viewer, command);
  if (!result.ok) return { message: failureMessage(result, FORBIDDEN) };
  drainSoon();
  refresh();
  return null;
}

export async function markAllReadAction(): Promise<EditState> {
  const viewer = await actionViewer();
  if (!viewer) return { message: 'Sign in to see notifications.' };
  await markSiteRead(getRepo(), await siteViewers(viewer), new Date());
  refresh();
  return null;
}

export async function savePushTypesAction(_prev: EditState, form: FormData): Promise<EditState> {
  const viewer = await actionViewer();
  if (!viewer) return { message: 'Sign in to change push settings.' };
  const result = await savePushTypes(getRepo(), viewer, form.getAll('on'));
  if (!result.ok) return { message: failureMessage(result, 'Sign in to change push settings.') };
  refresh();
  return null;
}
