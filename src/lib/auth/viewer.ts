// Who is looking at which space. Pure over Repo; session lookup lives in currentViewer.ts.
import type { Repo } from '@/lib/data/repo';
import type { Profile, Role, Space } from '@/lib/data/types';
import { can, type Capability } from './capabilities';

/** Signed in (profile and name always together) or a visitor. avatarPath: space_profiles photo. */
export type Viewer =
  | { space: Space; profile: Profile; role: Role | null; displayName: string; avatarPath: string | null }
  | { space: Space; profile: null; role: null; displayName: null; avatarPath: null };

/** asMember: a super admin's "View as member" switch (G30). Ignored for anyone else. */
type ViewOptions = { asMember?: boolean };

export async function resolveViewer(
  repo: Repo,
  spaceSlug: string,
  profileId: string | null,
  { asMember = false }: ViewOptions = {},
): Promise<Viewer | null> {
  // Every page waits on this: two waves, not four (space and profile do not depend on each other).
  const [space, profile] = await Promise.all([repo.spaceBySlug(spaceSlug), profileId ? repo.profile(profileId) : null]);
  if (!space) return null;
  if (!profile) return { space, profile: null, role: null, displayName: null, avatarPath: null };
  const [member, own] = await Promise.all([repo.member(space.id, profile.id), repo.spaceProfile(space.id, profile.id)]);
  // Viewing as member: a signed-in person with no staff role and no admin power. Data the person
  // holds (grants, space profile) still applies.
  const asPerson = asMember && profile.isPlatformAdmin;
  return {
    space,
    profile: asPerson ? { ...profile, isPlatformAdmin: false } : profile,
    // Super admin acts as owner in every space (G1); the DB role helpers do the same.
    role: asPerson ? null : (member?.role ?? (profile.isPlatformAdmin ? 'owner' : null)),
    displayName: own?.displayName ?? profile.email,
    avatarPath: own?.avatarPath ?? null,
  };
}

/** The same person in another space (G30 global inbox: DM threads of every site). Null for an
 * unknown space. View as member carries over: asMember only bites for a real super admin, and only
 * a super admin viewing as member has isPlatformAdmin false here. */
export async function viewerInSpace(repo: Repo, viewer: Viewer, spaceId: string): Promise<Viewer | null> {
  if (spaceId === viewer.space.id) return viewer;
  const space = (await repo.spaces()).find((s) => s.id === spaceId);
  if (!space) return null;
  const profile = viewer.profile;
  return resolveViewer(repo, space.slug, profile?.id ?? null, { asMember: profile !== null && !profile.isPlatformAdmin });
}

export const viewerCan = (viewer: Viewer, cap: Capability): boolean => viewer.role !== null && can(viewer.role, cap);

/** Site, library and studio of a draft or archived space: staff and platform admins only.
 * Login, claim and account pages stay open so a new owner can get in. */
export const canSeeSpace = (viewer: Viewer): boolean =>
  viewer.space.status === 'live' || viewer.role !== null || viewer.profile?.isPlatformAdmin === true;
