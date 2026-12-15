// Viewer (and platform user) for this request. Server only, deduped per request.
import 'server-only';
import { cache } from 'react';
import { getRepo, getServiceRepo } from '@/lib/data/getRepo';
import { asPlatformUser, type PlatformUser } from './platformUser';
import { sessionProfileId } from './session';
import { viewAsMemberSet } from './viewAs';
import { resolveViewer, type Viewer } from './viewer';

/**
 * Service repo: RLS hides draft spaces from anonymous visitors, so the owner of a new draft space
 * could not reach its login or claim page. The profile id comes from the verified session, and
 * draft-space pages are gated by canSeeSpace. Page data still goes through getRepo (RLS).
 */
export const currentViewer = cache(
  async (spaceSlug: string): Promise<Viewer | null> =>
    resolveViewer(getServiceRepo(), spaceSlug, await sessionProfileId(), { asMember: await viewAsMemberSet() }),
);

/** Signed-in super admin or creator on the platform host, else null. */
export const currentPlatformUser = cache(async (): Promise<PlatformUser | null> => asPlatformUser(getRepo(), await sessionProfileId()));
