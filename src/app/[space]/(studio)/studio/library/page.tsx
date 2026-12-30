// Studio > Content library, nothing open. The list itself is in the layout.
import type { Metadata } from 'next';
import { PickOne } from '@/components/ListDetail/PaneNote';

export const metadata: Metadata = { title: 'Content library' };

export default function StudioLibraryPage() {
  return <PickOne what="something" />;
}
