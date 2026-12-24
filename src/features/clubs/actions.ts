'use server';
// Club writes: Studio (products.edit) and join/leave (anyone signed in). Space from Host (actionViewer), never from the form.
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { actionViewer } from '@/lib/auth/actionViewer';
import { failureMessage } from '@/lib/data/commandResult';
import { getRepo, getServiceRepo } from '@/lib/data/getRepo';
import { drainSoon } from '@/lib/storage/cleanup';
import { clubMembership } from './api/member';
import { editClubs } from './api/studio';
import { clubCommandFromForm, membershipFromForm } from './clubsFromForm';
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

const SIGN_IN = 'Sign in to join a club.';

export async function clubMembershipAction(_prev: ClubState, form: FormData): Promise<ClubState> {
  const parsed = membershipFromForm(form);
  if (!parsed.ok) return { message: parsed.message };
  const viewer = await actionViewer();
  if (!viewer?.profile) return { message: SIGN_IN };
  const result = await clubMembership(getRepo(), getServiceRepo(), viewer, parsed.command);
  if (!result.ok) return { message: failureMessage(result, SIGN_IN) };
  refresh();
  return null;
}
