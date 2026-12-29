// Foot of a library item's page: where it is used, make a copy, delete for good.
// Delete stays off while the item is in use (the database refuses it too).
import { Button, Heading, Stack, Text } from '@/components/ui/mds';
import { AppLink } from '@/components/ui/links';
import type { ContentType } from '@/lib/data/types';
import type { Place } from '../api/library';
import { studioLibraryHref } from '../paths';
import { CommandForm } from './CommandForm';
import styles from './Curriculum.module.css';

type Props = { type: ContentType; id: string; title: string; places: Place[]; inMemberLibrary?: boolean };

/** Question before a delete. `shown`: members have it in their library now. */
export const deleteConfirm = (title: string, shown: boolean) => ({
  title: `Delete "${title}" for good?`,
  description: shown ? 'Members see it in the library now. It goes away for them too. This cannot be undone.' : 'This cannot be undone.',
});

export function ContentActions({ type, id, title, places, inMemberLibrary = false }: Props) {
  const used = places.length > 0;
  const noteId = `in-use-${id}`;
  return (
    <Stack gap="base">
      <Heading level={2} variant="subtitle">
        Where it is used
      </Heading>
      {used ? (
        <ul className={styles.rows}>
          {places.map((p) => (
            <li key={p.href}>
              {`${p.kind}: `}
              <AppLink href={p.href}>{p.title}</AppLink>
            </li>
          ))}
        </ul>
      ) : (
        <Text tone="muted">Not used anywhere yet.</Text>
      )}
      <div className={styles.row}>
        <CommandForm inline fields={{ op: 'copyContent', type, id }} submit="Make a copy" done="Copied" />
        {used ? (
          <Button variant="danger" size="sm" disabled aria-describedby={noteId}>
            Delete for good
          </Button>
        ) : (
          <CommandForm
            inline
            variant="danger"
            fields={{ op: 'deleteContent', type, id, redirectTo: studioLibraryHref }}
            submit="Delete for good"
            done="Deleted"
            confirm={deleteConfirm(title, inMemberLibrary)}
          />
        )}
      </div>
      {used ? (
        <Text id={noteId} tone="muted" variant="note">
          It is being used. Remove it from the places above to delete it.
        </Text>
      ) : null}
    </Stack>
  );
}
