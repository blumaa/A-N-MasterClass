// Platform pages: signed out -> sign in; signed in without a platform role (or not super admin on
// admin pages) -> 404.
import 'server-only';
import { notFound, redirect } from 'next/navigation';
import { platformAdminHref } from '@/lib/platformPaths';
import { signInFor } from '@/lib/routes';
import { currentPlatformUser } from '@/lib/auth/currentViewer';
import type { PlatformUser } from '@/lib/auth/platformUser';
import { sessionProfileId } from '@/lib/auth/session';

export async function requirePlatformUser(): Promise<PlatformUser> {
  if (!(await sessionProfileId())) redirect(signInFor(platformAdminHref));
  const user = await currentPlatformUser();
  if (!user) notFound();
  return user;
}

export async function requirePlatformAdmin(): Promise<PlatformUser> {
  const user = await requirePlatformUser();
  if (user.role !== 'admin') notFound();
  return user;
}
