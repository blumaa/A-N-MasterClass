// Forgot password (platform). No email provider yet: a super admin makes a new sign-in link
// (People > person > Copy sign-in link). Becomes an email form once sending works.
import type { Metadata } from 'next';
import { AppLink } from '@/components/ui/links';
import { Text } from '@/components/ui/mds';
import { AuthPanel } from '@/features/auth/components/AuthPanel';
import { platformSignInHref } from '@/lib/platformPaths';

export const metadata: Metadata = { title: 'Forgot password' };

export default function PlatformForgotPage() {
  return (
    <AuthPanel title="Forgot your password?">
      <Text>Ask the team that runs your space for a new sign-in link. It lets you in once and you can then set a new password.</Text>
      <AppLink href={platformSignInHref}>Back to sign in</AppLink>
    </AuthPanel>
  );
}
