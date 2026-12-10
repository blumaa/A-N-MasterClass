// Platform root: the spaces list is home for both roles.
import { redirect } from 'next/navigation';
import { platformSpacesHref } from '@/lib/platformPaths';

export default function PlatformRoot() {
  redirect(platformSpacesHref);
}
