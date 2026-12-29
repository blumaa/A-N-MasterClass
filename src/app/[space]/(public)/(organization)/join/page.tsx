// Join an organization free (G35, G45): one account there for groups, clubs and programs. Then `next`, else Home.
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AppLink } from '@/components/ui/links';
import { Text } from '@/components/ui/mds';
import { readsSampleMail } from '@/config/dataSource';
import { AuthPanel } from '@/features/auth/components/AuthPanel';
import { EmailForm } from '@/features/auth/components/EmailForm';
import { joinAction } from '@/features/auth/emailActions';
import { landing } from '@/lib/auth/landing';
import { getRepo } from '@/lib/data/getRepo';
import { homePath, joinFor, joinPath } from '@/lib/organizationPaths';
import { devMailHref, safeNext, signInFor } from '@/lib/routes';
import { organizationViewer } from '../../../organizationViewer';

export const metadata: Metadata = { title: 'Join free' };

export default async function JoinPage({ params, searchParams }: PageProps<'/[space]/join'>) {
  const next = safeNext((await searchParams).next);
  const viewer = await organizationViewer((await params).space, next ? joinFor(next) : joinPath);
  if (viewer.profile) redirect(await landing(getRepo(), viewer.space, viewer.profile.id, next ?? homePath));
  return (
    <AuthPanel title={`Join ${viewer.space.name}`} intro="Free. Post in the community, join free clubs and start free programs.">
      <EmailForm action={joinAction} submit="Join free" next={next ?? undefined} mailHref={readsSampleMail(process.env) ? devMailHref : undefined}>
        <Text variant="note">
          Have a login? <AppLink href={signInFor(next ?? homePath)}>Sign in</AppLink>
        </Text>
      </EmailForm>
    </AuthPanel>
  );
}
