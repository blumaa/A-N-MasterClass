// Emails already sent to a club's members, newest first.
import { Heading, ListGroup, ListItem, Stack } from '@/components/ui/mds';
import type { SentClubEmail } from '../api/emailClub';

/** No counts = still going out, or broken off. */
const counts = ({ sent, failed }: SentClubEmail): string =>
  sent === null || failed === null ? 'Not finished' : `${sent} sent${failed > 0 ? `, ${failed} not sent` : ''}`;

export function SentClubEmails({ emails, locale }: { emails: SentClubEmail[]; locale: string }) {
  if (emails.length === 0) return null;
  return (
    <Stack gap="base">
      <Heading level={2} variant="subtitle">
        Sent
      </Heading>
      <ListGroup aria-label="Sent emails">
        {emails.map((e) => (
          <ListItem key={e.id} title={e.subject} description={`${e.createdAt.toLocaleDateString(locale)} · ${e.by} · ${counts(e)}`} />
        ))}
      </ListGroup>
    </Stack>
  );
}
