// Steps of one lesson: open, order, publish, take out, add.
import { MoveButtons } from '@/components/MoveButtons/MoveButtons';
import { PublishStatusBadge } from '@/components/PublishStatusBadge/PublishStatusBadge';
import { AppLink } from '@/components/ui/links';
import { Icon, Stack, Text } from '@/components/ui/mds';
import type { LessonStep, Step } from '@/lib/data/types';
import { AddNamed } from './AddNamed';
import { CommandForm } from './CommandForm';
import { ItemMenu, removeItem } from './ItemMenu';
import styles from './Curriculum.module.css';

type Props = { lessonId: string; steps: LessonStep[]; librarySteps: Step[]; stepHref: (stepId: string) => string };

export function LessonSteps({ lessonId, steps, librarySteps, stepHref }: Props) {
  const here = new Set(steps.map((s) => s.step.id));
  return (
    <Stack gap="base">
      {steps.length === 0 ? (
        <Text tone="muted">No steps yet. A step holds the videos, texts and files.</Text>
      ) : (
        <ol className={styles.steps}>
          {steps.map(({ id, step }, i) => (
            <li key={id} className={styles.step}>
              <Icon name="step" />
              <span className={styles.name}>
                <AppLink pane href={stepHref(step.id)}>{step.title}</AppLink>
              </span>
              {step.status === 'draft' ? <PublishStatusBadge status={step.status} /> : null}
              <span className={styles.tools}>
                <MoveButtons form={CommandForm} fields={{ op: 'move', table: 'lesson_steps', id }} first={i === 0} last={i === steps.length - 1} />
                <ItemMenu type="steps" item={step} extra={[removeItem(step.title, 'lesson', { op: 'removeStep', lessonStepId: id })]} />
              </span>
            </li>
          ))}
        </ol>
      )}
      <div>
        <AddNamed
          what="step"
          create={{ op: 'createStep', lessonId }}
          pick={{
            fields: { op: 'addStep', lessonId },
            idName: 'stepId',
            items: librarySteps.filter((s) => !here.has(s.id)).map((s) => ({ id: s.id, title: s.title })),
          }}
        />
      </div>
    </Stack>
  );
}
