// Studio People DAL (customers.manage): contacts, a person's access, add a person with an offer,
// grant an offer, revoke one access. A new account gets a one-time sign-in link to hand over (no
// email provider yet); an existing account never does (the link would sign in as them). RLS checks again.
import { newClaimToken } from '@/lib/auth/claimToken';
import { viewerCan, type Viewer } from '@/lib/auth/viewer';
import type { CommandFailure } from '@/lib/data/commandResult';
import type { Repo } from '@/lib/data/repo';
import type { Grant, Offer } from '@/lib/data/types';
import { giveGrants } from '@/lib/data/giveGrants';
import type { PeopleCommand } from '../forms';

export type PersonRow = { profileId: string | null; email: string; displayName: string | null; addedAt: Date };
export type PeopleView = { people: PersonRow[]; offers: Offer[] };
export type AccessRow = { grantId: string; productTitle: string; source: Grant['source']; grantedAt: Date; expiresAt: Date | null };
export type PersonView = { profileId: string; email: string; displayName: string | null; access: AccessRow[]; offers: Offer[] };
/** id: the added person. claimToken: one-time sign-in link token for a newly made account. */
export type PeopleResult = { ok: true; id?: string; claimToken?: string } | CommandFailure;

const FORBIDDEN: PeopleResult = { ok: false, error: 'forbidden' };
const NOT_FOUND: PeopleResult = { ok: false, error: 'not_found' };
const can = (viewer: Viewer) => viewerCan(viewer, 'customers.manage');

async function names(repo: Repo, spaceId: string): Promise<Map<string, string>> {
  return new Map((await repo.spaceProfiles(spaceId)).map((p) => [p.profileId, p.displayName]));
}

export async function studioPeople(repo: Repo, viewer: Viewer): Promise<PeopleView | null> {
  if (!can(viewer)) return null;
  const spaceId = viewer.space.id;
  const [contacts, named, offers] = await Promise.all([repo.contacts(spaceId), names(repo, spaceId), repo.offers(spaceId)]);
  const people = contacts
    .toSorted((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .map((c) => ({ profileId: c.profileId, email: c.email, displayName: c.profileId ? (named.get(c.profileId) ?? null) : null, addedAt: c.createdAt }));
  return { people, offers };
}

const contactOf = async (repo: Repo, spaceId: string, profileId: string) =>
  (await repo.contacts(spaceId)).find((c) => c.profileId === profileId) ?? null;

export async function studioPerson(repo: Repo, viewer: Viewer, profileId: string, now: Date): Promise<PersonView | null> {
  if (!can(viewer)) return null;
  const spaceId = viewer.space.id;
  const contact = await contactOf(repo, spaceId, profileId);
  if (!contact) return null;
  const [grants, products, named, offers] = await Promise.all([
    repo.grants(spaceId, profileId, now),
    repo.products(spaceId),
    names(repo, spaceId),
    repo.offers(spaceId),
  ]);
  const titles = new Map(products.map((p) => [p.id, p.title]));
  const access = grants.map((g) => ({
    grantId: g.id,
    productTitle: titles.get(g.productId) ?? 'Unknown product',
    source: g.source,
    grantedAt: g.grantedAt,
    expiresAt: g.expiresAt,
  }));
  return { profileId, email: contact.email, displayName: named.get(profileId) ?? null, access, offers };
}

const offerHere = async (repo: Repo, spaceId: string, offerId: string) =>
  (await repo.offers(spaceId)).some((o) => o.id === offerId);

async function add(repo: Repo, viewer: Viewer, c: Extract<PeopleCommand, { op: 'add' }>, now: Date): Promise<PeopleResult> {
  const spaceId = viewer.space.id;
  if (!(await offerHere(repo, spaceId, c.offerId))) return NOT_FOUND;
  const row = { spaceId, email: c.email, displayName: c.displayName };
  let id = await repo.addPerson(row);
  let claimToken: string | undefined;
  if (!id) {
    const profile = await repo.createProfile(c.email);
    id = (await repo.addPerson(row)) ?? profile.id;
    const claim = newClaimToken(now);
    await repo.createClaimToken({ tokenHash: claim.hash, spaceId, profileId: id, expiresAt: claim.expiresAt, usedAt: null });
    claimToken = claim.token;
  }
  await giveGrants(repo, id, [c.offerId], 'manual', now);
  await repo.upsertContact({ spaceId, email: c.email, profileId: id, consent: null });
  return claimToken ? { ok: true, id, claimToken } : { ok: true, id };
}

async function change(repo: Repo, viewer: Viewer, c: Exclude<PeopleCommand, { op: 'add' }>, now: Date): Promise<PeopleResult> {
  const spaceId = viewer.space.id;
  if (!(await contactOf(repo, spaceId, c.profileId))) return NOT_FOUND;
  if (c.op === 'grant') {
    if (!(await offerHere(repo, spaceId, c.offerId))) return NOT_FOUND;
    await giveGrants(repo, c.profileId, [c.offerId], 'manual', now);
    return { ok: true };
  }
  if (!(await repo.grants(spaceId, c.profileId, now)).some((g) => g.id === c.grantId)) return NOT_FOUND;
  await repo.revokeGrant(c.grantId);
  return { ok: true };
}

export async function runPeopleCommand(repo: Repo, viewer: Viewer, command: PeopleCommand, now: Date): Promise<PeopleResult> {
  if (!can(viewer)) return FORBIDDEN;
  return command.op === 'add' ? add(repo, viewer, command, now) : change(repo, viewer, command, now);
}
