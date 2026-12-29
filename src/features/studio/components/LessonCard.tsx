// One lesson in a program: its details, this program's locks and release (G7, G8, G26), its steps.
import { RowSelect } from '@/components/fields/fields';
import { MoveButtons } from '@/components/MoveButtons/MoveButtons';
import { PublishStatusBadge } from '@/components/PublishStatusBadge/PublishStatusBadge';
import { Card, CardBody, Field, Heading, Input, Stack } from '@/components/ui/mds';
import type { Step } from '@/lib/data/types';
import type { CurriculumLesson } from '../api/curriculum';
import { studioStepHref } from '../paths';
import { CommandForm } from './CommandForm';
import { DetailsForm } from './DetailsForm';
import { LessonSteps } from './LessonSteps';
import { SharedNote } from './SharedNote';
import styles from './Curriculum.module.css';

type Props = {
  programSlug: string;
  placed: CurriculumLesson;
  /** Lessons before this one: a lock can only wait for these. */
  earlier: CurriculumLesson[];
  librarySteps: Step[];
  /** In how many programs the lesson is used. */
  uses: number;
  first: boolean;
  last: boolean;
};

const dateInput = (d: Date | null): string => (d ? d.toISOString().slice(0, 10) : '');

function ReleaseForm({ placed, earlier }: Pick<Props, 'placed' | 'earlier'>) {
  return (
    <CommandForm fields={{ op: 'updateProgramLesson', programLessonId: placed.id }} submit="Save opening rules">
      <RowSelect
        name="unlockAfterStepId"
        label="Lock until step is complete"
        value={placed.unlockAfterStepId ?? ''}
        options={earlier.flatMap((l) => l.steps.map((s) => s.step))}
        none="No lock"
      />
      <RowSelect
        name="unlockQuizPartId"
        label="Lock until quiz is passed"
        value={placed.unlockQuizPartId ?? ''}
        options={earlier.flatMap((l) => l.quizzes.map((q) => ({ id: q.id, title: q.label })))}
        none="No quiz lock"
      />
      <Field label="Release after days" hint="Days after the student joined. Blank = straight away.">
        <Input name="releaseAfterDays" type="number" min={0} defaultValue={placed.releaseAfterDays ?? ''} />
      </Field>
      <Field label="Release on date" hint="Fixed date for everyone. Blank = none.">
        <Input name="releaseAt" type="date" defaultValue={dateInput(placed.releaseAt)} />
      </Field>
    </CommandForm>
  );
}

export function LessonCard({ programSlug, placed, earlier, librarySteps, uses, first, last }: Props) {
  const { lesson } = placed;
  return (
    <Card>
      <CardBody>
        <Stack gap="base">
          <div className={styles.head}>
            <Heading level={3} variant="subtitle">
              {lesson.title}
            </Heading>
            <PublishStatusBadge status={lesson.status} />
            <MoveButtons form={CommandForm} fields={{ op: 'move', table: 'program_lessons', id: placed.id }} first={first} last={last} />
          </div>
          <SharedNote uses={uses} holder="program" />
          <LessonSteps
            lessonId={lesson.id}
            steps={placed.steps}
            librarySteps={librarySteps}
            stepHref={(id) => studioStepHref(programSlug, id)}
          />
          <details>
            <summary>Lesson details</summary>
            <DetailsForm item={lesson} fields={{ op: 'updateLesson', lessonId: lesson.id }} submit="Save lesson" />
          </details>
          <details>
            <summary>When it opens in this program</summary>
            <ReleaseForm placed={placed} earlier={earlier} />
          </details>
          <CommandForm
            inline
            variant="ghost"
            fields={{ op: 'removeLesson', programLessonId: placed.id }}
            submit="Remove from program"
            done="Removed"
            confirm={{ title: `Remove "${lesson.title}" from this program?`, description: 'It stays in your Content library.', tone: 'warning' }}
          />
        </Stack>
      </CardBody>
    </Card>
  );
}
