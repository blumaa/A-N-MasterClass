// The signed-in person on the platform host and what they have in all spaces. Signed out: sign in, then back.
import 'server-only';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { HUB_SLUG } from '@/config/platform';
import { myThings } from '@/features/platform/api/myThings';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { platformSignInFor } from '@/lib/platformPaths';
import { headersOrigin } from '@/lib/tenancy/origin';

export const loadHome = cache(async (returnTo: string) => {
  const now = new Date();
  const viewer = await currentViewer(HUB_SLUG);
  if (!viewer?.profile) redirect(platformSignInFor(returnTo));
  const profileId = viewer.profile.id;
  const things = await myThings(getRepo(), { organizationId: viewer.space.organizationId, platformOrigin: headersOrigin(await headers()), profileId, now });
  return { viewer, profileId, things, now };
});
