// When a lesson opens in this program (G7, G8, G26).
import { RowSelect } from '@/components/fields/fields';
import { Field, Input } from '@/components/ui/mds';
import type { CurriculumLesson } from '../api/curriculum';
import { CommandForm } from './CommandForm';

type Props = {
  placed: CurriculumLesson;
  /** Lessons before this one: a lock can only wait for these. */
  earlier: CurriculumLesson[];
};

const dateInput = (d: Date | null): string => (d ? d.toISOString().slice(0, 10) : '');

export function ReleaseForm({ placed, earlier }: Props) {
  return (
    <CommandForm fields={{ op: 'updateProgramLesson', programLessonId: placed.id }} submit="Save">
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
