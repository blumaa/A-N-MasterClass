// Buyer onboarding shared by order fulfilment and subscription activation (G4, G5):
// account, space profile, contact and the claim link for a new account. Grants: @/lib/data/giveGrants.
import { newClaimToken } from '@/lib/auth/claimToken';
import type { Repo } from '@/lib/data/repo';

export type BuyerInput = { spaceId: string; email: string; marketingConsent: boolean; createdAt: Date };

/** The buyer's account (created when new) and their profile in the space. */
export async function buyerProfile(
  repo: Repo,
  spaceId: string,
  email: string,
): Promise<{ profileId: string; isNew: boolean }> {
  const existing = await repo.profileByEmail(email);
  const profile = existing ?? (await repo.createProfile(email));
  await repo.ensureSpaceProfile({ spaceId, profileId: profile.id, displayName: email.split('@')[0] });
  return { profileId: profile.id, isNew: !existing };
}

/** Contact row (with consent when given) and, for a new account, the claim link token. */
export async function finishBuyer(
  repo: Repo,
  buyer: BuyerInput,
  profileId: string,
  isNew: boolean,
  now: Date,
): Promise<string | null> {
  await repo.upsertContact({
    spaceId: buyer.spaceId,
    email: buyer.email,
    profileId,
    consent: buyer.marketingConsent ? { source: 'checkout', at: buyer.createdAt } : null,
  });
  if (!isNew) return null;
  const claim = newClaimToken(now);
  await repo.createClaimToken({
    tokenHash: claim.hash,
    spaceId: buyer.spaceId,
    profileId,
    expiresAt: claim.expiresAt,
    usedAt: null,
  });
  return claim.token;
}
