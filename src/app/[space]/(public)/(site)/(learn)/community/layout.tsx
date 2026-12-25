// Every forum page: open to visitors in Discover (G40), but not for search engines.
import type { Metadata } from 'next';

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function CommunityLayout({ children }: LayoutProps<'/[space]/community'>) {
  return children;
}
