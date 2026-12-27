// Platform sign-in (platform host cookies, G2): who runs the platform. Back to `next`,
// else the admin area. Fake data mode uses the dev switcher.
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { signsInByName } from '@/config/dataSource';
import { platformSignInAction } from '@/features/auth/actions';
import { AuthPanel } from '@/features/auth/components/AuthPanel';
import { SignInForm } from '@/features/auth/components/SignInForm';
import { platformAdminHref } from '@/lib/platformPaths';
import { sessionProfileId } from '@/lib/auth/session';
import { devSignInFor, forgotHref, safeNext } from '@/lib/routes';

export const metadata: Metadata = { title: 'Sign in' };

export default async function PlatformSignInPage({ searchParams }: PageProps<'/platform/login'>) {
  const next = safeNext((await searchParams).next);
  if (signsInByName(process.env)) redirect(devSignInFor(next));
  if (await sessionProfileId()) redirect(next ?? platformAdminHref);
  return (
    <AuthPanel title="Sign in">
      <SignInForm action={platformSignInAction} forgotHref={forgotHref} next={next ?? undefined} />
    </AuthPanel>
  );
}
