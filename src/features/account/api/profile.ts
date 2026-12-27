// One profile per person and organization, same on all its sites (G2, G30, G45): display name, bio, avatar. Every signed-in viewer edits their own.
import { isHubSpace } from '@/config/platform';
import type { Viewer } from '@/lib/auth/viewer';
import type { CommandResult } from '@/lib/data/commandResult';
import type { Repo } from '@/lib/data/repo';
import type { PersonProfile } from '@/lib/data/types';
import { isAvatarPath } from '@/lib/storage/siteImages';
import { BIO_MAX, NAME_MAX } from './limits';

export type ProfileInput = { displayName: string; bio: string | null; avatarPath: string | null };

const invalid = (message: string) => ({ ok: false as const, error: 'invalid' as const, message });

export async function myProfile(repo: Repo, viewer: Viewer): Promise<PersonProfile | null> {
  if (!viewer.profile) return null;
  const profileId = viewer.profile.id;
  const { organizationId } = viewer.space;
  return (await repo.personProfile(organizationId, profileId)) ?? { organizationId, profileId, displayName: viewer.displayName, avatarPath: null, bio: null };
}

/** Staff and people on the organization's own site get listed in the space on save. Buyers are listed by the purchase;
 * anyone else only visits (SQL space_profiles_insert). */
const belongsHere = (viewer: Viewer) => viewer.role !== null || isHubSpace(viewer.space);

export async function saveMyProfile(repo: Repo, viewer: Viewer, input: ProfileInput): Promise<CommandResult> {
  if (!viewer.profile) return { ok: false, error: 'forbidden' };
  const profileId = viewer.profile.id;
  const displayName = input.displayName.trim();
  const bio = input.bio?.trim() || null;
  if (!displayName) return invalid('Enter a name.');
  if (displayName.length > NAME_MAX) return invalid(`Name must be ${NAME_MAX} characters or fewer.`);
  if (bio && bio.length > BIO_MAX) return invalid(`Bio must be ${BIO_MAX} characters or fewer.`);
  if (input.avatarPath && !isAvatarPath(input.avatarPath, profileId)) return invalid('Upload the image again.');
  await repo.savePersonProfile({ organizationId: viewer.space.organizationId, profileId, displayName, bio, avatarPath: input.avatarPath });
  if (belongsHere(viewer)) await repo.ensureSpaceProfile({ spaceId: viewer.space.id, profileId, displayName });
  return { ok: true };
}

/** First visit: a profile with this name, and a contact of the organization. Keeps a profile already there. */
export async function chooseName(repo: Repo, service: Repo, viewer: Viewer, displayName: string): Promise<CommandResult> {
  const mine = await myProfile(repo, viewer);
  if (!viewer.profile || !mine) return { ok: false, error: 'forbidden' };
  const saved = await saveMyProfile(repo, viewer, { displayName, bio: mine.bio, avatarPath: mine.avatarPath });
  if (saved.ok) await service.upsertContact({ spaceId: viewer.space.id, email: viewer.profile.email, profileId: viewer.profile.id, consent: null });
  return saved;
}
