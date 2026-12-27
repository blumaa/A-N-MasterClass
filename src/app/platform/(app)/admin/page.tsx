// Admin root: the organizations list is home.
import { redirect } from 'next/navigation';
import { platformOrganizationsHref } from '@/lib/platformPaths';

export default function PlatformRoot() {
  redirect(platformOrganizationsHref);
}
