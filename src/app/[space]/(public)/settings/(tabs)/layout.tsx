// Member settings shell (G0 Kajabi: avatar menu > Settings): title + section tabs. Pages guard.
import type { ReactNode } from 'react';
import { Heading, Stack } from '@/components/ui/mds';
import { SettingsTabs } from './SettingsTabs';

export default function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <Stack gap="loose">
      <Heading level={1} variant="title">
        Settings
      </Heading>
      <SettingsTabs />
      {children}
    </Stack>
  );
}
