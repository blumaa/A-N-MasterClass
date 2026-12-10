// Claim link (G4, G1): a new buyer (receipt) or a person added on the platform opens the 10-day link to get into their account.
import { hashClaimToken } from '@/lib/auth/claimToken';
import type { Repo } from '@/lib/data/repo';

/** Profile id the link signs in, or null. A link only works where it was issued (spaceId null = platform host). */
export async function claimAccount(repo: Repo, spaceId: string | null, token: string, now: Date): Promise<string | null> {
  return (await repo.consumeClaimToken(spaceId, hashClaimToken(token), now))?.profileId ?? null;
}
