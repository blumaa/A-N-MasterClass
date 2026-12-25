// Steps of one lesson: order, take out, add new or from the library.
import { MoveButtons } from '@/components/MoveButtons/MoveButtons';
import { PublishStatusBadge } from '@/components/PublishStatusBadge/PublishStatusBadge';
import { AppLink } from '@/components/ui/links';
import { Field, Input, Stack, Text } from '@/components/ui/mds';
import type { LessonStep, Step } from '@/lib/data/types';
import { CommandForm } from './CommandForm';
import { LibraryPicker } from './LibraryPicker';
import styles from './Curriculum.module.css';

type Props = { lessonId: string; steps: LessonStep[]; librarySteps: Step[]; stepHref: (stepId: string) => string };

export function LessonSteps({ lessonId, steps, librarySteps, stepHref }: Props) {
  const here = new Set(steps.map((s) => s.step.id));
  return (
    <Stack gap="base">
      {steps.length === 0 ? <Text tone="muted">No steps yet.</Text> : null}
      <ol className={styles.rows}>
        {steps.map(({ id, step }, i) => (
          <li key={id} className={styles.row}>
            <AppLink href={stepHref(step.id)}>{step.title}</AppLink>
            <PublishStatusBadge status={step.status} />
            <MoveButtons form={CommandForm} fields={{ op: 'move', table: 'lesson_steps', id }} first={i === 0} last={i === steps.length - 1} />
            <CommandForm
              inline
              icon="close"
              fields={{ op: 'removeStep', lessonStepId: id }}
              submit={`Remove ${step.title}`}
              done="Removed"
              confirm={{ title: `Remove "${step.title}" from this lesson?`, description: 'It stays in your Content library.', tone: 'warning' }}
            />
          </li>
        ))}
      </ol>
      <CommandForm inline fields={{ op: 'createStep', lessonId }} submit="Add step" done="Added">
        <Field label="New step title">
          <Input name="title" required />
        </Field>
      </CommandForm>
      <LibraryPicker
        label="Pick a step from your library"
        fields={{ op: 'addStep', lessonId }}
        idName="stepId"
        items={librarySteps.filter((s) => !here.has(s.id)).map((s) => ({ id: s.id, title: s.title }))}
      />
    </Stack>
  );
}
