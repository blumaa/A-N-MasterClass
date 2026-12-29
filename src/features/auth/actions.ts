'use server';
// Sign-in, sign-out and set-password (Supabase Auth). Joining and forgot password: emailActions.ts. Login is per host because the session cookies are (G2).
import { redirect } from 'next/navigation';
import { dataSource } from '@/config/dataSource';
import { isHubSpace } from '@/config/platform';
import { actionViewer } from '@/lib/auth/actionViewer';
import { endSession, passwordSignIn, sessionProfileId, setPassword } from '@/lib/auth/session';
import { siteLanding } from '@/lib/auth/siteViewers';
import { setViewAs } from '@/lib/auth/viewAs';
import { getServiceRepo } from '@/lib/data/getRepo';
import { safeNext, signInHref } from '@/lib/routes';
import { homeHref } from '@/lib/organizationPaths';
import { platformAdminHref } from '@/lib/platformPaths';
import { parseNewPassword, parseSignIn } from './forms';

export type AuthFormState = { message: string } | null;

/** Where the person goes on this host: `next`, else Home; a name first when they have none here. */
async function goOn(form: FormData, profileId: string): Promise<string> {
  const viewer = await actionViewer();
  const next = safeNext(form.get('next')) ?? homeHref(viewer !== null && isHubSpace(viewer.space));
  return viewer ? siteLanding(getServiceRepo(), viewer, profileId, next) : next;
}

const WRONG = 'That email and password do not match.';

async function signIn(form: FormData, next: (profileId: string) => Promise<string>): Promise<AuthFormState> {
  if (dataSource() !== 'supabase') return { message: 'Password sign-in needs Supabase.' };
  const input = parseSignIn(form);
  if (!input.ok) return { message: input.message };
  const profileId = await passwordSignIn(input.email, input.password);
  if (!profileId) return { message: WRONG };
  redirect(await next(profileId));
}

/** Space sign-in: back to the page that sent them here (`next`), else Home. */
export async function signInAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  return signIn(form, (profileId) => goOn(form, profileId));
}

/** Platform host sign-in: back to `next`, else the admin area. */
export async function platformSignInAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  return signIn(form, async () => safeNext(form.get('next')) ?? platformAdminHref);
}

export async function signOutAction(): Promise<void> {
  await setViewAs(null); // The next person on this browser starts without a preview.
  await endSession();
  redirect('/');
}

async function savePassword(form: FormData, next: (profileId: string) => Promise<string>): Promise<AuthFormState> {
  const profileId = await sessionProfileId();
  if (!profileId) redirect(signInHref);
  const input = parseNewPassword(form);
  if (!input.ok) return { message: input.message };
  const result = await setPassword(input.password);
  if (!result.ok) return { message: result.message };
  redirect(await next(profileId));
}

/** Space: on to `next` (the page picks it by role), else Home. */
export async function setPasswordAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  return savePassword(form, (profileId) => goOn(form, profileId));
}

/** Platform host (G1): after the platform sign-in link (platform admin), lands on the admin area. */
export async function platformSetPasswordAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  return savePassword(form, async () => platformAdminHref);
}
