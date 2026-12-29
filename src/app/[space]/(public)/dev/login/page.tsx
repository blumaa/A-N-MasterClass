// Dev login switcher (DATA_SOURCE=fake, never production).
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { devAuthAllowed } from '@/config/dataSource';
import { DevSignIn } from '@/features/devAuth/components/DevSignIn';
import { currentViewer } from '@/lib/auth/currentViewer';

export const metadata: Metadata = { title: 'Dev sign in' };

export default async function DevLoginPage({ params, searchParams }: PageProps<'/[space]/dev/login'>) {
  if (!devAuthAllowed(process.env)) notFound();
  const [viewer, query] = await Promise.all([params.then(({ space }) => currentViewer(space)), searchParams]);
  if (!viewer) notFound();
  return <DevSignIn space={viewer.space} query={query} />;
}
