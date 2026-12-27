// History of a Studio (G47). On the hub: who changed the shared parts. On a space: what the platform owner
// changed there. Written by the database (change_log); an admin's work in an own space is not recorded.
import { viewerCan, type Viewer } from '@/lib/auth/viewer';
import type { Repo } from '@/lib/data/repo';
import type { ChangeLogEntry } from '@/lib/data/types';

export const HISTORY_LENGTH = 200;

/** Newest first; null: no power there. */
export async function history(repo: Repo, viewer: Viewer | null): Promise<ChangeLogEntry[] | null> {
  if (!viewer || !viewerCan(viewer, 'settings.manage')) return null;
  return repo.changeLog(viewer.space, HISTORY_LENGTH);
}
