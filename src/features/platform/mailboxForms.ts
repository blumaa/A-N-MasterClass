// Form of the Email page in an organization's Studio (G49).
import { MAIL_PORTS, type MailPort } from '@/lib/data/types';
import { cleanPassword } from '@/lib/email/mailServers';
import { FormError, formReader, parseForm } from '@/lib/forms/formReader';
import { isEmail, normalizeEmail } from '@/lib/text/email';

/** password null = keep the stored one. */
export type MailboxInput = { address: string; host: string; port: MailPort; password: string | null };

/** Public server name; same rule as the SQL check on organization_mail. */
const SERVER = /^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/;

export const parseMailbox = (form: FormData) =>
  parseForm((): MailboxInput => {
    const r = formReader(form);
    const address = normalizeEmail(r.raw('address') ?? '');
    if (!isEmail(address)) throw new FormError('Enter the email address of the mailbox.');
    const host = (r.raw('host') ?? '').toLowerCase();
    if (!SERVER.test(host)) throw new FormError('Enter the mail server as a name, for example smtp.gmail.com.');
    const port = MAIL_PORTS.find((p) => String(p) === r.raw('port'));
    if (!port) throw new FormError('Pick a port.');
    return { address, host, port, password: cleanPassword(host, r.raw('password') ?? '') || null };
  });
