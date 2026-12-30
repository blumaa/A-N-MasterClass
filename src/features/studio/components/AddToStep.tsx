// "Add" in a step: drop files, write something new (it is saved to the library too), a quiz, or pick from the library.
import { DialogButton } from '@/components/Dialog/DialogButton';
import { Heading, Stack } from '@/components/ui/mds';
import type { Resource } from '@/lib/data/types';
import { RESOURCE_KIND_LABELS } from '@/lib/labels';
import { CommandForm } from './CommandForm';
import { LibraryPicker } from './LibraryPicker';
import { LibraryUpload } from './LibraryUpload';
import { NewResourceForm, TYPED_KINDS } from './NewResourceForm';
import styles from './Curriculum.module.css';

const noteOf = (r: Resource): string => [RESOURCE_KIND_LABELS[r.kind], ...r.tags].join(' · ');

export function AddToStep({ stepId, resources }: { stepId: string; resources: Resource[] }) {
  return (
    <Stack gap="base">
      <Heading level={2} variant="subtitle">
        Add to this step
      </Heading>
      <LibraryUpload stepId={stepId} />
      <div className={styles.head}>
        {TYPED_KINDS.map((kind) => (
          <DialogButton key={kind} label={RESOURCE_KIND_LABELS[kind]} title={`New ${RESOURCE_KIND_LABELS[kind].toLowerCase()}`} variant="secondary">
            <NewResourceForm kind={kind} stepId={stepId} />
          </DialogButton>
        ))}
        <CommandForm inline fields={{ op: 'addQuiz', stepId }} submit="Quiz" done="Quiz added" />
        {resources.length > 0 ? (
          <DialogButton label="From library" title="Add from your library" variant="secondary">
            <LibraryPicker
              label="Search your library"
              fields={{ op: 'addResource', stepId }}
              idName="resourceId"
              items={resources.map((r) => ({ id: r.id, title: r.title, note: noteOf(r) }))}
            />
          </DialogButton>
        ) : null}
      </div>
    </Stack>
  );
}
