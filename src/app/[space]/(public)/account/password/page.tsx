// Old URL: password page moved under Settings.
import { permanentRedirect } from 'next/navigation';
import { setPasswordHref } from '@/lib/routes';

export default function OldPasswordPage() {
  permanentRedirect(setPasswordHref);
}
