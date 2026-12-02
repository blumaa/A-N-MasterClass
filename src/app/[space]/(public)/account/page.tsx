// Old URL: profile + account moved to Settings.
import { permanentRedirect } from 'next/navigation';
import { settingsHref } from '@/lib/routes';

export default function OldAccountPage() {
  permanentRedirect(settingsHref);
}
