// Join Discover Kinbaku free (G35): one account for groups, clubs and programs. Then `next`, else Home.
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthPanel } from '@/features/auth/components/AuthPanel';
import { JoinForm } from '@/features/platform/components/JoinForm';
import { sessionProfileId } from '@/lib/auth/session';
import { platformHomeHref, platformSignInFor } from '@/lib/platformPaths';
import { safeNext } from '@/lib/routes';

export const metadata: Metadata = { title: 'Join Discover Kinbaku' };

export default async function JoinPage({ searchParams }: PageProps<'/platform/join'>) {
  const next = safeNext((await searchParams).next);
  if (await sessionProfileId()) redirect(next ?? platformHomeHref);
  return (
    <AuthPanel title="Join Discover Kinbaku" intro="Free. Post in the community, join free clubs and start free programs.">
      <JoinForm signInHref={platformSignInFor(next ?? platformHomeHref)} next={next ?? undefined} />
    </AuthPanel>
  );
}
