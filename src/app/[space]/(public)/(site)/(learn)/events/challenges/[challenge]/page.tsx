// One challenge: details, the viewer's entry, and (staff) every entry with a CSV export.
import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { challengePage } from '@/features/community/api/challenges';
import { ChallengeDetail } from '@/features/community/components/Challenges';
import { challengeAction } from '@/features/community/eventsActions';
import { getRepo } from '@/lib/data/getRepo';
import { sectionShell } from '@/app/[space]/sectionShell';

type Props = PageProps<'/[space]/events/challenges/[challenge]'>;

// cache: generateMetadata and the page both load it (one set of queries per request).
const load = cache(async (space: string, challenge: string) => {
  const data = await sectionShell(space);
  const page = data && (await challengePage(getRepo(), data.viewer, data.shell.community, data.shell.access, challenge, new Date()));
  return data && page ? { viewer: data.viewer, page } : null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { space, challenge } = await params;
  const data = await load(space, challenge);
  return data ? { title: data.page.challenge.title } : {};
}

export default async function ChallengeRoute({ params }: Props) {
  const { space, challenge } = await params;
  const data = await load(space, challenge);
  if (!data) notFound();
  return <ChallengeDetail page={data.page} action={challengeAction} signedIn={data.viewer.profile !== null} />;
}
