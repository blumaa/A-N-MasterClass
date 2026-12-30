'use server';
// Club writes: Studio (products.edit), emails to members, join/leave and email choices (anyone signed in).
// Space from Host (actionViewer), never from the form.
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import type { ActionState } from '@/components/ActionForm/ActionForm';
import { actionViewer } from '@/lib/auth/actionViewer';
import { failureMessage } from '@/lib/data/commandResult';
import { getRepo, getServiceRepo } from '@/lib/data/getRepo';
import { emailLinkSecret } from '@/lib/email/mailers';
import { drainSoon } from '@/lib/storage/cleanup';
import { emailClub } from './api/emailClub';
import { clubMembership } from './api/member';
import { editClubs } from './api/studio';
import { stopClubEmail } from './api/unsubscribe';
import { clubMailerOf } from './clubMailer';
import { clubCommandFromForm, emailClubFromForm, membershipFromForm } from './clubsFromForm';
import { studioClubHref, studioClubsHref } from './paths';

const NO_EDIT = 'You do not have permission to edit clubs.';

export async function editClubsAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const parsed = clubCommandFromForm(form);
  if (!parsed.ok) return { message: parsed.message };
  const viewer = await actionViewer();
  if (!viewer) return { message: NO_EDIT };
  const { command } = parsed;
  const result = await editClubs(getRepo(), viewer, command);
  if (!result.ok) return { message: failureMessage(result, NO_EDIT) };
  drainSoon();
  // Before redirect: a list in a shared layout keeps its old rows otherwise.
  refresh();
  if (command.op === 'createClub' && result.id) redirect(studioClubHref(result.id));
  if (command.op === 'deleteClub') redirect(studioClubsHref);
  return null;
}

const NO_EMAIL = 'You do not have permission to email this club.';

export async function emailClubAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const parsed = emailClubFromForm(form);
  if (!parsed.ok) return { message: parsed.message };
  const viewer = await actionViewer();
  if (!viewer) return { message: NO_EMAIL };
  const mailer = await clubMailerOf(viewer.space.organizationId);
  const result = await emailClub(getRepo(), getServiceRepo(), viewer, parsed.command, mailer);
  if (!result.ok) return { message: failureMessage(result, NO_EMAIL) };
  refresh();
  return result;
}

const BAD_LINK = 'This link does not work. Open the one in your newest email.';

/** From the page behind the link in every club email. The signed token is the proof, not a session. */
export async function stopClubEmailAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const secret = emailLinkSecret();
  const token = form.get('token');
  if (!secret || typeof token !== 'string' || !(await stopClubEmail(getServiceRepo(), token, secret))) return { message: BAD_LINK };
  refresh();
  return null;
}

const SIGN_IN = 'Sign in to join a club.';

export async function clubMembershipAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const parsed = membershipFromForm(form);
  if (!parsed.ok) return { message: parsed.message };
  const viewer = await actionViewer();
  if (!viewer?.profile) return { message: SIGN_IN };
  const result = await clubMembership(getRepo(), getServiceRepo(), viewer, parsed.command);
  if (!result.ok) return { message: failureMessage(result, SIGN_IN) };
  refresh();
  return null;
}
