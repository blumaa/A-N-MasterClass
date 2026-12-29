// Platform pages: signed out -> sign in; signed in but not a platform admin -> 404.
import 'server-only';
import { notFound, redirect } from 'next/navigation';
import { currentPlatformAdmin } from '@/lib/auth/currentViewer';
import { sessionProfileId } from '@/lib/auth/session';
import type { Profile } from '@/lib/data/types';
import { platformAdminHref } from '@/lib/platformPaths';
import { signInFor } from '@/lib/routes';

export async function requirePlatformAdmin(): Promise<Profile> {
  if (!(await sessionProfileId())) redirect(signInFor(platformAdminHref));
  const admin = await currentPlatformAdmin();
  if (!admin) notFound();
  return admin;
}
