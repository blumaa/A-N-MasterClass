// Dev login page body, same on a space, an organization and the platform (null).
import { Heading, Stack, Text } from '@/components/ui/mds';
import { getRepo } from '@/lib/data/getRepo';
import { safeNext } from '@/lib/routes';
import type { Space } from '@/lib/data/types';
import { devProfiles } from '../api/devProfiles';
import { DevLoginList } from './DevLoginList';

export async function DevSignIn({ space, query }: { space: Space | null; query: Awaited<PageProps<'/platform/dev/login'>['searchParams']> }) {
  return (
    <Stack gap="loose">
      <Heading level={1} variant="title">
        Sign in as
      </Heading>
      <Text tone="muted">Fake data mode. The live app asks for email and password.</Text>
      {query.error ? (
        <Text role="alert" tone="danger">
          That profile cannot sign in here.
        </Text>
      ) : null}
      <DevLoginList profiles={await devProfiles(getRepo(), space)} next={safeNext(query.next)} />
    </Stack>
  );
}
