// Platform host (G1, G17). page: Discover Kinbaku (public). (auth): sign in, claim link, forgot
// password. activity: My activity (G33, times in the viewer's zone). (app)/admin: super admin + creator shell.
import type { Metadata } from 'next';
import { ViewerZoneScript } from '@/components/ViewerZoneScript/ViewerZoneScript';
import { PLATFORM_NAME } from '@/config/platform';

// Admin and sign-in pages stay out of search; the umbrella page (/) opts back in.
export const metadata: Metadata = { title: { default: PLATFORM_NAME, template: `%s · ${PLATFORM_NAME}` }, robots: { index: false } };

export default function PlatformLayout({ children }: LayoutProps<'/platform'>) {
  return (
    <>
      <ViewerZoneScript />
      {children}
    </>
  );
}
