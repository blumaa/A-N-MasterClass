// Set or change the password (G4: new buyers land here after checkout or a claim link;
// G29: hub joiners; new owners and team). Next page: `?next=`, else afterPassword.ts.
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { isHubSpace } from '@/config/platform';
import { AuthPanel } from '@/features/auth/components/AuthPanel';
import { setPasswordAction } from '@/features/auth/actions';
import { SetPasswordForm } from '@/features/auth/components/SetPasswordForm';
import { currentViewer } from '@/lib/auth/currentViewer';
import { safeNext, setPasswordFor, setPasswordHref, signInFor } from '@/lib/routes';
import { afterPasswordHref } from '../../../afterPassword';

export const metadata: Metadata = { title: 'Set your password', robots: { index: false } };

export default async function SetPasswordPage({ params, searchParams }: PageProps<'/[space]/settings/password'>) {
  const next = safeNext((await searchParams).next);
  const viewer = await currentViewer((await params).space);
  if (!viewer) notFound();
  if (!viewer.profile) redirect(signInFor(next ? setPasswordFor(next) : setPasswordHref));
  return (
    <AuthPanel title="Set your password" intro={`You will use it with ${viewer.profile.email} to sign in next time.`}>
      <SetPasswordForm action={setPasswordAction} next={next ?? afterPasswordHref({ hub: isHubSpace(viewer.space), role: viewer.role })} />
    </AuthPanel>
  );
}
