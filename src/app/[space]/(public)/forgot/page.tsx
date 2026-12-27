// Forgot password: a link by email (the organization's mailbox).
import type { Metadata } from 'next';
import { connection } from 'next/server';
import { readsSampleMail } from '@/config/dataSource';
import { ForgotPage } from '@/features/auth/components/ForgotPage';
import { forgotAction } from '@/features/auth/emailActions';
import { devMailHref } from '@/lib/routes';

export const metadata: Metadata = { title: 'Forgot password' };

export default async function ForgotPasswordPage() {
  await connection();
  return <ForgotPage action={forgotAction} mailHref={readsSampleMail(process.env) ? devMailHref : undefined} />;
}
