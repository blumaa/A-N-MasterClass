// The platform host is only for running the platform (G45): straight to the admin area.
import { redirect } from 'next/navigation';
import { platformAdminHref } from '@/lib/platformPaths';

export default function PlatformIndex() {
  redirect(platformAdminHref);
}
