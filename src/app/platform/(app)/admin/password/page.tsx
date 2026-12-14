// Platform host: set or change the password (G1: people added by a super admin land here after
// their sign-in link).
import type { Metadata } from 'next';
import { platformSetPasswordAction } from '@/features/auth/actions';
import { AuthPanel } from '@/features/auth/components/AuthPanel';
import { SetPasswordForm } from '@/features/auth/components/SetPasswordForm';
import { requirePlatformUser } from '../../guard';

export const metadata: Metadata = { title: 'Set a new password', robots: { index: false } };

export default async function PlatformPasswordPage() {
  const { profile } = await requirePlatformUser();
  return (
    <AuthPanel title="Set a new password" intro={`You will use it with ${profile.email} to sign in next time.`}>
      <SetPasswordForm action={platformSetPasswordAction} />
    </AuthPanel>
  );
}
