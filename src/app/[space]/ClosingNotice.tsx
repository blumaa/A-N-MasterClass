// Strip for the people inside a closed organization (G50): the end date, and their own data to take along.
import { AppLink } from '@/components/ui/links';
import { Text } from '@/components/ui/mds';
import { formatDate } from '@/lib/format/date';
import { settingsAccountHref } from '@/lib/routes';
import { NoticeStrip } from './NoticeStrip';

export function ClosingNotice({ name, accessUntil }: { name: string; accessUntil: Date }) {
  return (
    <NoticeStrip>
      <Text as="span" variant="note">
        {name} has closed. Members can use everything they have until {formatDate(accessUntil)}. Nothing new can be bought or joined.{' '}
        <AppLink href={settingsAccountHref}>Get a copy of your data</AppLink>
      </Text>
    </NoticeStrip>
  );
}
