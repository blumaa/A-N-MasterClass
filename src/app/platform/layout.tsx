// Platform host (G1, G17, G45), only for running the platform. (auth): sign in, claim link, forgot
// password. (app)/admin: super admin + creator shell.
import type { Metadata } from 'next';
import { PLATFORM_NAME } from '@/config/platform';

// Out of search.
export const metadata: Metadata = { title: { default: PLATFORM_NAME, template: `%s · ${PLATFORM_NAME}` }, robots: { index: false } };

export default function PlatformLayout({ children }: LayoutProps<'/platform'>) {
  return children;
}
