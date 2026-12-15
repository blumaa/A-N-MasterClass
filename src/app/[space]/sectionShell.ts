// The space community's shell for this request (G30 sections and the top bar). cache: the top bar
// and the page share one set of queries.
import { cache } from 'react';
import { communityShell } from '@/features/community/api/shell';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';

export const sectionShell = cache(async (space: string) => {
  const viewer = await currentViewer(space);
  const shell = viewer && (await communityShell(getRepo(), viewer, new Date()));
  return viewer && shell ? { viewer, shell } : null;
});
