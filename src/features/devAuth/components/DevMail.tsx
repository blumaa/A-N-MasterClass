// Sample data only: the emails the app would have sent, newest first, with their links.
import { AppLink } from '@/components/ui/links';
import { Card, CardBody, EmptyState, Heading, Stack, Text } from '@/components/ui/mds';
import type { SentMail } from '@/lib/email/outbox';
import styles from './DevMail.module.css';

const links = (text: string) => [...new Set(text.match(/https?:\/\/\S+/g) ?? [])];

export function DevMail({ mails }: { mails: readonly SentMail[] }) {
  return (
    <Stack gap="loose">
      <Heading level={1} variant="title">
        Sent emails (sample data)
      </Heading>
      {mails.length === 0 ? <EmptyState title="No emails yet" /> : null}
      {mails.map((mail) => (
        <Card key={`${mail.at.getTime()} ${mail.to} ${mail.subject}`}>
          <CardBody>
            <Stack gap="base">
              <Heading level={2} variant="subtitle">
                {mail.subject}
              </Heading>
              <Text variant="note">
                From {mail.fromName} ({mail.from}) to {mail.to}
              </Text>
              <Text className={styles.text}>{mail.text}</Text>
              {links(mail.text).map((href) => (
                <AppLink key={href} href={href}>
                  Open {new URL(href).pathname}
                </AppLink>
              ))}
            </Stack>
          </CardBody>
        </Card>
      ))}
    </Stack>
  );
}
