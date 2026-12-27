// First visit to an organization (G46): choose a name, then on to `next`. Sign-in sends people here (lib/auth/landing).
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { chooseNameAction } from '@/features/account/actions';
import { NameForm } from '@/features/account/components/NameForm';
import { AuthPanel } from '@/features/auth/components/AuthPanel';
import { landing } from '@/lib/auth/landing';
import { getRepo } from '@/lib/data/getRepo';
import { homePath, welcomeFor } from '@/lib/organizationPaths';
import { safeNext, signInFor } from '@/lib/routes';
import { organizationViewer } from '../../../organizationViewer';

export const metadata: Metadata = { title: 'Welcome', robots: { index: false } };

export default async function WelcomePage({ params, searchParams }: PageProps<'/[space]/welcome'>) {
  const next = safeNext((await searchParams).next) ?? homePath;
  const here = welcomeFor(next);
  const { space, profile } = await organizationViewer((await params).space, here);
  if (!profile) redirect(signInFor(next));
  if ((await landing(getRepo(), space, profile.id, next)) !== here) redirect(next);
  return (
    <AuthPanel title={`Welcome to ${space.name}`} intro="What should we call you?">
      <NameForm action={chooseNameAction} next={next} />
    </AuthPanel>
  );
}
