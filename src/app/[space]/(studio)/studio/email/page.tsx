// Studio of an organization > Email (G49).
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Heading, Stack, Text } from '@/components/ui/mds';
import { mailbox } from '@/features/platform/api/mailbox';
import { MailboxForm } from '@/features/platform/components/MailboxForm';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';

export const metadata: Metadata = { title: 'Email' };

export default async function StudioEmailPage({ params }: PageProps<'/[space]/studio/email'>) {
  const viewer = await currentViewer((await params).space);
  const data = await mailbox(getRepo(), viewer);
  if (!viewer || !data) notFound();
  return (
    <Stack gap="loose">
      <Heading level={1} variant="title">
        Email
      </Heading>
      <Text tone="secondary">
        {viewer.space.name} sends every email from its own mailbox: joining, new passwords, club news. One mailbox for all its spaces. Without it nobody can join and
        no new space can open.
      </Text>
      <MailboxForm mail={data.mail} />
    </Stack>
  );
}
