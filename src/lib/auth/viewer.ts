// Who is looking at which space. Pure over Repo; session lookup lives in currentViewer.ts.
import type { Repo } from '@/lib/data/repo';
import type { Profile, Role, Space } from '@/lib/data/types';
import { can, type Capability } from './capabilities';
import type { ViewAs } from './viewAsMode';

/** Signed in (profile and name always together) or a visitor. Name and photo: one per organization (G45). */
export type Viewer = (
  | { space: Space; profile: Profile; role: Role | null; displayName: string; avatarPath: string | null }
  | { space: Space; profile: null; role: null; displayName: null; avatarPath: null }
) & {
  /** Set while the person previews as someone else (G38); role is null then. */
  viewAs?: ViewAs;
};

type ViewOptions = { viewAs?: ViewAs | null };

export async function resolveViewer(
  repo: Repo,
  spaceSlug: string,
  profileId: string | null,
  { viewAs = null }: ViewOptions = {},
): Promise<Viewer | null> {
  // Every page waits on this: two waves, not four (space and profile do not depend on each other).
  const [space, profile] = await Promise.all([repo.spaceBySlug(spaceSlug), profileId ? repo.profile(profileId) : null]);
  if (!space) return null;
  if (!profile) return { space, profile: null, role: null, displayName: null, avatarPath: null };
  const [member, own] = await Promise.all([repo.member(space.id, profile.id), repo.personProfile(space.organizationId, profile.id)]);
  // Previewing: a signed-in person with no staff role and no admin power. Data the person holds
  // (grants, profile) still applies; 'unpaid' hides the grants in getRepo.
  const names = { displayName: own?.displayName ?? profile.email, avatarPath: own?.avatarPath ?? null };
  if (viewAs) return { space, profile: { ...profile, isPlatformAdmin: false }, role: null, ...names, viewAs };
  return {
    space,
    profile,
    // Super admin acts as owner in every space (G1); the DB role helpers do the same.
    role: member?.role ?? (profile.isPlatformAdmin ? 'owner' : null),
    ...names,
  };
}

/** The same person in another space (G30 global inbox: DM threads of every site of the organization).
 * Null for an unknown space or one of another organization. A preview carries over. */
export async function viewerInSpace(repo: Repo, viewer: Viewer, spaceId: string): Promise<Viewer | null> {
  if (spaceId === viewer.space.id) return viewer;
  const space = await repo.spaceById(spaceId);
  if (!space || space.organizationId !== viewer.space.organizationId) return null;
  return resolveViewer(repo, space.slug, viewer.profile?.id ?? null, { viewAs: viewer.viewAs });
}

export const viewerCan = (viewer: Viewer, cap: Capability): boolean => viewer.role !== null && can(viewer.role, cap);

/** Site and studio of a draft or archived space: staff and platform admins only.
 * Login, claim and account pages stay open so a new owner can get in. */
export const canSeeSpace = (viewer: Viewer): boolean =>
  viewer.space.status === 'live' || viewer.role !== null || viewer.profile?.isPlatformAdmin === true;
