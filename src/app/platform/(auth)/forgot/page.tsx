// Forgot password: a link by email (the platform's mailbox).
import type { Metadata } from 'next';
import { connection } from 'next/server';
import { readsSampleMail } from '@/config/dataSource';
import { ForgotPage } from '@/features/auth/components/ForgotPage';
import { platformForgotAction } from '@/features/auth/emailActions';
import { devMailHref } from '@/lib/routes';

export const metadata: Metadata = { title: 'Forgot password' };

export default async function ForgotPasswordPage() {
  await connection();
  return <ForgotPage action={platformForgotAction} mailHref={readsSampleMail(process.env) ? devMailHref : undefined} />;
}
