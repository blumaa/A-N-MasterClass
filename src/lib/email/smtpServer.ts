// Connection to a mailbox over SMTP.
import nodemailer from 'nodemailer';
import type { MailPort } from '@/lib/data/types';
import type { Mailer } from './mail';
import { smtpSender } from './smtp';

export type MailServer = { host: string; port: MailPort; address: string; password: string };

const TIMEOUT_MS = 10_000;

export function openMailbox({ host, port, address, password }: MailServer): { send: Mailer; verify: () => Promise<unknown>; close: () => void } {
  const transport = nodemailer.createTransport({
    host,
    port,
    // 465 is encrypted from the start; 587 starts plain, so refuse to go on without encryption.
    secure: port === 465,
    requireTLS: port === 587,
    // Pooled: Gmail refuses a burst of one connection per person (421 4.3.0).
    pool: true,
    auth: { user: address, pass: password },
    connectionTimeout: TIMEOUT_MS,
    greetingTimeout: TIMEOUT_MS,
    socketTimeout: TIMEOUT_MS * 3,
  });
  return { send: smtpSender(address, (message) => transport.sendMail(message)), verify: () => transport.verify(), close: () => transport.close() };
}
