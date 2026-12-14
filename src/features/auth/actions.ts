'use server';
// Sign-in, sign-out and set-password (Supabase Auth). Accounts are made by purchase or grant
// (G4), never by self sign-up. Login is per host because the session cookies are (G2).
import { redirect } from 'next/navigation';
import { dataSource } from '@/config/dataSource';
import { endSession, passwordSignIn, sessionProfileId, setPassword } from '@/lib/auth/session';
import { libraryHref, safeNext, signInHref } from '@/lib/routes';
import { platformAdminHref, platformHomeHref, platformSignInHref } from '@/lib/platformPaths';
import { parseNewPassword, parseSignIn } from './forms';

export type AuthFormState = { message: string } | null;

const WRONG = 'That email and password do not match.';

async function signIn(form: FormData, next: string): Promise<AuthFormState> {
  if (dataSource() !== 'supabase') return { message: 'Password sign-in needs Supabase.' };
  const input = parseSignIn(form);
  if (!input.ok) return { message: input.message };
  if (!(await passwordSignIn(input.email, input.password))) return { message: WRONG };
  redirect(next);
}

/** Space sign-in: back to the page that sent them here (`next`), else the library. */
export async function signInAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  return signIn(form, safeNext(form.get('next')) ?? libraryHref);
}

/** Platform host sign-in (anyone with an account): back to `next`, else Discover Kinbaku. */
export async function platformSignInAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  return signIn(form, safeNext(form.get('next')) ?? platformHomeHref);
}

export async function signOutAction(): Promise<void> {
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

/** Space: back to `next` (hub: the community, G29), else the library. */
export async function setPasswordAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  return savePassword(form, safeNext(form.get('next')) ?? libraryHref, signInHref);
}

/** Platform host (G1): after the platform sign-in link (super admin or creator), lands on the admin area. */
export async function platformSetPasswordAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  return savePassword(form, platformAdminHref, platformSignInHref);
}
