// Forgot password, same on every host: an email with a link that signs in once and sets a new password.
import { AppLink } from '@/components/ui/links';
import { signInHref } from '@/lib/routes';
import type { EmailFormState } from '../emailActions';
import { AuthPanel } from './AuthPanel';
import { EmailForm } from './EmailForm';

type Props = { action: (prev: EmailFormState, form: FormData) => Promise<EmailFormState>; mailHref?: string };

export function ForgotPage({ action, mailHref }: Props) {
  return (
    <AuthPanel title="Forgot your password?" intro="We email you a link to set a new one.">
      <EmailForm action={action} submit="Email me a link" mailHref={mailHref}>
        <AppLink href={signInHref}>Back to sign in</AppLink>
      </EmailForm>
    </AuthPanel>
  );
}
