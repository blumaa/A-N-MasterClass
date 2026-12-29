// Viewer (and platform admin) for this request. Server only, deduped per request.
import 'server-only';
import { cache } from 'react';
import { isHubSpace } from '@/config/platform';
import { getRepo, getServiceRepo } from '@/lib/data/getRepo';
import { asPlatformAdmin } from './platformUser';
import type { Profile, Space } from '@/lib/data/types';
import { sessionProfileId } from './session';
import { viewAsMode } from './viewAs';
import { resolveViewer, type Viewer } from './viewer';

/**
 * Service repo: RLS hides draft spaces from anonymous visitors, so the owner of a new draft space
 * could not reach its login or claim page. The profile id comes from the verified session, and
 * draft-space pages are gated by canSeeSpace. Page data still goes through getRepo (RLS).
 */
export const currentViewer = cache(
  async (spaceSlug: string): Promise<Viewer | null> =>
    resolveViewer(getServiceRepo(), spaceSlug, await sessionProfileId(), { viewAs: await viewAsMode() }),
);

/** Organization of a space: its hub (G45). Service repo, like currentViewer: its menu is on every page. */
export async function currentOrganization(space: Space): Promise<Space> {
  const hub = isHubSpace(space) ? space : await getServiceRepo().spaceById(space.organizationId);
  if (!hub) throw new Error(`space ${space.slug} has no organization`);
  return hub;
}

/** Signed-in platform admin on the platform host, else null. */
export const currentPlatformAdmin = cache(async (): Promise<Profile | null> => asPlatformAdmin(getRepo(), await sessionProfileId()));
