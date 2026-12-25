export type Mail = {
  /** Shown as sender; the address is always the site's own mailbox. */
  fromName: string;
  to: string;
  subject: string;
  text: string;
  html: string;
  /** Accepts a POST that stops these emails (one-click unsubscribe). */
  unsubscribeUrl?: string;
};

export type Mailer = (mail: Mail) => Promise<void>;
export type SendCounts = { sent: number; failed: number };

const BATCH = 50;

/** One email per person. A refused one is counted and never stops the rest. */
export async function sendAll(mails: readonly Mail[], send: Mailer): Promise<SendCounts> {
  const counts = { sent: 0, failed: 0 };
  for (let i = 0; i < mails.length; i += BATCH) {
    const results = await Promise.allSettled(mails.slice(i, i + BATCH).map(send));
    for (const r of results) {
      if (r.status === 'fulfilled') counts.sent += 1;
      else {
        counts.failed += 1;
        // Code only: SMTP messages carry the person's address.
        const { code, responseCode } = r.reason as { code?: string; responseCode?: number };
        console.error('email refused', { code, responseCode });
      }
    }
  }
  return counts;
}
