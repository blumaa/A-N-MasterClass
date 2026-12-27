// Studio of an organization > Spaces (G48).
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Heading, Stack, Text } from '@/components/ui/mds';
import { organizationSpaces } from '@/features/platform/api/ownSpaces';
import { OrganizationSpaces } from '@/features/platform/components/OrganizationSpaces';
import { currentViewer } from '@/lib/auth/currentViewer';
import { getRepo } from '@/lib/data/getRepo';
import { requestPlatformOrigin } from '@/lib/tenancy/requestPlatformOrigin';

export const metadata: Metadata = { title: 'Spaces' };

export default async function StudioSpacesPage({ params }: PageProps<'/[space]/studio/spaces'>) {
  const [viewer, origin] = await Promise.all([params.then((p) => currentViewer(p.space)), requestPlatformOrigin()]);
  const data = await organizationSpaces(getRepo(), viewer, origin);
  if (!data) notFound();
  return (
    <Stack gap="loose">
      <Heading level={1} variant="title">
        Spaces
      </Heading>
      <Text tone="secondary">Every admin runs their own space. Nobody else can open its Studio unless invited to its team.</Text>
      <OrganizationSpaces {...data} />
    </Stack>
  );
}
