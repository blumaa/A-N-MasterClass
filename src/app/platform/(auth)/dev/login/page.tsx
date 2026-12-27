// Dev login switcher of the platform host (DATA_SOURCE=fake, never production).
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { devAuthAllowed } from '@/config/dataSource';
import { DevSignIn } from '@/features/devAuth/components/DevSignIn';

export const metadata: Metadata = { title: 'Dev sign in' };

export default async function PlatformDevLoginPage({ searchParams }: PageProps<'/platform/dev/login'>) {
  if (!devAuthAllowed(process.env)) notFound();
  return <DevSignIn space={null} query={await searchParams} />;
}
