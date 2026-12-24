// Studio hand-off (G2): sessions are per host and vercel.app hosts share no cookies, so the platform
// signs a person in on a space with a one-time token for that space, living 60 seconds, carried in
// the redirect. Only its hash is stored. The token signs in only its owner: no one gains access.
import { HUB_SLUG } from '@/config/platform';
import { issueClaimLink } from '@/lib/auth/claimLinks';
import type { Repo } from '@/lib/data/repo';
import { handoffPath, studioHref } from '@/lib/routes';
import { spaceLinkBySlug } from './addresses';

export const HANDOFF_TTL_MS = 60_000;

/** `next` (a path) on the space's address, signed in as profileId; null when the space has no address. */
export async function spaceHandoffUrl(
  repo: Repo,
  platformOrigin: string,
  slug: string,
  profileId: string,
  now: Date,
  next: string,
): Promise<string | null> {
  const link = await spaceLinkBySlug(repo, platformOrigin, slug);
  if (!link?.address) return null;
  const token = await issueClaimLink(repo, { spaceId: link.space.id, profileId }, now, HANDOFF_TTL_MS);
  return link.address + handoffPath(token, next);
}

/** Studio on the space's address, signed in as profileId; null when the space has no address. */
export const studioHandoffUrl = (repo: Repo, platformOrigin: string, slug: string, profileId: string, now: Date): Promise<string | null> =>
  spaceHandoffUrl(repo, platformOrigin, slug, profileId, now, studioHref);

/**
 * Community hand-off (G31): the other way round, a space to Discover Kinbaku. `next` on the platform
 * host, signed in as the person; first visit makes their hub profile with the name they use on the
 * space. Null when there is no hub.
 */
export async function hubHandoffUrl(
  repo: Repo,
  platformOrigin: string,
  person: { id: string; displayName: string },
  now: Date,
  next: string,
): Promise<string | null> {
  const hub = await repo.spaceBySlug(HUB_SLUG);
  if (!hub) return null;
  await repo.ensureSpaceProfile({ spaceId: hub.id, profileId: person.id, displayName: person.displayName });
  const token = await issueClaimLink(repo, { spaceId: hub.id, profileId: person.id }, now, HANDOFF_TTL_MS);
  return platformOrigin + handoffPath(token, next);
}
