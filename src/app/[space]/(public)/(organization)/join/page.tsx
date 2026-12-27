// Join an organization free (G35, G45): one account there for groups, clubs and programs. Then `next`, else Home.
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthPanel } from '@/features/auth/components/AuthPanel';
import { JoinForm } from '@/features/platform/components/JoinForm';
import { homePath, joinFor, joinPath } from '@/lib/organizationPaths';
import { safeNext, signInFor } from '@/lib/routes';
import { organizationViewer } from '../../../organizationViewer';

export const metadata: Metadata = { title: 'Join free' };

export default async function JoinPage({ params, searchParams }: PageProps<'/[space]/join'>) {
  const next = safeNext((await searchParams).next);
  const viewer = await organizationViewer((await params).space, next ? joinFor(next) : joinPath);
  if (viewer.profile) redirect(next ?? homePath);
  return (
    <AuthPanel title={`Join ${viewer.space.name}`} intro="Free. Post in the community, join free clubs and start free programs.">
      <JoinForm signInHref={signInFor(next ?? homePath)} next={next ?? undefined} />
    </AuthPanel>
  );
}
