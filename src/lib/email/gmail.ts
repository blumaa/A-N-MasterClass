import type { SendMailOptions } from 'nodemailer';
import type { Mailer } from './mail';

export type SendRaw = (message: SendMailOptions) => Promise<unknown>;

const TRIES = 3;
const WAIT_MS = 2000;
const sleep = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

/** SMTP 4xx = "try again later". Anything else is final or unclear: a second try could send twice. */
const isTemporary = (error: unknown) => {
  const code = (error as { responseCode?: number }).responseCode ?? 0;
  return code >= 400 && code < 500;
};

export function gmailSender(address: string, sendRaw: SendRaw, wait: (ms: number) => Promise<void> = sleep): Mailer {
  return async ({ fromName, to, subject, text, html, unsubscribeUrl }) => {
    const message: SendMailOptions = {
      from: { name: fromName, address },
      // Object, not text: text would be read as an address list.
      to: { name: '', address: to },
      subject,
      text,
      html,
      headers: unsubscribeUrl
        ? { 'List-Unsubscribe': `<${unsubscribeUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' }
        : {},
    };
    for (let attempt = 1; ; attempt += 1) {
      try {
        await sendRaw(message);
        return;
      } catch (error) {
        if (attempt === TRIES || !isTemporary(error)) throw error;
        await wait(WAIT_MS * attempt);
      }
    }
  };
}
