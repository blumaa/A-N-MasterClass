// Stop one kind of email from one club by the signed link in it. No sign-in: the link is the proof.
import type { Repo } from '@/lib/data/repo';
import { CLUB_EMAIL_KINDS, readClubEmailToken } from './clubMail';

export type ClubEmailChoice = { club: string; label: string; on: boolean };

/** What the link is about; null = bad link or the club is gone. Not a member any more = off. */
export async function clubEmailChoice(service: Repo, token: string, secret: string): Promise<ClubEmailChoice | null> {
  const link = readClubEmailToken(token, secret);
  const club = link && (await service.product(link.clubId));
  if (!club) return null;
  const { choice, label } = CLUB_EMAIL_KINDS[link.kind];
  const member = (await service.clubMembers(club.id)).find((m) => m.profileId === link.profileId);
  return { club: club.title, label, on: member?.[choice] ?? false };
}

/** False = bad link. */
export async function stopClubEmail(service: Repo, token: string, secret: string): Promise<boolean> {
  const link = readClubEmailToken(token, secret);
  if (!link) return false;
  await service.setClubEmails(link.clubId, link.profileId, { [CLUB_EMAIL_KINDS[link.kind].choice]: false });
  return true;
}
