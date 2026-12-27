// Platform sign-in link (G1, 10 days, single use) for a person a platform admin added. The token is
// used up only by the form post, never by opening the page (link scanners open links).
import type { Metadata } from 'next';
import { SubmitButton } from '@/components/SubmitButton/SubmitButton';
import { Text } from '@/components/ui/mds';
import { AuthPanel } from '@/features/auth/components/AuthPanel';
import { platformClaimAccountAction } from '@/features/platform/actions';

export const metadata: Metadata = { title: 'Open your account', robots: { index: false } };

export default async function PlatformClaimPage({ params, searchParams }: PageProps<'/platform/claim/[token]'>) {
  const [{ token }, query] = await Promise.all([params, searchParams]);
  return (
    <AuthPanel title="Open your account">
      {query.error ? (
        <Text role="alert" tone="danger">
          This link has expired or was already used. Ask the person who added you for a new one.
        </Text>
      ) : (
        <form action={platformClaimAccountAction}>
          <input type="hidden" name="token" value={token} />
          <SubmitButton>Continue</SubmitButton>
        </form>
      )}
    </AuthPanel>
  );
}
