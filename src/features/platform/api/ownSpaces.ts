// Spaces of one organization, for its admins (G48): any of them makes a space there without approval and
// becomes its admin. Each runs only own spaces. SQL checks the same: create_own_space, spaces_admin_limits.
import { isHubSpace } from '@/config/platform';
import type { Viewer } from '@/lib/auth/viewer';
import { viewerCan } from '@/lib/auth/viewer';
import type { Repo } from '@/lib/data/repo';
import type { OwnSpaceCommand } from '../ownSpaceForms';
import { spaceLinkBySlug, spaceLinks, type SpaceLink } from './addresses';
import { guarded, NO_ADDRESS, NO_MAILBOX, type PlatformResult } from './result';

export type OrganizationSpace = SpaceLink & { own: boolean };
export type OrganizationSpaces = { spaces: OrganizationSpace[]; canCreate: boolean };

const runsHub = (viewer: Viewer | null): viewer is Viewer & { profile: NonNullable<Viewer['profile']> } =>
  !!viewer?.profile && isHubSpace(viewer.space) && viewerCan(viewer, 'settings.manage');

/** null: not the hub, or no power there. Drafts of other admins are left out (they cannot open them). */
export async function organizationSpaces(repo: Repo, viewer: Viewer | null, platformOrigin: string): Promise<OrganizationSpaces | null> {
  if (!runsHub(viewer)) return null;
  const [all, owned] = await Promise.all([repo.organizationSpaces(viewer.space.id), repo.ownedSpaces(viewer.profile.id)]);
  const mine = new Set(owned.map((s) => s.id));
  const seesAll = viewer.profile.isPlatformAdmin;
  const links = await spaceLinks(repo, platformOrigin, all.filter((s) => seesAll || mine.has(s.id) || s.status === 'live'));
  // A platform admin makes spaces on the platform host, naming who runs them.
  return { spaces: links.map((l) => ({ ...l, own: mine.has(l.space.id) })), canCreate: !seesAll };
}

export async function runOwnSpaceCommand(
  repo: Repo,
  viewer: Viewer | null,
  command: OwnSpaceCommand,
  platformOrigin: string,
): Promise<PlatformResult> {
  if (!runsHub(viewer)) return { ok: false, error: 'forbidden' };
  const actorId = viewer.profile.id;
  return guarded(async () => {
    if (command.op === 'create') {
      const { name, slug } = command;
      await repo.createOwnSpace({ organizationId: viewer.space.id, slug, name, ownerName: viewer.displayName, actorId });
      return { ok: true, slug };
    }
    const space = (await repo.ownedSpaces(actorId)).find((s) => s.slug === command.slug && s.organizationId === viewer.space.id);
    if (!space || isHubSpace(space)) return { ok: false, error: 'not_found' };
    if (command.status === 'live' && !(await spaceLinkBySlug(repo, platformOrigin, space.slug))?.address) {
      return { ok: false, error: 'invalid', message: NO_ADDRESS };
    }
    if (command.status === 'live' && !(await repo.organizationMail(viewer.space.id))) {
      return { ok: false, error: 'invalid', message: NO_MAILBOX };
    }
    await repo.updateSpace(space.id, { status: command.status });
    return { ok: true, slug: space.slug };
  });
}
