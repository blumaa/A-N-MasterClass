// Forgot password page, same on every host. No email yet (step 5): the team makes a new sign-in link.
import { AppLink } from '@/components/ui/links';
import { Text } from '@/components/ui/mds';
import { signInHref } from '@/lib/routes';
import { AuthPanel } from './AuthPanel';

export function ForgotPage() {
  return (
    <AuthPanel title="Forgot your password?">
      <Text>Ask the team that runs your space for a new sign-in link. It lets you in once and you can then set a new password.</Text>
      <AppLink href={signInHref}>Back to sign in</AppLink>
    </AuthPanel>
  );
}
