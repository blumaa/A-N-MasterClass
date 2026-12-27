// Member's profile, same on every space of the organization: photo, display name, bio (G2, G30). Shown to other members.
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Stack, Text } from '@/components/ui/mds';
import { saveProfileAction } from '@/features/account/actions';
import { myProfile } from '@/features/account/api/profile';
import { ProfileForm } from '@/features/account/components/ProfileForm';
import { getRepo } from '@/lib/data/getRepo';
import { signInHref } from '@/lib/routes';
import { siteImageSrc } from '@/lib/storage/siteImageSrc';
import { memberViewer } from '../memberViewer';

export const metadata: Metadata = { title: 'Profile', robots: { index: false } };

export default async function ProfileSettingsPage({ params }: PageProps<'/[space]/settings/profile'>) {
  const viewer = await memberViewer((await params).space);
  const profile = await myProfile(getRepo(), viewer);
  if (!profile) redirect(signInHref);
  const organization = await getRepo().spaceById(viewer.space.organizationId);
  return (
    <Stack gap="base">
      <Text tone="muted">{`How other members of ${(organization ?? viewer.space).name} see you.`}</Text>
      <ProfileForm action={saveProfileAction} profile={profile} imageSrc={siteImageSrc} />
    </Stack>
  );
}
