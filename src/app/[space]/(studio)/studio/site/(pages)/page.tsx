// Studio > Space page > Pages: nothing open. The list is in the layout.
import type { Metadata } from 'next';
import { PickOne } from '@/components/ListDetail/PaneNote';

export const metadata: Metadata = { title: 'Pages' };

export default function StudioSitePage() {
  return <PickOne what="a page" />;
}
