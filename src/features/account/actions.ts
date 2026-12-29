'use server';
// Account Server Actions. Space and member from the session (actionViewer), never from the form.
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { isHubSpace } from '@/config/platform';
import type { ActionState } from '@/components/ActionForm/ActionForm';
import { actionViewer } from '@/lib/auth/actionViewer';
import { endSession } from '@/lib/auth/session';
import { failureMessage } from '@/lib/data/commandResult';
import { getRepo, getServiceRepo } from '@/lib/data/getRepo';
import type { Repo } from '@/lib/data/repo';
import { homePath } from '@/lib/organizationPaths';
import { safeNext } from '@/lib/routes';
import { drainSoon } from '@/lib/storage/cleanup';
import { deleteLogin, leaveOrganization } from './api/memberData';
import { chooseName, saveMyProfile } from './api/profile';

const FORBIDDEN = 'Sign in to edit your profile.';

const text = (form: FormData, key: string): string => {
  const value = form.get(key);
  return typeof value === 'string' ? value : '';
};

export async function saveProfileAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const viewer = await actionViewer();
  if (!viewer) return { message: FORBIDDEN };
  const result = await saveMyProfile(getRepo(), viewer, {
    displayName: text(form, 'displayName'),
    bio: text(form, 'bio') || null,
    avatarPath: text(form, 'avatarPath') || null,
  });
  if (!result.ok) return { message: failureMessage(result, FORBIDDEN) };
  drainSoon();
  refresh();
  return { message: 'Saved', ok: true };
}

/** First visit to an organization (G46): the name other members see. With it the person is a member. */
export async function chooseNameAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const viewer = await actionViewer();
  if (!viewer?.profile || !isHubSpace(viewer.space)) return { message: FORBIDDEN };
  const result = await chooseName(getRepo(), getServiceRepo(), viewer, text(form, 'displayName'));
  if (!result.ok) return { message: failureMessage(result, FORBIDDEN) };
  redirect(safeNext(form.get('next')) ?? homePath);
}

type Leave = typeof deleteLogin;

async function leave(run: Leave, repo: Repo): Promise<ActionState> {
  const viewer = await actionViewer();
  if (!viewer) return { message: FORBIDDEN };
  const result = await run(repo, viewer);
  if (!result.ok) return { message: failureMessage(result, FORBIDDEN) };
  drainSoon();
  await endSession();
  redirect('/');
}

/** Leaves this organization (G46), then signs out: nothing is left to sign in to here. */
export const leaveOrganizationAction = async (_prev: ActionState): Promise<ActionState> => leave(leaveOrganization, getRepo());

/** Deletes the login with everything it has, in every organization. */
export const deleteLoginAction = async (_prev: ActionState): Promise<ActionState> => leave(deleteLogin, getServiceRepo());
