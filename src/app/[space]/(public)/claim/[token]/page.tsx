// One-time link from an email (join, new password, purchase, invite; single use). The token is used up
// only by the form post, never by opening the page (mail scanners open links).
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SubmitButton } from '@/components/SubmitButton/SubmitButton';
import { AppLink } from '@/components/ui/links';
import { Text } from '@/components/ui/mds';
import { AuthPanel } from '@/features/auth/components/AuthPanel';
import { claimAccountAction } from '@/features/checkout/actions';
import { currentViewer } from '@/lib/auth/currentViewer';
import { forgotHref, safeNext } from '@/lib/routes';

export const metadata: Metadata = { title: 'Open your account', robots: { index: false } };

export default async function ClaimPage({ params, searchParams }: PageProps<'/[space]/claim/[token]'>) {
  const [{ space, token }, query] = await Promise.all([params, searchParams]);
  if (!(await currentViewer(space))) notFound();
  const next = safeNext(query.next);
  return (
    <AuthPanel title="Open your account">
      {query.error ? (
        <Text role="alert" tone="danger">
          This link has expired or was already used. <AppLink href={forgotHref}>Get a new one</AppLink>
        </Text>
      ) : (
        <form action={claimAccountAction}>
          <input type="hidden" name="token" value={token} />
          {next ? <input type="hidden" name="next" value={next} /> : null}
          <SubmitButton>Continue to my account</SubmitButton>
        </form>
      )}
    </AuthPanel>
  );
}
