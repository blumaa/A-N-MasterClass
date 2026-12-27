// Member's sign-in details and data rights (G25, G46): email, password, export, leave, delete.
import type { Metadata } from 'next';
import { ButtonLink } from '@/components/ui/links';
import { Heading, Stack, Text } from '@/components/ui/mds';
import { deleteLoginAction, leaveOrganizationAction } from '@/features/account/actions';
import { YourData } from '@/features/account/components/YourData';
import { getRepo } from '@/lib/data/getRepo';
import { accountDataHref, setPasswordHref } from '@/lib/routes';
import { memberViewer } from '../memberViewer';

export const metadata: Metadata = { title: 'Account', robots: { index: false } };

export default async function AccountSettingsPage({ params }: PageProps<'/[space]/settings/account'>) {
  const viewer = await memberViewer((await params).space);
  const organization = await getRepo().spaceById(viewer.space.organizationId);
  return (
    <Stack gap="loose">
      <Stack gap="base">
        <Heading level={2} variant="subtitle">
          Sign in
        </Heading>
        <Stack gap="tight">
          <Text variant="note" tone="muted">
            Email
          </Text>
          <Text>{viewer.profile.email}</Text>
        </Stack>
        <Text variant="note">The same email and password work on every site where you use this login. A new password counts for all of them.</Text>
        <div>
          <ButtonLink href={setPasswordHref} variant="secondary" size="sm">
            Change password
          </ButtonLink>
        </div>
      </Stack>
      <YourData
        exportHref={accountDataHref}
        spaceName={viewer.space.name}
        organizationName={organization?.name ?? viewer.space.name}
        leaveAction={leaveOrganizationAction}
        deleteAction={deleteLoginAction}
        canLeave={viewer.role !== 'owner' && viewer.role !== 'shared'}
      />
    </Stack>
  );
}
