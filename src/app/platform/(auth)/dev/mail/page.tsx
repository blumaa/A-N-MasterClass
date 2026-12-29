// Sent emails on sample data (DATA_SOURCE=fake, never production).
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { devAuthAllowed } from '@/config/dataSource';
import { DevMail } from '@/features/devAuth/components/DevMail';
import { outbox } from '@/lib/email/outbox';

export const metadata: Metadata = { title: 'Sent emails' };

export default async function DevMailPage() {
  await connection();
  if (!devAuthAllowed(process.env)) notFound();
  return <DevMail mails={outbox()} />;
}
