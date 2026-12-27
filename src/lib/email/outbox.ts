// Sample data: emails land here instead of being sent, so no real person is ever emailed.
// Read on /dev/mail. In memory, newest first.
import type { Mail, Mailer } from './mail';

export type SentMail = Mail & { from: string; at: Date };

const KEEP = 50;
// globalThis: one outbox across the bundles and reloads of the dev server.
const holder = globalThis as typeof globalThis & { __masterclassOutbox?: SentMail[] };

export const outbox = (): readonly SentMail[] => holder.__masterclassOutbox ?? [];
export const clearOutbox = (): void => void (holder.__masterclassOutbox = []);
export const toOutbox =
  (from: string): Mailer =>
  async (mail) => {
    holder.__masterclassOutbox = [{ ...mail, from, at: new Date() }, ...outbox()].slice(0, KEEP);
  };
