// Settings lands on its first tab.
import { redirect } from 'next/navigation';
import { settingsProfileHref } from '@/lib/routes';

export default function SettingsPage() {
  redirect(settingsProfileHref);
}
