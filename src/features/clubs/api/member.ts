// Member side of clubs (G32): published clubs of a space. Any signed-in person joins a free one
// and may leave; a paid one (G44) is joined by buying it.
import type { Viewer } from '@/lib/auth/viewer';
import type { CommandResult } from '@/lib/data/commandResult';
import { CLUB_PAID, ConstraintError } from '@/lib/data/errors';
import { joinOrganization } from '@/lib/data/names';
import type { Repo } from '@/lib/data/repo';
import type { ClubEmailChoices, Product } from '@/lib/data/types';

export type ClubCard = { club: Product; joined: boolean };
export type OneClub = ClubCard & { /** Null = not joined. */ emails: ClubEmailChoices | null };
export type MembershipCommand = { op: 'join' | 'leave'; clubId: string } | ({ op: 'emails'; clubId: string } & ClubEmailChoices);

const isOpen = (p: Product): boolean => p.kind === 'club' && p.status === 'published';

const joinedClubs = async (repo: Repo, viewer: Viewer) => (viewer.profile ? repo.clubsJoined(viewer.profile.id) : []);

export const openClubs = async (repo: Repo, spaceId: string): Promise<Product[]> => (await repo.products(spaceId)).filter(isOpen);

export async function clubCards(repo: Repo, viewer: Viewer): Promise<ClubCard[]> {
  const [clubs, mine] = await Promise.all([openClubs(repo, viewer.space.id), joinedClubs(repo, viewer)]);
  const joined = new Set(mine.map((m) => m.clubId));
  return clubs.map((club) => ({ club, joined: joined.has(club.id) }));
}

/** Clubs of this space the viewer joined. */
export const myClubs = async (repo: Repo, viewer: Viewer): Promise<Product[]> =>
  (await clubCards(repo, viewer)).filter((c) => c.joined).map((c) => c.club);

export async function clubBySlug(repo: Repo, viewer: Viewer, slug: string): Promise<OneClub | null> {
  const [club, mine] = await Promise.all([repo.productBySlug(viewer.space.id, slug), joinedClubs(repo, viewer)]);
  if (!club || !isOpen(club)) return null;
  const member = mine.find((m) => m.clubId === club.id);
  const emails = member ? { emailReminders: member.emailReminders, emailMessages: member.emailMessages } : null;
  return { club, joined: member !== undefined, emails };
}

/** `service` names a first-time person in the organization, where the club's channel is. */
export async function clubMembership(repo: Repo, service: Repo, viewer: Viewer, c: MembershipCommand): Promise<CommandResult> {
  if (!viewer.profile) return { ok: false, error: 'forbidden' };
  const { id } = viewer.profile;
  const club = await repo.product(c.clubId);
  if (!club || !isOpen(club) || club.spaceId !== viewer.space.id) return { ok: false, error: 'not_found' };
  if (c.op === 'leave') {
    await repo.leaveClub(club.id, id);
    return { ok: true };
  }
  if (c.op === 'emails') {
    await repo.setClubEmails(club.id, id, { emailReminders: c.emailReminders, emailMessages: c.emailMessages });
    return { ok: true };
  }
  if (viewer.closing) return { ok: false, error: 'invalid', message: 'This site has closed. Nothing new can be joined.' };
  await joinOrganization(service, viewer.space.organizationId, { id, displayName: viewer.displayName });
  try {
    await repo.joinClub(club.id, id);
    return { ok: true };
  } catch (e) {
    if (e instanceof ConstraintError && e.message === CLUB_PAID) return { ok: false, error: 'invalid', message: 'This club is paid. Buy it to join.' };
    throw e;
  }
}
