// Platform host (G1, G17). (auth): sign in, claim link, forgot password. (app): signed-in shell.
import type { Metadata } from 'next';

export const metadata: Metadata = { title: { default: 'Platform', template: '%s · Platform' }, robots: { index: false } };

export default function PlatformLayout({ children }: LayoutProps<'/platform'>) {
  return children;
}
