'use server';
// Sign-in, sign-out and set-password (Supabase Auth). Accounts are made by purchase or grant
// (G4), never by self sign-up. Login is per host because the session cookies are (G2).
import { redirect } from 'next/navigation';
import { dataSource } from '@/config/dataSource';
import { isHubSpace } from '@/config/platform';
import { actionViewer } from '@/lib/auth/actionViewer';
import { endSession, passwordSignIn, sessionProfileId, setPassword } from '@/lib/auth/session';
import { setViewAs } from '@/lib/auth/viewAs';
import { safeNext, signInHref } from '@/lib/routes';
import { homeHref } from '@/lib/organizationPaths';
import { platformAdminHref } from '@/lib/platformPaths';
import { parseNewPassword, parseSignIn } from './forms';

export type AuthFormState = { message: string } | null;

/** Home, linked from the host this form was sent on. */
async function homeHere(): Promise<string> {
  const viewer = await actionViewer();
  return homeHref(viewer !== null && isHubSpace(viewer.space));
}

const WRONG = 'That email and password do not match.';

async function signIn(form: FormData, next: string): Promise<AuthFormState> {
  if (dataSource() !== 'supabase') return { message: 'Password sign-in needs Supabase.' };
  const input = parseSignIn(form);
  if (!input.ok) return { message: input.message };
  if (!(await passwordSignIn(input.email, input.password))) return { message: WRONG };
  redirect(next);
}

/** Space sign-in: back to the page that sent them here (`next`), else Home. */
export async function signInAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  return signIn(form, safeNext(form.get('next')) ?? (await homeHere()));
}

/** Platform host sign-in: back to `next`, else the admin area. */
export async function platformSignInAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  return signIn(form, safeNext(form.get('next')) ?? platformAdminHref);
}

export async function signOutAction(): Promise<void> {
  await setViewAs(null); // The next person on this browser starts without a preview.
  await endSession();
  redirect('/');
}

async function savePassword(form: FormData, next: string, signIn: string): Promise<AuthFormState> {
  if (!(await sessionProfileId())) redirect(signIn);
  const input = parseNewPassword(form);
  if (!input.ok) return { message: input.message };
  const result = await setPassword(input.password);
  if (!result.ok) return { message: result.message };
  redirect(next);
}

/** Space: on to `next` (the page picks it by role), else Home. */
export async function setPasswordAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  return savePassword(form, safeNext(form.get('next')) ?? (await homeHere()), signInHref);
}

/** Platform host (G1): after the platform sign-in link (super admin or creator), lands on the admin area. */
export async function platformSetPasswordAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  return savePassword(form, platformAdminHref, signInHref);
}
