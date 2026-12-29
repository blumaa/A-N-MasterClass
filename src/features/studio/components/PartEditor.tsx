// One content block of a step, shown as members get it: a library resource or a quiz (G6, G26, G36).
// Editing opens in a dialog.
import { ActionMenu, type ActionMenuItem } from '@/components/ActionMenu/ActionMenu';
import { DialogButton } from '@/components/Dialog/DialogButton';
import { MoveButtons } from '@/components/MoveButtons/MoveButtons';
import { Card, CardBody, Field, Heading, Icon, Input, Stack, Text } from '@/components/ui/mds';
import type { Part } from '@/lib/data/types';
import { editContentAction } from '../actions';
import type { EditorQuestion } from '../api/curriculum';
import { LIBRARY_KIND_ICONS } from '../contentKinds';
import { CommandForm } from './CommandForm';
import { removeItem } from './ItemMenu';
import { QuizEditor } from './QuizEditor';
import { ResourceFields } from './ResourceFields';
import { ResourcePreview } from './ResourcePreview';
import { SharedNote } from './SharedNote';
import styles from './Curriculum.module.css';

type Props = {
  part: Part;
  first: boolean;
  last: boolean;
  questions?: EditorQuestion[];
  /** In how many steps the resource is used. */
  uses?: number;
};

function PartForm({ part, uses }: { part: Part; uses: number }) {
  const { resource } = part;
  return (
    <Stack gap="base">
      <SharedNote uses={uses} holder="step" />
      <CommandForm fields={{ op: 'updatePart', partId: part.id }} submit="Save">
        <Field label="Heading" hint="Optional. Shown above it in this step.">
          <Input name="heading" defaultValue={part.title ?? ''} />
        </Field>
        {resource ? (
          <ResourceFields resource={resource} />
        ) : (
          <Field label="Pass mark (%)" hint="Blank = any attempt passes.">
            <Input name="passPercent" type="number" min={1} max={100} defaultValue={part.passPercent ?? ''} />
          </Field>
        )}
      </CommandForm>
    </Stack>
  );
}

const removal = ({ id, resource }: Part): ActionMenuItem =>
  resource
    ? removeItem(resource.title, 'step', { op: 'removePart', partId: id })
    : {
        label: 'Delete quiz',
        fields: { op: 'removePart', partId: id },
        done: 'Deleted',
        confirm: { title: 'Delete this quiz?', description: 'Its questions and all results are deleted too.' },
      };

export function PartEditor({ part, first, last, questions = [], uses = 0 }: Props) {
  const { resource } = part;
  const name = part.title ?? resource?.title ?? 'Quiz';
  return (
    <Card>
      <CardBody>
        <Stack gap="base">
          <div className={styles.head}>
            <Icon name={resource ? LIBRARY_KIND_ICONS[resource.kind] : 'quiz'} />
            <Heading level={3} variant="subtitle">
              {name}
            </Heading>
            <span className={styles.tools}>
              <DialogButton icon="edit" label={`Edit ${name}`}>
                <PartForm part={part} uses={uses} />
              </DialogButton>
              <MoveButtons form={CommandForm} fields={{ op: 'move', table: 'parts', id: part.id }} first={first} last={last} />
              <ActionMenu label={`More for ${name}`} items={[removal(part)]} action={editContentAction} />
            </span>
          </div>
          {resource ? (
            <div className={styles.preview}>
              <ResourcePreview bare resource={resource} />
            </div>
          ) : (
            <>
              <Text tone="muted" variant="note">
                {part.passPercent ? `Pass mark ${part.passPercent}%` : 'Any attempt passes'}
              </Text>
              <QuizEditor partId={part.id} questions={questions} />
            </>
          )}
        </Stack>
      </CardBody>
    </Card>
  );
}
