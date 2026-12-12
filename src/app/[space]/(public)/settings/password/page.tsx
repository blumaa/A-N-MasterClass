// Set or change the password (G4: new buyers land here after checkout or a claim link).
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { AuthPanel } from '@/features/auth/components/AuthPanel';
import { setPasswordAction } from '@/features/auth/actions';
import { SetPasswordForm } from '@/features/auth/components/SetPasswordForm';
import { currentViewer } from '@/lib/auth/currentViewer';
import { setPasswordHref, signInFor } from '@/lib/routes';

export const metadata: Metadata = { title: 'Set your password', robots: { index: false } };

export default async function SetPasswordPage({ params }: PageProps<'/[space]/settings/password'>) {
  const viewer = await currentViewer((await params).space);
  if (!viewer) notFound();
  if (!viewer.profile) redirect(signInFor(setPasswordHref));
  return (
    <AuthPanel title="Set your password" intro={`You will use it with ${viewer.profile.email} to sign in next time.`}>
      <SetPasswordForm action={setPasswordAction} />
    </AuthPanel>
  );
}
