// A connected mailbox for seeded organizations. Nothing is ever sent on sample data.
import type { Db } from './db';

export function seedMailbox(db: Db, organizationId: string, address: string, now: Date): void {
  db.organizationMail.push({ organizationId, host: 'smtp.example.test', port: 465, address, updatedAt: now });
  db.mailSecrets.push({ organizationId, password: 'sample-only' });
}
