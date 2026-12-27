// Member's sign-in details and data rights (G25): email, password, export, delete.
import type { Metadata } from 'next';
import { ButtonLink } from '@/components/ui/links';
import { Heading, Stack, Text } from '@/components/ui/mds';
import { deleteAccountAction } from '@/features/account/actions';
import { YourData } from '@/features/account/components/YourData';
import { accountDataHref, setPasswordHref } from '@/lib/routes';
import { memberViewer } from '../memberViewer';

export const metadata: Metadata = { title: 'Account', robots: { index: false } };

export default async function AccountSettingsPage({ params }: PageProps<'/[space]/settings/account'>) {
  const viewer = await memberViewer((await params).space);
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
        <div>
          <ButtonLink href={setPasswordHref} variant="secondary" size="sm">
            Change password
          </ButtonLink>
        </div>
      </Stack>
      <YourData
        exportHref={accountDataHref}
        deleteAction={deleteAccountAction}
        spaceName={viewer.space.name}
        canDelete={viewer.role !== 'owner' && viewer.role !== 'shared'}
      />
    </Stack>
  );
}
