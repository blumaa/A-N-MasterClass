// The signed-in person and what they have in all spaces of this organization. Signed out: sign in, then back.
import 'server-only';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { myThings } from '@/features/platform/api/myThings';
import { landing } from '@/lib/auth/landing';
import { getRepo } from '@/lib/data/getRepo';
import { signInFor } from '@/lib/routes';
import { requestPlatformOrigin } from '@/lib/tenancy/requestPlatformOrigin';
import { organizationViewer } from '../../../organizationViewer';

export const loadHome = cache(async (space: string, returnTo: string) => {
  const now = new Date();
  const viewer = await organizationViewer(space, returnTo);
  if (!viewer.profile) redirect(signInFor(returnTo));
  const profileId = viewer.profile.id;
  const start = await landing(getRepo(), viewer.space, profileId, returnTo);
  if (start !== returnTo) redirect(start); // Left before choosing a name.
  const things = await myThings(getRepo(), { organizationId: viewer.space.id, platformOrigin: await requestPlatformOrigin(), profileId, now });
  return { viewer, profileId, things, now };
});
