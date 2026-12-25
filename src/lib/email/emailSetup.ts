// Composition root for email. Null = email not set up on this server.
import 'server-only';
import nodemailer from 'nodemailer';
import { dataSource } from '@/config/dataSource';
import { emailConfig, type EmailConfig } from '@/config/email';
import { gmailSender } from './gmail';
import type { Mailer } from './mail';

export type EmailSetup = { send: Mailer; secret: string };

let live: EmailSetup | undefined;

function gmail({ user, password, secret }: EmailConfig): EmailSetup {
  // Pooled: Gmail refuses a burst of one connection per person (421 4.3.0).
  const transport = nodemailer.createTransport({ service: 'gmail', pool: true, auth: { user, pass: password } });
  return { secret, send: gmailSender(user, (message) => transport.sendMail(message)) };
}

/** Test data: pretends to send, so no real person is ever emailed. */
const PRETEND: EmailSetup = { send: async () => {}, secret: 'test-data-only-not-a-secret-000000' };

export function emailSetup(): EmailSetup | null {
  if (dataSource() === 'fake') return PRETEND;
  const config = emailConfig();
  return config && (live ??= gmail(config));
}
