'use server';
// Club studio writes (products.edit). Space from Host (actionViewer), never from the form.
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { actionViewer } from '@/lib/auth/actionViewer';
import { failureMessage } from '@/lib/data/commandResult';
import { getRepo } from '@/lib/data/getRepo';
import { drainSoon } from '@/lib/storage/cleanup';
import { editClubs } from './api/studio';
import { clubCommandFromForm } from './clubsFromForm';
import { studioClubHref, studioClubsHref } from './paths';

export type ClubState = { message: string } | null;

const NO_EDIT = 'You do not have permission to edit clubs.';

export async function editClubsAction(_prev: ClubState, form: FormData): Promise<ClubState> {
  const parsed = clubCommandFromForm(form);
  if (!parsed.ok) return { message: parsed.message };
  const viewer = await actionViewer();
  if (!viewer) return { message: NO_EDIT };
  const { command } = parsed;
  const result = await editClubs(getRepo(), viewer, command);
  if (!result.ok) return { message: failureMessage(result, NO_EDIT) };
  drainSoon();
  if (command.op === 'createClub' && result.id) redirect(studioClubHref(result.id));
  if (command.op === 'deleteClub') redirect(studioClubsHref);
  refresh();
  return null;
}
