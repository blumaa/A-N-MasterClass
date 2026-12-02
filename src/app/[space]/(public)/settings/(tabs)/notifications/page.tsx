// Member notification settings: push on this device + which types push. The list is /notifications.
import type { Metadata } from 'next';
import { Stack, Text } from '@/components/ui/mds';
import { savePushTypesAction } from '@/features/community/actions';
import { pushTypeSettings } from '@/features/community/api/pushSettings';
import { PushTypeSettings } from '@/features/community/components/PushTypeSettings';
import { getRepo } from '@/lib/data/getRepo';
import { pushPublicKey } from '@/lib/push/getPushSender';
import { memberViewer } from '../memberViewer';
import { PushSwitch } from './PushSwitch';

export const metadata: Metadata = { title: 'Notification settings', robots: { index: false } };

export default async function NotificationSettingsPage({ params }: PageProps<'/[space]/settings/notifications'>) {
  const viewer = await memberViewer((await params).space);
  // No VAPID keys: push is off for the platform, so no switches.
  const pushKey = pushPublicKey();
  if (!pushKey) return <Text tone="muted">Push notifications are not on for this site yet. All notifications show under the bell.</Text>;
  const settings = await pushTypeSettings(getRepo(), viewer);
  return (
    <Stack gap="loose">
      <PushSwitch publicKey={pushKey} profileId={viewer.profile.id} />
      <PushTypeSettings settings={settings} action={savePushTypesAction} />
    </Stack>
  );
}
