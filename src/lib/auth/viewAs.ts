// Super admin "View as member" switch (G30): a host cookie, read on every space page. Server only.
// Cookies are host-scoped, so the switch holds per site until the shared login domain (G17).
import 'server-only';
import { cookies } from 'next/headers';
import { cache } from 'react';
import { getServiceRepo } from '@/lib/data/getRepo';
import { sessionProfileId } from './session';

export const VIEW_AS_COOKIE = 'mc_view_as';

/** Switch cookie set. Only honoured for super admins (resolveViewer). */
export const viewAsMemberSet = cache(async (): Promise<boolean> => (await cookies()).get(VIEW_AS_COOKIE)?.value === 'member');

/** Super admin's current view: 'member' while switched, else 'admin'. Null for everyone else. */
export const currentViewAs = cache(async (): Promise<'admin' | 'member' | null> => {
  const profileId = await sessionProfileId();
  const profile = profileId ? await getServiceRepo().profile(profileId) : null;
  if (!profile?.isPlatformAdmin) return null;
  return (await viewAsMemberSet()) ? 'member' : 'admin';
});

/** Server Actions only. */
export async function setViewAsMember(on: boolean): Promise<void> {
  const jar = await cookies();
  if (on) jar.set(VIEW_AS_COOKIE, 'member', { httpOnly: true, sameSite: 'lax', path: '/' });
  else jar.delete(VIEW_AS_COOKIE);
}
