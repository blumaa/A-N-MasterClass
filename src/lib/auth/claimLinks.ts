// One-time sign-in links (G4). spaceId null = platform link. issue: adds a link and keeps older ones
// (checkout, invites). replace: cancels that person's unused links in that scope first, so only the
// newest admin-made link works.
import type { Repo } from '@/lib/data/repo';
import { newClaimToken } from './claimToken';

type ClaimScope = { spaceId: string | null; profileId: string };

/** ttlMs: shorter life. emailed: goes out by email, so its time is kept (no flood of emails to one person). */
type LinkOptions = { ttlMs?: number; emailed?: boolean };

/** Returns the raw token for the link; only its hash is stored. */
export async function issueClaimLink(
  repo: Pick<Repo, 'createClaimToken'>,
  scope: ClaimScope,
  now: Date,
  { ttlMs, emailed }: LinkOptions = {},
): Promise<string> {
  const claim = newClaimToken(now, ttlMs);
  await repo.createClaimToken({ tokenHash: claim.hash, ...scope, expiresAt: claim.expiresAt, usedAt: null, ...(emailed ? { emailedAt: now } : {}) });
  return claim.token;
}

export async function replaceClaimLink(
  repo: Pick<Repo, 'createClaimToken' | 'revokeClaimTokens'>,
  scope: ClaimScope,
  now: Date,
): Promise<string> {
  await repo.revokeClaimTokens(scope.profileId, scope.spaceId);
  return issueClaimLink(repo, scope, now);
}
