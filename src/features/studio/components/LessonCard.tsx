// One lesson in a program's outline: name, state, when it opens, its steps. Everything else is in its menu.
import { MoveButtons } from '@/components/MoveButtons/MoveButtons';
import { PublishStatusBadge } from '@/components/PublishStatusBadge/PublishStatusBadge';
import { Card, CardBody, Heading, Stack, Text } from '@/components/ui/mds';
import type { Step } from '@/lib/data/types';
import type { CurriculumLesson } from '../api/curriculum';
import { openingNote } from '../openingNote';
import { studioStepHref } from '../paths';
import { CommandForm } from './CommandForm';
import { ItemMenu, removeItem } from './ItemMenu';
import { LessonSteps } from './LessonSteps';
import { ReleaseForm } from './ReleaseForm';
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

export function LessonCard({ programSlug, placed, earlier, librarySteps, uses, first, last }: Props) {
  const { lesson } = placed;
  const opens = openingNote(placed, {
    steps: new Map(earlier.flatMap((l) => l.steps.map((s) => [s.step.id, s.step.title]))),
    quizzes: new Map(earlier.flatMap((l) => l.quizzes.map((q) => [q.id, q.label]))),
  });
  return (
    <Card>
      <CardBody>
        <Stack gap="base">
          <div>
            <div className={styles.head}>
              <Heading level={3} variant="subtitle">
                {lesson.title}
              </Heading>
              {lesson.status === 'draft' ? <PublishStatusBadge status={lesson.status} /> : null}
              <span className={styles.tools}>
                <MoveButtons form={CommandForm} fields={{ op: 'move', table: 'program_lessons', id: placed.id }} first={first} last={last} />
                <ItemMenu
                  type="lessons"
                  item={lesson}
                  extra={[
                    { label: 'When it opens', title: `When "${lesson.title}" opens`, dialog: <ReleaseForm placed={placed} earlier={earlier} /> },
                    removeItem(lesson.title, 'program', { op: 'removeLesson', programLessonId: placed.id }),
                  ]}
                />
              </span>
            </div>
            {opens ? (
              <Text tone="muted" variant="note">
                {opens}
              </Text>
            ) : null}
            <SharedNote uses={uses} holder="program" />
          </div>
          <LessonSteps lessonId={lesson.id} steps={placed.steps} librarySteps={librarySteps} stepHref={(id) => studioStepHref(programSlug, id)} />
        </Stack>
      </CardBody>
    </Card>
  );
}
