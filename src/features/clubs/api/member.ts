// Member side of clubs (G32): published clubs of a space. Any signed-in person joins free and may leave.
import type { Viewer } from '@/lib/auth/viewer';
import type { CommandResult } from '@/lib/data/commandResult';
import { ensureHubName } from '@/lib/data/names';
import type { Repo } from '@/lib/data/repo';
import type { Product } from '@/lib/data/types';

export type ClubCard = { club: Product; joined: boolean };
export type MembershipCommand = { op: 'join' | 'leave'; clubId: string };

const isOpen = (p: Product): boolean => p.kind === 'club' && p.status === 'published';

const joinedIds = async (repo: Repo, viewer: Viewer): Promise<ReadonlySet<string>> =>
  new Set(viewer.profile ? (await repo.clubsJoined(viewer.profile.id)).map((m) => m.clubId) : []);

export const openClubs = async (repo: Repo, spaceId: string): Promise<Product[]> => (await repo.products(spaceId)).filter(isOpen);

export async function clubCards(repo: Repo, viewer: Viewer): Promise<ClubCard[]> {
  const [clubs, joined] = await Promise.all([openClubs(repo, viewer.space.id), joinedIds(repo, viewer)]);
  return clubs.map((club) => ({ club, joined: joined.has(club.id) }));
}

/** Library: clubs of this space the viewer joined. */
export const myClubs = async (repo: Repo, viewer: Viewer): Promise<Product[]> =>
  (await clubCards(repo, viewer)).filter((c) => c.joined).map((c) => c.club);

export async function clubBySlug(repo: Repo, viewer: Viewer, slug: string): Promise<ClubCard | null> {
  const [club, joined] = await Promise.all([repo.productBySlug(viewer.space.id, slug), joinedIds(repo, viewer)]);
  return club && isOpen(club) ? { club, joined: joined.has(club.id) } : null;
}

/** `service` names a first-time person in Discover, where the club's channel is. */
export async function clubMembership(repo: Repo, service: Repo, viewer: Viewer, c: MembershipCommand): Promise<CommandResult> {
  if (!viewer.profile) return { ok: false, error: 'forbidden' };
  const { id } = viewer.profile;
  const club = await repo.product(c.clubId);
  if (!club || !isOpen(club) || club.spaceId !== viewer.space.id) return { ok: false, error: 'not_found' };
  if (c.op === 'leave') {
    await repo.leaveClub(club.id, id);
    return { ok: true };
  }
  await ensureHubName(service, { id, displayName: viewer.displayName });
  await repo.joinClub(club.id, id);
  return { ok: true };
}
