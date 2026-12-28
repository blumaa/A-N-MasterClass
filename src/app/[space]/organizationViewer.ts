// Viewer of a page that only an organization has (Home, join): asked for on a space, it opens on the
// organization's own address instead (community hand-off).
import 'server-only';
import { notFound, redirect } from 'next/navigation';
import { isHubSpace } from '@/config/platform';
import { shutOut } from '@/lib/auth/belongs';
import { currentViewer } from '@/lib/auth/currentViewer';
import type { Viewer } from '@/lib/auth/viewer';
import { frontPageHref } from '@/lib/organizationPaths';
import { openCommunityAt } from '@/lib/routes';

export async function organizationViewer(space: string, path: string): Promise<Viewer> {
  const viewer = await currentViewer(space);
  if (!viewer) notFound();
  if (!isHubSpace(viewer.space)) redirect(openCommunityAt(path));
  // Closed (G50): the front page says so.
  if (shutOut(viewer, new Date())) redirect(frontPageHref);
  return viewer;
}
