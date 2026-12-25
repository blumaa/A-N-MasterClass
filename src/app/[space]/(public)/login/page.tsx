// Student/staff sign-in for this space (per host, G2). Fake data mode uses the dev switcher.
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { dataSource } from '@/config/dataSource';
import { AppLink } from '@/components/ui/links';
import { AuthPanel } from '@/features/auth/components/AuthPanel';
import { SignInForm } from '@/features/auth/components/SignInForm';
import { currentViewer } from '@/lib/auth/currentViewer';
import { homeHref, platformJoinHref } from '@/lib/platformPaths';
import { devSignInHref, openCommunityAt, safeNext } from '@/lib/routes';

export const metadata: Metadata = { title: 'Sign in', robots: { index: false } };

export default async function SignInPage({ params, searchParams }: PageProps<'/[space]/login'>) {
  if (dataSource() !== 'supabase') redirect(devSignInHref);
  const viewer = await currentViewer((await params).space);
  if (!viewer) notFound();
  const next = safeNext((await searchParams).next) ?? undefined;
  if (viewer.profile) redirect(next ?? homeHref(false));
  return (
    <AuthPanel
      title={`Sign in to ${viewer.space.name}`}
      intro={
        <>
          Use the email you joined or bought with. New here? <AppLink href={openCommunityAt(platformJoinHref)}>Join free</AppLink>.
        </>
      }
    >
      <SignInForm next={next} />
    </AuthPanel>
  );
}
