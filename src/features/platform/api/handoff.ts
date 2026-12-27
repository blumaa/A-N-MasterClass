// Studio hand-off (G2): sessions are per host and vercel.app hosts share no cookies, so the platform
// signs a person in on a space with a one-time token for that space, living 60 seconds, carried in
// the redirect. Only its hash is stored. The token signs in only its owner: no one gains access.
import { issueClaimLink } from '@/lib/auth/claimLinks';
import { joinOrganization } from '@/lib/data/names';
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

/** Same for a member of an organization: only to its own spaces, never to those of another one (G45). */
export async function memberHandoffUrl(
  repo: Repo,
  platformOrigin: string,
  organizationId: string,
  slug: string,
  profileId: string,
  now: Date,
  next: string,
): Promise<string | null> {
  const space = await repo.spaceBySlug(slug);
  return space?.organizationId === organizationId ? spaceHandoffUrl(repo, platformOrigin, slug, profileId, now, next) : null;
}

/** Studio on the space's address, signed in as profileId; null when the space has no address. */
export const studioHandoffUrl = (repo: Repo, platformOrigin: string, slug: string, profileId: string, now: Date): Promise<string | null> =>
  spaceHandoffUrl(repo, platformOrigin, slug, profileId, now, studioHref);

/**
 * Community hand-off (G31): the other way round, a space to its organization. `next` on the
 * organization's address, signed in as the person; first visit makes their profile there.
 */
export async function hubHandoffUrl(
  repo: Repo,
  hubOrigin: string,
  organizationId: string,
  person: { id: string; displayName: string },
  now: Date,
  next: string,
): Promise<string> {
  await joinOrganization(repo, organizationId, person);
  const token = await issueClaimLink(repo, { spaceId: organizationId, profileId: person.id }, now, HANDOFF_TTL_MS);
  return hubOrigin + handoffPath(token, next);
}
