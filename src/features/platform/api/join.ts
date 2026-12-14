// Free "Join Discover Kinbaku" (G29): new email gets an account, a hub profile and a contact, then
// sets a password right away (G4 flow, no claim link: no email provider yet). Known email signs in
// instead. Hub membership itself needs no grant (SQL is_hub_space).
import { HUB_SLUG } from '@/config/platform';
import type { Repo } from '@/lib/data/repo';

export type JoinResult = { ok: true; profileId: string } | { ok: false; reason: 'exists' | 'closed' };

export async function joinHub(repo: Repo, email: string): Promise<JoinResult> {
  const hub = await repo.spaceBySlug(HUB_SLUG);
  if (!hub) return { ok: false, reason: 'closed' };
  if (await repo.profileByEmail(email)) return { ok: false, reason: 'exists' };
  const profile = await repo.createProfile(email);
  await repo.ensureSpaceProfile({ spaceId: hub.id, profileId: profile.id, displayName: email.split('@')[0] });
  await repo.upsertContact({ spaceId: hub.id, email, profileId: profile.id, consent: null });
  return { ok: true, profileId: profile.id };
}
