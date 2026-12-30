// One program for its Studio tabs. 404 = no access. Cached: layout, page and metadata share one set of queries.
import { cache } from 'react';
import { notFound } from 'next/navigation';
import { studioProgram } from '@/features/studio/api/curriculum';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';

export const loadStudioProgram = cache(async (space: string, slug: string) => {
  const viewer = await currentViewer(space);
  const program = viewer && (await studioProgram(getRepo(), viewer, slug));
  if (!program) notFound();
  return { viewer, program };
});
