// Platform sign-in (platform host cookies, G2): super admins, creators and buyers (Discover Kinbaku
// shows what they own). Returns to `next` afterwards.
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { platformSignInAction } from '@/features/auth/actions';
import { AuthPanel } from '@/features/auth/components/AuthPanel';
import { SignInForm } from '@/features/auth/components/SignInForm';
import { platformForgotHref, platformHomeHref } from '@/lib/platformPaths';
import { sessionProfileId } from '@/lib/auth/session';
import { safeNext } from '@/lib/routes';

export const metadata: Metadata = { title: 'Sign in' };

export default async function PlatformSignInPage({ searchParams }: PageProps<'/platform/login'>) {
  const next = safeNext((await searchParams).next);
  if (await sessionProfileId()) redirect(next ?? platformHomeHref);
  return (
    <AuthPanel title="Sign in">
      <SignInForm action={platformSignInAction} forgotHref={platformForgotHref} next={next ?? undefined} />
    </AuthPanel>
  );
}
