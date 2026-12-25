// One content block of a step: a library resource edited in place, or a quiz (G6, G26, G36).
import { MoveButtons } from '@/components/MoveButtons/MoveButtons';
import { Badge, Card, CardBody, Field, Input, Stack } from '@/components/ui/mds';
import type { Part } from '@/lib/data/types';
import type { EditorQuestion } from '../api/curriculum';
import { RESOURCE_KIND_LABELS } from '../contentKinds';
import { CommandForm } from './CommandForm';
import { QuizEditor } from './QuizEditor';
import { ResourceFields } from './ResourceFields';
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

export function PartEditor({ part, first, last, questions = [], uses = 0 }: Props) {
  const { resource } = part;
  return (
    <Card variant="sunken">
      <CardBody>
        <Stack gap="tight">
          <div className={styles.head}>
            <Badge tone="neutral">{resource ? RESOURCE_KIND_LABELS[resource.kind] : 'Quiz'}</Badge>
            <MoveButtons form={CommandForm} fields={{ op: 'move', table: 'parts', id: part.id }} first={first} last={last} />
          </div>
          <SharedNote uses={uses} holder="step" />
          <CommandForm fields={{ op: 'updatePart', partId: part.id }} submit={resource ? 'Save' : 'Save quiz'}>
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
          {resource ? null : <QuizEditor partId={part.id} questions={questions} />}
          <CommandForm
            inline
            variant="ghost"
            fields={{ op: 'removePart', partId: part.id }}
            submit={resource ? 'Remove from step' : 'Delete quiz'}
            done={resource ? 'Removed' : 'Deleted'}
            confirm={
              resource
                ? { title: `Remove "${resource.title}" from this step?`, description: 'It stays in your Content library.', tone: 'warning' }
                : { title: 'Delete this quiz?', description: 'Its questions and all results are deleted too.' }
            }
          />
        </Stack>
      </CardBody>
    </Card>
  );
}
