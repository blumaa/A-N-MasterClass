// Studio > People list. A contact without an account (newsletter only) has nothing to open.
import { DialogButton } from '@/components/Dialog/DialogButton';
import { ListBrowser, type ListRow } from '@/components/ListBrowser/ListBrowser';
import { Badge } from '@/components/ui/mds';
import type { PeopleView, PersonRow } from '../api/people';
import { studioPersonHref } from '../paths';
import { AddPersonForm } from './AddPersonForm';

function rowOf({ profileId, email, displayName, addedAt }: PersonRow, locale: string): ListRow {
  const text = {
    title: displayName ?? email,
    description: [displayName ? email : null, `Added ${addedAt.toLocaleDateString(locale)}`].filter(Boolean).join(' · '),
  };
  return profileId ? { ...text, href: studioPersonHref(profileId) } : { ...text, key: email, trailing: <Badge tone="neutral">No account</Badge> };
}

export function PeopleList({ view: { people, offers }, locale }: { view: PeopleView; locale: string }) {
  const action = (
    <DialogButton label="Add person">
      <AddPersonForm offers={offers} />
    </DialogButton>
  );
  const empty = { title: 'No people yet', description: 'Everyone who signs up or buys shows here.' };
  return (
    <ListBrowser
      label="Search people"
      sections={[{ value: 'people', label: 'People', action, rows: people.map((p) => rowOf(p, locale)), empty }]}
    />
  );
}
