// Who is looking at which space. Pure over Repo; session lookup lives in currentViewer.ts.
import { isHubSpace } from '@/config/platform';
import type { Repo } from '@/lib/data/repo';
import type { OrganizationClosing, Profile, Role, Space } from '@/lib/data/types';
import { can, type Capability } from './capabilities';
import type { ViewAs } from './viewAsMode';

/** Signed in (profile and name always together) or a visitor. Name and photo: one per organization (G45). */
export type Viewer = (
  | { space: Space; profile: Profile; role: Role | null; displayName: string; avatarPath: string | null }
  | { space: Space; profile: null; role: null; displayName: null; avatarPath: null }
) & {
  /** Set while the person previews as someone else (G38); role is null then. */
  viewAs?: ViewAs;
  /** Set once the organization is closed (G50): nothing new for anyone, members stay until `accessUntil`. */
  closing?: { accessUntil: Date; member: boolean };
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
  if (!profile) {
    const closed = await repo.organizationClosing(space.organizationId);
    return { space, profile: null, role: null, displayName: null, avatarPath: null, ...closingFor(closed, false) };
  }
  const [member, own, closed] = await Promise.all([
    repo.member(space.id, profile.id),
    repo.personProfile(space.organizationId, profile.id),
    repo.organizationClosing(space.organizationId),
  ]);
  // Previewing: a signed-in person with no staff role and no admin power. Data the person holds
  // (grants, profile) still applies; 'unpaid' hides the grants in getRepo.
  const names = { displayName: own?.displayName ?? profile.email, avatarPath: own?.avatarPath ?? null };
  if (viewAs) return { space, profile: { ...profile, isPlatformAdmin: false }, role: null, ...names, viewAs, ...closingFor(closed, true) };
  // Platform owner acts as admin in every space (G1); the DB role helpers do the same.
  const role = member?.role ?? (profile.isPlatformAdmin ? 'owner' : await sharedRole(repo, space, profile.id));
  return { space, profile, role, ...names, ...closingFor(closed, own !== null) };
}

const closingFor = (closed: OrganizationClosing | null, member: boolean): Pick<Viewer, 'closing'> =>
  closed ? { closing: { accessUntil: closed.accessUntil, member } } : {};

/** On the hub: an admin of any space in the organization runs the shared parts (G48, SQL space_role). */
async function sharedRole(repo: Repo, space: Space, profileId: string): Promise<Role | null> {
  if (!isHubSpace(space)) return null;
  const owned = await repo.ownedSpaces(profileId);
  return owned.some((s) => s.organizationId === space.organizationId) ? 'shared' : null;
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
