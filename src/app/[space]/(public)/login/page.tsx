// Student/staff sign-in for this space or organization (per host, G2). Fake data mode uses the dev switcher.
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { signsInByName } from '@/config/dataSource';
import { isHubSpace } from '@/config/platform';
import { AppLink } from '@/components/ui/links';
import { AuthPanel } from '@/features/auth/components/AuthPanel';
import { SignInForm } from '@/features/auth/components/SignInForm';
import { currentViewer } from '@/lib/auth/currentViewer';
import { homeHref, joinHref } from '@/lib/organizationPaths';
import { devSignInFor, forgotHref, safeNext } from '@/lib/routes';

export const metadata: Metadata = { title: 'Sign in', robots: { index: false } };

export default async function SignInPage({ params, searchParams }: PageProps<'/[space]/login'>) {
  const next = safeNext((await searchParams).next) ?? undefined;
  if (signsInByName(process.env)) redirect(devSignInFor(next ?? null));
  const viewer = await currentViewer((await params).space);
  if (!viewer) notFound();
  const hub = isHubSpace(viewer.space);
  if (viewer.profile) redirect(next ?? homeHref(hub));
  return (
    <AuthPanel
      title={`Sign in to ${viewer.space.name}`}
      intro={
        <>
          Use the email you joined or bought with.{' '}
          {viewer.closing ? null : (
            <>
              New here? <AppLink href={joinHref(hub)}>Join free</AppLink>.
            </>
          )}
        </>
      }
    >
      <SignInForm forgotHref={forgotHref} next={next} />
    </AuthPanel>
  );
}
